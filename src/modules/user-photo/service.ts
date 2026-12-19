import { UserPhoto } from './model';
import { EntityManager } from 'typeorm';
import { userPhotoRepository } from './repo';

class UserPhotoService {
  async savePhotos(data: Partial<UserPhoto>[]): Promise<UserPhoto[]> {
    return userPhotoRepository.save(data);
  }

  async addPhotos(data: Partial<UserPhoto>[]): Promise<UserPhoto[]> {
    return userPhotoRepository.saveNewPhotos(data);
  }

  async saveVerifiedPicture(data: Partial<UserPhoto>, manager: EntityManager): Promise<UserPhoto> {
    return userPhotoRepository.saveVerifiedPhoto(data, manager);
  }

  async getProfilePictureByUserId(userId: string): Promise<UserPhoto | null> {
    return userPhotoRepository.findProfilePictureByUserId(userId);
  }

  async getVerifiedPictureByUserId(userId: string): Promise<UserPhoto | null> {
    return userPhotoRepository.findVerifiedPictureByUserId(userId);
  }

  async getProfileAndVerifiedPicturesByUserId(
    userId: string,
  ): Promise<{ profilePicture: UserPhoto | null; verifiedPicture: UserPhoto | null }> {
    return userPhotoRepository.findProfileAndVerifiedPicturesByUserId(userId);
  }

  async updateProfilePicture(userId: string, s3key: string, manager: EntityManager) {
    return userPhotoRepository.updateProfilePictureS3Key(userId, s3key, manager);
  }

  async replaceMainPhoto(userId: string, s3Key: string, manager: EntityManager): Promise<string[]> {
    return userPhotoRepository.replaceMainPhoto(userId, s3Key, manager);
  }

  async deletePicture(userId: string, s3Key: string) {
    return userPhotoRepository.delete(userId, s3Key);
  }
}

export const userPhotoService = new UserPhotoService();
