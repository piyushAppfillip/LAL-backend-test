import { User } from '@/modules/user/model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Check,
  CreateDateColumn,
  Column,
  Index,
} from 'typeorm';

@Entity('blocked_users')
@Index('unique_active_block', ['blockerId', 'blockedId'], {
  unique: true,
  where: '"is_active" = true',
})
export class BlockedUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocker_id' })
  blockerId: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocked_id' })
  blockedId: User;

  @CreateDateColumn({ type: 'timestamptz', name: 'blocked_at' })
  blockedAt: Date;

  @Column({ type: 'timestamptz', name: 'unblocked_at', nullable: true })
  unblockedAt: Date | null;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive: boolean;
}
