import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';

/* ***** Admin views of friend invites, blocks and push notifications. ***** */

const PAGE_SIZE = 10;

const person = (alias: string, photoParam: string) => `
  json_build_object('id', ${alias}.id, 'name', ${alias}.full_name, 'email', ${alias}.email,
    'image', (SELECT ${photoParam} || '/' || ph.s3_key FROM user_photos ph WHERE ph.user_id = ${alias}.id AND ph.is_primary = true LIMIT 1))`;

function page(rows: any[], p: number) {
  const total = rows.length ? Number(rows[0].totalCount) : 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  return {
    data: rows.map(({ totalCount, ...r }: any) => r),
    pagination: { page: p, pageSize: PAGE_SIZE, total, totalPages, hasNextPage: p < totalPages, hasPrevPage: p > 1 },
  };
}

const ints = (o: Record<string, any> = {}) =>
  Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v ?? 0)])) as Record<string, number>;

class AdminCommunity {
  /* ***** Friend invites: totals, the people who bring in the most friends, and every use of a code. ***** */
  async findInvites(filters: { page: number; search?: string }) {
    const [totals] = await AppDataSource.query(`
      SELECT
        (SELECT COUNT(*) FROM friend_invites) AS "codes",
        (SELECT COUNT(*) FROM friend_invite_uses) AS "joined",
        (SELECT COUNT(*) FROM friend_invite_uses WHERE created_at >= NOW() - INTERVAL '30 days') AS "joined30d",
        (SELECT COUNT(*) FROM friend_invite_uses WHERE created_at >= NOW() - INTERVAL '7 days') AS "joined7d",
        (SELECT COUNT(DISTINCT inviter_id) FROM friend_invite_uses) AS "inviters"
    `);
    const top = await AppDataSource.query(
      `
      SELECT ${person('u', '$1')} AS "user", COUNT(*)::int AS "joined", MAX(x.created_at) AS "lastAt", fi.code AS "code"
      FROM friend_invite_uses x
      JOIN users u ON u.id = x.inviter_id
      LEFT JOIN friend_invites fi ON fi.user_id = x.inviter_id
      GROUP BY u.id, fi.code
      ORDER BY COUNT(*) DESC, MAX(x.created_at) DESC
      LIMIT 10
      `,
      [ENV.AWS.CLOUDFRONT.URL],
    );
    const rows = await AppDataSource.query(
      `
      SELECT COUNT(*) OVER() AS "totalCount", x.id, x.created_at AS "createdAt", fi.code AS "code",
        ${person('a', '$3')} AS "inviter", ${person('b', '$3')} AS "invitee"
      FROM friend_invite_uses x
      JOIN users a ON a.id = x.inviter_id
      JOIN users b ON b.id = x.invitee_id
      LEFT JOIN friend_invites fi ON fi.user_id = x.inviter_id
      WHERE ($1::text IS NULL OR a.full_name ILIKE '%' || $1 || '%' OR a.email ILIKE '%' || $1 || '%'
             OR b.full_name ILIKE '%' || $1 || '%' OR b.email ILIKE '%' || $1 || '%' OR fi.code ILIKE '%' || $1 || '%')
      ORDER BY x.created_at DESC, x.id
      LIMIT ${PAGE_SIZE} OFFSET $2
      `,
      [filters.search ?? null, (filters.page - 1) * PAGE_SIZE, ENV.AWS.CLOUDFRONT.URL],
    );
    return { totals: ints(totals), top, ...page(rows, filters.page) };
  }

