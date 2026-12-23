import { Repository } from 'typeorm';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';
import { FriendInvite, FriendInviteUse, FriendProfile, FriendRequest } from './model';
import { haversineKmSql, PAGE_SIZE, visibleUserSql } from './sql';
import { FriendFeedQuery, FriendPreferences, FriendPrompt, FriendRequestBox } from './types';

class FriendsRepository {
  private profileRepository: Repository<FriendProfile>;
  private requestRepository: Repository<FriendRequest>;
  private inviteRepository: Repository<FriendInvite>;
  private inviteUseRepository: Repository<FriendInviteUse>;

  constructor() {
    this.profileRepository = AppDataSource.getRepository(FriendProfile);
    this.requestRepository = AppDataSource.getRepository(FriendRequest);
    this.inviteRepository = AppDataSource.getRepository(FriendInvite);
    this.inviteUseRepository = AppDataSource.getRepository(FriendInviteUse);
  }

  /* --------------------------------------------------------------------------
   * FRIEND PROFILE
   * -------------------------------------------------------------------------- */

  async findProfileByUserId(userId: string): Promise<FriendProfile | null> {
    return this.profileRepository.findOne({ where: { userId } });
  }

  async upsertProfile(
    userId: string,
    data: {
      todo: string[];
      prompts: FriendPrompt[];
      isHidden: boolean;
      preferences: FriendPreferences;
    },
  ): Promise<FriendProfile> {
    await AppDataSource.query(
      `
        INSERT INTO friend_profiles (user_id, todo, prompts, is_hidden, preferences, updated_at)
        VALUES ($1, $2::text[], $3::jsonb, $4, $5::jsonb, NOW())
        ON CONFLICT (user_id) DO UPDATE
          SET todo = EXCLUDED.todo,
              prompts = EXCLUDED.prompts,
              is_hidden = EXCLUDED.is_hidden,
              preferences = EXCLUDED.preferences,
              updated_at = NOW()
      `,
      [
        userId,
        data.todo,
        JSON.stringify(data.prompts),
        data.isHidden,
        JSON.stringify(data.preferences),
      ],
    );

    return (await this.findProfileByUserId(userId))!;
  }

  /* --------------------------------------------------------------------------
   * FEED
   * -------------------------------------------------------------------------- */

