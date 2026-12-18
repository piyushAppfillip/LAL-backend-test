import { User } from '@/modules/user/model';
import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { FriendPreferences, FriendPrompt, FriendRequestStatus } from './types';

/* ***** One row per user, created on first PUT /friends/profile. No row = visible, defaults. ***** */
@Entity('friend_profiles')
export class FriendProfile {
  @PrimaryColumn('uuid', { name: 'user_id' })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column('text', { name: 'todo', array: true, default: () => "'{}'" })
  todo!: string[];

  @Column({ name: 'prompts', type: 'jsonb', default: () => "'[]'::jsonb" })
  prompts!: FriendPrompt[];

  @Column({ name: 'is_hidden', type: 'boolean', default: false })
  isHidden!: boolean;

  @Column({ name: 'preferences', type: 'jsonb', default: () => "'{}'::jsonb" })
  preferences!: FriendPreferences;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}

/* ***** A "hello". sender -> receiver is directional; the reverse direction is its own row. ***** */
@Entity('friend_requests')
@Unique(['senderId', 'receiverId'])
@Check(`"sender_id" <> "receiver_id"`)
@Index('idx_friend_requests_receiver_status', ['receiverId', 'status'])
@Index('idx_friend_requests_sender_created', ['senderId', 'createdAt'])
export class FriendRequest {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column('uuid', { name: 'sender_id' })
  senderId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'sender_id' })
  sender!: User;

  @Column('uuid', { name: 'receiver_id' })
  receiverId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'receiver_id' })
  receiver!: User;

  @Column({ name: 'message', type: 'varchar', length: 200 })
  message!: string;

  @Column({ name: 'status', type: 'varchar', length: 16, default: 'pending' })
  status!: FriendRequestStatus;

  @Column({ name: 'conversation_id', type: 'uuid', nullable: true })
  conversationId!: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @Column({ name: 'responded_at', type: 'timestamptz', nullable: true })
  respondedAt!: Date | null;
}
