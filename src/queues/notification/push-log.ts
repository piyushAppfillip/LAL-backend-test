import { AppDataSource } from '@/config/data-source';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/* ***** One row per push the server tried to send: how many phones, how many Firebase took,
 * how many failed and why. Read by the admin "Push notifications" page. ***** */
@Entity('push_logs')
@Index(['createdAt'])
export class PushLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @Index()
  userId: string;

  @Column({ type: 'varchar', length: 30 })
  type: string;

  @Column({ type: 'int', default: 0 })
  devices: number;

  @Column({ type: 'int', default: 0 })
  delivered: number;

  @Column({ type: 'int', default: 0 })
  failed: number;

  /* ***** Firebase error codes, comma separated; 'no_device' when the person has no phone registered. ***** */
  @Column({ type: 'varchar', length: 300, nullable: true })
  errors: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

/* ***** Never throws: a log problem must not stop a push. ***** */
export async function logPush(row: Partial<PushLog>) {
  try {
    await AppDataSource.getRepository(PushLog).insert({ ...row, errors: row.errors ? row.errors.slice(0, 300) : null });
  } catch (err) {
    console.error('[PushLog] failed:', err);
  }
}
