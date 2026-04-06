import { Repository } from 'typeorm';
import { Conversation } from './model';
import { ENV } from '@/config/env.config';
import { ConversationFilters } from './types';
import { AppDataSource } from '@/config/data-source';

class ConversationRepository {
  private repository: Repository<Conversation>;

  constructor() {
    this.repository = AppDataSource.getRepository(Conversation);
  }

  async findConversationByUserDetails(userId: string, recipientId: string): Promise<any | null> {
    const query = `
      SELECT
        c.id AS "id",
        c.created_at AS "createdAt",
        
        u.id AS "userId",
        u.full_name AS "name",
        CASE 
          WHEN up.s3_key IS NOT NULL THEN $3 || '/' || up.s3_key
          ELSE NULL
        END AS "profilePicture"
        
      FROM conversations c
      INNER JOIN users u ON (
        CASE 
          WHEN c.user_1_id = $1 THEN u.id = c.user_2_id
          WHEN c.user_2_id = $1 THEN u.id = c.user_1_id
        END
      )
      LEFT JOIN user_photos up ON up.user_id = u.id AND up.is_primary = true
      
      WHERE (
        (c.user_1_id = $1 AND c.user_2_id = $2)
        OR (c.user_1_id = $2 AND c.user_2_id = $1)
      )
      
      GROUP BY c.id, u.id, up.s3_key
      LIMIT 1
    `;

    const result = await this.repository.query(query, [
      userId,
      recipientId,
      ENV.AWS.CLOUDFRONT.URL,
    ]);

    return result.length > 0 ? result[0] : null;
  }

  async findConversationByUserIds(user1Id: string, user2Id: string): Promise<Conversation | null> {
    return this.repository.findOne({
      where: [
        { user1: { id: user1Id }, user2: { id: user2Id } },
        { user1: { id: user2Id }, user2: { id: user1Id } },
      ],
      relations: ['user1', 'user2'],
    });
  }

  async save(user1Id: string, user2Id: string): Promise<Conversation> {
    const [sortedUser1, sortedUser2] = [user1Id, user2Id].sort();

    const result = await AppDataSource.query(
      `
      INSERT INTO conversations (user_1_id, user_2_id)
      VALUES ($1, $2)
      ON CONFLICT (user_1_id, user_2_id) DO UPDATE
        SET user_1_id = EXCLUDED.user_1_id  -- no-op, just to trigger RETURNING
      RETURNING *
    `,
      [sortedUser1, sortedUser2],
    );

    return result[0];
  }

