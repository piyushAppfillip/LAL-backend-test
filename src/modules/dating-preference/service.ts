import { DeepPartial } from 'typeorm';
import { DatingPreference } from './model';
import { DatingPreferenceDTO } from './dto';
import { datingPreferenceRepository } from './repo';

class DatingPreferenceService {
  async getDatingPreferenceByUserId(userId: string): Promise<DatingPreference | null> {
    return datingPreferenceRepository.findByUserId(userId);
  }

  async saveDatingPreference(userId: string, data: DatingPreferenceDTO) {
    const datingPreference: any = await datingPreferenceRepository.save({
      user: { id: userId } as DeepPartial<any>,
      minAge: data.minAge,
      maxAge: data.maxAge,
      interestedIn: data.interestedIn,
      lookingFor: data.lookingFor,
    });

    return {
      id: datingPreference.id,
      minAge: datingPreference.min_age,
      maxAge: datingPreference.max_age,
      interestedIn: datingPreference.interested_in,
      lookingFor: datingPreference.looking_for,
    };
  }
}

export const datingPreferenceService = new DatingPreferenceService();
