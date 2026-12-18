import { User } from '@/modules/user/model';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/* ***** Relatives' photos are private to the owner and are NEVER indexed into Rekognition. ***** */
@Entity('family_members')
@Index('idx_family_members_owner', ['ownerId'])
export class FamilyMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'relation', type: 'varchar', length: 20 })
  relation: string;

  @Column({ name: 'name', type: 'varchar', length: 20 })
  name: string;

  @Column({ name: 's3_key', type: 'text' })
  s3Key: string;

  /* ***** Overall resemblance with the owner ("me"), 0-100. ***** */
  @Column({ name: 'score', type: 'int', default: 0 })
  score: number;

  /* ***** int[5]: Eyes, Smile, Nose, Face shape, Eyebrows (estimate, 0-100). ***** */
  @Column({ name: 'parts', type: 'jsonb', default: () => "'[]'" })
  parts: number[];

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}

/* ***** A saved comparison. a / b / who are 'me' or a family_members id of the owner. ***** */
@Entity('family_pairs')
@Index('idx_family_pairs_owner', ['ownerId'])
export class FamilyPair {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @Column({ name: 'a', type: 'varchar', length: 40 })
  a: string;

  @Column({ name: 'b', type: 'varchar', length: 40 })
  b: string;

  /* ***** "Who is closer to who": when set, score/parts = a vs who and scoreB/partsB = b vs who. ***** */
  @Column({ name: 'who', type: 'varchar', length: 40, nullable: true })
  who: string | null;

  @Column({ name: 'score', type: 'int', default: 0 })
  score: number;

  @Column({ name: 'parts', type: 'jsonb', default: () => "'[]'" })
  parts: number[];

  @Column({ name: 'score_b', type: 'int', nullable: true })
  scoreB: number | null;

  @Column({ name: 'parts_b', type: 'jsonb', nullable: true })
  partsB: number[] | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}
