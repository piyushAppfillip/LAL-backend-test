import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';

/* ***** Admin views of the newer app features (modes, Make friends, Plans, Family, scans).
 * Family photos are never returned here, only counts. ***** */

/* ***** How a person signs in: Apple, Google, an emailed code (new app) or a password (old app). ***** */
export const SIGN_IN_SQL = `
  CASE
    WHEN u.apple_sub IS NOT NULL THEN 'apple'
    WHEN u.auth_type = 'social' THEN 'google'
    WHEN u.password_hash IS NULL THEN 'email_code'
    ELSE 'email_password'
  END`;

/* ***** The app keeps no single "mode": lookalike = verified face, dating = has dating
 * preferences, friends = has a Make friends profile. A person can be in several. ***** */
export const MODES_SQL = `
  ARRAY_REMOVE(ARRAY[
    CASE WHEN u.is_verified THEN 'lookalike' END,
    CASE WHEN EXISTS (SELECT 1 FROM dating_preferences dpm WHERE dpm.user_id = u.id) THEN 'dating' END,
    CASE WHEN EXISTS (SELECT 1 FROM friend_profiles fpm WHERE fpm.user_id = u.id) THEN 'friends' END
  ], NULL)`;

export const ADMIN_MODES = ['lookalike', 'dating', 'friends'] as const;
export type AdminMode = (typeof ADMIN_MODES)[number];

export const PLAN_STATUSES = ['upcoming', 'past', 'cancelled'] as const;
export type AdminPlanStatus = (typeof PLAN_STATUSES)[number];

const PAGE_SIZE = 10;

class AdminInsights {
  /* ***** Everything about one person for the user page. ***** */
  async findUserDetail(userId: string): Promise<any | null> {
    const rows = await AppDataSource.query(
      `
      SELECT
        u.id AS "userId",
        u.full_name AS "name",
        u.email AS "email",
        u.country AS "country",
        u.state AS "state",
        u.city AS "city",
        u.latitude AS "latitude",
        u.longitude AS "longitude",
        u.created_at AS "createdAt",
        u.is_verified AS "isVerified",
        u.is_suspended AS "isSuspended",
        u.preferred_lang AS "language",
        ${SIGN_IN_SQL} AS "signIn",
        ${MODES_SQL} AS "modes",

        up.bio AS "bio",
        up.date_of_birth AS "dateOfBirth",
        DATE_PART('year', AGE(up.date_of_birth)) AS "age",
        up.gender AS "gender",
        up.occupation AS "occupation",
        up.height AS "height",
        up.unit AS "unit",
        up.body_type AS "bodyType",
        up.relationship_status AS "relationshipStatus",
        up.children_preference AS "childrenPreference",

        COALESCE((
          SELECT json_agg(json_build_object('id', p.id, 'image', $2 || '/' || p.s3_key, 'isPrimary', p.is_primary)
                          ORDER BY p.is_primary DESC)
          FROM user_photos p
          WHERE p.user_id = u.id AND p.is_verified = false
        ), '[]') AS "photos",
        COALESCE((SELECT json_agg(i.name ORDER BY i.name) FROM user_interests ui JOIN interests i ON i.id = ui.interest_id WHERE ui.user_id = u.id), '[]') AS "interests",
        COALESCE((SELECT json_agg(l.name ORDER BY l.name) FROM user_languages ul JOIN languages l ON l.id = ul.language_id WHERE ul.user_id = u.id), '[]') AS "languages",

        (SELECT json_build_object('minAge', d.min_age, 'maxAge', d.max_age, 'interestedIn', d.interested_in, 'lookingFor', d.looking_for)
         FROM dating_preferences d WHERE d.user_id = u.id LIMIT 1) AS "dating",
        (SELECT json_build_object('todo', f.todo, 'isHidden', f.is_hidden)
         FROM friend_profiles f WHERE f.user_id = u.id) AS "friends",
        (SELECT json_build_object('status', s.status, 'productId', s.product_id, 'platform', s.platform, 'isTrial', s.is_trial,
                                  'periodEnd', s.current_period_end, 'environment', s.environment)
         FROM subscriptions s WHERE s.user_id = u.id
         ORDER BY s.current_period_end DESC NULLS LAST LIMIT 1) AS "subscription",

        json_build_object(
          'likesGiven',      (SELECT COUNT(*) FROM reactions r WHERE r.reaction_giver_id = u.id AND r.reaction_type = 'like'),
          'likesReceived',   (SELECT COUNT(*) FROM reactions r WHERE r.reaction_receiver_id = u.id AND r.reaction_type = 'like'),
          'matches',         (SELECT COUNT(*) FROM matches m WHERE u.id IN (m.user1_id, m.user2_id)),
          'friends',         (SELECT COUNT(*) FROM friend_requests fr WHERE fr.status = 'accepted' AND u.id IN (fr.sender_id, fr.receiver_id)),
          'hellosSent',      (SELECT COUNT(*) FROM friend_requests fr WHERE fr.sender_id = u.id),
          'plansHosted',     (SELECT COUNT(*) FROM plans pl WHERE pl.host_id = u.id),
          'plansJoined',     (SELECT COUNT(*) FROM plan_members pm JOIN plans pl ON pl.id = pm.plan_id WHERE pm.user_id = u.id AND pl.host_id <> u.id),
          'chats',           (SELECT COUNT(*) FROM conversations c WHERE u.id IN (c.user_1_id, c.user_2_id)),
          'messagesSent',    (SELECT COUNT(*) FROM messages ms WHERE ms.sender_id = u.id),
          'familyMembers',   (SELECT COUNT(*) FROM family_members fm WHERE fm.owner_id = u.id),
          'familyCompares',  (SELECT COUNT(*) FROM family_pairs fp WHERE fp.owner_id = u.id),
          'lookalikeScans',  (SELECT COUNT(*) FROM face_scans fs WHERE fs.user_id = u.id),
          'reportsAgainst',  (SELECT COUNT(*) FROM reports rp WHERE rp.reported_id = u.id),
          'reportsMade',     (SELECT COUNT(*) FROM reports rp WHERE rp.reporter_id = u.id)
        ) AS "counts",

        COALESCE((
          SELECT json_agg(json_build_object('id', rp.id, 'reason', rp.reason, 'description', rp.description,
                                            'reportedAt', rp.reported_at, 'reporter', ru.full_name)
                          ORDER BY rp.reported_at DESC)
          FROM reports rp LEFT JOIN users ru ON ru.id = rp.reporter_id
          WHERE rp.reported_id = u.id
        ), '[]') AS "reports"
      FROM users u
      LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE u.id = $1 AND u.role_id = 2
      `,
      [userId, ENV.AWS.CLOUDFRONT.URL],
    );
    const r = rows[0];
    if (!r) return null;
    return { ...r, age: r.age == null ? null : Number(r.age), counts: numbers(r.counts) };
  }

