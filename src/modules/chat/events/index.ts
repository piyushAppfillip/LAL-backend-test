import { Server } from 'socket.io';
import { MessageEvent } from './message.event';
import { BlockCache } from '@/cache/block.cache';
import { ConversationEvent } from './conversation.event';
export { UserActivityStatusEvent } from './user-activity-status.event';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import {
  AuthenticatedSocket,
  JoinConversationPayload,
  MessageDeletePayload,
  MessageSeenPayload,
  MessageTypingPayload,
  SendMessagePayload,
} from '../types';
import { NotificationType } from '@/constants';
import { blockUserService } from '@/modules/blocked-user/service';

export class SocketEventHandler {
  private messageEvent: MessageEvent;
  private conversationEvent: ConversationEvent;

  constructor(private io: Server) {
    this.messageEvent = new MessageEvent(io);
    this.conversationEvent = new ConversationEvent();
  }

  registerHandlers(socket: AuthenticatedSocket): void {
    this.registerConversationHandlers(socket);
    this.registerMessageHandlers(socket);
  }

  private registerConversationHandlers(socket: AuthenticatedSocket): void {
    socket.on('join-conversation', async (payload: JoinConversationPayload) => {
      try {
        const { conversationId } = await this.conversationEvent.joinConversation(
          socket.userId,
          payload,
        );

        socket.join(conversationId);
        socket
          .to(payload.conversationId)
          .emit('conversation-seen', { success: true, conversationId });

        console.log(`User ${socket.userId} joined conversation ${conversationId}`);
      } catch (error) {
        console.error('Error joining conversation:', error);
        socket.emit('error-message', { message: 'Failed to join conversation' });
      }
    });

    socket.on('leave-conversation', async (payload: { conversationId: string }) => {
      try {
        const { conversationId } = payload;

        socket.leave(conversationId);

        console.log(`User ${socket.userId} left conversation ${conversationId}`);
      } catch (error) {
        console.error('Error leaving conversation:', error);
        socket.emit('error-message', { message: 'Failed to leave conversation' });
      }
    });
  }

  private registerMessageHandlers(socket: AuthenticatedSocket): void {
    socket.on('start-typing', async (payload: MessageTypingPayload) => {
      try {
        if (!socket.userId) throw new Error('User not authenticated');

        let isSenderBlockedByReceiver = await BlockCache.hasBlocked(
          payload.receiverId,
          socket.userId as string,
        );

        if (isSenderBlockedByReceiver === undefined) {
          isSenderBlockedByReceiver = await blockUserService.isUserBlocked(
            payload.receiverId,
            socket.userId,
          );
        }

        if (isSenderBlockedByReceiver) throw new Error('You have been removed by this user.');

        const { event, data } = this.messageEvent.handleStartTyping(payload);

        socket.to(payload.conversationId).emit(event, data);
      } catch (error: any) {
        console.error('Error start typing:', error);
        socket.emit('error-message', { message: error.message });
      }
    });

    socket.on('stop-typing', async (payload: MessageTypingPayload) => {
      try {
        const { event, data } = this.messageEvent.handleStopTyping(payload);

        socket.to(payload.conversationId).emit(event, data);
      } catch (error: any) {
        console.error('Error sending message:', error);
        socket.emit('error-message', { message: error.message });
      }
    });

    socket.on('send-message', async (payload: SendMessagePayload, acknowledge) => {
      try {
        const result = await this.messageEvent.sendMessage(socket.userId, payload, acknowledge);

        if (!result) return;

        const { messageData, shouldDeliver, isReceiverPresent } = result;

        if (shouldDeliver) {
          if (isReceiverPresent) {
            const media = this.messageEvent.buildMediaUrls(messageData.media);

            /* ***** Live Message ***** */
            socket.to(payload.conversationId).emit('new-message', { ...messageData, media });
          } else {
            /* ***** Send Notification ***** */
            console.log('Push notification should be sent to:', payload.receiverId);

            await NotificationProducer.produce({
              recipientId: payload.receiverId,
              type: NotificationType.MESSAGE,
              channel: 'push',
              data: {
                title: `${socket.user.name}`,
                body: messageData.message.content ?? 'You have a new message.',
              },
            });
          }
        }
      } catch (error: any) {
        console.error('Error sending message:', error);
        acknowledge?.({
          success: false,
          timestamp: new Date().toISOString(),
        });
        socket.emit('error-message', { message: error.message });
      }
    });

    // socket.on('message-delivered', async (payload: MessageDeliveredPayload) => {
    //   try {
    //     await this.messageEvent.markMessageAsDelivered(payload.senderId, payload.messageId);
    //   } catch (error) {
    //     console.error('Error marking message as delivered:', error);
    //     socket.emit('error', { message: 'Failed to handle message delivered' });
    //   }
    // });

    socket.on('message-seen', async (payload: MessageSeenPayload) => {
      try {
        const { messageId } = await this.messageEvent.markMessageAsSeen(payload);

        socket.to(payload.conversationId).emit('message-seen', { status: 'seen', messageId });
      } catch (error: any) {
        console.error('Error marking message as seen:', error);
        socket.emit('error-message', { message: error.message });
      }
    });

    socket.on('delete-message', async (payload: MessageDeletePayload) => {
      try {
        const { messageId } = await this.messageEvent.deleteMessage(payload);

        socket.to(payload.conversationId).emit('message-deleted', { messageId });
      } catch (error: any) {
        console.error('Error deleting message:', error);
        socket.emit('error-message', { message: error.message });
      }
    });
  }
}
