import { EntityManager } from 'typeorm';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { PAGE_SIZE, visibleUserSql } from '@/modules/friends/sql';

const MAX_MEMBERS_SHOWN = 8;

/* ***** For UPDATE / DELETE, TypeORM's postgres query() returns [rows, rowCount]. ***** */
const affectedRows = (result: any): number => {
  if (Array.isArray(result) && result.length === 2 && Array.isArray(result[0])) {
    return Number(result[1]) || 0;
  }
  return Array.isArray(result) ? result.length : 0;
};

class PlansRepository {
  /* --------------------------------------------------------------------------
   * PLAN ITEMS
   * -------------------------------------------------------------------------- */

  /* ***** One query for list and detail: plan + host + first members + my membership. ***** */
  private planItemSql(where: string, paging: string, orderBy: string): string {
    return `
      SELECT
        COUNT(*) OVER() AS "totalCount",
        p.id AS "id",
        p.title AS "title",
        p.todo AS "todo",
        p.kind AS "kind",
        p.starts_at AS "startsAt",
        p.spot AS "spot",
        p.city AS "city",
        p.country AS "country",
        p.lat AS "lat",
        p.lng AS "lng",
        p.size AS "size",
        p.text AS "text",
        p.status AS "status",
        p.host_id AS "hostId",
        p.created_at AS "createdAt",

        h.full_name AS "hostName",
        CASE WHEN hp.s3_key IS NOT NULL THEN $2 || '/' || hp.s3_key END AS "hostPhoto",

        (SELECT COUNT(*) FROM plan_members pm_c WHERE pm_c.plan_id = p.id)::int AS "going",

        (me.user_id IS NOT NULL) AS "joined",

        COALESCE(
          (
            SELECT json_agg(
              json_build_object('id', x.id, 'fullName', x.full_name, 'photo', x.photo)
              ORDER BY x.joined_at
            )
            FROM (
              SELECT
                mu.id,
                mu.full_name,
                pm_l.joined_at,
                CASE WHEN mp.s3_key IS NOT NULL THEN $2 || '/' || mp.s3_key END AS photo
              FROM plan_members pm_l
              JOIN users mu ON mu.id = pm_l.user_id
              LEFT JOIN user_photos mp ON mp.user_id = mu.id AND mp.is_primary = true
              WHERE pm_l.plan_id = p.id
              ORDER BY pm_l.joined_at ASC
              LIMIT ${MAX_MEMBERS_SHOWN}
            ) x
          ),
          '[]'::json
        ) AS "members",

        CASE
          WHEN me.user_id IS NULL THEN 0
          ELSE (
            SELECT COUNT(*)
            FROM plan_messages pmsg
            WHERE pmsg.plan_id = p.id
              AND pmsg.created_at > COALESCE(me.last_read_at, '-infinity'::timestamptz)
              AND (pmsg.sender_id IS NULL OR pmsg.sender_id <> $1)
          )::int
        END AS "unread"

      FROM plans p
      JOIN users h ON h.id = p.host_id
      LEFT JOIN user_photos hp ON hp.user_id = h.id AND hp.is_primary = true
      LEFT JOIN plan_members me ON me.plan_id = p.id AND me.user_id = $1
      WHERE ${visibleUserSql('h', '$1')}
        AND ${where}
      ${orderBy}
      ${paging}
    `;
  }

  async findPlansPage(userId: string, page: number): Promise<any[]> {
    const offset = (page - 1) * PAGE_SIZE;

    const sql = this.planItemSql(
      `
        p.status = 'active'
        AND p.starts_at > NOW() - INTERVAL '2 hours'
        AND NOT EXISTS (
          SELECT 1 FROM plan_hidden ph WHERE ph.plan_id = p.id AND ph.user_id = $1
        )
      `,
      'LIMIT $3 OFFSET $4',
      'ORDER BY (me.user_id IS NOT NULL) DESC, p.starts_at ASC, p.id ASC',
    );

    return AppDataSource.query(sql, [userId, ENV.AWS.CLOUDFRONT.URL, PAGE_SIZE, offset]);
  }

