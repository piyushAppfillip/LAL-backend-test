import { RemoveUserDto } from './dto';
import { MessageUtil } from '@/utils';
import { removedUserRepository } from './repo';
import { matchService } from '../match/service';
import { RemovedCache } from '@/cache/remove.cache';
import { AppDataSource } from '@/config/data-source';
import { REMOVED_USER_ERROR_MESSAGES } from './message';

class RemoveUserService {
  async remove(userId: string, data: RemoveUserDto, languageCode: string) {
    return this.executeInTransaction(async (manager) => {
      const { removedId } = data;

      /* ***** Cannot remove someone already removed ***** */
      await this.validateIsAlreadyRemoved(userId, removedId, languageCode);

      /* ***** Remove a match ***** */
      await matchService.deleteMatch(userId, removedId, manager);

      await RemovedCache.addRemoved(userId, removedId);
      return removedUserRepository.save(userId, removedId);
    });
  }

  async getRemoverIdsByRemovedId(removedId: string): Promise<string[]> {
    return removedUserRepository.findRemoverIdsByRemovedId(removedId);
  }

  async getRemovedIdsByRemoverId(removerId: string): Promise<string[]> {
    return removedUserRepository.findRemovedIdsByRemoverId(removerId);
  }

  async isUserRemoved(userId: string, targetUserId: string) {
    return removedUserRepository.checkRemovalStatus(userId, targetUserId);
  }

  /* --------------------------------------------------------------------------
   * PRIVATE METHODS - Transaction Management
   * --------------------------------------------------------------------------
   */

  private async validateIsAlreadyRemoved(
    removerId: string,
    removedId: string,
    languageCode: string,
  ) {
    const isAlreadyRemoved = await RemovedCache.hasRemoved(removerId, removedId);

    if (isAlreadyRemoved) {
      throw new Error(
        MessageUtil.getLocalizedMessage(REMOVED_USER_ERROR_MESSAGES.ALREADY_REMOVED, languageCode),
      );
    }
  }

  private async executeInTransaction<T>(callback: (manager: any) => Promise<T>): Promise<T> {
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

export const removeUserService = new RemoveUserService();
