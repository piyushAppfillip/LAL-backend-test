import { Repository } from 'typeorm';
import { BlockedUser } from './model';
import { AppDataSource } from '@/config/data-source';
import { ENV } from '@/config/env.config';

class BlockedUserRepository {
  private repository: Repository<BlockedUser>;

  constructor() {
    this.repository = AppDataSource.getRepository(BlockedUser);
  }

  async save(blockerId: string, blockedId: string): Promise<BlockedUser> {
    const blocked = this.repository.create({
      blockerId: { id: blockerId },
      blockedId: { id: blockedId },
    });

    return this.repository.save(blocked);
  }

  async findBlockedUserByUserId(blockerId: string, blockedId: string): Promise<BlockedUser | null> {
    return this.repository.findOne({
      where: [{ blockerId: { id: blockerId }, blockedId: { id: blockedId } }],
      relations: ['blockerId', 'blockedId'],
      order: { blockedAt: 'DESC' },
    });
  }

  async findBlockerIdsByBlockedId(blockedId: string): Promise<string[]> {
    const results = await this.repository
      .createQueryBuilder('bu')
      .select('bu.blocker_id', 'blockerId')
      .where('bu.blocked_id = :blockedId', { blockedId })
      .andWhere('bu.is_active = :isActive', { isActive: true })
      .getRawMany();

    return results.map((r) => r.blockerId);
  }

  async findBlockedIdsByBlockerId(blockerId: string): Promise<string[]> {
    const results = await this.repository
      .createQueryBuilder('bu')
      .select('bu.blocked_id', 'blockedId')
      .where('bu.blocker_id = :blockerId', { blockerId })
      .getRawMany();

    return results.map((r) => r.blockedId);
  }

  async updateBlockStatus(blockerId: string, blockedId: string): Promise<void> {
    await AppDataSource.query(
      `
        UPDATE blocked_users
        SET unblocked_at = NOW(), is_active = false
        WHERE id = (
        SELECT id FROM blocked_users
        WHERE blocker_id = $1
        AND blocked_id = $2
        AND is_active = true
        ORDER BY blocked_at DESC
        LIMIT 1
      )
    `,
      [blockerId, blockedId],
    );
  }

  async isBlocked(blockerId: string, blockedId: string): Promise<boolean> {
    const count = await this.repository.count({
      where: {
        blockerId: { id: blockerId },
        blockedId: { id: blockedId },
      },
    });

    return count > 0;
  }

  async findBlockedUsersWithDetails(blockerId: string, filters: { page?: number }): Promise<any> {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const rows = await this.repository
      .createQueryBuilder('bu')
      .select('COUNT(*) OVER()', 'totalCount')
      .addSelect('u.id', 'id')
      .addSelect('u.full_name', 'fullName')
      .addSelect(`'${ENV.AWS.CLOUDFRONT.URL}' || '/' || up.s3_key`, 'profilePicture')
      .innerJoin('users', 'u', 'u.id = bu.blocked_id')
      .leftJoin('user_photos', 'up', 'up.user_id = u.id AND up.is_primary = true')
      .where('bu.blocker_id = :blockerId', { blockerId })
      .andWhere('bu.is_active = :isActive', { isActive: true })
      .limit(limit)
      .offset(offset)
      .getRawMany();

    const total = rows.length > 0 ? parseInt(rows[0].totalCount, 10) : 0;

    return {
      data: rows.map(({ totalCount, ...rest }: { totalCount: string; [key: string]: any }) => rest),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}

export const blockedUserRepository = new BlockedUserRepository();