  /* ***** One page of people ids for the friends feed, with what the list needs on top of the
   * public profile (shared interests, friends-mode todo and prompts). ***** */
  async findFeedPage(query: FriendFeedQuery): Promise<any[]> {
    const offset = (query.page - 1) * PAGE_SIZE;
    const distance = haversineKmSql('me.lat', 'me.lng', 'u.latitude', 'u.longitude');

    const sql = `
      WITH me AS (
        SELECT
          mu.id,
          mu.country,
          mu.latitude AS lat,
          mu.longitude AS lng,
          ARRAY(SELECT mui.interest_id FROM user_interests mui WHERE mui.user_id = mu.id) AS interest_ids
        FROM users mu
        WHERE mu.id = $1
      )
      SELECT
        COUNT(*) OVER() AS "totalCount",
        u.id AS "userId",
        (
          SELECT COUNT(*)
          FROM user_interests ui_s
          WHERE ui_s.user_id = u.id AND ui_s.interest_id = ANY(me.interest_ids)
        )::int AS "sharedInterests",
        COALESCE(fp.todo, '{}'::text[]) AS "todo",
        COALESCE(fp.prompts, '[]'::jsonb) AS "friendPrompts"
      FROM users u
      CROSS JOIN me
      LEFT JOIN friend_profiles fp ON fp.user_id = u.id
      LEFT JOIN user_profiles up ON up.user_id = u.id
      WHERE u.id <> me.id
        -- finished the profile step (date of birth set); is_onboarded is only set by a purchase
        AND up.date_of_birth IS NOT NULL
        AND COALESCE(fp.is_hidden, false) = false
        AND ${visibleUserSql('u', '$1')}

        -- nobody already said hi in either direction (any status)
        AND NOT EXISTS (
          SELECT 1 FROM friend_requests fr
          WHERE (fr.sender_id = me.id AND fr.receiver_id = u.id)
             OR (fr.sender_id = u.id AND fr.receiver_id = me.id)
        )

        -- gender (preferences.who)
        AND ($2::text IS NULL OR up.gender::text = $2::text)

        -- age (preferences.age)
        AND ($3::int IS NULL OR DATE_PART('year', AGE(up.date_of_birth)) >= $3::int)
        AND ($4::int IS NULL OR DATE_PART('year', AGE(up.date_of_birth)) <= $4::int)

        -- at least one shared interest, when I have interests
        AND (
          cardinality(me.interest_ids) = 0
          OR EXISTS (
            SELECT 1 FROM user_interests ui_m
            WHERE ui_m.user_id = u.id AND ui_m.interest_id = ANY(me.interest_ids)
          )
        )

        -- preferences.likes: has at least one of these interests (by name)
        AND (
          $5::text[] IS NULL
          OR EXISTS (
            SELECT 1 FROM user_interests ui_l
            JOIN interests i_l ON i_l.id = ui_l.interest_id
            WHERE ui_l.user_id = u.id AND i_l.name = ANY($5::text[])
          )
        )

        -- preferences.langs: speaks at least one of these languages (by name)
        AND (
          $6::text[] IS NULL
          OR EXISTS (
            SELECT 1 FROM user_languages ul_l
            JOIN languages l_l ON l_l.id = ul_l.language_id
            WHERE ul_l.user_id = u.id AND l_l.name = ANY($6::text[])
          )
        )

        -- preferences.verified
        AND ($7::boolean = false OR u.is_verified = true)

        -- location (preferences.where / km). 'near' only applies when both have coordinates.
        AND (
          $8::text IS NULL
          OR $8::text = 'world'
          OR ($8::text = 'country' AND (me.country IS NULL OR u.country = me.country))
          OR (
            $8::text = 'near'
            AND (
              $9::float8 IS NULL
              OR me.lat IS NULL OR me.lng IS NULL
              OR u.latitude IS NULL OR u.longitude IS NULL
              OR ${distance} <= $9::float8
            )
          )
        )

        -- look-alike mode: only my similar faces (already filtered by minimum score)
        AND ($10::uuid[] IS NULL OR u.id = ANY($10::uuid[]))

      ORDER BY
        array_position($10::uuid[], u.id) ASC NULLS LAST,
        "sharedInterests" DESC,
        u.created_at DESC
      LIMIT $11
      OFFSET $12
    `;

    return AppDataSource.query(sql, [
      query.userId,
      query.gender,
      query.minAge,
      query.maxAge,
      query.likes,
      query.langs,
      query.verifiedOnly,
      query.where,
      query.km,
      query.alikeIds,
      PAGE_SIZE,
      offset,
    ]);
  }

  /* ***** Public profile rows (same columns as the similar-faces feed) for the given ids. ***** */
  async findPublicUsersByIds(userIds: string[], languageCode: string): Promise<any[]> {
    if (!userIds.length) return [];

    const sql = `
      SELECT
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
          json_agg(DISTINCT jsonb_build_object('id', i.id, 'name', i.name))
            FILTER (WHERE i.id IS NOT NULL),
          '[]'
        ) AS "interests",

        COALESCE(
          json_agg(DISTINCT jsonb_build_object('id', l.id, 'name', l.name))
            FILTER (WHERE l.id IS NOT NULL),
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
        ) AS "photos"

      FROM users u
      LEFT JOIN user_profiles up ON up.user_id = u.id
      LEFT JOIN user_interests ui ON ui.user_id = u.id
      LEFT JOIN interests i ON i.id = ui.interest_id
      LEFT JOIN user_languages ul ON ul.user_id = u.id
      LEFT JOIN languages l ON l.id = ul.language_id
      LEFT JOIN lifestyle_preferences lp ON lp.user_id = u.id
      LEFT JOIN user_prompts upm ON upm.user_id = u.id
      LEFT JOIN prompts p ON p.id = upm.prompt_id
      WHERE u.id = ANY($2::uuid[])
      GROUP BY u.id, up.id, lp.id
    `;

    return AppDataSource.query(sql, [ENV.AWS.CLOUDFRONT.URL, userIds, languageCode]);
  }

