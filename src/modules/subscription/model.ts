import { User } from '@/modules/user/model';
import { Platform, SubscriptionStatus } from './enums';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Index } from 'typeorm';

@Entity('subscriptions')
export class Subscription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'product_id' })
  productId: string; /* ***** e.g. 'com.app.premium.monthly' ***** */

  @Column({ type: 'enum', enum: Platform })
  platform: Platform;

  @Column({ type: 'enum', enum: SubscriptionStatus, default: SubscriptionStatus.PENDING })
  status: SubscriptionStatus;

  @Column({ name: 'original_transaction_id' })
  @Index()
  originalTransactionId: string; /* ***** Apple / Google original transaction ID ***** */

  @Column({ name: 'latest_receipt', type: 'text', nullable: true })
  latestReceipt: string | null; /* ***** Apple receipt / Google purchase token ***** */

  @Column({ name: 'purchase_token', type: 'varchar', nullable: true })
  purchaseToken: string | null; /* ***** Google Play purchase token ***** */

  @Column({ name: 'current_period_start', type: 'timestamptz', nullable: true })
  billingCycleStart: Date;

  @Column({ name: 'current_period_end', type: 'timestamptz', nullable: true })
  billingCycleEnd: Date; /* ***** Subscription is valid until this date even after cancel ***** */

  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null; /* ***** When cancel was requested ***** */

  @Column({ name: 'auto_renew_status', default: true })
  autoRenewStatus: boolean;

  @Column({ name: 'is_trial', default: false })
  isTrial: boolean;

  @Column({ name: 'is_trial_taken', default: false })
  isTrialTaken: boolean;

  @Column({ name: 'is_trial_modal_shown', default: false })
  isTrialModalShown: boolean;

  @Column({ name: 'trial_ends_at', type: 'timestamptz', nullable: true })
  trialEndsAt: Date | null;

  @Column({ name: 'environment', default: 'production' })
  environment: string; /* ***** 'sandbox' | 'production' ***** */

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; /* ***** Raw response from Apple/Google ***** */
}
