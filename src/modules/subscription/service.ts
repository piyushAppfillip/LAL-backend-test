import { MessageUtil } from '@/utils';
import { Subscription } from './model';
import { userRepository } from '../user/repo';
import { userService } from '../user/service';
import { NotificationType } from '@/constants';
import { subscriptionRepository } from './repo';
import { BadRequestException } from '@/exceptions';
import { AppDataSource } from '@/config/data-source';
import { DeepPartial, EntityManager } from 'typeorm';
import { Platform, SubscriptionStatus } from './enums';
import { subscriptionEvents } from './events';
import { SubscriptionWebhookFactory } from './webhooks/factory';
import { InAppPurchaseFactory } from './in-app-purchase/factory';
import { CancelSubscriptionDto, UpdateIsFreeTrialModalShownDto } from './dto';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import { SUBSCRIPTION_ERROR_MESSAGES, SUBSCRIPTION_NOTIFICATION_MESSAGES } from './message';

interface PurchaseInput {
  platform: Platform;
  productId: string;
  receipt?: string; /* ***** iOS ***** */
  purchaseToken?: string; /* ***** Android ***** */
}

class SubscriptionService {
  async purchase(userId: string, data: PurchaseInput, languageCode: string): Promise<Subscription> {
    /* ***** Saved after the transaction commits, so a history problem never undoes a purchase. ***** */
    let after: (() => Promise<void>) | null = null;
    const saved = await this.executeTransaction(async (manager: EntityManager) => {
      const inAppPurchase = InAppPurchaseFactory.get(data.platform);

      const validated = await inAppPurchase.verifySubscription({
        receipt: data.receipt,
        purchaseToken: data.purchaseToken,
        productId: data.productId,
      });

      const existing = await subscriptionRepository.findByOriginalTransactionId(
        validated.originalTransactionId,
      );

      const notificationSettings = await userService.getNotificationSettingsOfUser(userId);

      if (existing) {
        const existingUserId = existing.user.id ?? existing.user;

        /* ***** Different user trying to use same Google Play purchase ***** */
        if (existingUserId !== userId) {
          throw new BadRequestException(
            MessageUtil.getLocalizedMessage(
              SUBSCRIPTION_ERROR_MESSAGES.DUPLICATE_GOOGLE_PLAY_PURCHASE,
              languageCode,
            ),
          );
        }

        const now = new Date();

        const isActiveInCurrentPeriod =
          existing.status === SubscriptionStatus.ACTIVE &&
          existing.billingCycleStart <= now &&
          existing.billingCycleEnd >= now;

        if (isActiveInCurrentPeriod) {
          throw new BadRequestException(
            MessageUtil.getLocalizedMessage(
              SUBSCRIPTION_ERROR_MESSAGES.ACTIVE_SUBSCRIPTION_EXISTS,
              languageCode,
            ),
          );
        }

        await NotificationProducer.produce({
          recipientId: userId,
          type: NotificationType.SUBSCRIPTION_RENEWED,
          channel: 'list',
          data: {
            title: MessageUtil.getLocalizedMessage(
              SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_RENEWED.TITLE,
              notificationSettings?.preferredLang || languageCode,
            ),
            body: MessageUtil.getLocalizedMessage(
              SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_RENEWED.BODY,
              notificationSettings?.preferredLang || languageCode,
            ),
          },
        });

        const samePeriod =
          existing.billingCycleEnd &&
          validated.billingCycleEnd &&
          new Date(existing.billingCycleEnd).getTime() === new Date(validated.billingCycleEnd).getTime();
        const renewal = samePeriod ? null : await subscriptionEvents.renewalType(existing);

        const again = await subscriptionRepository.save({
          ...existing,
          ...(renewal === 'trial_converted' ? { isTrial: false } : {}),
          status: SubscriptionStatus.ACTIVE,
          latestReceipt: data.receipt ?? null,
          purchaseToken: data.purchaseToken ?? null,
          billingCycleStart: validated.billingCycleStart,
          billingCycleEnd: validated.billingCycleEnd,
          metadata: validated.rawResponse,
        });
        after = () =>
          renewal
            ? subscriptionEvents.record(again, renewal, { raw: validated.rawResponse, periodStart: validated.billingCycleStart })
            : subscriptionEvents.record(again, 'reactivated');
        return again;
      }

      await userRepository.updateIsOnboardedById(userId, manager);

      await NotificationProducer.produce({
        recipientId: userId,
        type: NotificationType.SUBSCRIPTION_STARTED,
        channel: 'list',
        data: {
          title: MessageUtil.getLocalizedMessage(
            SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_STARTED.TITLE,
            notificationSettings?.preferredLang || languageCode,
          ),
          body: MessageUtil.getLocalizedMessage(
            SUBSCRIPTION_NOTIFICATION_MESSAGES.SUBSCRIPTION_STARTED.BODY,
            notificationSettings?.preferredLang || languageCode,
          ),
        },
      });

      const created = await subscriptionRepository.save(
        {
          user: { id: userId } as DeepPartial<any>,
          productId: data.productId,
          platform: data.platform,
          status: SubscriptionStatus.ACTIVE,
          originalTransactionId: validated.originalTransactionId,
          latestReceipt: data.receipt ?? null,
          purchaseToken: data.purchaseToken ?? null,
          billingCycleStart: validated.billingCycleStart,
          billingCycleEnd: validated.billingCycleEnd,
          isTrial: validated.isTrial,
          isTrialTaken: validated.isTrialTaken,
          trialEndsAt: validated.trialEnd,
          environment: validated.environment,
          metadata: validated.rawResponse,
        },
        manager,
      );
      after = () =>
        subscriptionEvents.record(created, validated.isTrial ? 'trial_started' : 'started', {
          raw: validated.rawResponse,
          at: validated.billingCycleStart ?? new Date(),
          periodStart: validated.billingCycleStart,
        });
      return created;
    });
    if (after) await (after as () => Promise<void>)();
    return saved;
  }

