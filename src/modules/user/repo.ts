import { User } from './model';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { EntityManager, UpdateResult } from 'typeorm';

export const UserRepository = AppDataSource.getRepository(User);

export const findUsers = async (page = 1, isVerified?: boolean, isSuspended?: boolean) => {
  const queryBuilder = AppDataSource.createQueryBuilder()
    .select([
      'u.id AS "userId"',
      'u.email AS "email"',
      'up.gender AS "gender"',
      'up.occupation AS "occupation"',
      `DATE_PART('year', AGE(up."date_of_birth")) AS "age"`,
      `COUNT(*) OVER() AS "total_count"` /* total count over the filtered rows */,
    ])
    .from('users', 'u')
    .leftJoin('user_profiles', 'up', 'up."user_id" = u.id')
    .where('u.role_id = 2');

  // Conditional queries
  if (isVerified !== undefined) {
    queryBuilder.andWhere('u."is_verified" = :isVerified', { isVerified });
  }
  if (isSuspended !== undefined) {
    queryBuilder.andWhere('u."is_suspended" = :isSuspended', { isSuspended });
  }

  /* Pagination */
  queryBuilder.offset((page - 1) * 10).limit(10);

  const rawData = await queryBuilder.getRawMany();

  return rawData;
};

export const findActiveUserById = async (userId: string, languageCode: string) => {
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

    WHERE u.role_id = 2
      AND u.id = $1

    GROUP BY u.id, r.id, up.id, lp.id, dp.id
    LIMIT 1
  `;

  const result = await AppDataSource.query(query, [
    userId, // $1
    ENV.AWS.CLOUDFRONT.URL, // $2
    languageCode, // $3
  ]);

  return result[0] ?? null;
};

export const findUserAndVerifiedPictureById = async (userId: string) => {
  const result = await AppDataSource.getRepository(User)
    .createQueryBuilder('user')
    .select(['user.id'])
    .leftJoin(
      'user_photos',
      'photo',
      'photo.user_id = user.id AND photo.is_verified = :isVerified',
      {
        isVerified: true,
      },
    )
    .addSelect(['photo.id', 'photo.user_id', 'photo.s3_key', 'photo.is_verified'])
    .where('user.id = :userId', { userId })
    .getRawOne();

  return result;
};

export const findActiveUsersById = async (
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
) => {
  if (!userIds || userIds.length === 0) {
    return [];
  }

  const PAGE_SIZE = 10;

  const page = filters.page || 1;
  const offset = (page - 1) * PAGE_SIZE;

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

      dp.min_age AS "minAge",
      dp.max_age AS "maxAge",
      dp.interested_in AS "interestedIn",
      dp.looking_for AS "lookingFor",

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
    LEFT JOIN user_profiles cup ON cup.user_id = $2  -- Current user's profile
    LEFT JOIN dating_preferences cdp ON cdp.user_id = $2  -- Current user's dating preferences
    LEFT JOIN user_interests ui ON ui.user_id = u.id
    LEFT JOIN interests i ON i.id = ui.interest_id
    LEFT JOIN user_languages ul ON ul.user_id = u.id
    LEFT JOIN languages l ON l.id = ul.language_id
    LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
    LEFT JOIN dating_preferences dp ON dp.user_id = u.id  -- Other user's dating preferences
    LEFT JOIN user_prompts upm ON upm.user_id = u.id
    LEFT JOIN prompts p ON p.id = upm.prompt_id
    LEFT JOIN user_photos uph ON uph.user_id = u.id
      AND (uph.is_verified = false OR uph.is_verified IS NULL)
    LEFT JOIN reactions reac ON reac.reaction_giver_id = $2
      AND reac.reaction_receiver_id = u.id

    WHERE u.role_id = 2
      AND u.is_suspended = false
      AND u.is_verified = true
      AND u.id = ANY($3)
      AND reac.id IS NULL

      -- CONDITION 1: Current user's preference matches other user's gender
      -- Priority: Use filter if provided, otherwise use stored preference

      AND (
        COALESCE($5, cdp.interested_in) = 'everyone'  -- I'm interested in everyone
        OR COALESCE($5, cdp.interested_in) = up.gender  -- I'm interested in their specific gender
        OR (up.gender = 'prefer_not_to_say' AND COALESCE($5, cdp.interested_in) = 'everyone')  -- They prefer not to say (show only if I'm interested in everyone)
        OR COALESCE($5, cdp.interested_in) IS NULL  -- No preference set (show everyone)
      )

       -- CONDITION 2: Other user's preference matches current user's gender
      -- Their interested_in should match my gender

      AND (
        dp.interested_in = 'everyone'  -- They're interested in everyone
        OR dp.interested_in = cup.gender  -- They're interested in my specific gender
        OR (cup.gender = 'prefer_not_to_say' AND dp.interested_in = 'everyone')  -- I prefer not to say (match only if they're interested in everyone)
        OR dp.interested_in IS NULL  -- They haven't set preference (match with everyone)
      )

      -- Age filter: Use filter if provided, otherwise use stored preference
      AND DATE_PART('year', AGE(up.date_of_birth))
        BETWEEN COALESCE($6, cdp.min_age) AND COALESCE($7, cdp.max_age)

      -- Height filter
      AND (
        (up.unit = 'cm' AND 
          ( ($8::numeric IS NULL OR up.height >= $8::numeric) AND ($9::numeric IS NULL OR up.height <= $9::numeric) )
        )
        OR
        (up.unit = 'ft' AND 
          ( ($10::numeric IS NULL OR up.height >= $10::numeric) AND ($11::numeric IS NULL OR up.height <= $11::numeric) )
        )
      )

    GROUP BY u.id, r.id, up.id, lp.id, dp.id
    ORDER BY array_position($3, u.id)
    LIMIT ${PAGE_SIZE}
    OFFSET $12
  `;

  return AppDataSource.query(query, [
    ENV.AWS.CLOUDFRONT.URL, // $1 CDN
    userId, // $2 current user
    userIds, // $3 userIds filter
    languageCode, // $4 languageCode
    filters.interestedIn ?? null, // $5 interestedIn filter (overrides stored preference)
    filters.minAge ?? null, // $6 minAge
    filters.maxAge ?? null, // $7 maxAge
    filters.minHeightCm ?? null, // $8
    filters.maxHeightCm ?? null, // $9
    filters.minHeightFt ?? null, // $10
    filters.maxHeightFt ?? null, // $11
    offset, // $12 pagination offset
  ]);
};

