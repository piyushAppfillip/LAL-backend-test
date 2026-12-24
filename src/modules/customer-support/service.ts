import { EmailUtil } from '@/utils';
import { CustomerSupportDTO } from './dto';
import { ENV } from '@/config/env.config';
import { NotificationType } from '@/constants';
import { AppDataSource } from '@/config/data-source';
import { BadRequestException } from '@/exceptions';
import { SupportMessage, SupportStatus } from './model';
import { NotificationProducer } from '@/queues/notification/notification.producer';

const PAGE_SIZE = 10;

class CustomerSupportService {
  private repo() {
    return AppDataSource.getRepository(SupportMessage);
  }

  /* ***** Saves the message (so the admin panel can answer it), then emails the support inbox.
   * The email is extra: if it fails, the message is still saved and the person is told it was sent. ***** */
  async sendSupportMessage(data: CustomerSupportDTO, userId?: string): Promise<SupportMessage> {
    let name = data.name?.trim();
    let email = data.email?.trim();
    if (userId && (!name || !email)) {
      const [u] = await AppDataSource.query('SELECT full_name, email FROM users WHERE id = $1', [userId]);
      name = name || u?.full_name || 'LookAlike user';
      email = email || u?.email;
    }
    if (!email) throw new BadRequestException('Email is required');
    /* ***** Public route: at most 5 messages an hour from one email address. ***** */
    const [{ n }] = await AppDataSource.query(
      `SELECT COUNT(*)::int AS n FROM support_messages WHERE lower(email) = lower($1) AND created_at > NOW() - INTERVAL '1 hour'`,
      [email],
    );
    if (n >= 5) throw new BadRequestException('Too many messages. Please try again in an hour.');
    const saved = await this.repo().save(
      this.repo().create({
        userId: userId ?? null,
        name: (name || 'LookAlike user').slice(0, 100),
        email: email.slice(0, 255),
        topic: data.topic?.trim().slice(0, 40) || null,
        message: data.message.trim(),
        status: 'open',
      }),
    );
    try {
      await EmailUtil.sendCustomerSupportEmail(saved.name, saved.email, data.topic ? `[${data.topic}] ${saved.message}` : saved.message);
    } catch (err) {
      console.error('[Support] email to the support inbox failed (message is saved):', err);
    }
    return saved;
  }

  /*   --------------------------------------------------------------------------
   *  FOR ADMIN
   *  --------------------------------------------------------------------------
   */
  async adminList(filters: { page: number; status?: SupportStatus; search?: string }) {
    const offset = (filters.page - 1) * PAGE_SIZE;
    const rows = await AppDataSource.query(
      `
      SELECT COUNT(*) OVER() AS "totalCount",
        m.id, m.user_id AS "userId", m.name, m.email, m.topic, m.message, m.status, m.reply,
        m.replied_at AS "repliedAt", m.replied_by AS "repliedBy", m.created_at AS "createdAt",
        (SELECT $4 || '/' || ph.s3_key FROM user_photos ph WHERE ph.user_id = m.user_id AND ph.is_primary = true LIMIT 1) AS "image",
        (u.id IS NOT NULL) AS "userExists",
        (SELECT COUNT(*) FROM support_messages o WHERE o.email = m.email)::int AS "fromThisPerson"
      FROM support_messages m
      LEFT JOIN users u ON u.id = m.user_id
      WHERE ($1::text IS NULL OR m.status = $1)
        AND ($2::text IS NULL OR m.name ILIKE '%' || $2 || '%' OR m.email ILIKE '%' || $2 || '%'
             OR m.message ILIKE '%' || $2 || '%' OR m.topic ILIKE '%' || $2 || '%')
      ORDER BY (m.status = 'open') DESC, m.created_at DESC, m.id
      LIMIT ${PAGE_SIZE} OFFSET $3
      `,
      [filters.status ?? null, filters.search ?? null, offset, ENV.AWS.CLOUDFRONT.URL],
    );
    const [counts] = await AppDataSource.query(`
      SELECT COUNT(*) FILTER (WHERE status = 'open')::int AS "open",
             COUNT(*) FILTER (WHERE status = 'answered')::int AS "answered",
             COUNT(*) FILTER (WHERE status = 'closed')::int AS "closed",
             COUNT(*)::int AS "all"
      FROM support_messages`);
    const total = rows.length ? Number(rows[0].totalCount) : 0;
    const totalPages = Math.ceil(total / PAGE_SIZE);
    return {
      counts,
      data: rows.map(({ totalCount, ...r }: any) => r),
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

  async adminSetStatus(id: string, status: SupportStatus) {
    const m = await this.repo().findOne({ where: { id } });
    if (!m) throw new BadRequestException('Message not found');
    m.status = status;
    return this.repo().save(m);
  }

  /* ***** Answer a message: saved here, emailed to the person, and shown in their app notifications. ***** */
  async adminReply(id: string, reply: string, adminName: string) {
    const m = await this.repo().findOne({ where: { id } });
    if (!m) throw new BadRequestException('Message not found');
    m.reply = reply.trim();
    m.repliedAt = new Date();
    m.repliedBy = (adminName || 'Admin').slice(0, 100);
    m.status = 'answered';
    const saved = await this.repo().save(m);

    let emailed = false;
    try {
      await EmailUtil.sendSupportReplyEmail(m.name, m.email, m.reply, m.message);
      emailed = true;
    } catch (err) {
      console.error('[Support] reply email failed (reply is saved):', err);
    }
    let notified = false;
    if (m.userId) {
      const [u] = await AppDataSource.query('SELECT 1 FROM users WHERE id = $1', [m.userId]);
      if (u) {
        await NotificationProducer.produce({
          recipientId: m.userId,
          type: NotificationType.SUPPORT_REPLY,
          channel: 'both',
          data: { title: 'LookAlike support', body: m.reply.length > 180 ? m.reply.slice(0, 177) + '…' : m.reply },
        });
        notified = true;
      }
    }
    return { message: saved, emailed, notified };
  }
}

export const customerSupportService = new CustomerSupportService();