  /* --------------------------------------------------------------------------
   * USERS
   * -------------------------------------------------------------------------- */

  /* ***** exists: an app user with that id; visible: also not suspended / blocked / removed. ***** */
  async findUserVisibility(
    userId: string,
    otherUserId: string,
  ): Promise<{ exists: boolean; visible: boolean; fullName: string | null }> {
    const rows = await AppDataSource.query(
      `
        SELECT
          u.full_name AS "fullName",
          (${visibleUserSql('u', '$1')}) AS "visible"
        FROM users u
        WHERE u.id = $2 AND u.role_id = 2
        LIMIT 1
      `,
      [userId, otherUserId],
    );

    if (!rows.length) return { exists: false, visible: false, fullName: null };
    return { exists: true, visible: rows[0].visible === true, fullName: rows[0].fullName };
  }

  /* --------------------------------------------------------------------------
   * FRIEND REQUESTS
   * -------------------------------------------------------------------------- */

  async findRequest(senderId: string, receiverId: string): Promise<FriendRequest | null> {
    return this.requestRepository.findOne({ where: { senderId, receiverId } });
  }

  async findRequestById(id: string): Promise<FriendRequest | null> {
    return this.requestRepository.findOne({ where: { id } });
  }

  async countHellosSince(senderId: string, hours: number): Promise<number> {
    const rows = await AppDataSource.query(
      `
        SELECT COUNT(*)::int AS "count"
        FROM friend_requests
        WHERE sender_id = $1
          AND via_invite = false
          AND created_at > NOW() - make_interval(hours => $2::int)
      `,
      [senderId, hours],
    );

    return rows[0]?.count ?? 0;
  }

  async createRequest(senderId: string, receiverId: string, message: string) {
    const request = this.requestRepository.create({ senderId, receiverId, message });
    return this.requestRepository.save(request);
  }

  /* ***** Moves a pending request to accepted / declined. Returns null if it was not pending
   * (or not addressed to this receiver), so two taps can't both succeed. ***** */
  async respondToPending(
    id: string,
    receiverId: string,
    status: 'accepted' | 'declined',
  ): Promise<FriendRequest | null> {
    const result = await this.requestRepository
      .createQueryBuilder()
      .update(FriendRequest)
      .set({ status, respondedAt: () => 'NOW()' })
      .where('id = :id', { id })
      .andWhere('receiver_id = :receiverId', { receiverId })
      .andWhere("status = 'pending'")
      .execute();

    if (!result.affected) return null;
    return this.findRequestById(id);
  }

  async updateConversationId(id: string, conversationId: string): Promise<void> {
    await this.requestRepository.update({ id }, { conversationId });
  }

  /* ***** An invite turns an earlier hello (pending or declined) into a friendship. ***** */
  async markAcceptedByInvite(id: string): Promise<void> {
    await this.requestRepository
      .createQueryBuilder()
      .update(FriendRequest)
      .set({ status: 'accepted', viaInvite: true, respondedAt: () => 'NOW()' })
      .where('id = :id', { id })
      .execute();
  }

  async createAcceptedInviteRequest(senderId: string, receiverId: string, message: string) {
    const request = this.requestRepository.create({
      senderId,
      receiverId,
      message,
      status: 'accepted',
      viaInvite: true,
      respondedAt: new Date(),
    });
    return this.requestRepository.save(request);
  }

  /* --------------------------------------------------------------------------
   * INVITES
   * -------------------------------------------------------------------------- */

  async findInviteByUserId(userId: string): Promise<FriendInvite | null> {
    return this.inviteRepository.findOne({ where: { userId } });
  }

  async findInviteByCode(code: string): Promise<FriendInvite | null> {
    return this.inviteRepository.findOne({ where: { code } });
  }

  /* ***** null when the code is taken (try another) or this user got one at the same moment. ***** */
  async createInvite(userId: string, code: string): Promise<FriendInvite | null> {
    const rows = await AppDataSource.query(
      `
        INSERT INTO friend_invites (user_id, code)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING
        RETURNING user_id AS "userId", code
      `,
      [userId, code],
    );
    return rows[0] ?? null;
  }

