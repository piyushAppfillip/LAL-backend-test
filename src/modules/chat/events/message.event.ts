import { Server } from 'socket.io';
import { randomUUID } from 'crypto';
import { ENV } from '@/config/env.config';
import { BlockCache } from '@/cache/block.cache';
import { MessageProducer } from '@/queues/message';
import { RemovedCache } from '@/cache/remove.cache';
import { messageService } from '../message/service';
import { SocketRoomUtil, MediaUtil } from '@/utils';
import { blockUserService } from '@/modules/blocked-user/service';
import { removeUserService } from '@/modules/removed-user/service';
import {
  SendMessagePayload,
  MessageData,
  AcknowledgeCallback,
  MessageSeenPayload,
  MessageTypingPayload,
  AuthenticatedSocket,
  MessageDeletePayload,
} from '../types';
import { EncryptionUtil } from '@/utils/encryption.util';
import { MessageStatus } from '../message/enums';

export class MessageEvent {
  constructor(private io: Server) {}

  /* ============================================================================
   * EVENTS / PUBLIC METHODS
   * ============================================================================
   */

  /* ***** Start Typing ***** */
  handleStartTyping(payload: MessageTypingPayload) {
    return {
      event: 'typing',
      data: { message: `${payload.senderName} is typing`, status: 'start', conversationId: payload.conversationId },
    };
  }

  /* ***** Stop Typing ***** */
  handleStopTyping(payload: MessageTypingPayload) {
    return {
      event: 'typing',
      data: { message: `${payload.senderName} stopped typing`, status: 'stop', conversationId: payload.conversationId },
    };
  }

  /* ***** Send Message ***** */
  async sendMessage(
    userId: string | undefined,
    payload: SendMessagePayload,
    acknowledge?: AcknowledgeCallback,
  ) {
    const { conversationId, senderId, receiverId, message, media } = payload;

    console.log(userId);
    console.log(senderId);

    if (userId !== senderId) throw new Error('Unauthorized: Sender identity could not be verified');
    if (!conversationId) throw new Error('Conversation ID is required');

    if (!SocketRoomUtil.isUserInRoom(this.io, conversationId, senderId)) {
      throw new Error('You are not a part of this conversation');
    }

    if (media && media.length > 5) throw new Error("Media files can't be more than 5.");

    const createdAt = new Date();

    const messageId = randomUUID();

    /* ***** Acknowledge immediately ***** */
    acknowledge?.({
      success: true,
      messageId,
      timestamp: createdAt.toISOString(),
    });

    /* ***** Check if sender has removed receiver ***** */
    /* ***** Check if sender is removed by receiver ***** */
    /* ***** Check if sender is blocked ***** */
    let [isSenderHasRemovedReceiver, isSenderRemovedByReceiver, isSenderBlockedByReceiver] =
      await Promise.all([
        RemovedCache.hasRemoved(senderId, receiverId),
        RemovedCache.isRemovedBy(senderId, receiverId),
        BlockCache.isBlockedBy(senderId, receiverId),
      ]);

    if (
      (isSenderHasRemovedReceiver === null || isSenderHasRemovedReceiver === undefined) &&
      (isSenderRemovedByReceiver === null || isSenderRemovedByReceiver === undefined) &&
      (isSenderBlockedByReceiver === null || isSenderBlockedByReceiver === undefined)
    ) {
      const [blockedStatus, removalStatus] = await Promise.all([
        this.loadUserWhoBlockedCurrentUser(receiverId, userId),
        this.loadRemovalStatus(userId, receiverId),
      ]);

      isSenderBlockedByReceiver = blockedStatus;
      isSenderHasRemovedReceiver = removalStatus.isRemovedByMe;
      isSenderRemovedByReceiver = removalStatus.isRemovedByUser;
    }

    if (isSenderHasRemovedReceiver) throw new Error('You have removed this user');
    if (isSenderRemovedByReceiver) throw new Error('You have been removed by this user');

    if (
      isSenderHasRemovedReceiver === null ||
      isSenderRemovedByReceiver === null ||
      isSenderBlockedByReceiver === null
    )
      throw new Error('Something went wrong');

    /* ***** Process media if present ***** */
    const { mediaKey, messageType } = await MediaUtil.process(conversationId, media);

    /* ***** Build message payload / data ***** */
    const messageData = this.buildMessageData({
      conversationId,
      senderId,
      receiverId,
      messageId,
      messageType,
      messageContent: message,
      createdAt,
      mediaKey,
    });

    const isReceiverPresent = SocketRoomUtil.isUserInRoom(this.io, conversationId, receiverId);

    /* ***** Produce message in Bull MQ ***** */
    MessageProducer.produce({
      ...messageData,
      message: {
        ...messageData.message,
        status: isReceiverPresent ? MessageStatus.SEEN : MessageStatus.SENT,
        content: EncryptionUtil.encrypt(messageData.message.content as string),
      },
    });

    return {
      messageData,
      shouldDeliver: !isSenderBlockedByReceiver,
      isReceiverPresent,
    };
  }

