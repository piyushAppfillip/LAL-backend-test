import { User } from '@/modules/user/model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
  Column,
} from 'typeorm';

@Entity('reports')
@Unique(['reporterId', 'reportedId'])
export class Reports {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reporter_id' })
  reporterId: User;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'reported_id' })
  reportedId: User;

  @Column({
    type: 'text',
    name: 'reason',
  })
  reason: string;

  @Column({
    type: 'varchar',
    name: 'media_url',
    nullable: true,
  })
  mediaUrl: string | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'reported_at' })
  reportedAt: Date;
}
