import { User } from './model';
import { Category, MembershipStatus } from './enums';
import { AdminMode, MODES_SQL, SIGN_IN_SQL } from '@/modules/admin/insights';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { Repository, EntityManager, UpdateResult } from 'typeorm';
import { PreferredLanguage } from '@/constants';
import { BadRequestException } from '@/exceptions';
import { MessageUtil } from '@/utils';
import { USER_ERROR_MESSAGES } from './message';
import { SimilarFacesFilters } from './dto';

/* ***** Great-circle distance in km between `me` and `u` (haversine), for SQL with both aliases. ***** */
const HAVERSINE_KM_SQL = `
  6371 * 2 * ASIN(LEAST(1, SQRT(
    POWER(SIN(RADIANS(u.latitude - me.latitude) / 2), 2)
    + COS(RADIANS(me.latitude)) * COS(RADIANS(u.latitude))
    * POWER(SIN(RADIANS(u.longitude - me.longitude) / 2), 2)
  )))
`;

class UserRepository {
  private repository: Repository<User>;

  constructor() {
    this.repository = AppDataSource.getRepository(User);
  }

  async findUsers(filters: {
    page?: number;
    isVerified?: boolean;
    isSuspended?: boolean;
    search?: string;
    membershipStatus?: MembershipStatus;
    minAge?: number;
    maxAge?: number;
    gender?: 'male' | 'female';
    startDate?: string;
    endDate?: string;
    mode?: AdminMode;
  }): Promise<any> {
    const { page, isVerified, isSuspended, search } = filters;

    const limit = 10;
    const offset = (Number(page) - 1) * limit;

    const params: any[] = [
      ENV.AWS.CLOUDFRONT.URL, // $1
      isVerified ?? null, // $2
      isSuspended ?? null, // $3
      search ?? null, // $4
      limit, // $5
      offset, // $6
      filters.membershipStatus ?? null, // $7
      filters.minAge ?? null, // $8
      filters.maxAge ?? null, // $9
      filters.gender ?? null, // $10
      filters.startDate ?? null, // $11
      filters.endDate ?? null, // $12
      filters.mode ?? null, // $13
    ];

    const query = `
    SELECT
      COUNT(*) OVER() AS "total_count",

      u.id             AS "userId",
      u.full_name      AS "fullName",
      u.email          AS "email",
      up.gender        AS "gender",
      up.occupation    AS "occupation",
      DATE_PART('year', AGE(up.date_of_birth)) AS "age",
      $1 || '/' || dp.s3_key AS "profilePicture",
      u.created_at     AS "createdAt",
      u.is_verified    AS "isVerified",
      u.is_suspended   AS "isSuspended",
      ms.status        AS "membershipStatus",
      u.city           AS "city",
      u.country        AS "country",
      ${SIGN_IN_SQL}  AS "signIn",
      ${MODES_SQL}    AS "modes",

      jsonb_build_object(
        'id',           r.id,
        'reason',       r.reason,
        'description',  r.description,
        'reportedAt',   r.reported_at,
        'reporter', jsonb_build_object(
          'id',       reporter.id,
          'fullName', reporter.full_name,
          'image',    $1 || '/' || rp.s3_key
        ),
        'reported', jsonb_build_object(
          'id',       u.id,
          'fullName', u.full_name,
          'image',    $1 || '/' || dp.s3_key
        )
      ) AS "report"

    FROM users u
    LEFT JOIN user_profiles up ON up.user_id = u.id
    -- latest report only, and one main photo each, so a user is never listed twice
    LEFT JOIN LATERAL (
      SELECT * FROM reports r1 WHERE r1.reported_id = u.id ORDER BY r1.reported_at DESC NULLS LAST LIMIT 1
    ) r ON true
    LEFT JOIN users reporter ON reporter.id = r.reporter_id
    LEFT JOIN LATERAL (
      SELECT p.s3_key FROM user_photos p WHERE p.user_id = reporter.id AND p.is_primary = true LIMIT 1
    ) rp ON true
    LEFT JOIN LATERAL (
      SELECT p.s3_key FROM user_photos p WHERE p.user_id = u.id AND p.is_primary = true LIMIT 1
    ) dp ON true
    -- membership from the latest subscription (the names the admin panel's filter uses)
    LEFT JOIN LATERAL (
      SELECT CASE
        WHEN s.id IS NULL OR s.status = 'pending' THEN 'never_subscribed'
        WHEN s.is_trial AND s.status = 'active' AND COALESCE(s.trial_ends_at, s.current_period_end, NOW()) > NOW() THEN 'free_trial'
        WHEN s.is_trial THEN 'trial_expired'
        WHEN s.status IN ('active', 'cancelled') AND s.current_period_end > NOW() THEN 'subscribed'
        ELSE 'subscription_expired'
      END AS status
      FROM (SELECT 1) one
      LEFT JOIN LATERAL (
        SELECT * FROM subscriptions s1 WHERE s1.user_id = u.id
        ORDER BY s1.current_period_end DESC NULLS LAST, s1.current_period_start DESC NULLS LAST LIMIT 1
      ) s ON true
    ) ms ON true

    WHERE u.role_id = 2
      AND ($2::boolean IS NULL OR u.is_verified = $2)
      AND ($3::boolean IS NULL OR u.is_suspended = $3)
      AND ($4::text IS NULL OR u.full_name ILIKE '%' || $4 || '%' OR u.email ILIKE '%' || $4 || '%' OR r.reason ILIKE '%' || $4 || '%')
      AND ($7::text IS NULL OR ms.status = $7::text)
      AND ($8::int IS NULL OR DATE_PART('year', AGE(up.date_of_birth)) >= $8::int)
      AND ($9::int IS NULL OR DATE_PART('year', AGE(up.date_of_birth)) <= $9::int)
      AND ($10::text IS NULL OR up.gender::text = $10::text)
      AND ($11::date IS NULL OR u.created_at >= $11::date)
      AND ($12::date IS NULL OR u.created_at < $12::date + 1)
      AND ($13::text IS NULL OR $13::text = ANY(${MODES_SQL}))

    ORDER BY u.created_at DESC, u.id
    LIMIT $5
    OFFSET $6
  `;

    const rows = await AppDataSource.query(query, params);

    const total = rows.length > 0 ? parseInt(rows[0].total_count, 10) : 0;

    return {
      data: rows.map(
        ({ total_count, ...rest }: { total_count: string; [key: string]: any }) => rest,
      ),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findDashboardStats(filter: 'monthly' | 'annually'): Promise<any> {
    const query = `
    WITH base_users AS (
      SELECT
        u.id,
        u.country,
        u.created_at,
        up.occupation,
        up.gender,
        up.date_of_birth,
        DATE_PART('year', AGE(up.date_of_birth)) AS age,
        u.is_verified,
        u.is_suspended
      FROM users u
      INNER JOIN user_profiles up ON up.user_id = u.id
      WHERE u.role_id = 2
        AND u.is_suspended = false
    ),
    -- 1. POPULAR COUNTRIES
    country_counts AS (
      SELECT
        country AS "country",
        COUNT(*) AS "userCount"
      FROM base_users
      WHERE country IS NOT NULL
      GROUP BY country
      ORDER BY "userCount" DESC
      LIMIT 4
    ),
    total_country_users AS (
      SELECT COUNT(*) AS total FROM base_users WHERE country IS NOT NULL
    ),
    popular_countries AS (
      SELECT
        cc.country,
        cc."userCount",
        ROUND(cc."userCount" * 100.0 / tcu.total, 2) AS "percentage"
      FROM country_counts cc, total_country_users tcu
      UNION ALL
      SELECT
        'Others' AS country,
        (tcu.total - SUM(cc."userCount")) AS "userCount",
        ROUND((tcu.total - SUM(cc."userCount")) * 100.0 / tcu.total, 2) AS "percentage"
      FROM country_counts cc, total_country_users tcu
      GROUP BY tcu.total
    ),
    -- 2. OCCUPATION USAGE
    top_occupations AS (
      SELECT
        occupation AS "occupation",
        COUNT(*) AS "userCount"
      FROM base_users
      WHERE occupation IS NOT NULL
        AND (
          $1 = 'annually'
          OR created_at >= DATE_TRUNC('month', NOW())
        )
      GROUP BY occupation
      ORDER BY "userCount" DESC
      LIMIT 3
    ),
    total_occupation_users AS (
      SELECT COUNT(*) AS total
      FROM base_users
      WHERE occupation IS NOT NULL
        AND (
          $1 = 'annually'
          OR created_at >= DATE_TRUNC('month', NOW())
        )
    ),
    occupation_usage AS (
      SELECT
        top.occupation,
        top."userCount",
        ROUND(top."userCount" * 100.0 / NULLIF(tou.total, 0), 2) AS "percentage"
      FROM top_occupations top, total_occupation_users tou
      UNION ALL
      SELECT
        'Others' AS occupation,
        (tou.total - SUM(top."userCount")) AS "userCount",
        ROUND((tou.total - SUM(top."userCount")) * 100.0 / NULLIF(tou.total, 0), 2) AS "percentage"
      FROM top_occupations top, total_occupation_users tou
      GROUP BY tou.total
    ),
    -- 3. AGE AND GENDER
    age_gender AS (
      SELECT
        age_group,
        COUNT(*) FILTER (WHERE gender = 'male') AS "maleCount",
        COUNT(*) FILTER (WHERE gender = 'female') AS "femaleCount",
        COUNT(*) AS "totalCount"
      FROM (
        SELECT
          gender,
          CASE
            WHEN age BETWEEN 18 AND 24 THEN '18-24'
            WHEN age BETWEEN 25 AND 34 THEN '25-34'
            WHEN age BETWEEN 35 AND 44 THEN '35-44'
            WHEN age BETWEEN 45 AND 64 THEN '45-64'
            ELSE '65+'
          END AS age_group
        FROM base_users
        WHERE gender IN ('male', 'female')
          AND age IS NOT NULL
      ) grouped
      GROUP BY age_group
      ORDER BY MIN(
        CASE age_group
          WHEN '18-24' THEN 1
          WHEN '25-34' THEN 2
          WHEN '35-44' THEN 3
          WHEN '45-64' THEN 4
          ELSE 5
        END
      )
    ),
    total_age_users AS (
      SELECT COUNT(*) AS total
      FROM base_users
      WHERE gender IN ('male', 'female') AND age IS NOT NULL
    ),
    age_gender_with_pct AS (
      SELECT
        ag.age_group AS "ageGroup",
        ag."maleCount",
        ag."femaleCount",
        ROUND(ag."maleCount" * 100.0 / NULLIF(ag."totalCount", 0), 2) AS "malePercentage",
        ROUND(ag."femaleCount" * 100.0 / NULLIF(ag."totalCount", 0), 2) AS "femalePercentage",
        ag."totalCount",
        ROUND(ag."totalCount" * 100.0 / NULLIF(tau.total, 0), 2) AS "percentage"
      FROM age_gender ag, total_age_users tau
    ),
    -- 4. SUMMARY COUNTS
    summary AS (
      SELECT
        COUNT(*) AS "totalUsers",
        COUNT(*) FILTER (WHERE is_verified = true) AS "totalActiveUsers",
        (SELECT COUNT(*) FROM matches) AS "totalMatches"
      FROM base_users
    )
    SELECT
      s."totalUsers",
      s."totalActiveUsers",
      s."totalMatches",
      (SELECT json_agg(pc) FROM popular_countries pc)   AS "popularCountries",
      (SELECT json_agg(ou) FROM occupation_usage ou)    AS "occupationUsage",
      (SELECT json_agg(ag) FROM age_gender_with_pct ag) AS "ageAndGender"
    FROM summary s
  `;

    const result = await AppDataSource.query(query, [filter]);
    return result[0] ?? null;
  }

  async findActiveUserById(userId: string, languageCode: string): Promise<any> {
    const query = `
      SELECT
        /* ---------- USER ---------- */
        u.id AS "userId",
        u.full_name AS "fullName",
        u.email AS "email",
        u.country AS "country",
        u.state AS "state",
        u.city AS "city",
        u.auth_type AS "authType",
        u.is_verified AS "isVerified",
        u.is_onboarded AS "isOnboarded",
        u.is_suspended AS "isSuspended",
        u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",
        u.is_like_notification_enabled AS "isLikeNotificationEnabled",
        u.is_match_notification_enabled AS "isMatchNotificationEnabled",
        u.is_message_notification_enabled AS "isMessageNotificationEnabled",
        u.is_subscription_notification_enabled AS "isSubscriptionNotificationEnabled",
        u.apple_refresh_token AS "appleRefreshToken",

        /* ---------- PROFILE ---------- */
        up.bio AS "bio",
        up.height AS "height",
        up.unit AS "unit",
        up.date_of_birth AS "dateOfBirth",
        up.occupation AS "occupation",
        up.gender AS "gender",
        up.body_type AS "bodyType",
        up.relationship_status AS "relationshipStatus",
        up.children_preference AS "childrenPreference",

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

        COALESCE(
        json_agg(
          DISTINCT jsonb_build_object('id', l.id, 'name', l.name)
        ) FILTER (WHERE l.id IS NOT NULL),
        '[]'
      ) AS "languages",

        /* ---------- LIFESTYLE ---------- */
        lp.smoking AS "smoking",
        lp.political_views AS "politicalViews",
        lp.diet AS "diet",
        lp.workout_routine AS "workoutRoutine",

        /* ---------- DATING ---------- */
        dp.min_age AS "minAge",
        dp.max_age AS "maxAge",
        dp.interested_in AS "interestedIn",
        dp.looking_for AS "lookingFor",

        /* ---------- PROMPTS ---------- */
        COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', p.id,
               'question', CASE 
                  WHEN $3 = 'en' THEN p.question_en
                  WHEN $3 = 'ar' THEN p.question_ar
                  WHEN $3 = 'fr' THEN p.question_fr
                  WHEN $3 = 'es' THEN p.question_es
                  ELSE p.question_en
                END,
              'answer', upm.answer
            )
          ) FILTER (WHERE p.id IS NOT NULL),
          '[]'
        ) AS "prompts",

        /* ---------- PHOTOS ---------- */
        COALESCE(
          (
            SELECT json_agg(photo_data ORDER BY photo_data->>'isPrimary' DESC)
            FROM (
              SELECT DISTINCT jsonb_build_object(
                'id', uph2.id,
                'image', $2 || '/' || uph2.s3_key,
                'isPrimary', uph2.is_primary
              ) AS photo_data
              FROM user_photos uph2
              WHERE uph2.user_id = u.id
                AND (uph2.is_verified = false OR uph2.is_verified IS NULL)
            ) AS photos_subquery
          ),
          '[]'::json
        ) AS "photos",

      /* ---------- TOTAL UNREAD MESSAGES OF CURRENT USER ---------- */
      (
        SELECT COUNT(*)
        FROM messages
        WHERE receiver_id = $1
        AND status != 'seen'
      ) AS "totalUnreadMessages",

      EXISTS (
        SELECT 1
        FROM notifications
        WHERE recipient_id = $1
        AND is_read = false
      ) AS "hasUnreadNotifications",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.is_trial_taken = true
      ) AS "isFreeTrialTaken",

      EXISTS (
      SELECT 1
      FROM subscriptions s
      WHERE s.user_id = u.id
      AND s.is_trial_modal_shown = true
    ) AS "isFreeTrialModalShown",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.is_trial = true
      ) AS "hasFreeTrial",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.status IN ('active', 'cancelled')
          AND s.current_period_end > NOW()
      ) AS "hasSubscription",

      (
        SELECT s.status
        FROM subscriptions s
        WHERE s.user_id = u.id
        ORDER BY s.current_period_end DESC
        LIMIT 1
      ) AS "subscriptionStatus",

      (
        SELECT s.current_period_end
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.status IN ('active', 'cancelled')
          AND s.current_period_end > NOW()
        ORDER BY s.current_period_end DESC
        LIMIT 1
      ) AS "billingCycleEnd"

      FROM users u
      INNER JOIN roles r ON r.id = u.role_id
      LEFT JOIN user_profiles up ON up.user_id = u.id
      LEFT JOIN user_interests ui ON ui.user_id = u.id
      LEFT JOIN user_languages ul ON ul.user_id = u.id
      LEFT JOIN languages l ON l.id = ul.language_id
      LEFT JOIN interests i ON i.id = ui.interest_id
      LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
      LEFT JOIN dating_preferences dp ON dp.user_id = u.id
      LEFT JOIN user_prompts upm ON upm.user_id = u.id
      LEFT JOIN prompts p ON p.id = upm.prompt_id
      LEFT JOIN removed_users ru ON (
          (ru.remover_id = $1 AND ru.removed_id = u.id)
          OR (ru.remover_id = u.id AND ru.removed_id = $1)
        )
      LEFT JOIN blocked_users bu ON (
        (bu.blocker_id = $1 AND bu.blocked_id = u.id)
        OR (bu.blocker_id = u.id AND bu.blocked_id = $1)
      )
      AND bu.is_active = true

      WHERE u.role_id = 2
        AND u.id = $1
        AND ru.id IS NULL
        AND bu.id IS NULL 

      GROUP BY u.id, r.id, up.id, lp.id, dp.id
      LIMIT 1
    `;

    const result = await AppDataSource.query(query, [userId, ENV.AWS.CLOUDFRONT.URL, languageCode]);

    return result[0] ?? null;
  }

  async findByAppleSub(appleSub: string): Promise<any> {
    const query = `
        SELECT
          /* ---------- USER ---------- */
          u.id AS "userId",
          u.full_name AS "fullName",
          u.email AS "email",
          u.password_hash AS "passwordHash",
          u.country AS "country",
          u.state AS "state",
          u.city AS "city",
          u.auth_type AS "authType",
          u.apple_sub AS "appleSub",
          u.is_verified AS "isVerified",
          u.is_onboarded AS "isOnboarded",
          u.is_suspended AS "isSuspended",
          u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",
          u.is_like_notification_enabled AS "isLikeNotificationEnabled",
          u.is_match_notification_enabled AS "isMatchNotificationEnabled",
          u.is_message_notification_enabled AS "isMessageNotificationEnabled",
          u.is_subscription_notification_enabled AS "isSubscriptionNotificationEnabled",

          /* ---------- PROFILE ---------- */
          up.bio AS "bio",
          up.height AS "height",
          up.unit AS "unit",
          up.date_of_birth AS "dateOfBirth",
          up.occupation AS "occupation",
          up.gender AS "gender",
          up.body_type AS "bodyType",
          up.relationship_status AS "relationshipStatus",
          up.children_preference AS "childrenPreference",

          /* ---------- INTERESTS ---------- */
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object('id', i.id, 'name', i.name)
            ) FILTER (WHERE i.id IS NOT NULL),
            '[]'
          ) AS "interests",

          /* ---------- LIFESTYLE ---------- */
          lp.smoking AS "smoking",
          lp.political_views AS "politicalViews",
          lp.diet AS "diet",
          lp.workout_routine AS "workoutRoutine",

          /* ---------- DATING ---------- */
          dp.min_age AS "minAge",
          dp.max_age AS "maxAge",
          dp.interested_in AS "interestedIn",
          dp.looking_for AS "lookingFor",

          /* ---------- PROMPTS ---------- */
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', p.id,
                'question', p.question_en,
                'answer', upm.answer
              )
            ) FILTER (WHERE p.id IS NOT NULL),
            '[]'
          ) AS "prompts",

          /* ---------- PHOTOS ---------- */
          COALESCE(
            json_agg(
              DISTINCT jsonb_build_object(
                'id', uph.id,
                'image', $2 || '/' || uph.s3_key,
                'isPrimary', uph.is_primary
              )
            ) FILTER (WHERE uph.id IS NOT NULL),
            '[]'
          ) AS "photos",

          /* ---------- TOTAL UNREAD MESSAGES ---------- */
          (
            SELECT COUNT(*)
            FROM messages
            WHERE receiver_id = u.id
            AND status != 'seen'
          ) AS "totalUnreadMessages",

          EXISTS (
            SELECT 1
            FROM notifications
            WHERE recipient_id = u.id
            AND is_read = false
          ) AS "hasUnreadNotifications",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.is_trial_taken = true
          ) AS "isFreeTrialTaken",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
            AND s.is_trial_modal_shown = true
          ) AS "isFreeTrialModalShown",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.is_trial = true
          ) AS "hasFreeTrial",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.status IN ('active', 'cancelled')
              AND s.current_period_end > NOW()
          ) AS "hasSubscription",

          (
            SELECT s.status
            FROM subscriptions s
            WHERE s.user_id = u.id
            ORDER BY s.current_period_end DESC
            LIMIT 1
          ) AS "subscriptionStatus",

          (
            SELECT s.current_period_end
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.status IN ('active', 'cancelled')
              AND s.current_period_end > NOW()
            ORDER BY s.current_period_end DESC
            LIMIT 1
          ) AS "billingCycleEnd"

        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        LEFT JOIN user_profiles up ON up.user_id = u.id
        LEFT JOIN user_interests ui ON ui.user_id = u.id
        LEFT JOIN interests i ON i.id = ui.interest_id
        LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
        LEFT JOIN dating_preferences dp ON dp.user_id = u.id
        LEFT JOIN user_prompts upm ON upm.user_id = u.id
        LEFT JOIN prompts p ON p.id = upm.prompt_id
        LEFT JOIN user_photos uph ON uph.user_id = u.id
          AND (uph.is_verified = false OR uph.is_verified IS NULL)

        WHERE u.apple_sub = $1

        GROUP BY u.id, r.id, up.id, lp.id, dp.id
        LIMIT 1
  `;

    const result = await AppDataSource.query(query, [appleSub, ENV.AWS.CLOUDFRONT.URL]);

    return result[0] ?? null;
  }

  async findUserAndVerifiedPictureById(userId: string): Promise<any> {
    return this.repository
      .createQueryBuilder('user')
      .select(['user.id'])
      .leftJoin(
        'user_photos',
        'photo',
        'photo.user_id = user.id AND photo.is_verified = :isVerified',
        { isVerified: true },
      )
      .addSelect(['photo.id', 'photo.user_id', 'photo.s3_key', 'photo.is_verified'])
      .where('user.id = :userId', { userId })
      .getRawOne();
  }

  async findActiveUsersById(
    userId: string,
    userIds: string[],
    filters: SimilarFacesFilters,
    languageCode: string,
  ): Promise<any[]> {
    if (!userIds || userIds.length === 0) {
      return [];
    }

    /* ***** 10 per page; lookalike scans read up to 50 at once to store their results. ***** */
    const limit = filters.pageSize || 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const query = `
    SELECT
      COUNT(*) OVER() AS "totalCount",

      u.id AS "userId",
      u.full_name AS "fullName",
      u.email AS "email",
      u.country AS "country",
      u.state AS "state",
      u.city AS "city",
      u.auth_type AS "authType",
      u.is_verified AS "isVerified",
      u.is_onboarded AS "isOnboarded",
      u.is_suspended AS "isSuspended",

      up.bio AS "bio",
      up.height AS "height",
      up.unit AS "unit",
      up.date_of_birth AS "dateOfBirth",
      up.occupation AS "occupation",
      up.gender AS "gender",
      up.body_type AS "bodyType",
      up.relationship_status AS "relationshipStatus",
      up.children_preference AS "childrenPreference",

      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object('id', i.id, 'name', i.name)
        ) FILTER (WHERE i.id IS NOT NULL),
        '[]'
      ) AS "interests",

      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object('id', l.id, 'name', l.name)
        ) FILTER (WHERE l.id IS NOT NULL),
        '[]'
      ) AS "languages",

      lp.smoking AS "smoking",
      lp.political_views AS "politicalViews",
      lp.diet AS "diet",
      lp.workout_routine AS "workoutRoutine",

      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object(
            'id', p.id,
              'question', CASE 
                WHEN $4 = 'en' THEN p.question_en
                WHEN $4 = 'ar' THEN p.question_ar
                WHEN $4 = 'fr' THEN p.question_fr
                WHEN $4 = 'es' THEN p.question_es
                ELSE p.question_en
              END,
            'answer', upm.answer
          )
        ) FILTER (WHERE p.id IS NOT NULL),
        '[]'
      ) AS "prompts",

      COALESCE(
          (
            SELECT json_agg(photo_data ORDER BY photo_data->>'isPrimary' DESC)
            FROM (
              SELECT DISTINCT jsonb_build_object(
                'id', uph2.id,
                'image', $1 || '/' || uph2.s3_key,
                'isPrimary', uph2.is_primary
              ) AS photo_data
              FROM user_photos uph2
              WHERE uph2.user_id = u.id
                AND (uph2.is_verified = false OR uph2.is_verified IS NULL)
            ) AS photos_subquery
          ),
          '[]'::json
        ) AS "photos",

      -- Distance in km (rounded), only when both users have coordinates
      CASE
        WHEN me.latitude IS NULL OR me.longitude IS NULL
          OR u.latitude IS NULL OR u.longitude IS NULL THEN NULL
        ELSE ROUND((${HAVERSINE_KM_SQL})::numeric)
      END AS "distanceKm"

    FROM users u
    INNER JOIN roles r ON r.id = u.role_id
    LEFT JOIN users me ON me.id = $2
    LEFT JOIN user_profiles up ON up.user_id = u.id
    LEFT JOIN user_interests ui ON ui.user_id = u.id
    LEFT JOIN interests i ON i.id = ui.interest_id
    LEFT JOIN user_languages ul ON ul.user_id = u.id
    LEFT JOIN languages l ON l.id = ul.language_id
    LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
    LEFT JOIN user_prompts upm ON upm.user_id = u.id
    LEFT JOIN prompts p ON p.id = upm.prompt_id
    LEFT JOIN reactions reac ON reac.reaction_giver_id = $2
      AND reac.reaction_receiver_id = u.id
    LEFT JOIN removed_users ru ON (
             (ru.remover_id = $2 AND ru.removed_id = u.id)
             OR (ru.remover_id = u.id AND ru.removed_id = $2)
         )
    LEFT JOIN blocked_users bu ON (
          (bu.blocker_id = $2 AND bu.blocked_id = u.id)
          OR (bu.blocker_id = u.id AND bu.blocked_id = $2)
        )
        AND bu.is_active = true

    WHERE u.role_id = 2
      AND u.is_suspended = false
      AND u.is_verified = true
      AND u.id = ANY($3)
      AND reac.id IS NULL
      AND bu.id IS NULL
      AND ru.id IS NULL

      -- Filter by gender (interestedIn)
      AND (
        $5::text IS NULL  -- No filter provided, show everyone
        OR $5::text = 'everyone'  -- Filter is 'everyone', show all genders including prefer_not_to_say
        OR (up.gender::text = $5::text AND up.gender::text != 'prefer_not_to_say')  -- Filter matches specific gender (exclude prefer_not_to_say unless everyone is selected)
      )

      -- Age filter - only if provided in filters
      AND (
        ($6::integer IS NULL AND $7::integer IS NULL)  -- No age filter provided
        OR DATE_PART('year', AGE(up.date_of_birth)) BETWEEN $6 AND $7
      )

      -- Height filter - only if provided in filters
      AND (
        (up.unit is NULL) 
        OR
        (up.unit = 'cm' AND 
          ( ($8::numeric IS NULL OR up.height >= $8::numeric) AND ($9::numeric IS NULL OR up.height <= $9::numeric) )
        )
        OR
        (up.unit = 'ft' AND 
          ( ($10::numeric IS NULL OR up.height >= $10::numeric) AND ($11::numeric IS NULL OR up.height <= $11::numeric) )
        )
      )

      -- Location filter (where): near = within km of me (skipped if I have no coordinates,
      -- users without coordinates are left out), country = my country (skipped if I have none)
      AND (
        $14::text IS NULL
        OR $14::text = 'world'
        OR (
          $14::text = 'near'
          AND (
            me.latitude IS NULL OR me.longitude IS NULL
            OR (
              u.latitude IS NOT NULL AND u.longitude IS NOT NULL
              AND (${HAVERSINE_KM_SQL}) <= $15::double precision
            )
          )
        )
        OR (
          $14::text = 'country'
          AND (me.country IS NULL OR UPPER(u.country) = UPPER(me.country))
        )
      )

      -- Interests filter: at least one of the given names
      AND (
        $16::text[] IS NULL
        OR EXISTS (
          SELECT 1
          FROM user_interests ui_f
          INNER JOIN interests i_f ON i_f.id = ui_f.interest_id
          WHERE ui_f.user_id = u.id AND LOWER(i_f.name) = ANY($16::text[])
        )
      )

      -- Languages filter: at least one of the given names
      AND (
        $17::text[] IS NULL
        OR EXISTS (
          SELECT 1
          FROM user_languages ul_f
          INNER JOIN languages l_f ON l_f.id = ul_f.language_id
          WHERE ul_f.user_id = u.id AND LOWER(l_f.name) = ANY($17::text[])
        )
      )

    GROUP BY u.id, r.id, up.id, lp.id, me.id
    ORDER BY array_position($3, u.id)
    LIMIT $12
    OFFSET $13
  `;

    return AppDataSource.query(query, [
      ENV.AWS.CLOUDFRONT.URL,
      userId,
      userIds,
      languageCode,
      filters.interestedIn ?? null,
      filters.minAge ?? null,
      filters.maxAge ?? null,
      filters.minHeightCm ?? null,
      filters.maxHeightCm ?? null,
      filters.minHeightFt ?? null,
      filters.maxHeightFt ?? null,
      limit,
      offset,
      filters.where ?? null,
      filters.km ?? null,
      filters.interests?.length ? filters.interests : null,
      filters.languages?.length ? filters.languages : null,
    ]);
  }

  async updateLocationAndCoordinatesById(
    userId: string,
    data: {
      latitude?: number | null;
      longitude?: number | null;
      country?: string;
      city?: string;
      state?: string;
    },
  ): Promise<void> {
    /* ***** Only the fields that were sent are changed. ***** */
    const changes = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined),
    ) as Partial<User>;

    if (Object.keys(changes).length === 0) return;

    await this.repository.update({ id: userId }, changes);
  }

