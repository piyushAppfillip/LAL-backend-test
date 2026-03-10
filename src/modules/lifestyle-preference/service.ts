import { DeepPartial } from 'typeorm';
import { LifestylePreference } from './model';
import { LifestylePreferenceDTO } from './dto';
import { lifestylePreferenceRepository } from './repo';

class LifestylePreferenceService {
  async getLifestylePreferenceByUserId(userId: string): Promise<LifestylePreference | null> {
    return lifestylePreferenceRepository.findByUserId(userId);
  }

  async saveLifestylePreference(userId: string, data: LifestylePreferenceDTO) {
    const lifestylePreference: any = await lifestylePreferenceRepository.save({
      user: { id: userId } as DeepPartial<any>,
      smoking: data.smoking,
      politicalViews: data.politicalViews,
      diet: data.diet,
      workoutRoutine: data.workoutRoutine,
    });

    return {
      id: lifestylePreference.id,
      smoking: lifestylePreference.smoking,
      politicalViews: lifestylePreference.political_views,
      diet: lifestylePreference.diet,
      workoutRoutine: lifestylePreference.workout_routine,
    };
  }
}

export const lifestylePreferenceService = new LifestylePreferenceService();
