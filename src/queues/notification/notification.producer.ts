import { notificationQueue } from './notification.queue';
import { NotificationChannel, NotificationType } from '@/constants';

export interface NotificationPayload {
  senderId?: string;
  senderName?: string;
  recipientId: string;
  type: NotificationType;
  channel: NotificationChannel;
  data: {
    title: string;
    body: string;
    [key: string]: any;
  };
}

export class NotificationProducer {
  static async produce(payload: NotificationPayload): Promise<void> {
    try {
      await notificationQueue.add('send-notification', payload);
      console.log(`🔔 Queued ${payload.type} notification for user ${payload.recipientId}`);
    } catch (error) {
      console.error('Failed to queue notification:', error);
    }
  }
}
