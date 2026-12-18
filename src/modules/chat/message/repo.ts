import { Message } from './model';
import { DeepPartial, Repository } from 'typeorm';
import { MessageStatus } from './enums';
import { ENV } from '@/config/env.config';
import { AppDataSource } from '@/config/data-source';

class MessageRepository {
  private repository: Repository<Message>;

  constructor() {
    this.repository = AppDataSource.getRepository(Message);
  }

  async save(data: Partial<Message>): Promise<Message> {
    const message = this.repository.create(data);
    return this.repository.save(message);
  }

  async saveMany(data: Partial<Message>[]): Promise<void> {
    await this.repository.insert(data);
  }

  async updateMessageStatusByMessageId(messageId: string, status: MessageStatus) {
    const result = await this.repository.update({ id: messageId }, { status });
    console.log(`DB update result for ${messageId}:`, result);

    return result;
  }

  async updateAllMessagesStatusByConversationId(
    conversationId: string,
    receiverId: string,
    status: MessageStatus,
  ): Promise<void> {
    await this.repository.update(
      {
        conversation: { id: conversationId as DeepPartial<any> },
        receiver: { id: receiverId as DeepPartial<any> },
      },
      { status },
    );
  }

  async findMessagesByConversationId(userId: string, conversationId: string): Promise<Message[]> {
    const messages = await AppDataSource.query(
      `
    SELECT
      m.id,
      m.sender_id,
      m.receiver_id,
      m.conversation_id,
      m.message,
      m.type,
      m.status,
      m.created_at,
      m.seen_at,
      CASE
        WHEN m.type IN ('image', 'video', 'audio')
             AND m.media IS NOT NULL
        THEN (
          SELECT json_agg($3 || '/' || key)
          FROM json_array_elements_text(m.media::json) AS key
        )
        ELSE m.media::json
      END AS media,

       -- check if current user blocked other user (latest active block)
      EXISTS (
        SELECT 1
        FROM blocked_users bu
        WHERE bu.blocker_id = $1
          AND bu.blocked_id = CASE
            WHEN m.sender_id = $1 THEN m.receiver_id
            ELSE m.sender_id
          END
          AND bu.is_active = true
        ORDER BY bu.blocked_at DESC
        LIMIT 1
      ) AS has_blocked,

      -- check if current user is blocked by other user (latest active block)
      EXISTS (
        SELECT 1
        FROM blocked_users bu
        WHERE bu.blocker_id = CASE
        WHEN m.sender_id = $1 THEN m.receiver_id
        ELSE m.sender_id
        END
        AND bu.blocked_id = $1
        AND bu.is_active = true
        ORDER BY bu.blocked_at DESC
        LIMIT 1
      ) AS is_blocked_by_receiver,

      -- check if current user has removed other user
      EXISTS (
        SELECT 1
        FROM removed_users ru
        WHERE ru.remover_id = $1
          AND ru.removed_id = CASE
            WHEN m.sender_id = $1 THEN m.receiver_id
            ELSE m.sender_id
          END
      ) AS has_removed,

      -- check if current user is removed by other user
      EXISTS (
        SELECT 1
        FROM removed_users ru
        WHERE ru.remover_id = CASE
            WHEN m.sender_id = $1 THEN m.receiver_id
            ELSE m.sender_id
          END
          AND ru.removed_id = $1
      ) AS is_removed_by_receiver

    FROM messages m

    JOIN conversations c ON c.id = m.conversation_id

    WHERE m.conversation_id = $2
      AND (c.user_1_id = $1 OR c.user_2_id = $1)
      
      -- soft delete filter: only show messages after the user deleted the chat
      AND m.created_at > COALESCE(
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
          AND bu.blocked_id = CASE
            WHEN m.sender_id = $1 THEN m.receiver_id
            ELSE m.sender_id
          END
          AND m.created_at >= bu.blocked_at
          AND (
            bu.unblocked_at IS NULL
            OR m.created_at < bu.unblocked_at
          )
      )

    ORDER BY m.created_at DESC;
    `,
      [userId, conversationId, ENV.AWS.CLOUDFRONT.URL],
    );

    return messages;
  }

  /* ***** Deletes a message only if this user sent it. Returns its conversation id, or null when
   * there is no such message from this user (wrong id, someone else's message, or not saved yet). ***** */
  async deleteOwnMessage(messageId: string, senderId: string): Promise<string | null> {
    const result = await this.repository
      .createQueryBuilder()
      .delete()
      .from(Message)
      .where('id = :messageId', { messageId })
      .andWhere('sender_id = :senderId', { senderId })
      .returning('conversation_id')
      .execute();

    return result.raw?.[0]?.conversation_id ?? null;
  }
}

export const messageRepository = new MessageRepository();
