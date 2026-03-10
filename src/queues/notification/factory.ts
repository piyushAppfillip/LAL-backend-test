import { NotificationChannel } from '@/constants';
import { NotificationPayload } from './notification.producer';
import {
  INotificationHandler,
  ListNotificationHandler,
  PushNotificationHandler,
} from './notification.handlers';

export class NotificationHandlerFactory {
  private static push = new PushNotificationHandler();
  private static list = new ListNotificationHandler();

  static resolve(channel: NotificationChannel): INotificationHandler[] {
    switch (channel) {
      case 'push':
        return [this.push];
      case 'list':
        return [this.list];
      case 'both':
        return [this.push, this.list];
    }
  }

  static async execute(payload: NotificationPayload): Promise<void> {
    const handlers = this.resolve(payload.channel);
    const results = await Promise.allSettled(handlers.map((handler) => handler.handle(payload)));

    const failures = results
      .map((result, i) => ({ result, handler: handlers[i].constructor.name }))
      .filter(({ result }) => result.status === 'rejected');

    if (failures.length > 0) {
      failures.forEach(({ result, handler }) => {
        console.log(
          `❌ Handler [${handler}] failed for job (type: ${payload.type}, recipient: ${payload.recipientId}):`,
          (result as PromiseRejectedResult).reason,
        );
      });
    }

    /* ***** Only throw if all handlers failed, partial success is still a success ***** */
    if (failures.length === handlers.length) {
      throw new Error(`All handlers failed for payload type: ${payload.type}`);
    }
  }
}
