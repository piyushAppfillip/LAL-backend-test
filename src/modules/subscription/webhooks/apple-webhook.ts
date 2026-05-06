import { MessageUtil } from '@/utils';
import { SubscriptionWebhook } from '.';
import { SubscriptionStatus } from '../enums';
import { NotificationType } from '@/constants';
import { subscriptionRepository } from '../repo';
import { userService } from '@/modules/user/service';
import { SUBSCRIPTION_NOTIFICATION_MESSAGES } from '../message';
import { NotificationProducer } from '@/queues/notification/notification.producer';

/* ***** Notification types from App Store Server Notifications V2 ***** */
enum AppleNotificationType {
  /* ***** New subscription purchased ***** */
  SUBSCRIBED = 'SUBSCRIBED',
  /* ***** Subscription renewed successfully ***** */
  DID_RENEW = 'DID_RENEW',
  /* ***** Billing failed, subscription expired ***** */
  DID_FAIL_TO_RENEW = 'DID_FAIL_TO_RENEW',
  /* ***** Subscription recovered from billing retry ***** */
  DID_CHANGE_RENEWAL_STATUS = 'DID_CHANGE_RENEWAL_STATUS',
  /* ***** Subscription expired (after cancellation or billing failure) ***** */
  EXPIRED = 'EXPIRED',
  /* ***** Refund issued ***** */
  REFUND = 'REFUND',
  /* ***** Grace period started ***** */
  GRACE_PERIOD_EXPIRED = 'GRACE_PERIOD_EXPIRED',
  /* ***** Subscription offer redeemed ***** */
  OFFER_REDEEMED = 'OFFER_REDEEMED',
  /* ***** Price increase consent ***** */
  PRICE_INCREASE = 'PRICE_INCREASE',
  /* ***** Renewal info updated ***** */
  RENEWAL_EXTENDED = 'RENEWAL_EXTENDED',
  /* ***** One-time consumable refunded ***** */
  CONSUMPTION_REQUEST = 'CONSUMPTION_REQUEST',
  /* ***** Revoked (e.g. family sharing) ***** */
  REVOKE = 'REVOKE',
  /* ***** Test notification ***** */
  TEST = 'TEST',
}

/* ***** Subtypes that refine the notification type ***** */
enum AppleSubtype {
  /* ***** DID_CHANGE_RENEWAL_STATUS: user turned off auto-renew ***** */
  AUTO_RENEW_DISABLED = 'AUTO_RENEW_DISABLED',
  /* ***** DID_CHANGE_RENEWAL_STATUS: user turned on auto-renew ***** */
  AUTO_RENEW_ENABLED = 'AUTO_RENEW_ENABLED',
  /* ***** SUBSCRIBED / DID_RENEW: from billing retry ***** */
  BILLING_RECOVERY = 'BILLING_RECOVERY',
  /* ***** DID_FAIL_TO_RENEW: currently in billing retry ***** */
  BILLING_RETRY = 'BILLING_RETRY',
  /* ***** EXPIRED: failed to renew after grace period ***** */
  BILLING_PERIOD = 'BILLING_PERIOD',
  /* ***** SUBSCRIBED: first-time subscription (vs. re-subscribe) ***** */
  INITIAL_BUY = 'INITIAL_BUY',
  /* ***** EXPIRED: user downgraded ***** */
  DOWNGRADE = 'DOWNGRADE',
  /* ***** SUBSCRIBED: re-subscribed ***** */
  RESUBSCRIBE = 'RESUBSCRIBE',
  /* ***** EXPIRED: user voluntarily cancelled ***** */
  VOLUNTARY = 'VOLUNTARY',
  /* ***** PRICE_INCREASE: user accepted ***** */
  ACCEPTED = 'ACCEPTED',
  /* ***** PRICE_INCREASE: user hasn't responded ***** */
  PENDING = 'PENDING',
  /* ***** DID_FAIL_TO_RENEW: in grace period ***** */
  GRACE_PERIOD = 'GRACE_PERIOD',
}

/* ***** Decoded JWT payload from Apple ***** */
interface AppleTransactionInfo {
  originalTransactionId: string;
  transactionId: string;
  productId: string;
  purchaseDate: number; // milliseconds
  expiresDate: number; // milliseconds
  isInBillingRetryPeriod?: boolean;
  isUpgraded?: boolean;
  revocationDate?: number;
  revocationReason?: number;
}

interface AppleRenewalInfo {
  originalTransactionId: string;
  autoRenewStatus: number; // 1 = on, 0 = off
  autoRenewProductId: string;
  isInBillingRetryPeriod?: boolean;
  gracePeriodExpiresDate?: number;
  expirationIntent?: number;
}

interface AppleSignedPayload {
  notificationType: AppleNotificationType;
  subtype?: AppleSubtype;
  data: {
    signedTransactionInfo: string; // JWT
    signedRenewalInfo: string; // JWT
    environment: 'Sandbox' | 'Production';
    appAppleId: number;
    bundleId: string;
  };
  version: string;
  signedDate: number;
  notificationUUID: string;
}

/* ***** Decode JWT payload without verifying signature (payload is public) ***** */
function decodeJwtPayload<T>(token: string): T {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }
  const payload = parts[1];
  // Base64url → base64
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(base64, 'base64').toString('utf8');
  return JSON.parse(json) as T;
}

