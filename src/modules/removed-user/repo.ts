import { Repository } from 'typeorm';
import { RemovedUser } from './model';
import { AppDataSource } from '@/config/data-source';

class RemovedUserRepository {
  private repository: Repository<RemovedUser>;

  constructor() {
    this.repository = AppDataSource.getRepository(RemovedUser);
  }

  async save(removerId: string, removedId: string): Promise<RemovedUser> {
    const removed = this.repository.create({
      removerId: { id: removerId },
      removedId: { id: removedId },
    });

    return this.repository.save(removed);
  }

  async findByRemoverIdAndRemovedId(
    removerId: string,
    removedId: string,
  ): Promise<RemovedUser | null> {
    return this.repository.findOne({
      where: {
        removerId: { id: removerId },
        removedId: { id: removedId },
      },
    });
  }

  async findRemovedIdsByRemoverId(removerId: string): Promise<string[]> {
    const results = await this.repository
      .createQueryBuilder('ru')
      .select('ru.removed_id', 'removedId')
      .where('ru.remover_id = :removerId', { removerId })
      .getRawMany();

    return results.map((r) => r.removedId);
  }

  async findRemoverIdsByRemovedId(removedId: string): Promise<string[]> {
    const results = await this.repository
      .createQueryBuilder('ru')
      .select('ru.remover_id', 'removerId')
      .where('ru.removed_id = :removedId', { removedId })
      .getRawMany();

    return results.map((r) => r.removerId);
  }

  async checkRemovalStatus(
    userId: string,
    targetUserId: string,
  ): Promise<{ isRemovedByMe: boolean; isRemovedByUser: boolean }> {
    const records = await this.repository.find({
      where: [
        {
          removerId: { id: userId },
          removedId: { id: targetUserId },
        },
        {
          removerId: { id: targetUserId },
          removedId: { id: userId },
        },
      ],
    });

    const isRemovedByMe = records.some(
      (record) => record.removerId.id === userId && record.removedId.id === targetUserId,
    );

    const isRemovedByUser = records.some(
      (record) => record.removerId.id === targetUserId && record.removedId.id === userId,
    );

    return { isRemovedByMe, isRemovedByUser };
  }
}

export const removedUserRepository = new RemovedUserRepository();
