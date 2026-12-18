import { FindOperator, Repository } from 'typeorm';
import { Notification } from './model';
import { AppDataSource } from '@/config/data-source';
import { ENV } from '@/config/env.config';
import { NotificationType } from '@/constants';

class NotificationRepository {
  private repository: Repository<Notification>;

  constructor() {
    this.repository = AppDataSource.getRepository(Notification);
  }

  async save(data: Partial<Notification>) {
    const notification = this.repository.create(data);

    return this.repository.save(notification);
  }

  async findNotificationsByUserId(
    userId: string,
    languageCode: string,
    filters: { page: number; markRead?: boolean },
  ) {
    const limit = 10;
    const page = filters.page || 1;
    const offset = (page - 1) * limit;

    const languageMap: Record<string, { title: string; description: string }> = {
      en: { title: 'n.title_en', description: 'n.description_en' },
      es: { title: 'n.title_es', description: 'n.description_es' },
      ar: { title: 'n.title_ar', description: 'n.description_ar' },
      fr: { title: 'n.title_fr', description: 'n.description_fr' },
    };

    const lang = languageMap[languageCode] || languageMap['en'];

    const notifications = await AppDataSource.query(
      `
        SELECT
          COUNT(*) OVER() AS "totalCount",
          n.id,
          ${lang.title} AS "title",
          ${lang.description} AS "description",
          n.type,
          n.is_read AS "isRead",
          n.created_at AS "createdAt",
          r.id AS "recipientId",
          r.full_name AS "recipientName",
          s.id AS "senderId",
          s.full_name AS "senderName",
          CASE
            WHEN p.s3_key IS NOT NULL
            THEN $4 || '/' || p.s3_key
          END AS "senderPhoto",
          reac.match_score AS "matchScore"
        FROM notifications n
        LEFT JOIN users r ON r.id = n.recipient_id
        LEFT JOIN users s ON s.id = n.sender_id
        LEFT JOIN user_photos p ON p.user_id = s.id AND p.is_primary = true
        LEFT JOIN reactions reac ON reac.reaction_giver_id = $1
        AND reac.reaction_receiver_id = s.id
        WHERE n.recipient_id = $1
        ORDER BY n.created_at DESC
        LIMIT $2 OFFSET $3
    `,
      [userId, limit, offset, ENV.AWS.CLOUDFRONT.URL],
    );

    /* ***** Check if there are any unread notifications ***** */
    const hasUnread = notifications.some((n: any) => !n.isRead);

    /* ***** If there are unread notifications, mark all as read asynchronously.
     * Kept as the default for the current app; send markRead=false and call
     * POST /notification/read instead to control it. ***** */
    if (hasUnread && filters.markRead !== false) {
      this.markAllAsRead(userId).catch((err) => console.error('markAllAsRead failed:', err));
    }

    const total = notifications.length ? Number(notifications[0].totalCount) : 0;

    return { notifications, total: Number(total) };
  }

  async markAllAsRead(userId: string) {
    return this.repository
      .createQueryBuilder()
      .update(Notification)
      .set({
        isRead: true,
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('recipient_id = :userId', { userId })
      .andWhere('isRead = :isRead', { isRead: false })
      .execute();
  }

  async markAsReadByIds(userId: string, ids: string[]) {
    return this.repository
      .createQueryBuilder()
      .update(Notification)
      .set({
        isRead: true,
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .where('recipient_id = :userId', { userId })
      .andWhere('id IN (:...ids)', { ids })
      .andWhere('isRead = :isRead', { isRead: false })
      .execute();
  }

  async findBy(options: {
    sender: { id: string | undefined };
    recipient: { id: string };
    type: NotificationType;
    createdAt?: FindOperator<Date>;
  }): Promise<Notification | null> {
    return this.repository.findOne({
      where: {
        sender: { id: options.sender.id },
        recipient: { id: options.recipient.id },
        type: options.type,
        ...(options.createdAt && { createdAt: options.createdAt }),
      },
      relations: ['sender', 'recipient'],
    });
  }

  async updateCreatedAt(id: string): Promise<void> {
    await this.repository.update(id, { createdAt: new Date() });
  }
}

export const notificationRepository = new NotificationRepository();
