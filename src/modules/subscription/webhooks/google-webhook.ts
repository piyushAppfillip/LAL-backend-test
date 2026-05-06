import path from 'path';
import { google } from 'googleapis';
import { MessageUtil } from '@/utils';
import { SubscriptionWebhook } from '.';
import { SubscriptionStatus } from '../enums';
import { NotificationType } from '@/constants';
import { subscriptionRepository } from '../repo';
import { userService } from '@/modules/user/service';
import { SUBSCRIPTION_NOTIFICATION_MESSAGES } from '../message';
import { NotificationProducer } from '@/queues/notification/notification.producer';

/* ***** Notification types from Google Play ***** */
enum GoogleNotificationType {
  SUBSCRIPTION_RECOVERED = 1 /* ***** recovered from account hold ***** */,
  SUBSCRIPTION_RENEWED = 2 /* ***** renewed successfully ***** */,
  SUBSCRIPTION_CANCELED = 3 /* ***** user cancelled ***** */,
  SUBSCRIPTION_PURCHASED = 4 /* ***** new purchase ***** */,
  SUBSCRIPTION_ON_HOLD = 5 /* ***** payment failed, on hold ***** */,
  SUBSCRIPTION_IN_GRACE_PERIOD = 6 /* ***** payment failed, in grace period ***** */,
  SUBSCRIPTION_RESTARTED = 7 /* ***** user re-enabled cancelled subscription ***** */,
  SUBSCRIPTION_PRICE_CHANGE = 8 /* ***** price change confirmed ***** */,
  SUBSCRIPTION_DEFERRED = 9 /* ***** renewal deferred ***** */,
  SUBSCRIPTION_PAUSED = 10 /* ***** subscription paused ***** */,
  SUBSCRIPTION_PAUSE_SCHEDULE_CHANGED = 11,
  SUBSCRIPTION_REVOKED = 12 /* ***** subscription revoked ***** */,
  SUBSCRIPTION_EXPIRED = 13 /* ***** subscription expired ***** */,
}

const keyFilePath = path.resolve(
  __dirname,
  '../../../private-keys/in-app-purchase/lookalikematch-5f22e16df54d.json',
);

const auth = new google.auth.GoogleAuth({
  keyFile: keyFilePath,
  scopes: ['https://www.googleapis.com/auth/androidpublisher'],
});

const androidpublisher = google.androidpublisher({ version: 'v3', auth });

