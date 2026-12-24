import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/* ***** History of every subscription: one row per purchase, trial, renewal, cancel, expiry or refund.
 * The subscriptions table keeps only the latest state, so the admin money numbers
 * (revenue, renewals, churn, trial conversion) come from here.
 * No foreign keys on purpose: money history stays even if the user or subscription row is deleted. ***** */

export const EVENT_TYPES = [
  'started' /* ***** first paid period ***** */,
  'trial_started',
  'trial_converted' /* ***** first payment after a free trial ***** */,
  'renewed',
  'cancelled' /* ***** auto-renew turned off, access continues to period end ***** */,
  'reactivated' /* ***** auto-renew turned back on ***** */,
  'expired',
  'refunded',
  'revoked',
] as const;
export type SubscriptionEventType = (typeof EVENT_TYPES)[number];

/* ***** Events that charge money. ***** */
export const CHARGE_TYPES: SubscriptionEventType[] = ['started', 'trial_converted', 'renewed'];

export type PlanLength = 'weekly' | 'monthly' | 'yearly';

@Entity('subscription_events')
@Index(['subscriptionId', 'occurredAt'])
@Index(['occurredAt'])
export class SubscriptionEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'subscription_id', type: 'uuid' })
  subscriptionId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @Index()
  userId: string;

  @Column({ type: 'varchar', length: 20 })
  type: SubscriptionEventType;

  @Column({ name: 'product_id', type: 'varchar' })
  productId: string;

  @Column({ type: 'varchar', length: 10 })
  platform: string;

  /* ***** weekly | monthly | yearly, null while it is only a trial ***** */
  @Column({ type: 'varchar', length: 10, nullable: true })
  plan: PlanLength | null;

  /* ***** Money for this event: price for a charge, minus the price for a refund, null otherwise. ***** */
  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true })
  amount: string | null;

  @Column({ type: 'varchar', length: 3, nullable: true })
  currency: string | null;

  /* ***** true when the store sent no price and the amount is our estimate (test purchases). ***** */
  @Column({ default: false })
  estimated: boolean;

  @Column({ name: 'period_end', type: 'timestamptz', nullable: true })
  periodEnd: Date | null;

  @Column({ default: 'production' })
  environment: string;

  /* ***** Stops the same event being saved twice (the app and the store webhook both report a purchase). ***** */
  @Column({ name: 'dedupe_key', type: 'varchar', nullable: true, unique: true })
  dedupeKey: string | null;

  @Column({ name: 'occurred_at', type: 'timestamptz' })
  occurredAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

