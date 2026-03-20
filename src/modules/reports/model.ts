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
@Unique(['reporter', 'reported'])
export class Report {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reporter_id' })
  reporter: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'reported_id' })
  reported: User;

  @Column({
    type: 'varchar',
    name: 'reason',
    length: 32,
  })
  reason: string;

  @Column({
    type: 'text',
    name: 'description',
  })
  description: string;

  @Column({ type: 'jsonb', name: 'media', default: [] })
  media: string[];

  @CreateDateColumn({ type: 'timestamptz', name: 'reported_at' })
  reportedAt: Date;
}