  async saveInviteUse(inviterId: string, inviteeId: string): Promise<void> {
    await AppDataSource.query(
      `
        INSERT INTO friend_invite_uses (inviter_id, invitee_id)
        VALUES ($1, $2)
        ON CONFLICT (inviter_id, invitee_id) DO NOTHING
      `,
      [inviterId, inviteeId],
    );
  }

  async countInviteUsesSince(inviteeId: string, hours: number): Promise<number> {
    const rows = await AppDataSource.query(
      `
        SELECT COUNT(*)::int AS "count"
        FROM friend_invite_uses
        WHERE invitee_id = $1
          AND created_at > NOW() - make_interval(hours => $2::int)
      `,
      [inviteeId, hours],
    );
    return rows[0]?.count ?? 0;
  }

  /* ***** People who joined with my code and can still be seen (not blocked, removed or suspended). ***** */
  async findInviteUses(inviterId: string): Promise<{ inviteeId: string; since: Date }[]> {
    return AppDataSource.query(
      `
        SELECT fiu.invitee_id AS "inviteeId", fiu.created_at AS "since"
        FROM friend_invite_uses fiu
        JOIN users u ON u.id = fiu.invitee_id
        WHERE fiu.inviter_id = $1
          AND ${visibleUserSql('u', '$1')}
        ORDER BY fiu.created_at DESC
        LIMIT 100
      `,
      [inviterId],
    );
  }

  /* ***** For the public invite page: the first name of the code's owner, or null. ***** */
  async findInviterFirstName(code: string): Promise<string | null> {
    const rows = await AppDataSource.query(
      `
        SELECT u.full_name AS "fullName"
        FROM friend_invites fi
        JOIN users u ON u.id = fi.user_id
        WHERE fi.code = $1 AND u.role_id = 2 AND u.is_suspended = false
        LIMIT 1
      `,
      [code],
    );
    const name = String(rows[0]?.fullName ?? '').trim();
    return name ? name.split(/\s+/)[0] : null;
  }

  async findPendingRequestsPage(userId: string, box: FriendRequestBox, page: number) {
    const offset = (page - 1) * PAGE_SIZE;
    const mine = box === 'in' ? 'fr.receiver_id' : 'fr.sender_id';
    const other = box === 'in' ? 'fr.sender_id' : 'fr.receiver_id';

    return AppDataSource.query(
      `
        SELECT
          COUNT(*) OVER() AS "totalCount",
          fr.id AS "id",
          fr.message AS "message",
          fr.status AS "status",
          fr.created_at AS "createdAt",
          ${other} AS "otherUserId"
        FROM friend_requests fr
        JOIN users u ON u.id = ${other}
        WHERE ${mine} = $1
          AND fr.status = 'pending'
          AND ${visibleUserSql('u', '$1')}
        ORDER BY fr.created_at DESC
        LIMIT $2
        OFFSET $3
      `,
      [userId, PAGE_SIZE, offset],
    );
  }

  async findFriendsPage(userId: string, page: number) {
    const offset = (page - 1) * PAGE_SIZE;

    return AppDataSource.query(
      `
        SELECT
          COUNT(*) OVER() AS "totalCount",
          fr.id AS "id",
          fr.conversation_id AS "conversationId",
          COALESCE(fr.responded_at, fr.created_at) AS "since",
          u.id AS "otherUserId"
        FROM friend_requests fr
        JOIN users u ON u.id = CASE WHEN fr.sender_id = $1 THEN fr.receiver_id ELSE fr.sender_id END
        WHERE (fr.sender_id = $1 OR fr.receiver_id = $1)
          AND fr.status = 'accepted'
          AND ${visibleUserSql('u', '$1')}
        ORDER BY COALESCE(fr.responded_at, fr.created_at) DESC
        LIMIT $2
        OFFSET $3
      `,
      [userId, PAGE_SIZE, offset],
    );
  }
}

export const friendsRepository = new FriendsRepository();