  async cancel(userId: string, dto: CancelSubscriptionDto): Promise<Subscription> {
    const subscription = await subscriptionRepository.findBySubscriptionIdAndUserId(
      dto.subscriptionId,
      userId,
    );

    if (!subscription) throw new Error('Subscription not found');
    if (subscription.status === SubscriptionStatus.CANCELLED) {
      throw new Error('Subscription is already cancelled');
    }

    const inAppPurchase = InAppPurchaseFactory.get(subscription.platform);

    /* ***** Google cancel subscription via API ***** */
    /* ***** Apple  — user cancels from iPhone Settings, webhook updates our DB ***** */
    if (subscription.platform === Platform.ANDROID && subscription.purchaseToken) {
      await inAppPurchase.cancel(subscription.productId, subscription.purchaseToken);
    }

    subscription.status = SubscriptionStatus.CANCELLED;
    subscription.autoRenewStatus = false;
    subscription.cancelledAt = new Date();

    const saved = await subscriptionRepository.save(subscription);
    await subscriptionEvents.record(saved, 'cancelled');
    return saved;
  }

  async updateIsTrialModalShownByUserId(userId: string, data: UpdateIsFreeTrialModalShownDto) {
    return subscriptionRepository.updateIsTrialModalShownByUserId(userId, data);
  }

  async listenGoogleWebhookEvents(data: any) {
    const handler = SubscriptionWebhookFactory.get(Platform.ANDROID);
    await handler.handle(data);
  }

  async listenAppleWebhookEvents(data: any) {
    const handler = SubscriptionWebhookFactory.get(Platform.IOS);
    await handler.handle(data);
  }

  /* ***** Test servers only (TEST_PURCHASES=true): an active subscription with no store behind it.
   * Ends any earlier test subscription first, so there is one at a time. ***** */
  async testPurchase(userId: string, plan: 'monthly' | 'yearly'): Promise<Subscription> {
    let ended: Subscription[] = [];
    const sub = await this.executeTransaction(async (manager: EntityManager) => {
      ended = await this.endTestSubscriptions(userId, manager);
      const start = new Date();
      const end = new Date(start);
      if (plan === 'yearly') end.setFullYear(end.getFullYear() + 1);
      else end.setMonth(end.getMonth() + 1);

      await userRepository.updateIsOnboardedById(userId, manager);

      return manager.getRepository(Subscription).save({
        user: { id: userId } as DeepPartial<any>,
        productId: `test.premium.${plan}`,
        platform: Platform.ANDROID,
        status: SubscriptionStatus.ACTIVE,
        originalTransactionId: `test-${userId}-${start.getTime()}`,
        billingCycleStart: start,
        billingCycleEnd: end,
        environment: 'sandbox',
        metadata: { test: true },
      });
    });
    for (const e of ended) await subscriptionEvents.record(e, 'expired');
    await subscriptionEvents.record(sub, 'started', { at: sub.billingCycleStart, periodStart: sub.billingCycleStart });
    return sub;
  }

  async testCancel(userId: string) {
    const ended = await this.executeTransaction((manager: EntityManager) => this.endTestSubscriptions(userId, manager));
    for (const e of ended) {
      await subscriptionEvents.record(e, 'cancelled');
      await subscriptionEvents.record(e, 'expired');
    }
    return ended;
  }

  /* ***** Ends the test subscriptions and returns them (for the history). ***** */
  private async endTestSubscriptions(userId: string, manager: EntityManager): Promise<Subscription[]> {
    const live = await manager
      .getRepository(Subscription)
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.user', 'u')
      .where('s.user_id = :userId AND s.product_id LIKE :test', { userId, test: 'test.premium.%' })
      .andWhere('s.status IN (:...live)', { live: [SubscriptionStatus.ACTIVE, SubscriptionStatus.CANCELLED] })
      .getMany();
    if (!live.length) return [];
    await manager
      .createQueryBuilder()
      .update(Subscription)
      .set({ status: SubscriptionStatus.EXPIRED, billingCycleEnd: () => 'NOW()', cancelledAt: () => 'NOW()' })
      .where('user_id = :userId AND product_id LIKE :test', { userId, test: 'test.premium.%' })
      .andWhere('status IN (:...live)', { live: [SubscriptionStatus.ACTIVE, SubscriptionStatus.CANCELLED] })
      .execute();
    const now = new Date();
    return live.map((s) => ({ ...s, status: SubscriptionStatus.EXPIRED, billingCycleEnd: now, cancelledAt: now }) as Subscription);
  }

  async hasActiveSubscription(userId: string) {
    return subscriptionRepository.hasActiveSubscription(userId);
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Transactional Helper
   *  --------------------------------------------------------------------------
   */

  private async executeTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

export const subscriptionService = new SubscriptionService();
