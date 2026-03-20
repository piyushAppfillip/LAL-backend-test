import { User } from '@/modules/user/model';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Check,
  CreateDateColumn,
  Unique,
} from 'typeorm';

@Entity('removed_users')
@Unique(['removerId', 'removedId'])
@Check(`"remover_id" < "removed_id"`)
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