  async findPlanItem(userId: string, planId: string): Promise<any | null> {
    const sql = this.planItemSql('p.id = $3', 'LIMIT 1', '');
    const rows = await AppDataSource.query(sql, [userId, ENV.AWS.CLOUDFRONT.URL, planId]);
    return rows[0] ?? null;
  }

  /* --------------------------------------------------------------------------
   * PLANS
   * -------------------------------------------------------------------------- */

  async countPlansCreatedSince(hostId: string, days: number): Promise<number> {
    const rows = await AppDataSource.query(
      `
        SELECT COUNT(*)::int AS "count"
        FROM plans
        WHERE host_id = $1
          AND created_at > NOW() - make_interval(days => $2::int)
      `,
      [hostId, days],
    );

    return rows[0]?.count ?? 0;
  }

  /* ***** Host's location fields, copied onto the plan. ***** */
  async findHostLocation(userId: string): Promise<{
    fullName: string;
    city: string | null;
    country: string | null;
    lat: number | null;
    lng: number | null;
  } | null> {
    const rows = await AppDataSource.query(
      `
        SELECT
          u.full_name AS "fullName",
          u.city AS "city",
          u.country AS "country",
          u.latitude AS "lat",
          u.longitude AS "lng"
        FROM users u
        WHERE u.id = $1
        LIMIT 1
      `,
      [userId],
    );

    return rows[0] ?? null;
  }

  async insertPlan(
    data: {
      hostId: string;
      title: string;
      todo: string;
      kind: string | null;
      startsAt: Date;
      spot: string;
      city: string | null;
      country: string | null;
      lat: number | null;
      lng: number | null;
      size: number;
      text: string | null;
    },
    manager: EntityManager,
  ): Promise<string> {
    const rows = await manager.query(
      `
        INSERT INTO plans (host_id, title, todo, kind, starts_at, spot, city, country, lat, lng, size, text)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id
      `,
      [
        data.hostId,
        data.title,
        data.todo,
        data.kind,
        data.startsAt,
        data.spot,
        data.city,
        data.country,
        data.lat,
        data.lng,
        data.size,
        data.text,
      ],
    );

    return rows[0].id;
  }

  /* ***** Locks the plan row for the rest of the transaction (join: no overbooking). ***** */
  async findPlanForUpdate(
    planId: string,
    manager: EntityManager,
  ): Promise<{ id: string; hostId: string; title: string; size: number; status: string; startsAt: Date } | null> {
    const rows = await manager.query(
      `
        SELECT id, host_id AS "hostId", title, size, status, starts_at AS "startsAt"
        FROM plans
        WHERE id = $1
        FOR UPDATE
      `,
      [planId],
    );

    return rows[0] ?? null;
  }

  async findPlanById(
    planId: string,
  ): Promise<{ id: string; hostId: string; title: string; status: string } | null> {
    const rows = await AppDataSource.query(
      `SELECT id, host_id AS "hostId", title, status FROM plans WHERE id = $1 LIMIT 1`,
      [planId],
    );

    return rows[0] ?? null;
  }

  /* ***** active -> cancelled. Returns false if it was already cancelled. ***** */
  async cancelPlan(planId: string, hostId: string): Promise<boolean> {
    const rows = await AppDataSource.query(
      `
        UPDATE plans
        SET status = 'cancelled'
        WHERE id = $1 AND host_id = $2 AND status = 'active'
        RETURNING id
      `,
      [planId, hostId],
    );

    return affectedRows(rows) > 0;
  }

  /* --------------------------------------------------------------------------
   * MEMBERS
   * -------------------------------------------------------------------------- */

  async countMembers(planId: string, manager?: EntityManager): Promise<number> {
    const runner = manager ?? AppDataSource;
    const rows = await runner.query(
      `SELECT COUNT(*)::int AS "count" FROM plan_members WHERE plan_id = $1`,
      [planId],
    );

    return rows[0]?.count ?? 0;
  }

  async isMember(planId: string, userId: string, manager?: EntityManager): Promise<boolean> {
    const runner = manager ?? AppDataSource;
    const rows = await runner.query(
      `SELECT 1 FROM plan_members WHERE plan_id = $1 AND user_id = $2 LIMIT 1`,
      [planId, userId],
    );

    return rows.length > 0;
  }

