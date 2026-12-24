import admin from '@/config/firebase.config';
import { userService } from '@/modules/user/service';
import { NotificationPayload } from './notification.producer';
import { notificationService } from '@/modules/notification/service';
import { notificationTokenService } from '@/modules/user/notification-tokens/service';
import { AppDataSource } from '@/config/data-source';
import { ENV } from '@/config/env.config';
import { logPush } from './push-log';

export interface INotificationHandler {
  handle(payload: NotificationPayload): Promise<void>;
}

export class PushNotificationHandler implements INotificationHandler {
  async handle(payload: NotificationPayload): Promise<void> {
    const { recipientId, data } = payload;

    const saved = await notificationTokenService.findTokensByUserId(recipientId);
    const tokens = await PushNotificationHandler.repairTokens(recipientId, saved);

    if (!tokens.length) {
      console.log(`⚠️ No FCM tokens for user ${recipientId}, skipping push`);
      await logPush({ userId: recipientId, type: String(payload.type), devices: 0, errors: 'no_device' });
      return;
    }

    /* ***** Android gets a data-only push so the app draws it itself: the sender's photo, and messages from one chat
     * stacked in one notification. iPhones still get a normal alert from Apple. Every value must be a string. ***** */
    const senderImage = payload.senderId ? await PushNotificationHandler.photoOf(payload.senderId) : null;
    const fields: Record<string, string> = {
      type: String(payload.type),
      title: String(data.title ?? ''),
      body: String(data.body ?? ''),
      ...(data.conversationId && { conversationId: String(data.conversationId) }),
      ...(data.planId && { planId: String(data.planId) }),
      ...(payload.senderId && { senderId: String(payload.senderId) }),
      ...(payload.senderName && { senderName: String(payload.senderName) }),
      ...(senderImage && { senderImage }),
    };

    let result;
    try {
      result = await admin.messaging().sendEachForMulticast({
      tokens,
      data: fields,
      android: { priority: 'high' },
      apns: {
        payload: { aps: { alert: { title: fields.title, body: fields.body }, sound: 'default' } },
      },
    });
    } catch (err: any) {
      await logPush({ userId: recipientId, type: String(payload.type), devices: tokens.length, failed: tokens.length, errors: String(err?.code || err?.message || 'send_failed') });
      throw err;
    }
    await logPush({
      userId: recipientId,
      type: String(payload.type),
      devices: tokens.length,
      delivered: result.successCount,
      failed: result.failureCount,
      errors: [...new Set(result.responses.filter((r) => !r.success).map((r) => r.error?.code || 'unknown'))].join(',') || null,
    });

    /* ***** Firebase answers per device: log what it said, so a push that never arrives can be traced. ***** */
    const errors = result.responses
      .map((r, i) => (r.success ? null : `device ${i + 1}/${tokens.length} (…${String(tokens[i]).slice(-6)}): ${r.error?.code}`))
      .filter(Boolean);
    console.log(
      `📲 Push to user ${recipientId}: ${result.successCount} delivered to Firebase, ${result.failureCount} failed${errors.length ? ' — ' + errors.join('; ') : ''}`,
    );

    /* ***** Firebase says these phones are gone (app removed, or the token was replaced): forget them. ***** */
    const dead = ['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'];
    await Promise.all(
      result.responses.map((r, i) =>
        !r.success && dead.includes(r.error?.code ?? '')
          ? notificationTokenService.deleteByTokenAndUserId(recipientId, tokens[i]).catch(() => null)
          : null,
      ),
    );
  }

  /* ***** The sender's main photo, as a full link, or null when they have none. ***** */
  static async photoOf(userId: string): Promise<string | null> {
    try {
      const rows = await AppDataSource.query(
        'SELECT s3_key FROM user_photos WHERE user_id = $1 AND is_primary = true LIMIT 1',
        [userId],
      );
      return rows[0]?.s3_key ? `${ENV.AWS.CLOUDFRONT.URL}/${rows[0].s3_key}` : null;
    } catch {
      return null;
    }
  }

  /* ***** Tokens saved before the fix look like '{"fcmToken":"…"}'. Save the real token instead and
   * drop the wrapped copy; returns each real token once. ***** */
  static async repairTokens(userId: string, saved: string[]): Promise<string[]> {
    const out = new Set<string>();
    for (const raw of saved) {
      let token = raw;
      if (raw.startsWith('{')) {
        try {
          token = JSON.parse(raw)?.fcmToken ?? '';
        } catch {
          token = '';
        }
        if (token) await notificationTokenService.updateToken(userId, token).catch(() => null);
        await notificationTokenService.deleteByTokenAndUserId(userId, raw).catch(() => null);
      }
      if (token) out.add(token);
    }
    return [...out];
  }
}

export class ListNotificationHandler implements INotificationHandler {
  async handle(payload: NotificationPayload): Promise<void> {
    const { senderId, senderName, recipientId, type, data } = payload;

    await notificationService.save({
      senderId,
      senderName,
      recipientId,
      title: data.title,
      description: data.body,
      type,
    });

    console.log(`🗂️  Notification saved to DB for user ${recipientId}`);
  }
}
