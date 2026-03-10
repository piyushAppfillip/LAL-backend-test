import { Repository } from 'typeorm';
import { LifestylePreference } from './model';
import { AppDataSource } from '@/config/data-source';

class LifestylePreferenceRepository {
  private repository: Repository<LifestylePreference>;

  constructor() {
    this.repository = AppDataSource.getRepository(LifestylePreference);
  }

  async findByUserId(userId: string): Promise<LifestylePreference | null> {
    return this.repository.findOne({
      where: {
        user: { id: userId },
      },
    });
  }

  async save(lifestylePreferenceData: Partial<LifestylePreference>): Promise<LifestylePreference> {
    const queryBuilder = this.repository.createQueryBuilder();

    const columnMapping: Record<string, string> = {
      smoking: 'smoking',
      politicalViews: 'political_views',
      diet: 'diet',
      workoutRoutine: 'workout_routine',
    };

    const columnsToUpdate = Object.keys(lifestylePreferenceData)
      .filter((key) => key !== 'user')
      .map((key) => columnMapping[key] || key);

    const result = await queryBuilder
      .insert()
      .into(LifestylePreference)
      .values(lifestylePreferenceData)
      .orUpdate(columnsToUpdate, ['user_id'])
      .returning('*')
      .execute();

    return result.raw[0] as LifestylePreference;
  }
}

export const lifestylePreferenceRepository = new LifestylePreferenceRepository();
