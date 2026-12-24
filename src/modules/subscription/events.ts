import { AppDataSource } from '@/config/data-source';
import { Subscription } from './model';
import { EntityManager } from 'typeorm';
import { CHARGE_TYPES, PlanLength, SubscriptionEvent, SubscriptionEventType } from './event-model';

export * from './event-model';

/* ***** Estimated prices (USD) for purchases where the store gave no price. The old paywall showed
 * $3.99/month; yearly and weekly are the same monthly price over the longer or shorter period.
 * Set PRICE_ESTIMATE_WEEKLY / _MONTHLY / _YEARLY on the server to change them. ***** */
const ESTIMATE: Record<PlanLength, number> = {
  weekly: Number(process.env.PRICE_ESTIMATE_WEEKLY) || 0.99,
  monthly: Number(process.env.PRICE_ESTIMATE_MONTHLY) || 3.99,
  yearly: Number(process.env.PRICE_ESTIMATE_YEARLY) || 47.88,
};

export function isTestSubscription(s: Pick<Subscription, 'productId' | 'environment'>) {
  return s.environment === 'sandbox' || String(s.productId).startsWith('test.');
}

/* ***** Plan length from the product id, else from how long one paid period is. ***** */
export function planOf(productId: string, start?: Date | null, end?: Date | null): PlanLength | null {
  const id = String(productId).toLowerCase();
  if (/year|annual/.test(id)) return 'yearly';
  if (/week/.test(id)) return 'weekly';
  if (/month/.test(id)) return 'monthly';
  if (start && end) {
    const days = (new Date(end).getTime() - new Date(start).getTime()) / 86400000;
    if (days <= 0) return null;
    if (days <= 8) return 'weekly';
    if (days <= 40) return 'monthly';
    return 'yearly';
  }
  return null;
}

/* ***** Price the store sent: Google gives micros, Apple gives milliunits. ***** */
export function storePrice(raw: any): { amount: number; currency: string } | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.priceAmountMicros != null && raw.priceCurrencyCode) {
    const amount = Number(raw.priceAmountMicros) / 1e6;
    if (Number.isFinite(amount) && amount > 0) return { amount, currency: String(raw.priceCurrencyCode).toUpperCase() };
  }
  if (raw.price != null && raw.currency) {
    const amount = Number(raw.price) / 1000;
    if (Number.isFinite(amount) && amount > 0) return { amount, currency: String(raw.currency).toUpperCase() };
  }
  return null;
}

interface RecordOptions {
  at?: Date;
  /* ***** Store data for this event (Google subscription or Apple transaction), used for the price. ***** */
  raw?: any;
  periodStart?: Date | null;
  periodEnd?: Date | null;
  manager?: EntityManager;
}

class SubscriptionEvents {
  private repo(manager?: EntityManager) {
    return (manager ?? AppDataSource.manager).getRepository(SubscriptionEvent);
  }

