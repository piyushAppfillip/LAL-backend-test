import { Entity, PrimaryGeneratedColumn, CreateDateColumn, Column } from 'typeorm';
import { AnnouncementStatus } from './enums';

@Entity('announcements')
export class Announcement {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: AnnouncementStatus,
    default: AnnouncementStatus.PENDING,
  })
  status: AnnouncementStatus;

  @Column({ type: 'timestamptz', name: 'scheduled_time' })
  scheduledTime: Date;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}
