import { GenderEnum } from '@/constants';
import { User } from '@/modules/user/model';
import { BodyTypeEnum, ChildrenEnum, RelationshipStatusEnum } from './enums';
import { Column, Entity, Index, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_profiles')
// @Index('idx_user_profiles_user_id', ['user'], { unique: true })
export class UserProfile {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id!: string;

  @OneToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  user!: User;

  @Column({ name: 'bio', type: 'text', nullable: true })
  bio!: string | null;

  @Column({ name: 'height', nullable: true })
  height!: number;

  @Column({ name: 'unit', type: 'varchar', length: 32, nullable: true })
  unit!: string;

  @Column({ name: 'date_of_birth', type: 'date' })
  dateOfBirth!: Date;

  @Column({ name: 'occupation', type: 'varchar', length: 32, nullable: true })
  occupation!: string | null;

  @Column({ name: 'gender', type: 'enum', enum: GenderEnum })
  gender!: GenderEnum;

  @Column({ name: 'body_type', type: 'enum', enum: BodyTypeEnum, nullable: true })
  bodyType!: BodyTypeEnum;

  @Column({
    name: 'relationship_status',
    type: 'enum',
    enum: RelationshipStatusEnum,
    nullable: true,
  })
  relationshipStatus!: RelationshipStatusEnum;

  @Column({ name: 'children_preference', type: 'enum', enum: ChildrenEnum, nullable: true })
  childrenPreference!: ChildrenEnum;
}
