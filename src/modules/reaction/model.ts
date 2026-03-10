import { User } from '@/modules/user/model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
  Unique,
  Check,
  Column,
} from 'typeorm';
import { ReactionStatus, ReactionType } from './enums';

@Entity('reactions')
@Unique(['reactionGiver', 'reactionReceiver'])
@Check(`"reaction_giver_id" <> "reaction_receiver_id"`)
export class Reaction {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'reaction_giver_id' })
  reactionGiver!: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'reaction_receiver_id' })
  reactionReceiver!: User;

  @Column({ name: 'match_score', type: 'float', nullable: false })
  matchScore!: number;

  @Column({ name: 'reaction_type', type: 'enum', enum: ReactionType, nullable: false })
  reactionType!: ReactionType;

  @Column({ name: 'status', type: 'enum', enum: ReactionStatus, default: ReactionStatus.PENDING })
  status!: ReactionStatus;

  @CreateDateColumn({ name: 'created_at', nullable: false })
  createdAt!: Date;
}