  async findUserAndProfilePictureById(userId: string): Promise<any> {
    return this.repository
      .createQueryBuilder('user')
      .select(['user.id'])
      .leftJoin(
        'user_photos',
        'photo',
        'photo.user_id = user.id AND photo.is_primary = :isPrimary',
        { isPrimary: true },
      )
      .addSelect(['photo.id', 'photo.user_id', 'photo.s3_key', 'photo.is_primary'])
      .where('user.id = :userId', { userId })
      .getRawOne();
  }

  async findByEmail(email: string): Promise<any | null> {
    const result = await this.repository.query(
      `
        SELECT 
          u.id,
          u.email,
          p.s3_key AS "profilePicture"
        FROM users u
        LEFT JOIN user_photos p 
          ON p.user_id = u.id 
          AND p.is_primary = true
        WHERE u.email = $1
        LIMIT 1
    `,
      [email],
    );

    return result[0] ?? null;
  }

  async findById(userId: string): Promise<any | null> {
    const result = await this.repository.query(
      `
        SELECT 
          u.id,
          u.email,
          u.auth_type AS "authType",
          u.apple_refresh_token AS "appleRefreshToken",
          p.s3_key AS "profilePicture",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.is_trial = true
          ) AS "hasFreeTrial",

          EXISTS (
            SELECT 1
            FROM subscriptions s
            WHERE s.user_id = u.id
              AND s.status IN ('active', 'cancelled')
              AND s.current_period_end > NOW()
          ) AS "hasSubscription"
           
        FROM users u
        LEFT JOIN user_photos p 
          ON p.user_id = u.id 
          AND p.is_primary = true
        WHERE u.id = $1
        LIMIT 1
    `,
      [userId],
    );

    return result[0] ?? null;
  }

