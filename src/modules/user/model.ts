import { Role } from '@/modules/role/model';
import { Interest } from '@/modules/interest/model';
import { Language } from '@/modules/language/model';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { PreferredLanguage } from '@/constants';

// @Index('idx_users_email', ['email'], { unique: true })
// @Index('idx_users_email_active', ['email', 'isSuspended'])
// @Index('idx_users_role_status', ['role', 'isVerified', 'isSuspended'])
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @Column({ name: 'full_name', type: 'varchar', length: 32 })
  fullName!: string;

  @Column({ unique: true, name: 'email', type: 'text' })
  email!: string;

  @Column({ name: 'password_hash', nullable: true, type: 'text' })
  passwordHash!: string;

  @Column({ name: 'auth_type', type: 'varchar', length: 32 })
  authType!: string;

  @Column({ name: 'apple_sub', type: 'varchar', length: 255, nullable: true, unique: true })
  appleSub!: string;

  @Column({ name: 'apple_refresh_token', type: 'text', nullable: true })
  appleRefreshToken!: string;

  @Column({ name: 'country', nullable: true, type: 'varchar', length: 32 })
  country!: string;

  @Column({ name: 'city', nullable: true, type: 'varchar', length: 32 })
  city!: string;

  @Column({ name: 'state', nullable: true, type: 'varchar', length: 32 })
  state!: string;

  /* ***** Last known position (PATCH /user/location), used for distance filters. ***** */
  @Column({ name: 'latitude', type: 'double precision', nullable: true })
  latitude!: number | null;

  @Column({ name: 'longitude', type: 'double precision', nullable: true })
  longitude!: number | null;

  @Column({ default: false, name: 'is_onboarded' })
  isOnboarded!: boolean;

  @Column({ default: false, name: 'is_verified' })
  isVerified!: boolean;

  @Column({ default: false, name: 'is_suspended' })
  isSuspended!: boolean;

  @Column({ default: true, name: 'is_profile_view_notification_enabled' })
  isProfileViewNotificationEnabled!: boolean;

  @Column({ default: true, name: 'is_like_notification_enabled' })
  isLikeNotificationEnabled!: boolean;

  @Column({ default: true, name: 'is_match_notification_enabled' })
  isMatchNotificationEnabled!: boolean;

  @Column({ default: true, name: 'is_message_notification_enabled' })
  isMessageNotificationEnabled!: boolean;

  @Column({ default: true, name: 'is_subscription_notification_enabled' })
  isSubscriptionNotificationEnabled!: boolean;

  @Column({
    name: 'preferred_lang',
    type: 'enum',
    enum: PreferredLanguage,
    default: PreferredLanguage.EN,
  })
  preferredLang!: PreferredLanguage;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @ManyToOne(() => Role, { nullable: false })
  @JoinColumn({ name: 'role_id', referencedColumnName: 'id' })
  role!: Role;

  @ManyToMany(() => Interest, (interest) => interest.users, { cascade: true })
  @JoinTable({
    name: 'user_interests',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'interest_id', referencedColumnName: 'id' },
  })
  interests!: Interest[];

  @ManyToMany(() => Language, (language) => language.users, { cascade: true })
  @JoinTable({
    name: 'user_languages',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'language_id', referencedColumnName: 'id' },
  })
  languages!: Language[];
}
