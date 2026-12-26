import { SubscriptionWebhook } from '.';
import { SubscriptionStatus } from '../enums';
import { subscriptionRepository } from '../repo';
import { Subscription } from '../model';
import { SubscriptionEventType, subscriptionEvents } from '../events';
import { getAppleVerifier } from '../in-app-purchase/apple-in-app-purchase';
import {
  Environment,
  NotificationTypeV2,
  Subtype,
  ResponseBodyV2DecodedPayload,
  JWSTransactionDecodedPayload,
  JWSRenewalInfoDecodedPayload,
} from '@apple/app-store-server-library';

export class AppleWebhookService implements SubscriptionWebhook {
  async handle(body: any): Promise<void> {
    /* ***** Step 1: Validate envelope ***** */
    if (!body?.signedPayload) {
      console.warn('[Apple Webhook] No signedPayload in request body');
      return;
    }

    /* ***** Step 2: Verify + decode the outer notification. App Store notifications are signed for production,
     * TestFlight and App Review ones for the sandbox; the inner parts use the same one. ***** */
    let verifier = getAppleVerifier(Environment.PRODUCTION);

    let notification: ResponseBodyV2DecodedPayload;
    try {
      try {
        notification = await verifier.verifyAndDecodeNotification(body.signedPayload);
      } catch (production) {
        verifier = getAppleVerifier(Environment.SANDBOX);
        notification = await verifier.verifyAndDecodeNotification(body.signedPayload).catch(() => {
          throw production;
        });
      }
    } catch (err) {
      /* ***** Signature failure, this is a security event ***** */
      console.error('[Apple Webhook] Signature verification FAILED:', err);
      throw new Error('Invalid notification signature');
    }

    const { notificationUUID } = notification;

    const notificationType = notification.notificationType as NotificationTypeV2 | undefined;
    const subtype = notification.subtype as Subtype | undefined;

    console.log(
      '[Apple Webhook]',
      JSON.stringify({
        type: notificationType,
        subtype,
        uuid: notificationUUID,
      }),
    );

    /* ***** Step 3: Skip Apple's test notifications ***** */
    if (notificationType === NotificationTypeV2.TEST) {
      console.log('[Apple Webhook] Test notification received');
      return;
    }

    /* ***** Step 4: Guard against missing notificationType ***** */
    if (!notificationType) {
      console.warn('[Apple Webhook] Missing notificationType, skipping');
      return;
    }

    /* ***** Step 5: Verify + decode inner transaction & renewal info ***** */
    let transactionInfo: JWSTransactionDecodedPayload;
    let renewalInfo: JWSRenewalInfoDecodedPayload;

    try {
      transactionInfo = await verifier.verifyAndDecodeTransaction(
        notification.data!.signedTransactionInfo!,
      );
      renewalInfo = await verifier.verifyAndDecodeRenewalInfo(
        notification.data!.signedRenewalInfo!,
      );
    } catch (err) {
      console.error('[Apple Webhook] Failed to verify transaction/renewal info:', err);
      throw new Error('Invalid transaction/renewal signature');
    }

    const originalTransactionId = transactionInfo.originalTransactionId!;

    /* ***** Step 6: Wrap business logic in try/catch, survive transient errors ***** */
    try {
      await this.processNotification(
        notificationType,
        subtype,
        originalTransactionId,
        transactionInfo,
        renewalInfo,
      );

      console.log(`[Apple Webhook] Processed ${notificationUUID} (${notificationType})`);
    } catch (err) {
      /* ***** Re-throw so Apple retries, only on processing errors, NOT signature errors ***** */
      console.error('[Apple Webhook] Processing failed:', err);
      throw err;
    }
  }

  private async processNotification(
    notificationType: NotificationTypeV2,
    subtype: Subtype | undefined,
    originalTransactionId: string,
    transactionInfo: JWSTransactionDecodedPayload,
    renewalInfo: JWSRenewalInfoDecodedPayload,
  ): Promise<void> {
    /* ***** Look up subscription by Apple's originalTransactionId ***** */
    const subscription =
      await subscriptionRepository.findByOriginalTransactionId(originalTransactionId);

    if (!subscription) {
      console.warn(`[Apple Webhook] Subscription not found: ${originalTransactionId}`);
      /* ***** Don't throw, race condition with /purchase-subscription endpoint ***** */
      return;
    }

    switch (notificationType) {
      /* ***** New purchase or re-subscribe ***** */
      case NotificationTypeV2.SUBSCRIBED: {
        subscription.status = SubscriptionStatus.ACTIVE;
        subscription.autoRenewStatus = renewalInfo.autoRenewStatus === 1;
        subscription.cancelledAt = null;
        subscription.billingCycleStart = new Date(transactionInfo.purchaseDate!);
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate!);

        break;
      }

      /* ***** Successfully renewed (including recovery from billing retry) ***** */
      case NotificationTypeV2.DID_RENEW: {
        subscription.status = SubscriptionStatus.ACTIVE;
        subscription.autoRenewStatus = true;
        subscription.cancelledAt = null;
        subscription.billingCycleStart = new Date(transactionInfo.purchaseDate!);
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate!);

        break;
      }

