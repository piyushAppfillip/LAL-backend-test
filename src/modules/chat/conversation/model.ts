import { User } from '@/modules/user/model';
import {
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Check,
  Column,
  Unique,
} from 'typeorm';

@Entity('conversations')
@Check(`"user_1_id" <> "user_2_id"`)
@Unique(['user1', 'user2'])
export class Conversation {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @ManyToOne(() => User, { nullable: false, eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_1_id' })
  user1!: User;

  @ManyToOne(() => User, { nullable: false, eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_2_id' })
  user2!: User;

  @Column({ type: 'timestamptz', name: 'user_1_chat_cleared_at', nullable: true })
  user1ChatClearedAt!: Date | null;

  @Column({ type: 'timestamptz', name: 'user_2_chat_cleared_at', nullable: true })
  user2ChatClearedAt!: Date | null;

  @CreateDateColumn({ name: 'created_at', nullable: false })
  createdAt!: Date;
}