  /* ***** Totals for the newer features, for the dashboard. ***** */
  async findFeatureStats(): Promise<Record<string, number>> {
    const rows = await AppDataSource.query(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE role_id = 2 AND created_at >= NOW() - INTERVAL '7 days') AS "newUsersThisWeek",
        (SELECT COUNT(*) FROM users u WHERE u.role_id = 2 AND EXISTS (SELECT 1 FROM dating_preferences d WHERE d.user_id = u.id)) AS "datingUsers",
        (SELECT COUNT(*) FROM users u WHERE u.role_id = 2 AND EXISTS (SELECT 1 FROM friend_profiles f WHERE f.user_id = u.id)) AS "friendsUsers",
        (SELECT COUNT(*) FROM reactions WHERE reaction_type = 'like') AS "likes",
        (SELECT COUNT(*) FROM friend_requests) AS "hellos",
        (SELECT COUNT(*) FROM friend_requests WHERE status = 'accepted') AS "friendships",
        (SELECT COUNT(*) FROM plans) AS "plans",
        (SELECT COUNT(*) FROM plans WHERE status = 'active' AND starts_at >= NOW()) AS "upcomingPlans",
        (SELECT COUNT(*) FROM plan_members pm JOIN plans p ON p.id = pm.plan_id WHERE pm.user_id <> p.host_id) AS "planJoins",
        (SELECT COUNT(*) FROM family_members) AS "familyMembers",
        (SELECT COUNT(*) FROM family_pairs) AS "familyCompares",
        (SELECT COUNT(*) FROM face_scans) AS "lookalikeScans",
        (SELECT COUNT(*) FROM conversations) AS "chats",
        (SELECT COUNT(*) FROM messages) AS "messages",
        (SELECT COUNT(*) FROM reports) AS "reports"
    `);
    return numbers(rows[0] ?? {});
  }

  /* ***** One page of plans, newest first. status: upcoming | past | cancelled. ***** */
  async findPlans(filters: { page: number; search?: string; status?: AdminPlanStatus }) {
    const offset = (filters.page - 1) * PAGE_SIZE;
    const rows = await AppDataSource.query(
      `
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
        p.size AS "size",
        p.text AS "text",
        p.created_at AS "createdAt",
        CASE WHEN p.status = 'cancelled' THEN 'cancelled' WHEN p.starts_at < NOW() THEN 'past' ELSE 'upcoming' END AS "status",
        json_build_object('id', h.id, 'name', h.full_name, 'email', h.email,
          'image', (SELECT $4 || '/' || ph.s3_key FROM user_photos ph WHERE ph.user_id = h.id AND ph.is_primary = true LIMIT 1)) AS "host",
        (SELECT COUNT(*) FROM plan_members pm WHERE pm.plan_id = p.id)::int AS "members",
        (SELECT COUNT(*) FROM plan_messages m WHERE m.plan_id = p.id)::int AS "messages"
      FROM plans p
      LEFT JOIN users h ON h.id = p.host_id
      WHERE ($1::text IS NULL OR p.title ILIKE '%' || $1 || '%' OR p.spot ILIKE '%' || $1 || '%'
             OR p.city ILIKE '%' || $1 || '%' OR h.full_name ILIKE '%' || $1 || '%' OR h.email ILIKE '%' || $1 || '%')
        AND (
          $2::text IS NULL
          OR ($2 = 'cancelled' AND p.status = 'cancelled')
          OR ($2 = 'past' AND p.status <> 'cancelled' AND p.starts_at < NOW())
          OR ($2 = 'upcoming' AND p.status <> 'cancelled' AND p.starts_at >= NOW())
        )
      ORDER BY p.created_at DESC, p.id
      LIMIT ${PAGE_SIZE} OFFSET $3
      `,
      [filters.search ?? null, filters.status ?? null, offset, ENV.AWS.CLOUDFRONT.URL],
    );
    const total = rows.length ? Number(rows[0].totalCount) : 0;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    return {
      data: rows.map(({ totalCount, ...rest }: any) => rest),
      pagination: {
        page: filters.page,
        pageSize: PAGE_SIZE,
        total,
        totalPages,
        hasNextPage: filters.page < totalPages,
        hasPrevPage: filters.page > 1,
      },
    };
  }
}

/* ***** Postgres COUNT(*) comes back as text: turn every value into a number. ***** */
function numbers(o: Record<string, any>): Record<string, number> {
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v ?? 0)]));
}

export const adminInsights = new AdminInsights();
