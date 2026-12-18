import { DeepPartial } from 'typeorm';
import { messageRepository } from './repo';
import { MessageStatus, MessageType } from './enums';
import { EncryptionUtil } from '@/utils/encryption.util';
import { conversationService } from '../conversation/service';
import { UserActivityStatusCache } from '@/cache/user-activity-status.cache';
import { NotFoundException } from '@/exceptions';
import { MessageUtil } from '@/utils';
import { MESSAGE_ERROR_MESSAGES } from './message';

/* ***** Postgres rejects a malformed uuid with a 500, so check the shape first. ***** */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CreateMessageData {
  conversationId: string;
  senderId: string;
  receiverId: string;
  message: {
    id: string;
    type: MessageType;
    status: MessageStatus;
    content?: string;
    createdAt: Date;
  };
  media?: string;
}

class MessageService {
  async getMessagesByConversationId(userId: string, conversationId: string) {
    const messages: any = await messageRepository.findMessagesByConversationId(
      userId,
      conversationId,
    );

    const firstMessage = messages[0];

    let otherParticipantId =
      userId === firstMessage?.sender_id ? firstMessage?.receiver_id : firstMessage?.sender_id;

    if (!otherParticipantId)
      otherParticipantId = await conversationService.findOtherParticipantId(userId, conversationId);

    const isReceiverOnline =
      (await UserActivityStatusCache.isUserOnline(otherParticipantId)) === true;

    /* ***** Group messages by date ***** */
    const groupedMessages: Record<string, any[]> = {};

    messages.forEach((msg: any) => {
      const messageDate = new Date(msg?.created_at);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      /* ***** Reset time to midnight for comparison ***** */
      const messageDateOnly = new Date(
        messageDate.getFullYear(),
        messageDate.getMonth(),
        messageDate.getDate(),
      );
      const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const yesterdayDateOnly = new Date(
        yesterday.getFullYear(),
        yesterday.getMonth(),
        yesterday.getDate(),
      );

      let dateKey: string;

      if (messageDateOnly.getTime() === todayDateOnly.getTime()) {
        dateKey = 'today';
      } else if (messageDateOnly.getTime() === yesterdayDateOnly.getTime()) {
        dateKey = 'yesterday';
      } else {
        dateKey = messageDate.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      }

      if (!groupedMessages[dateKey]) {
        groupedMessages[dateKey] = [];
      }

      groupedMessages[dateKey].push({
        id: msg?.id,
        senderId: msg?.sender_id,
        receiverId: msg?.receiver_id,
        conversationId: msg?.conversation_id,
        message: msg?.message ? EncryptionUtil.decrypt(msg.message) : null,
        media: msg?.media,
        type: msg?.type,
        status: msg?.status,
        createdAt: msg?.created_at,
        seenAt: msg?.seen_at,
      });
    });

    return {
      isReceiverOnline,
      isReceiverRemoved: messages[0]?.has_removed,
      isRemovedByReceiver: messages[0]?.is_removed_by_receiver,
      isReceiverBlocked: messages[0]?.has_blocked,
      isBlockedByReceiver: messages[0]?.is_blocked_by_receiver,
      messages: groupedMessages,
    };
  }

  async saveMessage(data: CreateMessageData) {
    return messageRepository.save({
      id: data.message.id,
      conversation: { id: data.conversationId } as DeepPartial<any>,
      sender: { id: data.senderId } as DeepPartial<any>,
      receiver: { id: data.receiverId } as DeepPartial<any>,
      message: data.message.content,
      status: data.message.status,
      type: data.message.type,
      media: data.media,
      createdAt: data.message.createdAt,
    });
  }

  async saveManyMessages(data: CreateMessageData[]): Promise<void> {
    await messageRepository.saveMany(
      data.map((d) => ({
        id: d.message.id,
        conversation: { id: d.conversationId } as DeepPartial<any>,
        sender: { id: d.senderId } as DeepPartial<any>,
        receiver: { id: d.receiverId } as DeepPartial<any>,
        message: d.message.content,
        status: d.message.status,
        type: d.message.type,
        media: d.media,
        createdAt: d.message.createdAt,
      })),
    );
  }

  async markMessageAsSeen(messageId: string) {
    return messageRepository.updateMessageStatusByMessageId(messageId, MessageStatus.SEEN);
  }

  async markAllMessagesAsSeenOfConversation(conversationId: string, receiverId: string) {
    return messageRepository.updateAllMessagesStatusByConversationId(
      conversationId,
      receiverId,
      MessageStatus.SEEN,
    );
  }

  /* ***** Only the sender can delete a message. Someone else's message looks the same as a
   * missing one (404), so nobody can probe which message ids exist. ***** */
  async deleteOwnMessage(messageId: string, userId: string, languageCode = 'en') {
    const conversationId = UUID.test(messageId ?? '')
      ? await messageRepository.deleteOwnMessage(messageId, userId)
      : null;

    if (!conversationId) {
      throw new NotFoundException(
        MessageUtil.getLocalizedMessage(MESSAGE_ERROR_MESSAGES.NOT_FOUND, languageCode),
      );
    }

    return { messageId, conversationId };
  }
}

export const messageService = new MessageService();
