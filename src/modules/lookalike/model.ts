import { User } from '@/modules/user/model';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type FaceScanKind = 'self' | 'photo';

export interface FaceScanResult {
  userId: string;
  score: number;
}

/* ***** A lookalike scan. The scanned photo itself is never stored (nor indexed). ***** */
@Entity('face_scans')
@Index('idx_face_scans_user', ['userId'])
export class FaceScan {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  /* ***** 'self' = my verified selfie, 'photo' = an uploaded photo ***** */
  @Column({ name: 'kind', type: 'varchar', length: 10 })
  kind: FaceScanKind;

  /* ***** Top 50 people after filtering, best first: [{ userId, score }] ***** */
  @Column({ name: 'results', type: 'jsonb', default: () => "'[]'" })
  results: FaceScanResult[];

  /* ***** All people that matched (after filtering), can be more than the 50 stored ***** */
  @Column({ name: 'match_count', type: 'int', default: 0 })
  matchCount: number;

  @Column({ name: 'best_score', type: 'int', default: 0 })
  bestScore: number;

  @Column({ name: 'best_user_id', type: 'uuid', nullable: true })
  bestUserId: string | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}
