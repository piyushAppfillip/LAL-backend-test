import { Platform } from '../enums';
import { SubscriptionWebhook } from './index';
import { AppleWebhookService } from './apple-webhook';
import { GoogleWebhookService } from './google-webhook';

const webhookHandlers: Partial<Record<Platform, SubscriptionWebhook>> = {
  [Platform.ANDROID]: new GoogleWebhookService(),
  [Platform.IOS]: new AppleWebhookService(),
};

export class SubscriptionWebhookFactory {
  static get(platform: Platform): SubscriptionWebhook {
    const handler = webhookHandlers[platform];
    if (!handler) throw new Error(`No webhook handler found for platform: ${platform}`);
    return handler;
  }
}
