import { Repository, EntityManager, UpdateResult, Not } from 'typeorm';
import { User } from './model';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { Category } from './enums';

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
  }): Promise<any[]> {
    const { page, isVerified, isSuspended, search } = filters;

    const limit = 10;
    const offset = (Number(page) - 1) * limit;

    const query = `
        SELECT
          u.id AS "userId",
          u.full_name AS "fullName",
          u.email AS "email",
          up.gender AS "gender",
          up.occupation AS "occupation",
          DATE_PART('year', AGE(up.date_of_birth)) AS "age",
          COUNT(*) OVER() AS "total_count"
        FROM users u
        LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE u.role_id = 2
          AND ($1::boolean IS NULL OR u.is_verified = $1)
          AND ($2::boolean IS NULL OR u.is_suspended = $2)
          AND ($3::text IS NULL OR u.full_name ILIKE '%' || $3 || '%')
        LIMIT $4
        OFFSET $5
  `;

    return AppDataSource.query(query, [
      isVerified ?? null, // $1
      isSuspended ?? null, // $2
      search ?? null, // $3
      limit, // $4
      offset, // $5
    ]);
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
        u.is_match_notification_enabled AS "isMatchNotificationEnabled",
        u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",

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
          json_agg(
            DISTINCT jsonb_build_object(
              'id', uph.id,
              'image', $2 || '/' || uph.s3_key,
              'isPrimary', uph.is_primary
            )
          ) FILTER (WHERE uph.id IS NOT NULL),
          '[]'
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
      ) AS "hasSubscription"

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
      LEFT JOIN user_photos uph ON uph.user_id = u.id
                AND (uph.is_verified = false OR uph.is_verified IS NULL)

      WHERE u.role_id = 2
        AND u.id = $1

      GROUP BY u.id, r.id, up.id, lp.id, dp.id
      LIMIT 1
    `;

    const result = await AppDataSource.query(query, [userId, ENV.AWS.CLOUDFRONT.URL, languageCode]);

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
    filters: {
      page?: number;
      interestedIn?: string;
      minAge?: number;
      maxAge?: number;
      minHeightCm?: number;
      maxHeightCm?: number;
      minHeightFt?: number;
      maxHeightFt?: number;
    },
    languageCode: string,
  ): Promise<any[]> {
    if (!userIds || userIds.length === 0) {
      return [];
    }

    const limit = 10;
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
        json_agg(
          DISTINCT jsonb_build_object(
            'id', uph.id,
            'image', $1 || '/' || uph.s3_key,
            'isPrimary', uph.is_primary
          )
        ) FILTER (WHERE uph.id IS NOT NULL),
        '[]'
      ) AS "photos"

    FROM users u
    INNER JOIN roles r ON r.id = u.role_id
    LEFT JOIN user_profiles up ON up.user_id = u.id
    LEFT JOIN user_interests ui ON ui.user_id = u.id
    LEFT JOIN interests i ON i.id = ui.interest_id
    LEFT JOIN user_languages ul ON ul.user_id = u.id
    LEFT JOIN languages l ON l.id = ul.language_id
    LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
    LEFT JOIN user_prompts upm ON upm.user_id = u.id
    LEFT JOIN prompts p ON p.id = upm.prompt_id
    LEFT JOIN user_photos uph ON uph.user_id = u.id
      AND (uph.is_verified = false OR uph.is_verified IS NULL)
    LEFT JOIN reactions reac ON reac.reaction_giver_id = $2
      AND reac.reaction_receiver_id = u.id
    LEFT JOIN removed_users ru ON (
             (ru.remover_id = $2 AND ru.removed_id = u.id)
             OR (ru.remover_id = u.id AND ru.removed_id = $2)
         )

    WHERE u.role_id = 2
      AND u.is_suspended = false
      AND u.is_verified = true
      AND u.id = ANY($3)
      AND reac.id IS NULL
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

    GROUP BY u.id, r.id, up.id, lp.id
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
    ]);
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

  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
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
        u.fcm_token AS "fcmToken",
        u.is_verified AS "isVerified",
        u.is_onboarded AS "isOnboarded",
        u.is_suspended AS "isSuspended",
        u.is_match_notification_enabled AS "isMatchNotificationEnabled",
        u.is_profile_view_notification_enabled AS "isProfileViewNotificationEnabled",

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
        ) AS "photos"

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
      
      WHERE 
        (r.reaction_giver_id = $1 OR r.reaction_receiver_id = $1)
        AND r.reaction_type = 'like'
        AND ru.id IS NULL
        AND ($3::text IS NULL OR u.full_name ILIKE '%' || $3 || '%')
        AND (
          -- For 'all': if no match exists, status must be pending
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
         WHERE $1 IN (m.user1_id, m.user2_id)
        ) AS "matchesCount",
        
        -- Liked count (users I liked)
        (SELECT COUNT(DISTINCT r.reaction_receiver_id)
         FROM reactions r
         LEFT JOIN removed_users ru ON (
             (ru.remover_id = $1 AND ru.removed_id = r.reaction_receiver_id)
             OR (ru.remover_id = r.reaction_receiver_id AND ru.removed_id = $1)
         )
         WHERE r.reaction_giver_id = $1
           AND r.reaction_type = 'like'
           AND r.status = 'pending'
           AND ru.id IS NULL
        ) AS "likedCount",
        
        -- Liked me count (users who liked me)
        (SELECT COUNT(DISTINCT r.reaction_giver_id)
         FROM reactions r
         LEFT JOIN removed_users ru ON (
             (ru.remover_id = $1 AND ru.removed_id = r.reaction_giver_id)
             OR (ru.remover_id = r.reaction_giver_id AND ru.removed_id = $1)
         )
         WHERE r.reaction_receiver_id = $1
           AND r.reaction_type = 'like'
           AND r.status = 'pending'
           AND ru.id IS NULL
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

  async findFcmTokenByUserId(userId: string) {
    // const selectFields: (keyof User)[] = [
    //   'fcmToken',
    //   type === 'match' ? 'isMatchNotificationEnabled',
    // ];

    return this.repository.findOne({
      where: { id: userId },
      select: ['fcmToken'],
    });
  }

  async findUsersWithFcmToken(batchSize: number, offset: number) {
    return AppDataSource.query(
      `SELECT id, fcm_token
         FROM users
         WHERE role_id = 2
           AND is_suspended = false
           AND fcm_token IS NOT NULL
         LIMIT $1 OFFSET $2`,
      [batchSize, offset],
    );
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
    userDetails: { fullName: string; country: string; city: string; state: string },
  ): Promise<UpdateResult> {
    return this.repository.update({ id: userId }, userDetails);
  }

  async updateIsVerifiedById(userId: string, manager: EntityManager): Promise<UpdateResult> {
    const repo = manager.getRepository(User);
    return repo.update({ id: userId }, { isVerified: true });
  }

  async updateIsOnboardedById(userId: string, manager: EntityManager): Promise<UpdateResult> {
    const repo = manager.getRepository(User);
    return repo.update({ id: userId }, { isOnboarded: true });
  }

  async updateFcmTokenByEmail(email: string, fcmToken: string): Promise<UpdateResult> {
    await this.repository.update({ fcmToken, email: Not(email) }, { fcmToken: null });
    return this.repository.update({ email }, { fcmToken });
  }

  async deleteUserById(userId: string): Promise<boolean> {
    const result = await this.repository.delete({ id: userId });
    return result.affected ? true : false;
  }
}

export const userRepository = new UserRepository();