  /* ***** Blocks: totals, the most-blocked people (a warning sign even without reports), and every block. ***** */
  async findBlocks(filters: { page: number; search?: string; active?: boolean }) {
    const [totals] = await AppDataSource.query(`
      SELECT
        COUNT(*) FILTER (WHERE is_active) AS "active",
        COUNT(*) FILTER (WHERE blocked_at >= NOW() - INTERVAL '30 days') AS "last30d",
        COUNT(*) FILTER (WHERE NOT is_active) AS "undone",
        (SELECT COUNT(*) FROM (SELECT blocked_id FROM blocked_users WHERE is_active GROUP BY blocked_id HAVING COUNT(*) >= 3) t) AS "blockedBy3"
      FROM blocked_users
    `);
    const top = await AppDataSource.query(
      `
      SELECT ${person('u', '$1')} AS "user", u.is_suspended AS "isSuspended",
        COUNT(*)::int AS "blockedBy", MAX(b.blocked_at) AS "lastAt",
        (SELECT COUNT(*) FROM reports r WHERE r.reported_id = u.id)::int AS "reports"
      FROM blocked_users b
      JOIN users u ON u.id = b.blocked_id
      WHERE b.is_active
      GROUP BY u.id
      ORDER BY COUNT(*) DESC, MAX(b.blocked_at) DESC
      LIMIT 10
      `,
      [ENV.AWS.CLOUDFRONT.URL],
    );
    const rows = await AppDataSource.query(
      `
      SELECT COUNT(*) OVER() AS "totalCount", b.id, b.blocked_at AS "blockedAt", b.unblocked_at AS "unblockedAt",
        b.is_active AS "isActive",
        ${person('a', '$4')} AS "blocker", ${person('c', '$4')} AS "blocked",
        c.is_suspended AS "blockedIsSuspended",
        (SELECT COUNT(*) FROM blocked_users o WHERE o.blocked_id = c.id AND o.is_active)::int AS "blockedTotal",
        (SELECT COUNT(*) FROM reports r WHERE r.reported_id = c.id)::int AS "reports"
      FROM blocked_users b
      JOIN users a ON a.id = b.blocker_id
      JOIN users c ON c.id = b.blocked_id
      WHERE ($1::text IS NULL OR a.full_name ILIKE '%' || $1 || '%' OR a.email ILIKE '%' || $1 || '%'
             OR c.full_name ILIKE '%' || $1 || '%' OR c.email ILIKE '%' || $1 || '%')
        AND ($2::boolean IS NULL OR b.is_active = $2)
      ORDER BY b.blocked_at DESC, b.id
      LIMIT ${PAGE_SIZE} OFFSET $3
      `,
      [filters.search ?? null, filters.active ?? null, (filters.page - 1) * PAGE_SIZE, ENV.AWS.CLOUDFRONT.URL],
    );
    return { totals: ints(totals), top, ...page(rows, filters.page) };
  }