  async findConversationsWithLastMessageByUserId(
    userId: string,
    filters: ConversationFilters,
  ): Promise<Conversation[]> {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const query = `
    SELECT
      COUNT(*) OVER() AS "totalCount",
      
      c.id AS conversation_id,
      u.id AS user_id,
      u.full_name,
      $2 || '/' || up.s3_key AS profile_picture,

      m.id AS last_message_id,
      m.message AS last_message,
      m.type AS last_message_type,
      m.status AS last_message_status,
      COALESCE(m.created_at,
        CASE
          WHEN c.user_1_id = $1 THEN c.user_1_chat_cleared_at
          WHEN c.user_2_id = $1 THEN c.user_2_chat_cleared_at
        END
      ) AS last_message_created_at,

      (
        SELECT COUNT(*)
        FROM messages msg
        WHERE msg.conversation_id = c.id
          AND msg.receiver_id = $1
          AND msg.status != 'seen'

          -- soft delete filter for unseen count
          AND msg.created_at > COALESCE(
            CASE
              WHEN c.user_1_id = $1 THEN c.user_1_chat_cleared_at
              WHEN c.user_2_id = $1 THEN c.user_2_chat_cleared_at
            END,
            '-infinity'
          )

          -- hide messages that fall inside ANY block window
          AND NOT EXISTS (
            SELECT 1
            FROM blocked_users bu2
            WHERE bu2.blocker_id = $1
              AND bu2.blocked_id = msg.sender_id
              AND msg.created_at >= bu2.blocked_at
              AND (
                bu2.unblocked_at IS NULL
                OR msg.created_at < bu2.unblocked_at
              )
          )
      ) AS unseen_message_count,

      -- check if current user blocked other user (any active block)
      EXISTS (
        SELECT 1
        FROM blocked_users bu
        WHERE bu.blocker_id = $1
          AND bu.blocked_id = u.id
          AND bu.is_active = true
      ) AS is_blocked,

      -- check if current user blocked by the other user
      EXISTS (
        SELECT 1
        FROM blocked_users bu
        WHERE bu.blocker_id = u.id
        AND bu.blocked_id = $1
        AND bu.is_active = true
      ) AS is_blocked_by_receiver,

      -- check if current user has removed other user
      EXISTS (
        SELECT 1
        FROM removed_users ru
        WHERE ru.remover_id = $1
        AND ru.removed_id = u.id
      ) AS is_removed,

      -- check if current user is removed by other user
      EXISTS (
        SELECT 1
        FROM removed_users ru
        WHERE ru.remover_id = u.id
        AND ru.removed_id = $1
      ) AS is_removed_by_receiver

    FROM conversations c

    JOIN users u ON u.id = CASE
      WHEN c.user_1_id = $1 THEN c.user_2_id
      ELSE c.user_1_id
    END

    LEFT JOIN user_photos up
      ON up.user_id = u.id
      AND up.is_primary = TRUE

    LEFT JOIN LATERAL (
      SELECT msg.*
      FROM messages msg
      WHERE msg.conversation_id = c.id

        -- soft delete filter for last message
        AND msg.created_at > COALESCE(
          CASE
            WHEN c.user_1_id = $1 THEN c.user_1_chat_cleared_at
            WHEN c.user_2_id = $1 THEN c.user_2_chat_cleared_at
          END,
          '-infinity'
        )

        -- hide messages that fall inside ANY block window
        AND NOT EXISTS (
          SELECT 1
          FROM blocked_users bu
          WHERE bu.blocker_id = $1
            AND bu.blocked_id = u.id
            AND msg.created_at >= bu.blocked_at
            AND (
              bu.unblocked_at IS NULL
              OR msg.created_at < bu.unblocked_at
            )
        )

      ORDER BY msg.created_at DESC
      LIMIT 1
    ) m ON TRUE

    WHERE (c.user_1_id = $1 OR c.user_2_id = $1)
      AND (
        $3::text IS NULL
        OR u.full_name ILIKE '%' || $3 || '%'
      )
        
      -- only show conversations that have at least 1 message ever
      AND EXISTS (
        SELECT 1 FROM messages msg WHERE msg.conversation_id = c.id
      )

    ORDER BY COALESCE(m.created_at,
        CASE
          WHEN c.user_1_id = $1 THEN c.user_1_chat_cleared_at
          WHEN c.user_2_id = $1 THEN c.user_2_chat_cleared_at
        END
      ) DESC NULLS LAST
    LIMIT $4
    OFFSET $5
  `;

    return AppDataSource.query(query, [
      userId,
      ENV.AWS.CLOUDFRONT.URL,
      filters.name ?? null, // $3
      limit, // $4
      offset, // $5
    ]);
  }

  async findConversationIdsByUserId(userId: string): Promise<string[]> {
    const conversations = await this.repository.find({
      where: [{ user1: { id: userId } }, { user2: { id: userId } }],
      select: ['id'],
    });

    return conversations.map((conversation) => conversation.id);
  }

  async deleteConversationById(userId: string, conversationId: string): Promise<void> {
    await AppDataSource.query(
      `
        UPDATE conversations
        SET
          user_1_chat_cleared_at = CASE WHEN user_1_id = $1 THEN NOW() ELSE user_1_chat_cleared_at END,
          user_2_chat_cleared_at = CASE WHEN user_2_id = $1 THEN NOW() ELSE user_2_chat_cleared_at END
        WHERE id = $2
          AND (user_1_id = $1 OR user_2_id = $1)
    `,
      [userId, conversationId],
    );
  }

  async isUserParticipant(userId: string, conversationId: string): Promise<boolean> {
    const result = await this.repository.findOne({
      where: [
        { id: conversationId, user1: { id: userId } },
        { id: conversationId, user2: { id: userId } },
      ],
      select: ['id'],
    });

    return !!result;
  }

  async findOtherParticipantId(userId: string, conversationId: string): Promise<string> {
    const result = await AppDataSource.query(
      `
    SELECT
      CASE
        WHEN c.user_1_id = $1 THEN c.user_2_id
        ELSE c.user_1_id
      END AS other_participant_id
    FROM conversations c
    WHERE c.id = $2
      AND (c.user_1_id = $1 OR c.user_2_id = $1)
    LIMIT 1;
    `,
      [userId, conversationId],
    );

    return result[0]?.other_participant_id ?? '';
  }
}

export const conversationRepository = new ConversationRepository();