export class AppleWebhookService implements SubscriptionWebhook {
  async handle(body: any): Promise<void> {
    /* ***** Apple sends a signedPayload JWT at the top level ***** */
    if (!body?.signedPayload) {
      console.warn('[Apple Webhook] No signedPayload in request body');
      return;
    }

    /* ***** Decode the outer signed notification envelope ***** */
    let notification: AppleSignedPayload;
    try {
      notification = decodeJwtPayload<AppleSignedPayload>(body.signedPayload);
    } catch (err) {
      console.error('[Apple Webhook] Failed to decode signedPayload', err);
      return;
    }

    console.log(
      '[Apple Webhook]',
      JSON.stringify({
        type: notification.notificationType,
        subtype: notification.subtype,
        uuid: notification.notificationUUID,
      }),
    );

    /* ***** Skip test notifications ***** */
    if (notification.notificationType === AppleNotificationType.TEST) {
      console.log('[Apple Webhook] Test notification received, skipping');
      return;
    }

    /* ***** Decode inner transaction and renewal JWTs ***** */
    let transactionInfo: AppleTransactionInfo;
    let renewalInfo: AppleRenewalInfo;

    try {
      transactionInfo = decodeJwtPayload<AppleTransactionInfo>(
        notification.data.signedTransactionInfo,
      );
      renewalInfo = decodeJwtPayload<AppleRenewalInfo>(notification.data.signedRenewalInfo);
    } catch (err) {
      console.error('[Apple Webhook] Failed to decode transaction/renewal info', err);
      return;
    }

    const { originalTransactionId } = transactionInfo;

    /* ***** Look up subscription by Apple's originalTransactionId ***** */
    const subscription =
      await subscriptionRepository.findByOriginalTransactionId(originalTransactionId);

    if (!subscription) {
      console.warn(`[Apple Webhook] Subscription not found: ${originalTransactionId}`);
      return;
    }

    const { notificationType, subtype } = notification;

    switch (notificationType) {
      /* ***** New purchase or re-subscribe ***** */
      case AppleNotificationType.SUBSCRIBED: {
        const notificationSettings =
          await userService.getNotificationSettingsByOriginalTransactionId(originalTransactionId);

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
        subscription.autoRenewStatus = renewalInfo.autoRenewStatus === 1;
        subscription.cancelledAt = null;
        subscription.billingCycleStart = new Date(transactionInfo.purchaseDate);
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate);
        break;
      }

      /* ***** Successfully renewed (including recovery from billing retry) ***** */
      case AppleNotificationType.DID_RENEW: {
        const notificationSettings =
          await userService.getNotificationSettingsByOriginalTransactionId(originalTransactionId);

        if (notificationSettings?.isSubscriptionNotificationEnabled) {
          await NotificationProducer.produce({
            recipientId: notificationSettings.userId,
            type: NotificationType.SUBSCRIPTION_STARTED,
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
        subscription.billingCycleStart = new Date(transactionInfo.purchaseDate);
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate);
        break;
      }

      /* ***** Renewal failed — either in grace period or billing retry ***** */
      case AppleNotificationType.DID_FAIL_TO_RENEW: {
        if (subtype === AppleSubtype.GRACE_PERIOD) {
          /* ***** Still has access during grace period ***** */
          subscription.status = SubscriptionStatus.ACTIVE;
          if (renewalInfo.gracePeriodExpiresDate) {
            subscription.billingCycleEnd = new Date(renewalInfo.gracePeriodExpiresDate);
          }
          console.warn(`[Apple Webhook] Subscription ${subscription.id} in grace period`);
        } else {
          /* ***** Billing retry — no access ***** */
          subscription.status = SubscriptionStatus.EXPIRED;
          subscription.autoRenewStatus = false;
          subscription.billingCycleEnd = new Date(transactionInfo.expiresDate);
        }
        break;
      }

      /* ***** Auto-renew toggled by user ***** */
      case AppleNotificationType.DID_CHANGE_RENEWAL_STATUS: {
        if (subtype === AppleSubtype.AUTO_RENEW_DISABLED) {
          /* ***** User cancelled — still active until billingCycleEnd ***** */
          subscription.status = SubscriptionStatus.CANCELLED;
          subscription.autoRenewStatus = false;
          subscription.cancelledAt = new Date();
          /* ***** billingCycleEnd stays untouched — access continues until then ***** */
        } else if (subtype === AppleSubtype.AUTO_RENEW_ENABLED) {
          /* ***** User re-enabled auto-renew ***** */
          subscription.status = SubscriptionStatus.ACTIVE;
          subscription.autoRenewStatus = true;
          subscription.cancelledAt = null;
        }
        break;
      }

      /* ***** Subscription fully expired ***** */
      case AppleNotificationType.EXPIRED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate);

        if (subtype === AppleSubtype.VOLUNTARY) {
          subscription.cancelledAt = new Date();
        }
        break;
      }

      /* ***** Grace period expired without payment ***** */
      case AppleNotificationType.GRACE_PERIOD_EXPIRED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        break;
      }

      /* ***** Refund issued by Apple ***** */
      case AppleNotificationType.REFUND: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        subscription.cancelledAt = new Date(transactionInfo.revocationDate ?? Date.now());
        break;
      }

      /* ***** Revoked (e.g. family sharing member removed) ***** */
      case AppleNotificationType.REVOKE: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        subscription.cancelledAt = new Date();
        break;
      }

      default:
        console.log(`[Apple Webhook] Unhandled type: ${notificationType} / ${subtype}`);
        return;
    }

    await subscriptionRepository.save(subscription);
    console.log(`[Apple Webhook] Subscription ${subscription.id} → ${subscription.status}`);
  }
}
