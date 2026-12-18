import { UserProfile } from './model';
import { GenderEnum } from '@/constants';
import { PersonalDetailsDTO } from './dto';
import { userProfileRepository } from './repo';
import { DeepPartial, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';
import { languageService } from '@/modules/language/service';

class UserProfileService {
  async saveUserProfile(
    data: {
      userId: string;
      bio?: string;
      dateOfBirth: Date;
      occupation?: string;
      gender: GenderEnum;
    },
    manager: EntityManager,
  ): Promise<UserProfile> {
    /* ***** Bio and occupation are optional: leave them out when not given, so a saved one is kept. ***** */
    return userProfileRepository.save(
      {
        user: { id: data.userId } as DeepPartial<any>,
        dateOfBirth: data.dateOfBirth,
        gender: data.gender,
        ...(data.bio !== undefined && { bio: data.bio }),
        ...(data.occupation !== undefined && { occupation: data.occupation }),
      },
      manager,
    );
  }

  async updatePersonalDetails(userId: string, data: PersonalDetailsDTO) {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await languageService.saveLanguages(
        { userId, languages: data.languages },
        queryRunner.manager,
      );

      const updatedProfile: any = await userProfileRepository.updatePersonalDetailsByUserId(
        userId,
        {
          bodyType: data.bodyType,
          relationshipStatus: data.relationshipStatus,
          childrenPreference: data.childrenPreference,
          height: data.height,
          unit: data.unit,
        },
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();

      return this.formatProfileResponse(updatedProfile);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private formatProfileResponse(profile: any) {
    return {
      profile: {
        id: profile.id,
        userId: profile.user_id,
        bio: profile.bio,
        height: profile.height,
        unit: profile.unit,
        dateOfBirth: profile.date_of_birth,
        occupation: profile.occupation,
        gender: profile.gender,
        bodyType: profile.body_type,
        relationshipStatus: profile.relationship_status,
        childrenPreference: profile.children_preference,
      },
    };
  }
}

export const userProfileService = new UserProfileService();