export class GoogleWebhookService implements SubscriptionWebhook {
  async handle(body: any): Promise<void> {
    // Pub/Sub wraps the message in base64
    if (!body?.message?.data) {
      console.warn('[Google Webhook] No message data');
      return;
    }

    // Decode base64 Pub/Sub message
    const decoded = Buffer.from(body.message.data, 'base64').toString('utf8');
    const payload = JSON.parse(decoded);

    console.log('[Google Webhook]', JSON.stringify(payload));

    /* ***** Google sends either subscriptionNotification or oneTimeProductNotification ***** */
    const notification = payload.subscriptionNotification;
    if (!notification) {
      console.warn('[Google Webhook] Not a subscription notification, skipping');
      return;
    }

    const { purchaseToken, subscriptionId, notificationType } = notification;

    /* ***** Re-fetch latest state from Google API ***** */
    const latestData = await this.fetchLatestSubscription(subscriptionId, purchaseToken);

    if (!latestData.orderId) {
      console.warn('[Google Webhook] No orderId in Google response, skipping');
      return;
    }

    const subscription = await subscriptionRepository.findByOriginalTransactionId(
      latestData.orderId,
    );

    if (!subscription) {
      console.warn(`[Google Webhook] Subscription not found: ${latestData.orderId}`);
      return;
    }

    switch (notificationType) {
      /* ***** Purchased successfully ***** */
      case GoogleNotificationType.SUBSCRIPTION_PURCHASED: {
        const notificationSettings =
          await userService.getNotificationSettingsByOriginalTransactionId(latestData.orderId);

        if (notificationSettings?.isSubscriptionNotificationEnabled) {
          await NotificationProducer.produce({
            recipientId: notificationSettings.userId,
            type: NotificationType.SUBSCRIPTION_STARTED,
            channel: 'list',
            data: {
              title: MessageUtil.getLocalizedMessage(
                SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_STARTED.TITLE,
                notificationSettings.preferredLang,
              ),
              body: MessageUtil.getLocalizedMessage(
                SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_STARTED.BODY,
                notificationSettings.preferredLang,
              ),
            },
          });
        }

        subscription.status = SubscriptionStatus.ACTIVE;
        subscription.autoRenewStatus = true;
        subscription.cancelledAt = null;
        subscription.billingCycleStart = new Date(Number(latestData.startTimeMillis));
        subscription.billingCycleEnd = new Date(Number(latestData.expiryTimeMillis));
        break;
      }

      /* ***** Renewed successfully ***** */
      case GoogleNotificationType.SUBSCRIPTION_RENEWED:
      case GoogleNotificationType.SUBSCRIPTION_RECOVERED:
      case GoogleNotificationType.SUBSCRIPTION_RESTARTED: {
        const notificationSettings =
          await userService.getNotificationSettingsByOriginalTransactionId(latestData.orderId);

        if (notificationSettings?.isSubscriptionNotificationEnabled) {
          await NotificationProducer.produce({
            recipientId: notificationSettings.userId,
            type: NotificationType.SUBSCRIPTION_RENEWED,
            channel: 'list',
            data: {
              title: MessageUtil.getLocalizedMessage(
                SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_RENEWED.TITLE,
                notificationSettings.preferredLang,
              ),
              body: MessageUtil.getLocalizedMessage(
                SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_RENEWED.BODY,
                notificationSettings.preferredLang,
              ),
            },
          });
        }

        subscription.status = SubscriptionStatus.ACTIVE;
        subscription.autoRenewStatus = true;
        subscription.cancelledAt = null;
        subscription.billingCycleStart = new Date(Number(latestData.startTimeMillis));
        subscription.billingCycleEnd = new Date(Number(latestData.expiryTimeMillis));
        break;
      }

      /* ***** User cancelled — still active until billingCycleEnd ***** */
      case GoogleNotificationType.SUBSCRIPTION_CANCELED: {
        subscription.status = SubscriptionStatus.CANCELLED;
        subscription.autoRenewStatus = false;
        subscription.cancelledAt = new Date();
        /* ***** billingCycleEnd stays untouched access continues until then ***** */
        break;
      }

      /* ***** Payment failed grace period (still has access) ***** */
      case GoogleNotificationType.SUBSCRIPTION_IN_GRACE_PERIOD: {
        subscription.status = SubscriptionStatus.ACTIVE; // still active during grace
        console.warn(`[Google Webhook] Subscription ${subscription.id} in grace period`);
        break;
      }

      /* ***** Payment failed — on hold (no access) ***** */
      case GoogleNotificationType.SUBSCRIPTION_ON_HOLD: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        break;
      }

      /* ***** Fully expired ***** */
      case GoogleNotificationType.SUBSCRIPTION_EXPIRED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        break;
      }

      case GoogleNotificationType.SUBSCRIPTION_REVOKED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        subscription.cancelledAt = new Date();
        break;
      }

      /* ***** Paused ***** */
      case GoogleNotificationType.SUBSCRIPTION_PAUSED: {
        subscription.status = SubscriptionStatus.CANCELLED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        break;
      }

      default:
        console.log(`[Google Webhook] Unhandled type: ${notificationType}`);
        return;
    }

    await subscriptionRepository.save(subscription);
    console.log(`[Google Webhook] Subscription ${subscription.id} → ${subscription.status}`);
  }

  /* ***** Re-fetch from Google API to get the absolute latest state ***** */
  private async fetchLatestSubscription(subscriptionId: string, purchaseToken: string) {
    const response = await androidpublisher.purchases.subscriptions.get({
      packageName: process.env.GOOGLE_PACKAGE_NAME!,
      subscriptionId,
      token: purchaseToken,
    });

    const data = response.data;
    if (!data.orderId || !data.expiryTimeMillis) {
      throw new Error('Invalid subscription data from Google');
    }

    return data;
  }
}
