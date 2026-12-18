import { User } from '@/modules/user/model';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PlanStatus } from './types';

@Entity('plans')
@Check(`"size" BETWEEN 2 AND 12`)
@Index('idx_plans_status_starts_at', ['status', 'startsAt'])
@Index('idx_plans_host_created', ['hostId', 'createdAt'])
export class Plan {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column('uuid', { name: 'host_id' })
  hostId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'host_id' })
  host!: User;

  @Column({ name: 'title', type: 'varchar', length: 40 })
  title!: string;

  @Column({ name: 'todo', type: 'varchar', length: 30 })
  todo!: string;

  @Column({ name: 'kind', type: 'varchar', length: 30, nullable: true })
  kind!: string | null;

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt!: Date;

  @Column({ name: 'spot', type: 'varchar', length: 60 })
  spot!: string;

  @Column({ name: 'city', type: 'varchar', length: 32, nullable: true })
  city!: string | null;

  @Column({ name: 'country', type: 'varchar', length: 32, nullable: true })
  country!: string | null;

  @Column({ name: 'lat', type: 'double precision', nullable: true })
  lat!: number | null;

  @Column({ name: 'lng', type: 'double precision', nullable: true })
  lng!: number | null;

  /* ***** Includes the host ***** */
  @Column({ name: 'size', type: 'int' })
  size!: number;

  @Column({ name: 'text', type: 'varchar', length: 140, nullable: true })
  text!: string | null;

  @Column({ name: 'status', type: 'varchar', length: 16, default: 'active' })
  status!: PlanStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

@Entity('plan_members')
@Index('idx_plan_members_user', ['userId'])
export class PlanMember {
  @PrimaryColumn('uuid', { name: 'plan_id' })
  planId!: string;

  @PrimaryColumn('uuid', { name: 'user_id' })
  userId!: string;

  @ManyToOne(() => Plan, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'plan_id' })
  plan!: Plan;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn({ name: 'joined_at', type: 'timestamptz' })
  joinedAt!: Date;

  /* ***** For the unread count: messages after this are unread ***** */
  @Column({ name: 'last_read_at', type: 'timestamptz', nullable: true })
  lastReadAt!: Date | null;
}

@Entity('plan_hidden')
export class PlanHidden {
  @PrimaryColumn('uuid', { name: 'plan_id' })
  planId!: string;

  @PrimaryColumn('uuid', { name: 'user_id' })
  userId!: string;

  @ManyToOne(() => Plan, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'plan_id' })
  plan!: Plan;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}

@Entity('plan_messages')
@Index('idx_plan_messages_plan_created', ['planId', 'createdAt'])
export class PlanMessage {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column('uuid', { name: 'plan_id' })
  planId!: string;

  @ManyToOne(() => Plan, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'plan_id' })
  plan!: Plan;

  /* ***** null = system line ("Your plan is live", "Sam joined") ***** */
  @Column('uuid', { name: 'sender_id', nullable: true })
  senderId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'sender_id' })
  sender!: User | null;

  @Column({ name: 'text', type: 'varchar', length: 500 })
  text!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