      /* ***** Renewal failed, either in grace period or billing retry ***** */
      case NotificationTypeV2.DID_FAIL_TO_RENEW: {
        if (subtype === Subtype.GRACE_PERIOD) {
          /* ***** Still has access during grace period ***** */
          subscription.status = SubscriptionStatus.ACTIVE;
          if (renewalInfo.gracePeriodExpiresDate) {
            subscription.billingCycleEnd = new Date(renewalInfo.gracePeriodExpiresDate);
          }
          console.warn(`[Apple Webhook] Subscription ${subscription.id} in grace period`);
        } else {
          /* ***** Billing retry, no access ***** */
          subscription.status = SubscriptionStatus.EXPIRED;
          subscription.autoRenewStatus = false;
          subscription.billingCycleEnd = new Date(transactionInfo.expiresDate!);
        }
        break;
      }

      /* ***** Auto-renew toggled by user ***** */
      case NotificationTypeV2.DID_CHANGE_RENEWAL_STATUS: {
        if (subtype === Subtype.AUTO_RENEW_DISABLED) {
          /* ***** User cancelled, still active until billingCycleEnd ***** */
          subscription.status = SubscriptionStatus.CANCELLED;
          subscription.autoRenewStatus = false;
          subscription.cancelledAt = new Date();
          /* ***** billingCycleEnd untouched, access continues until then ***** */
        } else if (subtype === Subtype.AUTO_RENEW_ENABLED) {
          /* ***** User re-enabled auto-renew ***** */
          subscription.status = SubscriptionStatus.ACTIVE;
          subscription.autoRenewStatus = true;
          subscription.cancelledAt = null;
        }
        break;
      }

      /* ***** Subscription fully expired ***** */
      case NotificationTypeV2.EXPIRED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date(transactionInfo.expiresDate!);

        if (subtype === Subtype.VOLUNTARY) {
          subscription.cancelledAt = new Date();
        }
        break;
      }

      /* ***** Grace period expired without payment ***** */
      case NotificationTypeV2.GRACE_PERIOD_EXPIRED: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = renewalInfo.gracePeriodExpiresDate
          ? new Date(renewalInfo.gracePeriodExpiresDate)
          : new Date();
        break;
      }

      /* ***** Refund issued by Apple ***** */
      case NotificationTypeV2.REFUND: {
        subscription.status = SubscriptionStatus.EXPIRED;
        subscription.autoRenewStatus = false;
        subscription.billingCycleEnd = new Date();
        subscription.cancelledAt = new Date(transactionInfo.revocationDate ?? Date.now());
        break;
      }

      /* ***** Revoked (e.g. family sharing member removed) ***** */
      case NotificationTypeV2.REVOKE: {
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

    const event = await this.eventFor(notificationType, subtype, subscription, transactionInfo);
    /* ***** First payment after a free trial: it is a normal paid subscription from now on. ***** */
    if (event === 'trial_converted') subscription.isTrial = false;
    const saved = await subscriptionRepository.save(subscription);
    if (event) {
      await subscriptionEvents.record(saved, event, {
        raw: transactionInfo,
        periodStart: transactionInfo.purchaseDate ? new Date(transactionInfo.purchaseDate) : null,
      });
    }
    console.log(`[Apple Webhook] Subscription ${subscription.id} → ${subscription.status}`);
  }

  /* ***** Which history event this notification is (for the admin money pages). ***** */
  private async eventFor(
    type: NotificationTypeV2,
    subtype: Subtype | undefined,
    sub: Subscription,
    tx: JWSTransactionDecodedPayload,
  ): Promise<SubscriptionEventType | null> {
    switch (type) {
      case NotificationTypeV2.SUBSCRIBED:
        if (subtype === Subtype.RESUBSCRIBE) return subscriptionEvents.renewalType(sub);
        return tx.offerType === 1 ? 'trial_started' : 'started';
      case NotificationTypeV2.DID_RENEW:
        return subscriptionEvents.renewalType(sub);
      case NotificationTypeV2.DID_FAIL_TO_RENEW:
        return subtype === Subtype.GRACE_PERIOD ? null : 'expired';
      case NotificationTypeV2.DID_CHANGE_RENEWAL_STATUS:
        if (subtype === Subtype.AUTO_RENEW_DISABLED) return 'cancelled';
        if (subtype === Subtype.AUTO_RENEW_ENABLED) return 'reactivated';
        return null;
      case NotificationTypeV2.EXPIRED:
      case NotificationTypeV2.GRACE_PERIOD_EXPIRED:
        return 'expired';
      case NotificationTypeV2.REFUND:
        return 'refunded';
      case NotificationTypeV2.REVOKE:
        return 'revoked';
      default:
        return null;
    }
  }
}
