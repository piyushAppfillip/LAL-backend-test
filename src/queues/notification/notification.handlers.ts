import admin from '@/config/firebase.config';
import { userService } from '@/modules/user/service';
import { NotificationPayload } from './notification.producer';
import { notificationService } from '@/modules/notification/service';

export interface INotificationHandler {
  handle(payload: NotificationPayload): Promise<void>;
}

export class PushNotificationHandler implements INotificationHandler {
  async handle(payload: NotificationPayload): Promise<void> {
    const { recipientId, data } = payload;

    const receiver = await userService.getFcmTokenByUserId(recipientId);

    if (!receiver?.fcmToken) {
      console.log(`⚠️ No FCM token for user ${recipientId}, skipping push`);
      return;
    }

    await admin.messaging().send({
      token: receiver.fcmToken,
      notification: {
        title: data.title,
        body: data.body,
      },
    });

    console.log(`📲 Push sent to user ${recipientId}`);
  }
}

export class ListNotificationHandler implements INotificationHandler {
  async handle(payload: NotificationPayload): Promise<void> {
    const { senderId, recipientId, type, data } = payload;

    await notificationService.save({
      senderId,
      recipientId,
      title: data.title,
      description: data.body,
      type,
    });

    console.log(`🗂️  Notification saved to DB for user ${recipientId}`);
  }
}
