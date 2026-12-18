import { Repository } from 'typeorm';
import { FaceScan } from './model';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';

class LookalikeRepository {
  private repository: Repository<FaceScan>;

  constructor() {
    this.repository = AppDataSource.getRepository(FaceScan);
  }

  async save(data: Partial<FaceScan>): Promise<FaceScan> {
    return this.repository.save(this.repository.create(data));
  }

  async findById(userId: string, scanId: string): Promise<FaceScan | null> {
    return this.repository.findOne({ where: { id: scanId, userId } });
  }

  /* ***** My scans, newest first, with a small best user (hidden when that user is blocked /
   * removed either way, suspended or not a USER). ***** */
  async findScansWithBestUser(userId: string, page: number, limit: number): Promise<any[]> {
    const offset = (page - 1) * limit;

    return AppDataSource.query(
      `
      SELECT
        COUNT(*) OVER() AS "totalCount",
        fs.id AS "id",
        fs.kind AS "kind",
        fs.match_count AS "matchCount",
        fs.best_score AS "bestScore",
        fs.created_at AS "createdAt",
        bu_user.id AS "bestUserId",
        bu_user.full_name AS "bestUserFullName",
        CASE WHEN photo.s3_key IS NULL THEN NULL ELSE $2 || '/' || photo.s3_key END AS "bestUserPhoto"
      FROM face_scans fs
      LEFT JOIN users bu_user ON bu_user.id = fs.best_user_id
        AND bu_user.role_id = 2
        AND bu_user.is_suspended = false
        AND NOT EXISTS (
          SELECT 1 FROM blocked_users b
          WHERE b.is_active = true
            AND (
              (b.blocker_id = $1 AND b.blocked_id = bu_user.id)
              OR (b.blocker_id = bu_user.id AND b.blocked_id = $1)
            )
        )
        AND NOT EXISTS (
          SELECT 1 FROM removed_users r
          WHERE (r.remover_id = $1 AND r.removed_id = bu_user.id)
             OR (r.remover_id = bu_user.id AND r.removed_id = $1)
        )
      LEFT JOIN LATERAL (
        SELECT up.s3_key FROM user_photos up
        WHERE up.user_id = bu_user.id AND up.is_primary = true
        LIMIT 1
      ) photo ON true
      WHERE fs.user_id = $1
      ORDER BY fs.created_at DESC
      LIMIT $3
      OFFSET $4
      `,
      [userId, ENV.AWS.CLOUDFRONT.URL, limit, offset],
    );
  }

  async delete(userId: string, scanId: string): Promise<number> {
    const result = await this.repository.delete({ id: scanId, userId });
    return result.affected ?? 0;
  }

  async deleteAll(userId: string): Promise<void> {
    await this.repository.delete({ userId });
  }
}

export const lookalikeRepository = new LookalikeRepository();
