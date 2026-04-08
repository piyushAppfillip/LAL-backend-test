import { User } from '@/modules/user/model';
import { NotificationType } from '@/constants';
import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'recipient_id' })
  recipient: User;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'sender_id' })
  sender?: User;

  @Column({ name: 'title_en', type: 'varchar', length: 32 })
  titleEn: string;

  @Column({ name: 'title_es', type: 'varchar', length: 32 })
  titleEs: string;

  @Column({ name: 'title_ar', type: 'varchar', length: 32 })
  titleAr: string;

  @Column({ name: 'title_fr', type: 'varchar', length: 32 })
  titleFr: string;

  @Column({ name: 'description_en', type: 'text' })
  descriptionEn: string;

  @Column({ name: 'description_es', type: 'text' })
  descriptionEs: string;

  @Column({ name: 'description_ar', type: 'text' })
  descriptionAr: string;

  @Column({ name: 'description_fr', type: 'text' })
  descriptionFr: string;

  @Column({
    type: 'enum',
    enum: NotificationType,
  })
  type!: NotificationType;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead!: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @Column({ type: 'timestamp', name: 'read_at', nullable: true })
  readAt?: Date;
}