  /* ***** Push notifications: who can get them, who turned them off, and whether they arrive. ***** */
  async findPushes() {
    const [reach] = await AppDataSource.query(`
      SELECT
        COUNT(*) AS "people",
        COUNT(*) FILTER (WHERE EXISTS (SELECT 1 FROM notification_tokens t WHERE t.user_id = u.id)) AS "withPhone",
        COUNT(*) FILTER (WHERE NOT u.is_like_notification_enabled) AS "likesOff",
        COUNT(*) FILTER (WHERE NOT u.is_match_notification_enabled) AS "matchesOff",
        COUNT(*) FILTER (WHERE NOT u.is_message_notification_enabled) AS "messagesOff",
        COUNT(*) FILTER (WHERE NOT u.is_profile_view_notification_enabled) AS "profileViewsOff",
        COUNT(*) FILTER (WHERE NOT u.is_subscription_notification_enabled) AS "subscriptionOff",
        COUNT(*) FILTER (WHERE NOT u.is_like_notification_enabled AND NOT u.is_match_notification_enabled
                           AND NOT u.is_message_notification_enabled AND NOT u.is_profile_view_notification_enabled) AS "allOff"
      FROM users u WHERE u.role_id = 2
    `);
    const [week] = await AppDataSource.query(`
      SELECT
        COUNT(*) AS "pushes",
        COUNT(*) FILTER (WHERE delivered > 0) AS "reached",
        COUNT(*) FILTER (WHERE devices > 0 AND delivered = 0) AS "failed",
        COUNT(*) FILTER (WHERE devices = 0) AS "noPhone",
        COALESCE(SUM(delivered), 0) AS "phonesReached",
        COALESCE(SUM(failed), 0) AS "phonesFailed"
      FROM push_logs WHERE created_at >= NOW() - INTERVAL '7 days'
    `);
    const byType = await AppDataSource.query(`
      SELECT type, COUNT(*)::int AS "pushes",
        COUNT(*) FILTER (WHERE delivered > 0)::int AS "reached",
        COUNT(*) FILTER (WHERE devices > 0 AND delivered = 0)::int AS "failed",
        COUNT(*) FILTER (WHERE devices = 0)::int AS "noPhone"
      FROM push_logs WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY type ORDER BY COUNT(*) DESC
    `);
    const daily = await AppDataSource.query(`
      WITH d AS (SELECT generate_series(date_trunc('day', NOW()) - INTERVAL '13 day', date_trunc('day', NOW()), INTERVAL '1 day') AS day)
      SELECT to_char(d.day, 'DD Mon') AS "label",
        COUNT(p.id) FILTER (WHERE p.delivered > 0)::int AS "reached",
        COUNT(p.id) FILTER (WHERE p.devices > 0 AND p.delivered = 0)::int AS "failed",
        COUNT(p.id) FILTER (WHERE p.devices = 0)::int AS "noPhone"
      FROM d LEFT JOIN push_logs p ON date_trunc('day', p.created_at) = d.day
      GROUP BY d.day ORDER BY d.day
    `);
    const recent = await AppDataSource.query(
      `
      SELECT p.id, p.type, p.devices, p.delivered, p.failed, p.errors, p.created_at AS "createdAt", ${person('u', '$1')} AS "user"
      FROM push_logs p JOIN users u ON u.id = p.user_id
      WHERE p.devices > 0 AND p.failed > 0
      ORDER BY p.created_at DESC LIMIT 15
      `,
      [ENV.AWS.CLOUDFRONT.URL],
    );
    const [since] = await AppDataSource.query(`SELECT MIN(created_at) AS "since" FROM push_logs`);
    return { reach: ints(reach), week: ints(week), byType, daily, recentFailures: recent, loggingSince: since?.since ?? null };
  }

  /* ***** Extra lines for one person's admin page. ***** */
  async findUserExtras(userId: string) {
    const [r] = await AppDataSource.query(
      `
      SELECT
        (SELECT COUNT(*) FROM blocked_users b WHERE b.blocked_id = $1 AND b.is_active)::int AS "blockedBy",
        (SELECT COUNT(*) FROM blocked_users b WHERE b.blocker_id = $1 AND b.is_active)::int AS "blocksMade",
        (SELECT COUNT(*) FROM friend_invite_uses x WHERE x.inviter_id = $1)::int AS "invited",
        (SELECT code FROM friend_invites WHERE user_id = $1) AS "inviteCode",
        (SELECT json_build_object('id', a.id, 'name', a.full_name) FROM friend_invite_uses x JOIN users a ON a.id = x.inviter_id
          WHERE x.invitee_id = $1 ORDER BY x.created_at LIMIT 1) AS "invitedBy",
        (SELECT COUNT(*) FROM notification_tokens t WHERE t.user_id = $1)::int AS "phones",
        (SELECT json_build_object('likes', u.is_like_notification_enabled, 'matches', u.is_match_notification_enabled,
           'messages', u.is_message_notification_enabled, 'profileViews', u.is_profile_view_notification_enabled,
           'subscription', u.is_subscription_notification_enabled) FROM users u WHERE u.id = $1) AS "notifications",
        (SELECT MAX(created_at) FROM push_logs p WHERE p.user_id = $1 AND p.delivered > 0) AS "lastPushAt",
        (SELECT COUNT(*) FROM support_messages s WHERE s.user_id = $1)::int AS "supportMessages"
      `,
      [userId],
    );
    return r ?? {};
  }
}

export const adminCommunity = new AdminCommunity();
