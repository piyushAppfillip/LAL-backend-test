import { MessageUtil } from '@/utils';
import { blockedUserRepository } from './repo';
import { BlockCache } from '@/cache/block.cache';
import { BadRequestException } from '@/exceptions';
import { BlockUserDto, UnblockUserDto } from './dto';
import { BLOCKED_USER_ERROR_MESSAGES } from './message';

class BlockUserService {
  async block(userId: string, data: BlockUserDto, languageCode: string) {
    const { blockedId } = data;

    /* ***** Cannot block yourself ***** */
    await this.validateNotSelfBlock(userId, blockedId, languageCode);

    /* ***** Cannot block someone already blocked ***** */
    await this.validateNotAlreadyBlocked(userId, blockedId, languageCode);

    await BlockCache.addBlock(userId, data.blockedId);
    return blockedUserRepository.save(userId, blockedId);
  }

  async getBlockerIdsByBlockedId(blockedId: string): Promise<string[]> {
    return blockedUserRepository.findBlockerIdsByBlockedId(blockedId);
  }

  async unblock(userId: string, data: UnblockUserDto, languageCode: string) {
    const { blockedId } = data;

    /* ***** Cannot unblock yourself ***** */
    await this.validateNotSelfUnblock(userId, blockedId, languageCode);

    /* ***** Cannot unblock someone already unblocked ***** */
    await this.validateNotAlreadyUnblocked(userId, blockedId, languageCode);

    await BlockCache.removeBlock(userId, data.blockedId);
    return blockedUserRepository.updateBlockStatus(userId, blockedId);
  }

  async getBlockersList(userId: string, filters: { page?: number }) {
    return blockedUserRepository.findBlockedUsersWithDetails(userId, filters);
  }

  async isUserBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const blocked = await blockedUserRepository.findBlockedUserByUserId(blockerId, blockedId);
    return blocked?.isActive === true;
  }

  // --------------------------------------------------------------------------
  // PRIVATE METHODS - Validation
  // --------------------------------------------------------------------------

  private validateNotSelfBlock(userId: string, blockedId: string, languageCode: string): void {
    if (userId === blockedId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          BLOCKED_USER_ERROR_MESSAGES.CANNOT_BLOCK_YOURSELF,
          languageCode,
        ),
      );
    }
  }

  private validateNotSelfUnblock(userId: string, blockedId: string, languageCode: string): void {
    if (userId === blockedId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          BLOCKED_USER_ERROR_MESSAGES.CANNOT_UNBLOCK_YOURSELF,
          languageCode,
        ),
      );
    }
  }

  private async validateNotAlreadyBlocked(
    userId: string,
    blockedId: string,
    languageCode: string,
  ): Promise<void> {
    const isAlreadyBlocked = await BlockCache.hasBlocked(userId, blockedId);

    if (isAlreadyBlocked) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(BLOCKED_USER_ERROR_MESSAGES.ALREADY_BLOCKED, languageCode),
      );
    }
  }

  private async validateNotAlreadyUnblocked(
    userId: string,
    blockedId: string,
    languageCode: string,
  ): Promise<void> {
    const existing = await blockedUserRepository.findBlockedUserByUserId(userId, blockedId);

    if (!existing || existing.isActive === false) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          BLOCKED_USER_ERROR_MESSAGES.ALREADY_UNBLOCKED,
          languageCode,
        ),
      );
    }
  }
}

export const blockUserService = new BlockUserService();
