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

    const tokens = await notificationTokenService.findTokensByUserId(recipientId);

    if (!tokens.length) {
      console.log(`⚠️ No FCM tokens for user ${recipientId}, skipping push`);
      return;
    }

    await admin.messaging().sendEachForMulticast({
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

    console.log(`📲 Push sent to user ${recipientId}`);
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
