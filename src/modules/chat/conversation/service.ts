import { ConversationFilters } from './types';
import { CreateConversationDto } from './dto';
import { conversationRepository } from './repo';
import { BlockCache } from '@/cache/block.cache';
import { RemovedCache } from '@/cache/remove.cache';
import { EncryptionUtil } from '@/utils/encryption.util';
import { blockUserService } from '@/modules/blocked-user/service';
import { removeUserService } from '@/modules/removed-user/service';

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

    /* ***** Block status -> cache first, fallback to DB ***** */
    let isBlocked = await BlockCache.hasBlocked(userId, recipientId);
    if (isBlocked === null || isBlocked === undefined) {
      isBlocked = await blockUserService.isUserBlocked(userId, recipientId);
    }

    let isBlockedByReceiver = await BlockCache.isBlockedBy(userId, recipientId);
    if (isBlockedByReceiver === null || isBlockedByReceiver === undefined) {
      isBlockedByReceiver = await blockUserService.isUserBlocked(recipientId, userId);
    }

    /* ***** Remove status -> cache first, fallback to DB ***** */
    let isRemoved = await RemovedCache.hasRemoved(userId, recipientId);
    let isRemovedByReceiver = await RemovedCache.isRemovedBy(userId, recipientId);

    if (
      isRemoved === null ||
      isRemoved === undefined ||
      isRemovedByReceiver === null ||
      isRemovedByReceiver === undefined
    ) {
      const { isRemovedByMe, isRemovedByUser } = await removeUserService.isUserRemoved(
        userId,
        recipientId,
      );
      if (isRemoved === null || isRemoved === undefined) isRemoved = isRemovedByMe;
      if (isRemovedByReceiver === null || isRemovedByReceiver === undefined)
        isRemovedByReceiver = isRemovedByUser;
    }

    const response = {
      isBlocked: isBlocked === true,
      isBlockedByReceiver: isBlockedByReceiver === true,
      isRemoved: isRemoved === true,
      isRemovedByReceiver: isRemovedByReceiver === true,
    };

    if (existingConversation) {
      return this.buildConversationResponse(existingConversation, response);
    }

    await conversationRepository.save(userId, recipientId);
    const newConversation = await conversationRepository.findConversationByUserDetails(
      userId,
      recipientId,
    );

    return this.buildConversationResponse(newConversation, response);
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

  async findOtherParticipantId(userId: string, conversationId: string) {
    return conversationRepository.findOtherParticipantId(userId, conversationId);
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
