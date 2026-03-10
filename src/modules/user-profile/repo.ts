import { UserProfile } from './model';
import { Repository, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';

class UserProfileRepository {
  private repository: Repository<UserProfile>;

  constructor() {
    this.repository = AppDataSource.getRepository(UserProfile);
  }

  async save(userProfileData: Partial<UserProfile>, manager?: EntityManager): Promise<UserProfile> {
    const queryBuilder = manager
      ? manager.createQueryBuilder()
      : this.repository.createQueryBuilder();

    const columnMapping: Record<string, string> = {
      bio: 'bio',
      dateOfBirth: 'date_of_birth',
      occupation: 'occupation',
      gender: 'gender',
    };

    const columnsToUpdate = Object.keys(userProfileData)
      .filter((key) => key !== 'user')
      .map((key) => columnMapping[key] || key);

    const result = await queryBuilder
      .insert()
      .into(UserProfile)
      .values(userProfileData)
      .orUpdate(columnsToUpdate, ['user_id'])
      .returning('*')
      .execute();

    return result.raw[0] as UserProfile;
  }

  async updatePersonalDetailsByUserId(
    userId: string,
    data: Partial<UserProfile>,
    manager: EntityManager,
  ): Promise<UserProfile> {
    const updateData: Partial<UserProfile> = {};

    if (data.height !== undefined) updateData.height = data.height;
    if (data.unit !== undefined) updateData.unit = data.unit;
    if (data.bodyType !== undefined) updateData.bodyType = data.bodyType;
    if (data.relationshipStatus !== undefined)
      updateData.relationshipStatus = data.relationshipStatus;
    if (data.childrenPreference !== undefined)
      updateData.childrenPreference = data.childrenPreference;

    const queryBuilder = manager
      ? manager.createQueryBuilder()
      : this.repository.createQueryBuilder();

    const result = await queryBuilder
      .update(UserProfile)
      .set(updateData)
      .where('user_id = :userId', { userId })
      .returning('*')
      .execute();

    if (!result.raw.length) {
      throw new Error('User profile not found');
    }

    return result.raw[0] as UserProfile;
  }
}

export const userProfileRepository = new UserProfileRepository();
