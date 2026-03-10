import { Match } from './model';
import { Repository, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';
import { ENV } from '@/config/env.config';

class MatchRepository {
  private repository: Repository<Match>;

  constructor() {
    this.repository = AppDataSource.getRepository(Match);
  }

  async saveMatch(matchData: Partial<Match>, manager: EntityManager): Promise<Match> {
    const result = await manager
      .getRepository(Match)
      .createQueryBuilder()
      .insert()
      .into(Match)
      .values(matchData)
      .orIgnore()
      .returning('*')
      .execute();

    return result.raw[0] as Match;
  }

  async deleteMatchByUserId(
    data: { user1Id: string; user2Id: string },
    manager: EntityManager,
  ): Promise<Match | null> {
    const { user1Id, user2Id } = data;

    const result = await manager
      .createQueryBuilder()
      .delete()
      .from(Match)
      .where(
        '(user1_id = :user1 AND user2_id = :user2) OR (user1_id = :user2 AND user2_id = :user1)',
        { user1: user1Id, user2: user2Id },
      )
      .returning('*')
      .execute();

    return (result.raw[0] as Match) || null;
  }

  async findMatchByUserIds(user1Id: string, user2Id: string): Promise<Match | null> {
    return this.repository
      .createQueryBuilder('match')
      .where(
        '(match.user1_id = :user1 AND match.user2_id = :user2) OR (match.user1_id = :user2 AND match.user2_id = :user1)',
        { user1: user1Id, user2: user2Id },
      )
      .getOne();
  }

  async findMatchesByUserId(userId: string): Promise<Match[]> {
    return this.repository
      .createQueryBuilder('match')
      .where('match.user1_id = :userId OR match.user2_id = :userId', { userId })
      .orderBy('match.matched_at', 'DESC')
      .getMany();
  }

  /* ***** Find all mutual matches with match score ***** */
  async findMyMatches(userId: string) {
    const query = `
    SELECT
      /* ---------- MATCH ---------- */
      m.id AS "matchId",
      m.matched_at AS "matchedAt",

      /* ---------- REACTION ---------- */
      r.match_score AS "matchScore",

      /* ---------- OTHER USER ---------- */
      u.id AS "userId",
      u.full_name AS "fullName",
      up.bio AS "bio",
      up.occupation AS "occupation",
      DATE_PART('year', AGE(up.date_of_birth)) AS "age",

      /* ---------- INTERESTS ---------- */
      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object(
            'id', i.id,
            'name', i.name
          )
        ) FILTER (WHERE i.id IS NOT NULL),
        '[]'
      ) AS "interests",

      /* ---------- PROFILE PHOTO ---------- */
      MAX(
        CASE 
          WHEN uph.is_primary = true 
          THEN $2 || '/' || uph.s3_key 
        END
      ) AS "profilePic"

    FROM matches m
    INNER JOIN reactions r ON (
      (m.user1_id = $1 AND m.user2_id = r.reaction_receiver_id AND r.reaction_giver_id = $1)
      OR
      (m.user2_id = $1 AND m.user1_id = r.reaction_receiver_id AND r.reaction_giver_id = $1)
    )
    INNER JOIN users u ON u.id = CASE 
      WHEN m.user1_id = $1 THEN m.user2_id 
      ELSE m.user1_id 
    END
    LEFT JOIN user_profiles up ON up.user_id = u.id
    LEFT JOIN user_interests ui ON ui.user_id = u.id
    LEFT JOIN interests i ON i.id = ui.interest_id
    LEFT JOIN user_photos uph ON uph.user_id = u.id
    WHERE (m.user1_id = $1 OR m.user2_id = $1)
      AND r.reaction_type = 'like'
    GROUP BY m.id, r.id, u.id, up.id
    ORDER BY m.matched_at DESC
  `;

    return AppDataSource.query(query, [
      userId, // $1 -> current user
      ENV.AWS.CLOUDFRONT.URL, // $2 -> CDN
    ]);
  }
}

export const matchRepository = new MatchRepository();
