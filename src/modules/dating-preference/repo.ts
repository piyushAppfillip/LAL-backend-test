import { Repository } from 'typeorm';
import { DatingPreference } from './model';
import { AppDataSource } from '@/config/data-source';

class DatingPreferenceRepository {
  private repository: Repository<DatingPreference>;

  constructor() {
    this.repository = AppDataSource.getRepository(DatingPreference);
  }

  async findByUserId(userId: string): Promise<DatingPreference | null> {
    return this.repository.findOne({
      where: {
        user: { id: userId },
      },
    });
  }

  async save(datingPreferenceData: Partial<DatingPreference>): Promise<DatingPreference> {
    const queryBuilder = this.repository.createQueryBuilder();

    const columnMapping: Record<string, string> = {
      minAge: 'min_age',
      maxAge: 'max_age',
      interestedIn: 'interested_in',
      lookingFor: 'looking_for',
    };

    const columnsToUpdate = Object.keys(datingPreferenceData)
      .filter((key) => key !== 'user')
      .map((key) => columnMapping[key] || key);

    const result = await queryBuilder
      .insert()
      .into(DatingPreference)
      .values(datingPreferenceData)
      .orUpdate(columnsToUpdate, ['user_id'])
      .returning('*')
      .execute();

    return result.raw[0] as DatingPreference;
  }
}

export const datingPreferenceRepository = new DatingPreferenceRepository();