  /* ***** Saves one event. Never throws: money history must not break a purchase or a webhook. ***** */
  async record(sub: Subscription, type: SubscriptionEventType, opts: RecordOptions = {}): Promise<void> {
    try {
      if (!sub?.id) return;
      const userId = (sub.user as any)?.id ?? (sub.user as any);
      if (!userId || typeof userId !== 'string') return;
      const repo = this.repo(opts.manager);
      const periodEnd = opts.periodEnd ?? sub.billingCycleEnd ?? null;
      const at = opts.at ?? new Date();
      const charge = CHARGE_TYPES.includes(type);
      const money = charge || type === 'refunded';

      /* ***** Plan: product id, else this period's length (for a renewal, from the last charged period's end). ***** */
      let plan: PlanLength | null = null;
      let last: SubscriptionEvent | null = null;
      if (money || type === 'cancelled' || type === 'expired') {
        last = await repo.findOne({
          where: { subscriptionId: sub.id },
          order: { occurredAt: 'DESC' },
        });
      }
      const lastCharge = money
        ? await repo
            .createQueryBuilder('e')
            .where('e.subscription_id = :id AND e.type IN (:...t)', { id: sub.id, t: CHARGE_TYPES })
            .orderBy('e.occurred_at', 'DESC')
            .getOne()
        : null;
      if (type !== 'trial_started') {
        plan =
          planOf(sub.productId) ??
          (type === 'renewed' || type === 'trial_converted'
            ? planOf('', lastCharge?.periodEnd ?? last?.periodEnd ?? opts.periodStart, periodEnd)
            : planOf('', opts.periodStart ?? sub.billingCycleStart, periodEnd)) ??
          lastCharge?.plan ??
          last?.plan ??
          null;
      }

      let amount: number | null = null;
      let currency: string | null = null;
      let estimated = false;
      if (money) {
        const price = storePrice(opts.raw) ?? storePrice(sub.metadata);
        if (price) {
          amount = price.amount;
          currency = price.currency;
        } else if (type === 'refunded' && lastCharge?.amount != null) {
          amount = Number(lastCharge.amount);
          currency = lastCharge.currency;
          estimated = lastCharge.estimated;
        } else {
          amount = ESTIMATE[plan ?? 'monthly'];
          currency = 'USD';
          estimated = true;
        }
        if (type === 'refunded') amount = -Math.abs(amount);
      }

      /* ***** One charge per paid period, one refund / cancel / expiry per period. ***** */
      const endKey = periodEnd ? new Date(periodEnd).toISOString() : 'none';
      const dedupeKey = charge
        ? `${sub.id}:charge:${endKey}`
        : ['refunded', 'cancelled', 'expired', 'revoked', 'trial_started'].includes(type)
          ? `${sub.id}:${type}:${endKey}`
          : null;

      await repo
        .createQueryBuilder()
        .insert()
        .into(SubscriptionEvent)
        .values({
          subscriptionId: sub.id,
          userId,
          type,
          productId: sub.productId,
          platform: sub.platform,
          plan,
          amount: amount == null ? null : amount.toFixed(2),
          currency,
          estimated,
          periodEnd,
          environment: isTestSubscription(sub) ? 'sandbox' : sub.environment || 'production',
          dedupeKey,
          occurredAt: at,
        })
        .orIgnore()
        .execute();
    } catch (err) {
      console.error('[SubscriptionEvents] record failed:', type, sub?.id, err);
    }
  }

  /* ***** A renewal right after a free trial is the trial turning into paid. ***** */
  async renewalType(sub: Subscription): Promise<SubscriptionEventType> {
    if (!sub.isTrial) return 'renewed';
    const charged = await this.repo()
      .createQueryBuilder('e')
      .where('e.subscription_id = :id AND e.type IN (:...t)', { id: sub.id, t: CHARGE_TYPES })
      .getCount();
    return charged ? 'renewed' : 'trial_converted';
  }

  /* ***** Subscriptions from before this history existed get a start (and an end, if they ended).
   * Runs at startup; safe to run again, it only touches subscriptions with no events. ***** */
  async backfill(): Promise<number> {
    const subs: Subscription[] = await AppDataSource.getRepository(Subscription)
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.user', 'u')
      .where('NOT EXISTS (SELECT 1 FROM subscription_events e WHERE e.subscription_id = s.id)')
      .getMany();
    for (const s of subs) {
      if (!s.user) continue;
      const start = s.billingCycleStart ?? new Date();
      await this.record(s, s.isTrial ? 'trial_started' : 'started', { at: start, periodStart: start });
      if (s.cancelledAt && s.status !== 'expired') await this.record(s, 'cancelled', { at: s.cancelledAt });
      if (s.status === 'expired') {
        await this.record(s, 'expired', { at: s.billingCycleEnd ?? s.cancelledAt ?? new Date() });
      }
    }
    return subs.length;
  }
}

export const subscriptionEvents = new SubscriptionEvents();