export const findUserAndProfilePictureById = async (userId: string) => {
  const result = await AppDataSource.getRepository(User)
    .createQueryBuilder('user')
    .select(['user.id'])
    .leftJoin('user_photos', 'photo', 'photo.user_id = user.id AND photo.is_primary = :isPrimary', {
      isPrimary: true,
    })
    .addSelect(['photo.id', 'photo.user_id', 'photo.s3_key', 'photo.is_primary'])
    .where('user.id = :userId', { userId })
    .getRawOne();

  return result;
};

export const findUserByEmail = async (email: string): Promise<User | null> => {
  return UserRepository.findOne({ where: { email } });
};

export const findActiveUserByEmail = async (email: string): Promise<User | null> => {
  return UserRepository.findOne({
    where: {
      email,
      isSuspended: false,
    },
  });
};

export const findActiveUserByEmailAndRole = async (email: string, role: string) => {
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
    email, // $1
    role.toUpperCase(), // $2
    ENV.AWS.CLOUDFRONT.URL, // $3
  ]);

  return result[0] ?? null;
};

export const save = async (userData: Partial<User>): Promise<User> => {
  const user = UserRepository.create(userData);
  return UserRepository.save(user);
};

export const updatePasswordByEmail = async (
  email: string,
  hashedPassword: string,
): Promise<UpdateResult> => {
  return UserRepository.update({ email }, { passwordHash: hashedPassword });
};

export const updateLocationById = async (
  userId: string,
  userData: Partial<User>,
  manager: EntityManager,
): Promise<User> => {
  const repo = manager ? manager.getRepository(User) : UserRepository;

  const user = await repo.preload({
    id: userId,
    ...userData,
  });

  if (!user) throw new Error('User not found');

  return repo.save(user);
};

export const updateIsVerifiedById = async (
  userId: string,
  manager: EntityManager,
): Promise<UpdateResult> => {
  const repo = manager.getRepository(User);

  return repo.update({ id: userId }, { isVerified: true });
};

export const updateIsOnboardedById = async (
  userId: string,
  manager: EntityManager,
): Promise<UpdateResult> => {
  const repo = manager.getRepository(User);

  return repo.update({ id: userId }, { isOnboarded: true });
};
