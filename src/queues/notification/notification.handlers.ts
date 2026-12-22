import admin from '@/config/firebase.config';
import { userService } from '@/modules/user/service';
import { NotificationPayload } from './notification.producer';
import { notificationService } from '@/modules/notification/service';
import { notificationTokenService } from '@/modules/user/notification-tokens/service';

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
      return;
    }

    const result = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: {
        title: data.title,
        body: data.body,
      },
      data: {
        type: String(payload.type),
        ...(data.conversationId && { conversationId: data.conversationId }),
        ...(data.planId && { planId: String(data.planId) }),
      },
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
