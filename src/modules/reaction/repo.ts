import { Reaction } from './model';
import { ReactionPair } from './types';
import { Repository, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';
import { ReactionStatus, ReactionType } from './enums';

class ReactionRepository {
  private repository: Repository<Reaction>;

  constructor() {
    this.repository = AppDataSource.getRepository(Reaction);
  }

  async saveOrUpdateReaction(data: Partial<Reaction>, manager: EntityManager): Promise<Reaction> {
    const result = await manager
      .getRepository(Reaction)
      .createQueryBuilder()
      .insert()
      .into(Reaction)
      .values(data)
      .orUpdate({
        conflict_target: ['reaction_giver_id', 'reaction_receiver_id'],
        overwrite: ['reaction_type', 'status'],
      })
      .returning('*')
      .execute();

    return result.raw[0] as Reaction;
  }

  async findLike({
    giverId,
    receiverId,
  }: {
    giverId: string;
    receiverId: string;
  }): Promise<Reaction | null> {
    return this.repository.findOne({
      where: {
        reactionGiver: { id: giverId },
        reactionReceiver: { id: receiverId },
        reactionType: ReactionType.LIKE,
      },
    });
  }

  async findReverseLike(
    { giverId, receiverId }: { giverId: string; receiverId: string },
    manager: EntityManager,
  ): Promise<Reaction | null> {
    return manager
      .getRepository(Reaction)
      .createQueryBuilder('r')
      .where('r.reactionGiver = :receiverId', { receiverId })
      .andWhere('r.reactionReceiver = :giverId', { giverId })
      .andWhere('r.reactionType = :type', { type: ReactionType.LIKE })
      .getOne();
  }

  async findReactionStatus({
    giverId,
    receiverId,
  }: {
    giverId: string;
    receiverId: string;
  }): Promise<{ isDislikeExist: boolean; isOtherUserLikeExist: boolean }> {
    const reactions = await this.repository.find({
      where: [
        {
          reactionGiver: { id: giverId },
          reactionReceiver: { id: receiverId },
          reactionType: ReactionType.DISLIKE,
        },
        {
          reactionGiver: { id: receiverId },
          reactionReceiver: { id: giverId },
          reactionType: ReactionType.LIKE,
        },
      ],
      select: ['reactionType'],
    });

    return {
      isDislikeExist: reactions.some((r) => r.reactionType === ReactionType.DISLIKE),
      isOtherUserLikeExist: reactions.some((r) => r.reactionType === ReactionType.LIKE),
    };
  }

  async deleteLikeReaction(
    { giverId, receiverId }: { giverId: string; receiverId: string },
    manager: EntityManager,
  ): Promise<void> {
    await manager.getRepository(Reaction).delete({
      reactionGiver: { id: giverId },
      reactionReceiver: { id: receiverId },
      reactionType: ReactionType.LIKE,
    });
  }

  async updateReactionStatusToAccepted(
    { giverId, receiverId }: { giverId: string; receiverId: string },
    manager: EntityManager,
  ): Promise<void> {
    await manager.update(
      Reaction,
      {
        reactionGiver: { id: giverId },
        reactionReceiver: { id: receiverId },
        reactionType: ReactionType.LIKE,
      },
      { status: ReactionStatus.ACCEPTED },
    );
  }

  async updateReactionStatusToRejected(
    { giverId, receiverId }: { giverId: string; receiverId: string },
    manager: EntityManager,
  ): Promise<void> {
    await manager.update(
      Reaction,
      {
        reactionGiver: { id: giverId },
        reactionReceiver: { id: receiverId },
        reactionType: ReactionType.LIKE,
      },
      { status: ReactionStatus.REJECTED },
    );
  }

  async updateReactionTypeToDislike(
    { giverId, receiverId }: { giverId: string; receiverId: string },
    manager: EntityManager,
  ): Promise<void> {
    await manager.update(
      Reaction,
      {
        reactionGiver: { id: giverId },
        reactionReceiver: { id: receiverId },
        reactionType: ReactionType.LIKE,
      },
      { reactionType: ReactionType.DISLIKE },
    );
  }

  async acquirePairLock(id1: string, id2: string, manager: EntityManager) {
    const [first, second] = [id1, id2].sort();
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1), hashtext($2))`, [
      first,
      second,
    ]);
  }
}

export const reactionRepository = new ReactionRepository();
