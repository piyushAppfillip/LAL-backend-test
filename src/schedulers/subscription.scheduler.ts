import { NotificationType } from '@/constants';
import cron, { ScheduledTask } from 'node-cron';
import { AppDataSource } from '@/config/data-source';
import { Subscription } from '@/modules/subscription/model';
import { SubscriptionStatus } from '@/modules/subscription/enums';
import { NotificationProducer } from '@/queues/notification/notification.producer';

export class SubscriptionScheduler {
  private static task: ScheduledTask;

  static start() {
    /* ***** Runs every 24 hours at midnight UTC ***** */
    this.task = cron.schedule('0 0 * * *', async () => {
      console.log('🕛 Running subscription expiry check...');
      await this.checkExpiredSubscriptions();
      // await this.notifyUpgradeToPremium();
    });

    console.log('📅 Subscription scheduler started — runs every 24h at midnight');
  }

  static stop() {
    if (this.task) {
      this.task.stop();
      console.log('⏹️ Subscription scheduler stopped');
    }
  }

  private static async checkExpiredSubscriptions() {
    try {
      const now = new Date();
      const subscriptionRepo = AppDataSource.getRepository(Subscription);

      await Promise.all([
        this.expireTrials(subscriptionRepo, now),
        this.expireActiveSubscriptions(subscriptionRepo, now),
        this.expireCancelledSubscriptions(subscriptionRepo, now),
        this.expireStaleActiveSubscriptions(subscriptionRepo, now),
      ]);

      console.log('✅ Subscription expiry check completed');
    } catch (error) {
      console.error('❌ Subscription expiry check failed:', error);
    }
  }

  /**
   * Expire free trials where trialEndsAt has passed and status is ACTIVE
   */
  private static async expireTrials(
    repo: ReturnType<typeof AppDataSource.getRepository<Subscription>>,
    now: Date,
  ) {
    const result = await repo
      .createQueryBuilder()
      .update(Subscription)
      .set({
        status: SubscriptionStatus.EXPIRED,
        isTrial: false,
      })
      .where('is_trial = :isTrial', { isTrial: true })
      .andWhere('trial_ends_at <= :now', { now })
      /* ***** Not when the store already renewed it (trial turned into paid): its period runs on. ***** */
      .andWhere('(current_period_end IS NULL OR current_period_end <= :now)', { now })
      .andWhere('status = :status', { status: SubscriptionStatus.ACTIVE })
      .execute();

    console.log(`🔔 Expired trials: ${result.affected ?? 0} subscription(s) updated`);
  }

  /**
   * Expire ACTIVE subscriptions where currentPeriodEnd has passed
   * and auto_renew_status is false (not renewing — let it die)
   */
  private static async expireActiveSubscriptions(
    repo: ReturnType<typeof AppDataSource.getRepository<Subscription>>,
    now: Date,
  ) {
    const result = await repo
      .createQueryBuilder()
      .update(Subscription)
      .set({ status: SubscriptionStatus.EXPIRED })
      .where('current_period_end <= :now', { now })
      .andWhere('status = :status', { status: SubscriptionStatus.ACTIVE })
      .andWhere('is_trial = :isTrial', { isTrial: false })
      .andWhere('auto_renew_status = :autoRenew', { autoRenew: false })
      .execute();

    console.log(`🔔 Expired active (no-renew): ${result.affected ?? 0} subscription(s) updated`);
  }

  private static async expireStaleActiveSubscriptions(
    repo: ReturnType<typeof AppDataSource.getRepository<Subscription>>,
    now: Date,
  ) {
    /* ***** Safety net: auto-renew is on but period ended 24h+ ago — webhook likely missed ***** */
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const result = await repo
      .createQueryBuilder()
      .update(Subscription)
      .set({ status: SubscriptionStatus.EXPIRED })
      .where('current_period_end <= :cutoff', { cutoff })
      .andWhere('status = :status', { status: SubscriptionStatus.ACTIVE })
      .andWhere('is_trial = :isTrial', { isTrial: false })
      .andWhere('auto_renew_status = :autoRenew', { autoRenew: true })
      .execute();

    console.log(
      `🔔 Expired stale active (missed webhook): ${result.affected ?? 0} subscription(s) updated`,
    );
  }

  /**
   * Expire CANCELLED subscriptions where currentPeriodEnd has passed
   * (cancelled = still valid until period end, then expire)
   */
  private static async expireCancelledSubscriptions(
    repo: ReturnType<typeof AppDataSource.getRepository<Subscription>>,
    now: Date,
  ) {
    const result = await repo
      .createQueryBuilder()
      .update(Subscription)
      .set({ status: SubscriptionStatus.EXPIRED })
      .where('current_period_end <= :now', { now })
      .andWhere('status = :status', { status: SubscriptionStatus.CANCELLED })
      .execute();

    console.log(`🔔 Expired cancelled: ${result.affected ?? 0} subscription(s) updated`);
  }

  /**
   * Notify users whose subscription (trial or active no-renew) expires in exactly 10 days
   * to upgrade to Premium
   */
  private static async notifyUpgradeToPremium() {
    try {
      const subscriptionRepo = AppDataSource.getRepository(Subscription);

      const start = new Date();
      start.setUTCDate(start.getUTCDate() + 10);
      start.setUTCHours(0, 0, 0, 0);

      const end = new Date(start);
      end.setUTCHours(23, 59, 59, 999);

      const expiring = await subscriptionRepo
        .createQueryBuilder('subscription')
        .leftJoinAndSelect('subscription.user', 'user')
        .where('subscription.status = :status', { status: SubscriptionStatus.ACTIVE })
        .andWhere(
          '(subscription.trial_ends_at BETWEEN :start AND :end OR subscription.current_period_end BETWEEN :start AND :end)',
          { start, end },
        )
        .getMany();

      if (!expiring.length) {
        console.log('ℹ️ No subscriptions expiring in 10 days');
        return;
      }

      await Promise.all(
        expiring.map(async (subscription) => {
          try {
            await NotificationProducer.produce({
              recipientId: subscription.user.id,
              type: NotificationType.MESSAGE,
              channel: 'list',
              data: {
                title: `Upgrade to Premium`,
                body: `Your subscription expires in 10 days. Upgrade to Premium to keep enjoying uninterrupted access.`,
              },
            });
          } catch (error) {
            console.error(`❌ Failed to notify user ${subscription.user.id}:`, error);
          }
        }),
      );

      console.log(`✅ Upgrade notifications sent: ${expiring.length} user(s) notified`);
    } catch (error) {
      console.error('❌ Subscription notification check failed:', error);
    }
  }
}
