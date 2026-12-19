import { UserPhoto } from './model';
import { Repository, EntityManager } from 'typeorm';
import { AppDataSource } from '@/config/data-source';

class UserPhotoRepository {
  private repository: Repository<UserPhoto>;

  constructor() {
    this.repository = AppDataSource.getRepository(UserPhoto);
  }

  async save(data: Partial<UserPhoto>[]): Promise<UserPhoto[]> {
    if (data.length === 0) return [];

    const userId = data[0].user?.id;

    if (userId) {
      await this.repository.delete({ user: { id: userId } });
    }

    const photos = this.repository.create(data);
    return this.repository.save(photos);
  }

  async saveNewPhotos(data: Partial<UserPhoto>[]): Promise<UserPhoto[]> {
    const photos = this.repository.create(data);
    return this.repository.save(photos);
  }

  async saveVerifiedPhoto(data: Partial<UserPhoto>, manager: EntityManager): Promise<UserPhoto> {
    const repo = manager.getRepository(UserPhoto);

    const photo = repo.create(data);
    return repo.save(photo);
  }

  async findProfilePictureByUserId(userId: string): Promise<UserPhoto | null> {
    return this.repository.findOne({
      where: {
        user: { id: userId },
        isPrimary: true,
      },
    });
  }

  async findVerifiedPictureByUserId(userId: string): Promise<UserPhoto | null> {
    return this.repository.findOne({
      where: {
        user: { id: userId },
        isVerified: true,
      },
    });
  }

  async findProfileAndVerifiedPicturesByUserId(
    userId: string,
  ): Promise<{ profilePicture: UserPhoto | null; verifiedPicture: UserPhoto | null }> {
    const photos = await this.repository
      .createQueryBuilder('photo')
      .where('photo.user_id = :userId', { userId })
      .andWhere('(photo.is_primary = true OR photo.is_verified = true)')
      .getMany();

    const profilePicture = photos.find((photo) => photo.isPrimary) || null;
    const verifiedPicture = photos.find((photo) => photo.isVerified) || null;

    return { profilePicture, verifiedPicture };
  }

  async updateProfilePictureS3Key(
    userId: string,
    s3Key: string,
    manager: EntityManager,
  ): Promise<void> {
    await manager
      .getRepository(UserPhoto)
      .update({ user: { id: userId }, isPrimary: true }, { s3Key });
  }

  /* ***** Swaps the main photo and drops the verified selfie. Returns the s3 keys no longer used. ***** */
  async replaceMainPhoto(userId: string, s3Key: string, manager: EntityManager): Promise<string[]> {
    const repo = manager.getRepository(UserPhoto);

    const old = await repo.find({
      where: [
        { user: { id: userId }, isPrimary: true },
        { user: { id: userId }, isVerified: true },
      ],
    });

    if (old.length) await repo.delete(old.map((photo) => photo.id));
    await repo.save(repo.create({ user: { id: userId }, s3Key, isPrimary: true }));

    return old.map((photo) => photo.s3Key);
  }

  async delete(userId: string, s3Key: string): Promise<void> {
    await this.repository.delete({
      user: { id: userId },
      s3Key,
    });
  }
}

export const userPhotoRepository = new UserPhotoRepository();
