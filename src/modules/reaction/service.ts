import { MessageUtil } from '@/utils';
import { ReactionPair } from './types';
import { reactionRepository } from './repo';
import { userService } from '../user/service';
import { NotificationType } from '@/constants';
import { BadRequestException } from '@/exceptions';
import { SaveDislikeDto, SaveLikeDto } from './dto';
import { DeepPartial, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';
import { matchService } from '@/modules/match/service';
import { removeUserService } from '../removed-user/service';
import { ReactionStatus, ReactionType, Variant } from './enums';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import { REACTION_ERROR_MESSAGES, REACTION_NOTIFICATION_MESSAGES } from './message';

interface ReactionGiver {
  id: string;
  name: string;
}

class ReactionService {
  /* --------------------------------------------------------------------------
   * PUBLIC METHODS
   * -------------------------------------------------------------------------- */

  async like(giver: ReactionGiver, data: SaveLikeDto, languageCode: string) {
    const pair: ReactionPair = {
      giverId: giver.id,
      giverName: giver.name,
      receiverId: data.reactionReceiverId,
    };

    return this.executeInTransaction(async (manager) => {
      if (data.variant === Variant.UNLIKE) {
        return reactionRepository.deleteLikeReaction(pair, manager);
      }

      await this.validateUserNotRemoved(pair, languageCode);
      await this.validateLikeNotDuplicate(pair, languageCode);

      const notificationSettings = await userService.getNotificationSettingsOfUser(
        pair.receiverId,
        manager,
      );

      const { like, isMutual } = await this.insertLikeAndDetectMutual(pair, data, manager);
      const match = isMutual
        ? await this.handleMutualLike(pair, notificationSettings, manager)
        : null;

      if (!isMutual && notificationSettings?.isLikeNotificationEnabled)
        NotificationProducer.produce({
          senderId: pair.giverId,
          senderName: pair.giverName,
          recipientId: pair.receiverId,
          type: NotificationType.LIKE,
          channel: 'both', // push and the in-app list
          data: {
            title: `${giver.name}`,
            body: `${giver.name} ${MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.LIKED_PROFILE.BODY, languageCode)}`,
          },
        });

      return this.buildLikeResponse(like, match);
    });
  }

  async dislike(giver: ReactionGiver, data: SaveDislikeDto, languageCode: string) {
    const pair: ReactionPair = {
      giverId: giver.id,
      giverName: giver.name,
      receiverId: data.reactionReceiverId,
    };

    return this.executeInTransaction(async (manager) => {
      await this.validateUserNotRemoved(pair, languageCode);

      const otherUserHasLikedGiver = await this.validateDislikeAndCheckReverseInterest(
        pair,
        languageCode,
      );

      if (otherUserHasLikedGiver) {
        await this.rejectReverseLike(pair, manager);
      }

      const dislike = await this.saveDislike(pair, data, manager);

      return this.buildDislikeResponse(dislike);
    });
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Validations
   * -------------------------------------------------------------------------- */

  private async validateUserNotRemoved(pair: ReactionPair, languageCode: string): Promise<void> {
    const { isRemovedByMe, isRemovedByUser } = await removeUserService.isUserRemoved(
      pair.giverId,
      pair.receiverId,
    );

    if (isRemovedByMe) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(REACTION_ERROR_MESSAGES.USER_REMOVED_BY_YOU, languageCode),
      );
    }

    if (isRemovedByUser) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(REACTION_ERROR_MESSAGES.USER_REMOVED_YOU, languageCode),
      );
    }
  }

  private async validateLikeNotDuplicate(pair: ReactionPair, languageCode: string): Promise<void> {
    const isLikeExist = await reactionRepository.findLike(pair);

    if (isLikeExist) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(REACTION_ERROR_MESSAGES.ALREADY_LIKED, languageCode),
      );
    }
  }

  private async validateDislikeAndCheckReverseInterest(
    pair: ReactionPair,
    languageCode: string,
  ): Promise<boolean> {
    const { isDislikeExist, isOtherUserLikeExist } =
      await reactionRepository.findReactionStatus(pair);

    if (isDislikeExist) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(REACTION_ERROR_MESSAGES.ALREADY_DISLIKED, languageCode),
      );
    }

    return isOtherUserLikeExist;
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Core
   * -------------------------------------------------------------------------- */

  private async insertLikeAndDetectMutual(
    pair: ReactionPair,
    data: SaveLikeDto,
    manager: EntityManager,
  ): Promise<{ like: any; isMutual: boolean }> {
    await reactionRepository.acquirePairLock(pair.giverId, pair.receiverId, manager);

    const like = await reactionRepository.saveOrUpdateReaction(
      {
        reactionGiver: { id: pair.giverId } as DeepPartial<any>,
        reactionReceiver: { id: pair.receiverId } as DeepPartial<any>,
        matchScore: data.matchScore,
        reactionType: ReactionType.LIKE,
        status: ReactionStatus.PENDING,
      },
      manager,
    );

    const reverseLike = await reactionRepository.findReverseLike(pair, manager);

    return { like, isMutual: !!reverseLike };
  }

  private async handleMutualLike(
    pair: ReactionPair,
    notificationSettings: any,
    manager: EntityManager,
  ) {
    await reactionRepository.updateReactionStatusToAccepted(pair, manager);
    await reactionRepository.updateReactionStatusToAccepted(
      { giverId: pair.receiverId, receiverId: pair.giverId },
      manager,
    );

    const match = await matchService.createMatch(
      { user1Id: pair.giverId, user2Id: pair.receiverId },
      manager,
    );

    if (notificationSettings?.isMatchNotificationEnabled) {
      const languageCode = notificationSettings?.preferredLang || 'en';

      NotificationProducer.produce({
        senderId: pair.giverId,
        senderName: pair.giverName,
        recipientId: pair.receiverId,
        type: NotificationType.MATCH,
        channel: 'both',
        data: {
          title: `${MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.TITLE, languageCode)}`,
          body: `${MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.BODY.PART_1, languageCode)} ${pair.giverName} ${MessageUtil.getLocalizedMessage(REACTION_NOTIFICATION_MESSAGES.MATCH.BODY.PART_2, languageCode)}`,
        },
      });
    }

    return match;
  }

  private async rejectReverseLike(pair: ReactionPair, manager: EntityManager): Promise<void> {
    await reactionRepository.updateReactionStatusToRejected(
      { giverId: pair.receiverId, receiverId: pair.giverId },
      manager,
    );
  }

  private async saveDislike(pair: ReactionPair, data: SaveDislikeDto, manager: EntityManager) {
    return reactionRepository.saveOrUpdateReaction(
      {
        reactionGiver: { id: pair.giverId } as DeepPartial<any>,
        reactionReceiver: { id: pair.receiverId } as DeepPartial<any>,
        matchScore: data.matchScore,
        reactionType: ReactionType.DISLIKE,
        status: ReactionStatus.REJECTED,
      },
      manager,
    );
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Response Builders
   * -------------------------------------------------------------------------- */

  private buildLikeResponse(like: any, match: any) {
    return {
      id: like.id,
      reactionType: like.reaction_type,
      reactionGiverId: like.reaction_giver_id,
      reactionReceiverId: like.reaction_receiver_id,
      createdAt: like.created_at,
      match: match ? this.buildMatchResponse(match) : null,
    };
  }

  private buildDislikeResponse(dislike: any) {
    return {
      id: dislike.id,
      reactionGiverId: dislike.reaction_giver_id,
      reactionReceiverId: dislike.reaction_receiver_id,
      createdAt: dislike.created_at,
    };
  }

  private buildMatchResponse(match: any) {
    return {
      id: match.id,
      user1Id: match.user1_id,
      user2Id: match.user2_id,
      matchedAt: match.matched_at,
    };
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Transaction
   * -------------------------------------------------------------------------- */

  private async executeInTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

export const reactionService = new ReactionService();