  /* ***** Message Delivered ***** */
  async markMessageAsDelivered(senderId: string, messageId: string): Promise<void> {
    this.io.to(`user:${senderId}`).emit('message-status', {
      status: 'delivered',
      messageId,
    });

    // TODO: Update database
    // await Message.update({ status: 'DELIVERED' }, { where: { id: messageId } });
  }

  /* ***** Message Seen ***** */
  async markMessageAsSeen(payload: MessageSeenPayload) {
    const { messageId } = payload;

    /* ***** Update status of a message as seen in database ***** */
    console.log(`MESSAGE SEEN: ${messageId}`);
    await messageService.markMessageAsSeen(messageId);

    return { messageId };
  }

  /* ***** Message Deleted ***** */
  async deleteMessage(userId: string | undefined, payload: MessageDeletePayload) {
    if (!userId) throw new Error('User not authenticated');

    /* ***** Delete from the database, only if this user sent it. The conversation id comes from
     * the stored message, never from the payload, so the event can't be sent to another chat. ***** */
    return messageService.deleteOwnMessage(payload?.messageId, userId);
  }

  buildMediaUrls(media?: string): string[] {
    if (!media) return [];

    const parsedMedia = JSON.parse(media);
    return parsedMedia.map((m: string) => `${ENV.AWS.CLOUDFRONT.URL}/${m}`);
  }

  /* ============================================================================
   * PRIVATE METHODS
   * ============================================================================
   */

  private async deliverMessage(
    socket: AuthenticatedSocket,
    message: { conversationId: string; receiverId: string; data: MessageData },
  ): Promise<void> {
    const { conversationId, receiverId, data } = message || {};
    const media = this.buildMediaUrls(data.media);

    const isReceiverPresent = SocketRoomUtil.isUserInRoom(this.io, conversationId, receiverId);

    if (isReceiverPresent) {
      socket.to(conversationId).emit('new-message', { ...data, media });
    } else {
      /* ***** Send push notification ***** */
      console.log('Push notification should be sent to:', receiverId);
    }
  }

  private buildMessageData({
    conversationId,
    senderId,
    receiverId,
    messageId,
    messageType,
    messageContent,
    createdAt,
    mediaKey,
  }: {
    conversationId: string;
    senderId: string;
    receiverId: string;
    messageId: string;
    messageType: any;
    messageContent: string;
    createdAt: Date;
    mediaKey?: string;
  }): MessageData {
    return {
      conversationId,
      senderId,
      receiverId,
      message: {
        id: messageId,
        type: messageType,
        content: messageContent,
        createdAt,
      },
      media: mediaKey,
    };
  }

  private async loadUserWhoBlockedCurrentUser(blockerId: string, blockedId: string) {
    return await blockUserService.isUserBlocked(blockerId, blockedId);
  }

  private async loadRemovalStatus(removerId: string, removedId: string) {
    return await removeUserService.isUserRemoved(removerId, removedId);
  }
}
