import { ConversationFilters } from './types';
import { CreateConversationDto } from './dto';
import { conversationRepository } from './repo';
import { BlockCache } from '@/cache/block.cache';
import { RemovedCache } from '@/cache/remove.cache';
import { EncryptionUtil } from '@/utils/encryption.util';

class ConversationService {
  async getConversationIdsByUserId(userId: string) {
    return conversationRepository.findConversationIdsByUserId(userId);
  }

  async getConversationByUserIds(user1Id: string, user2Id: string) {
    return conversationRepository.findConversationByUserIds(user1Id, user2Id);
  }

  async createConversation(userId: string, data: CreateConversationDto) {
    const { recipientId } = data;

    const existingConversation = await conversationRepository.findConversationByUserDetails(
      userId,
      recipientId,
    );

    const isBlocked = (await BlockCache.hasBlocked(userId, recipientId)) === true;
    const isBlockedByReceiver = (await BlockCache.isBlockedBy(userId, recipientId)) === true;

    const isRemoved = (await RemovedCache.hasRemoved(userId, recipientId)) === true;
    const isRemovedByReceiver = (await RemovedCache.isRemovedBy(userId, recipientId)) === true;

    if (existingConversation) {
      return this.buildConversationResponse(existingConversation, {
        isBlocked,
        isBlockedByReceiver,
        isRemoved,
        isRemovedByReceiver,
      });
    }

    await conversationRepository.save(userId, recipientId);
    const newConversation = await conversationRepository.findConversationByUserDetails(
      userId,
      recipientId,
    );

    return this.buildConversationResponse(newConversation, {
      isBlocked,
      isBlockedByReceiver,
      isRemoved,
      isRemovedByReceiver,
    });
  }

  async getConversationsByUserId(userId: string, filters: ConversationFilters) {
    const conversations = await conversationRepository.findConversationsWithLastMessageByUserId(
      userId,
      filters,
    );

    return this.formatConversationsResponse(conversations, filters);
  }

  async deleteConversationById(userId: string, conversationId: string): Promise<void> {
    return conversationRepository.deleteConversationById(userId, conversationId);
  }

  async isUserParticipant(userId: string, conversationId: string) {
    return conversationRepository.isUserParticipant(userId, conversationId);
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Response Builders
   * --------------------------------------------------------------------------
   */

  private buildConversationResponse(
    conversation: any,
    {
      isBlocked,
      isBlockedByReceiver,
      isRemoved,
      isRemovedByReceiver,
    }: {
      isBlocked: boolean;
      isBlockedByReceiver: boolean;
      isRemoved: boolean;
      isRemovedByReceiver: boolean;
    },
  ) {
    return {
      conversationId: conversation.id,
      isRemovedByReceiver,
      isBlockedByReceiver,
      createdAt: conversation.createdAt,
      user: {
        id: conversation.userId,
        name: conversation.name,
        profilePicture: conversation.profilePicture,
        isBlocked,
        isRemoved,
      },
    };
  }

  private formatConversationsResponse(conversations: any[], filters: ConversationFilters) {
    /* ***** Format conversation items ***** */
    const data = conversations.map(this.buildConversationListItem);

    /* ***** Build pagination ***** */
    const PAGE_SIZE = 10;
    const page = filters.page || 1;
    const totalCount = conversations[0]?.totalCount;
    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    const pagination = {
      page,
      pageSize: PAGE_SIZE,
      total: totalCount,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    return {
      data,
      pagination,
    };
  }

  private buildConversationListItem(conversation: any) {
    return {
      conversationId: conversation.conversation_id,
      isRemoved: conversation.is_removed,
      isRemovedByReceiver: conversation.is_removed_by_receiver,
      isBlocked: conversation.is_blocked,
      isBlockedByReceiver: conversation.is_blocked_by_receiver,
      user: {
        userId: conversation.user_id,
        name: conversation.full_name,
        profilePicture: conversation.profile_picture,
      },
      lastMessage: {
        id: conversation.last_message_id,
        message: conversation.last_message
          ? EncryptionUtil.decrypt(conversation.last_message)
          : null,
        type: conversation.last_message_type,
        status: conversation.last_message_status,
        createdAt: conversation.last_message_created_at,
        unseenMessageCount: Number(conversation.unseen_message_count),
      },
    };
  }
}

export const conversationService = new ConversationService();
