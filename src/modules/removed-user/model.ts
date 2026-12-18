import { User } from '@/modules/user/model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Unique,
} from 'typeorm';

/* ***** remover -> removed is directional, so the two ids can be in any order (no CHECK on order). ***** */
@Entity('removed_users')
@Unique(['removerId', 'removedId'])
export class RemovedUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'remover_id' })
  removerId: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'removed_id' })
  removedId: User;

  @CreateDateColumn({ type: 'timestamptz', name: 'removed_at' })
  removedAt: Date;
}