  /* ***** last_read_at is set by the caller after any system line, so it is not unread. ***** */
  async insertMember(planId: string, userId: string, manager: EntityManager): Promise<void> {
    await manager.query(
      `
        INSERT INTO plan_members (plan_id, user_id, joined_at, last_read_at)
        VALUES ($1, $2, NOW(), NOW())
        ON CONFLICT (plan_id, user_id) DO NOTHING
      `,
      [planId, userId],
    );
  }

  async deleteMember(planId: string, userId: string, manager: EntityManager): Promise<boolean> {
    const rows = await manager.query(
      `DELETE FROM plan_members WHERE plan_id = $1 AND user_id = $2 RETURNING user_id`,
      [planId, userId],
    );

    return affectedRows(rows) > 0;
  }

  async findMemberIds(planId: string): Promise<string[]> {
    const rows = await AppDataSource.query(
      `SELECT user_id AS "userId" FROM plan_members WHERE plan_id = $1`,
      [planId],
    );

    return rows.map((r: any) => r.userId);
  }

  async updateLastReadAt(planId: string, userId: string, manager?: EntityManager): Promise<void> {
    const runner = manager ?? AppDataSource;
    await runner.query(
      `UPDATE plan_members SET last_read_at = NOW() WHERE plan_id = $1 AND user_id = $2`,
      [planId, userId],
    );
  }

  /* --------------------------------------------------------------------------
   * HIDDEN
   * -------------------------------------------------------------------------- */

  async hidePlan(planId: string, userId: string): Promise<void> {
    await AppDataSource.query(
      `
        INSERT INTO plan_hidden (plan_id, user_id, created_at)
        VALUES ($1, $2, NOW())
        ON CONFLICT (plan_id, user_id) DO NOTHING
      `,
      [planId, userId],
    );
  }

  /* --------------------------------------------------------------------------
   * MESSAGES
   * -------------------------------------------------------------------------- */

  async insertMessage(
    planId: string,
    senderId: string | null,
    text: string,
    manager?: EntityManager,
  ): Promise<{ id: string; text: string; createdAt: Date; senderId: string | null }> {
    const runner = manager ?? AppDataSource;
    const rows = await runner.query(
      `
        INSERT INTO plan_messages (plan_id, sender_id, text, created_at)
        VALUES ($1, $2, $3, NOW())
        RETURNING id, text, created_at AS "createdAt", sender_id AS "senderId"
      `,
      [planId, senderId, text],
    );

    return rows[0];
  }

  async findSmallUser(
    userId: string,
  ): Promise<{ id: string; fullName: string; photo: string | null } | null> {
    const rows = await AppDataSource.query(
      `
        SELECT
          u.id AS "id",
          u.full_name AS "fullName",
          CASE WHEN up.s3_key IS NOT NULL THEN $2 || '/' || up.s3_key END AS "photo"
        FROM users u
        LEFT JOIN user_photos up ON up.user_id = u.id AND up.is_primary = true
        WHERE u.id = $1
        LIMIT 1
      `,
      [userId, ENV.AWS.CLOUDFRONT.URL],
    );

    return rows[0] ?? null;
  }

  /* ***** Newest page first (page 1 = latest messages). ***** */
  async findMessagesPage(planId: string, page: number): Promise<any[]> {
    const offset = (page - 1) * PAGE_SIZE;

    return AppDataSource.query(
      `
        SELECT
          COUNT(*) OVER() AS "totalCount",
          m.id AS "id",
          m.text AS "text",
          m.created_at AS "createdAt",
          u.id AS "senderId",
          u.full_name AS "senderName",
          CASE WHEN up.s3_key IS NOT NULL THEN $2 || '/' || up.s3_key END AS "senderPhoto"
        FROM plan_messages m
        LEFT JOIN users u ON u.id = m.sender_id
        LEFT JOIN user_photos up ON up.user_id = u.id AND up.is_primary = true
        WHERE m.plan_id = $1
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT $3
        OFFSET $4
      `,
      [planId, ENV.AWS.CLOUDFRONT.URL, PAGE_SIZE, offset],
    );
  }
}

export const plansRepository = new PlansRepository();