  async findActiveUserByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({
      where: {
        email,
        isSuspended: false,
      },
    });
  }

  async findActiveUserByEmailAndRole(email: string, role: string): Promise<any> {
    const query = `
    SELECT
      /* ---------- USER ---------- */
      u.id AS "userId",
      u.full_name AS "fullName",
      u.email AS "email",
      u.password_hash AS "passwordHash",
      u.country AS "country",
      u.state AS "state",
      u.city AS "city",
      u.auth_type AS "authType",
      u.is_verified AS "isVerified",
      u.is_onboarded AS "isOnboarded",
      u.is_suspended AS "isSuspended",
      u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",
      u.is_like_notification_enabled AS "isLikeNotificationEnabled",
      u.is_match_notification_enabled AS "isMatchNotificationEnabled",
      u.is_message_notification_enabled AS "isMessageNotificationEnabled",
      u.is_subscription_notification_enabled AS "isSubscriptionNotificationEnabled",


      /* ---------- PROFILE ---------- */
      up.bio AS "bio",
      up.height AS "height",
      up.unit AS "unit",
      up.date_of_birth AS "dateOfBirth",
      up.occupation AS "occupation",
      up.gender AS "gender",
      up.body_type AS "bodyType",
      up.relationship_status AS "relationshipStatus",
      up.children_preference AS "childrenPreference",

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

      /* ---------- LIFESTYLE ---------- */
      lp.smoking AS "smoking",
      lp.political_views AS "politicalViews",
      lp.diet AS "diet",
      lp.workout_routine AS "workoutRoutine",

      /* ---------- DATING ---------- */
      dp.min_age AS "minAge",
      dp.max_age AS "maxAge",
      dp.interested_in AS "interestedIn",
      dp.looking_for AS "lookingFor",

      /* ---------- PROMPTS ---------- */
      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object(
            'id', p.id,
            'question', p.question_en,
            'answer', upm.answer
          )
        ) FILTER (WHERE p.id IS NOT NULL),
        '[]'
      ) AS "prompts",

      /* ---------- PHOTOS ---------- */
      COALESCE(
        json_agg(
          DISTINCT jsonb_build_object(
            'id', uph.id,
            'image', $3 || '/' || uph.s3_key,
            'isPrimary', uph.is_primary
          )
        ) FILTER (WHERE uph.id IS NOT NULL),
        '[]'
      ) AS "photos",

      /* ---------- TOTAL UNREAD MESSAGES OF CURRENT USER ---------- */
      (
        SELECT COUNT(*)
        FROM messages
        WHERE receiver_id = u.id
        AND status != 'seen'
      ) AS "totalUnreadMessages",

      EXISTS (
        SELECT 1
        FROM notifications
        WHERE recipient_id = u.id
        AND is_read = false
      ) AS "hasUnreadNotifications",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.is_trial_taken = true
      ) AS "isFreeTrialTaken",

      EXISTS (
      SELECT 1
      FROM subscriptions s
      WHERE s.user_id = u.id
      AND s.is_trial_modal_shown = true
    ) AS "isFreeTrialModalShown",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.is_trial = true
      ) AS "hasFreeTrial",

      EXISTS (
        SELECT 1
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.status IN ('active', 'cancelled')
          AND s.current_period_end > NOW()
      ) AS "hasSubscription",

      (
        SELECT s.status
        FROM subscriptions s
        WHERE s.user_id = u.id
        ORDER BY s.current_period_end DESC
        LIMIT 1
      ) AS "subscriptionStatus",

      (
        SELECT s.current_period_end
        FROM subscriptions s
        WHERE s.user_id = u.id
          AND s.status IN ('active', 'cancelled')
          AND s.current_period_end > NOW()
        ORDER BY s.current_period_end DESC
        LIMIT 1
      ) AS "billingCycleEnd"

    FROM users u
    INNER JOIN roles r ON r.id = u.role_id
    LEFT JOIN user_profiles up ON up.user_id = u.id
    LEFT JOIN user_interests ui ON ui.user_id = u.id
    LEFT JOIN interests i ON i.id = ui.interest_id
    LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
    LEFT JOIN dating_preferences dp ON dp.user_id = u.id
    LEFT JOIN user_prompts upm ON upm.user_id = u.id
    LEFT JOIN prompts p ON p.id = upm.prompt_id
    LEFT JOIN user_photos uph ON uph.user_id = u.id
              AND (uph.is_verified = false OR uph.is_verified IS NULL)

    WHERE u.email = $1
      AND r.name = $2

    GROUP BY u.id, r.id, up.id, lp.id, dp.id
    LIMIT 1
  `;

    const result = await AppDataSource.query(query, [
      email,
      role.toUpperCase(),
      ENV.AWS.CLOUDFRONT.URL,
    ]);

    return result[0] ?? null;
  }

  async findUserHistory(
    userId: string,
    filters: {
      page?: number;
      name?: string;
      category?: Category;
    },
  ) {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;
    const category = filters.category || 'all';

    const query = `
        WITH filtered_reactions AS (
          SELECT DISTINCT ON (u.id)
            /* ---------- CATEGORY ---------- */
            $4::text AS "category",
            
            /* ---------- MATCH/REACTION ---------- */
            m.id IS NOT NULL AS "isMatch",
            r.match_score AS "matchScore",
            CASE
              WHEN m.id IS NOT NULL THEN m.id
              ELSE r.id
            END AS "id",
            CASE
              WHEN m.id IS NOT NULL THEN m.matched_at
              ELSE r.created_at
            END AS "createdAt",
            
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
            
          FROM reactions r
          
          /* Get the other user based on whether I'm giver or receiver */
          INNER JOIN users u ON u.id = CASE
            WHEN r.reaction_giver_id = $1 THEN r.reaction_receiver_id
            WHEN r.reaction_receiver_id = $1 THEN r.reaction_giver_id
          END
          
          /* Check if this reaction is part of a match */
          LEFT JOIN matches m ON (
            (m.user1_id = $1 AND m.user2_id = u.id)
            OR
            (m.user2_id = $1 AND m.user1_id = u.id)
          )
          
          LEFT JOIN user_profiles up ON up.user_id = u.id
          LEFT JOIN user_interests ui ON ui.user_id = u.id
          LEFT JOIN interests i ON i.id = ui.interest_id
          LEFT JOIN user_photos uph ON uph.user_id = u.id
          LEFT JOIN removed_users ru ON (
            (ru.remover_id = $1 AND ru.removed_id = r.reaction_receiver_id)
            OR (ru.remover_id = r.reaction_receiver_id AND ru.removed_id = $1)
          )
          LEFT JOIN blocked_users bu ON (
            (bu.blocker_id = $1 AND bu.blocked_id = u.id)
            OR (bu.blocker_id = u.id AND bu.blocked_id = $1)
          )
          AND bu.is_active = true
          
          WHERE 
            (r.reaction_giver_id = $1 OR r.reaction_receiver_id = $1)
            AND r.reaction_type = 'like'
            AND ru.id IS NULL
            AND bu.id IS NULL
            AND ($3::text IS NULL OR u.full_name ILIKE '%' || $3 || '%')
            AND (
              ($4::text = 'all' AND (m.id IS NOT NULL OR (m.id IS NULL AND r.status = 'pending')))
              OR ($4 = 'matches' AND m.id IS NOT NULL)
              OR ($4 = 'liked' AND r.reaction_giver_id = $1 AND r.status = 'pending' AND m.id IS NULL)
              OR ($4 = 'like_me' AND r.reaction_receiver_id = $1 AND r.status = 'pending' AND m.id IS NULL)
            )
            
          GROUP BY 
            m.id,
            m.matched_at,
            r.id,
            r.created_at,
            r.reaction_giver_id,
            r.reaction_receiver_id,
            u.id,
            up.id
            
          ORDER BY 
            u.id,
            CASE
              WHEN m.id IS NOT NULL THEN m.matched_at
              ELSE r.created_at
            END DESC
        ),
        counts AS (
          SELECT
            -- Matches count
            (SELECT COUNT(*) 
            FROM matches m
            LEFT JOIN removed_users ru ON (
              (ru.remover_id = $1 AND ru.removed_id = CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END)
              OR (ru.remover_id = CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END AND ru.removed_id = $1)
            )
            LEFT JOIN blocked_users bu ON (
              (bu.blocker_id = $1 AND bu.blocked_id = CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END)
              OR (bu.blocker_id = CASE WHEN m.user1_id = $1 THEN m.user2_id ELSE m.user1_id END AND bu.blocked_id = $1)
            )
            AND bu.is_active = true
            
            WHERE $1 IN (m.user1_id, m.user2_id)
              AND ru.id IS NULL
              AND bu.id IS NULL
            ) AS "matchesCount",
            
            -- Liked count (users I liked)
            (SELECT COUNT(DISTINCT r.reaction_receiver_id)
            FROM reactions r
            LEFT JOIN removed_users ru ON (
              (ru.remover_id = $1 AND ru.removed_id = r.reaction_receiver_id)
              OR (ru.remover_id = r.reaction_receiver_id AND ru.removed_id = $1)
            )
            LEFT JOIN blocked_users bu ON (
              (bu.blocker_id = $1 AND bu.blocked_id = r.reaction_receiver_id)
              OR (bu.blocker_id = r.reaction_receiver_id AND bu.blocked_id = $1)
            )
            AND bu.is_active = true
            WHERE r.reaction_giver_id = $1
              AND r.reaction_type = 'like'
              AND r.status = 'pending'
              AND ru.id IS NULL
              AND bu.id IS NULL
            ) AS "likedCount",
            
            -- Liked me count (users who liked me)
            (SELECT COUNT(DISTINCT r.reaction_giver_id)
            FROM reactions r
            LEFT JOIN removed_users ru ON (
              (ru.remover_id = $1 AND ru.removed_id = r.reaction_giver_id)
              OR (ru.remover_id = r.reaction_giver_id AND ru.removed_id = $1)
            )
            LEFT JOIN blocked_users bu ON (
              (bu.blocker_id = $1 AND bu.blocked_id = r.reaction_giver_id)
              OR (bu.blocker_id = r.reaction_giver_id AND bu.blocked_id = $1)
            )
            AND bu.is_active = true
            WHERE r.reaction_receiver_id = $1
              AND r.reaction_type = 'like'
              AND r.status = 'pending'
              AND ru.id IS NULL
              AND bu.id IS NULL
            ) AS "likeMeCount"
        )
        SELECT 
          COUNT(*) OVER() AS "totalCount",
          c."matchesCount",
          c."likedCount",
          c."likeMeCount",
          fr.*
        FROM counts c
        LEFT JOIN filtered_reactions fr ON true
        ORDER BY fr."createdAt" DESC NULLS LAST
        LIMIT $5
        OFFSET $6
`;

    return AppDataSource.query(query, [
      userId, // $1
      ENV.AWS.CLOUDFRONT.URL, // $2
      filters.name ?? null, // $3
      category, // $4
      limit, // $5
      offset, // $6
    ]);
  }

  async isUserSuspended(userId: string): Promise<boolean> {
    const user = await this.repository.findOne({
      where: { id: userId },
      select: ['isSuspended'],
    });
    return user?.isSuspended ?? false;
  }

  async save(userData: Partial<User>): Promise<User> {
    const user = this.repository.create(userData);
    return this.repository.save(user);
  }

  async updatePasswordByEmail(email: string, hashedPassword: string): Promise<UpdateResult> {
    return this.repository.update({ email }, { passwordHash: hashedPassword });
  }

  async updateLocationById(
    userId: string,
    userData: Partial<User>,
    manager: EntityManager,
  ): Promise<User> {
    const repo = manager ? manager.getRepository(User) : this.repository;

    const user = await repo.preload({
      id: userId,
      ...userData,
    });

    if (!user) throw new Error('User not found');

    return repo.save(user);
  }

  async updateUserDetailsById(
    userId: string,
    userDetails: { fullName: string },
    manager: EntityManager,
  ): Promise<UpdateResult> {
    return manager.getRepository(User).update({ id: userId }, userDetails);
  }

  async updateEmailById(userId: string, email: string): Promise<UpdateResult> {
    return this.repository.update({ id: userId }, { email });
  }

  async updateIsVerifiedById(
    userId: string,
    manager: EntityManager,
    isVerified = true,
  ): Promise<UpdateResult> {
    const repo = manager.getRepository(User);
    return repo.update({ id: userId }, { isVerified });
  }

  async updateIsOnboardedById(userId: string, manager: EntityManager): Promise<UpdateResult> {
    const repo = manager.getRepository(User);
    return repo.update({ id: userId }, { isOnboarded: true });
  }

  async updateIsSuspendedById(
    userId: string,
    isSuspended: boolean,
    manager?: EntityManager,
  ): Promise<UpdateResult> {
    const repo = manager ? manager.getRepository(User) : this.repository;
    return repo.update({ id: userId }, { isSuspended });
  }

  async deleteUserById(userId: string): Promise<boolean> {
    const result = await this.repository.delete({ id: userId });
    return result.affected ? true : false;
  }

  async findPasswordById(userId: string): Promise<string> {
    const user = await this.repository.findOne({
      where: { id: userId },
      select: ['passwordHash'],
    });

    if (!user) throw new Error('User not found');

    return user.passwordHash;
  }

  async updatePasswordById(userId: string, hashedPassword: string): Promise<UpdateResult> {
    return this.repository.update({ id: userId }, { passwordHash: hashedPassword });
  }

  async updateNotificationSettingsById(
    userId: string,
    settings: {
      isProfileViewNotificationEnabled?: boolean;
      isLikeNotificationEnabled?: boolean;
      isMatchNotificationEnabled?: boolean;
      isMessageNotificationEnabled?: boolean;
      isSubscriptionNotificationEnabled?: boolean;
    },
  ): Promise<UpdateResult> {
    return this.repository.update({ id: userId }, settings);
  }

  async findUsersWithTokens() {
    return AppDataSource.query(
      `
    SELECT 
      u.id AS "userId",
      array_agg(nt.token) AS "fcmTokens"
    FROM users u
    INNER JOIN notification_tokens nt ON nt.user_id = u.id
    WHERE u.role_id = 2
      AND u.is_suspended = false
    GROUP BY u.id
    `,
    );
  }

  async findNotificationSettingsById(
    userId: string,
    manager?: EntityManager,
  ): Promise<{
    isProfileViewNotificationEnabled: boolean;
    isLikeNotificationEnabled: boolean;
    isMatchNotificationEnabled: boolean;
    isMessageNotificationEnabled: boolean;
    isSubscriptionNotificationEnabled: boolean;
    preferredLang: PreferredLanguage;
  } | null> {
    const repo = manager ? manager.getRepository(User) : this.repository;

    const result = await repo.findOne({
      where: { id: userId },
      select: [
        'isProfileViewNotificationEnabled',
        'isLikeNotificationEnabled',
        'isMatchNotificationEnabled',
        'isMessageNotificationEnabled',
        'isSubscriptionNotificationEnabled',
        'preferredLang',
      ],
    });

    return result ?? null;
  }

  async findNotificationSettingsByOriginalTransactionId(
    originalTransactionId: string,
    manager?: EntityManager,
  ): Promise<{
    userId: string;
    isProfileViewNotificationEnabled: boolean;
    isLikeNotificationEnabled: boolean;
    isMatchNotificationEnabled: boolean;
    isMessageNotificationEnabled: boolean;
    isSubscriptionNotificationEnabled: boolean;
    preferredLang: PreferredLanguage;
  } | null> {
    const repository = manager ? manager.getRepository(User) : this.repository;

    const baseId = originalTransactionId.includes('..')
      ? originalTransactionId.split('..')[0]
      : originalTransactionId;

    const result = await repository.query(
      `
    SELECT
      u.id                                   AS "userId",
      u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",
      u.is_like_notification_enabled         AS "isLikeNotificationEnabled",
      u.is_match_notification_enabled        AS "isMatchNotificationEnabled",
      u.is_message_notification_enabled      AS "isMessageNotificationEnabled",
      u.is_subscription_notification_enabled AS "isSubscriptionNotificationEnabled",
      u.preferred_lang                       AS "preferredLang"
    FROM subscriptions s
    JOIN users u ON u.id = s.user_id
    WHERE s.original_transaction_id ILIKE $1
    LIMIT 1
    `,
      [`${baseId}%`],
    );

    return result[0] ?? null;
  }

  async findUserAuthStatus(
    userId: string,
    languageCode: string,
  ): Promise<{ isSuspended: boolean; hasSubscription: boolean }> {
    const result = await this.repository
      .createQueryBuilder('u')
      .select('u.is_suspended', 'isSuspended')
      .addSelect(`CASE WHEN s.id IS NOT NULL THEN true ELSE false END`, 'hasSubscription')
      .leftJoin(
        'subscriptions',
        's',
        `s.user_id = u.id 
       AND s.status IN ('active', 'cancelled') 
       AND s.current_period_end > NOW()`,
      )
      .where('u.id = :userId', { userId })
      .getRawOne();

    if (!result) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }

    return {
      isSuspended: result?.isSuspended ?? false,
      hasSubscription: result?.hasSubscription ?? false,
    };
  }

  async updatePreferredLangById(
    userId: string,
    preferredLanguage: PreferredLanguage,
    manager?: EntityManager,
  ): Promise<UpdateResult> {
    const repo = manager ? manager.getRepository(User) : this.repository;

    return repo.update({ id: userId }, { preferredLang: preferredLanguage });
  }
}

export const userRepository = new UserRepository();
