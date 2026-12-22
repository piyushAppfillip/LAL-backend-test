import { User } from './model';
import { Category, MembershipStatus } from './enums';
import { AdminMode } from '@/modules/admin/insights';
import * as UserMapper from './mapper';
import { userRepository } from './repo';
import { ENV } from '@/config/env.config';
import { BadRequestException } from '@/exceptions';
import { AppleAuthService } from '@/clients/apple';
import { AppDataSource } from '@/config/data-source';
import { DeepPartial, EntityManager, Not } from 'typeorm';
import { interestService } from '@/modules/interest/service';
import { userPhotoService } from '@/modules/user-photo/service';
import { USER_ERROR_MESSAGES, USER_NOTIFICATIONS } from './message';
import { userProfileService } from '@/modules/user-profile/service';
import { NotificationProducer } from '@/queues/notification/notification.producer';
import { GenderEnum, NotificationType, OtpAction, PreferredLanguage } from '@/constants';
import { S3Util, RekognitionUtil, CacheUtil, MessageUtil, PasswordUtil, OtpUtil } from '@/utils';
import {
  ChangePasswordDto,
  EditEmailDto,
  EditUserDetailsDto,
  NotificationSettingsDto,
  OnboardingDTO,
  SimilarFacesFilters,
  UpdateLocationDto,
} from './dto';
import { AuthType } from '../auth/enums';

interface UserHistoryFilters {
  page?: number;
  name?: string;
  category?: Category;
}

type UserFilters = SimilarFacesFilters;

interface UploadedFiles {
  profilePicture?: Express.MulterS3.File[];
  images?: Express.MulterS3.File[];
}

class UserService {
  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - User Queries
   *  --------------------------------------------------------------------------
   */

  /*   --------------------------------------------------------------------------
   *  FOR ADMIN
   *  --------------------------------------------------------------------------
   */
  async getUsers(filters: {
    page: number;
    search?: string;
    isVerified?: boolean;
    isSuspended?: boolean;
    membershipStatus?: MembershipStatus;
    minAge?: number;
    maxAge?: number;
    gender?: 'male' | 'female';
    startDate?: string;
    endDate?: string;
    mode?: AdminMode;
  }) {
    const result = await userRepository.findUsers(filters);
    const total = result.total ?? 0;
    const page = filters.page || 1;
    const totalPages = Math.ceil(total / 10);

    const data = result.data.map((r: any) => ({
      userId: r.userId,
      name: r.fullName,
      email: r.email,
      gender: r.gender === GenderEnum.PREFER_NOT_TO_SAY ? 'Prefer not to say' : r.gender,
      occupation: r.occupation,
      age: r.age == null ? null : Number(r.age),
      profilePicture: r.profilePicture,
      createdAt: r.createdAt,
      isVerified: r.isVerified,
      isSuspended: r.isSuspended,
      membershipStatus: r.membershipStatus,
      city: r.city,
      country: r.country,
      signIn: r.signIn,
      modes: r.modes ?? [],
      report: r.report,
    }));

    return {
      data,
      pagination: {
        page,
        pageSize: 10,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async getDashboardStats(filter: 'monthly' | 'annually') {
    return userRepository.findDashboardStats(filter);
  }

  /*   --------------------------------------------------------------------------
   *  FOR USER
   *  --------------------------------------------------------------------------
   */
  async getUserDetailsById(userId: string, languageCode: string, currentUser?: any) {
    const result = await userRepository.findActiveUserById(userId, languageCode);

    this.validateUserExists(result, languageCode);
    this.validateUserNotSuspended(result, languageCode);

    if (result.isProfileViewNotificationEnabled && currentUser) {
      NotificationProducer.produce({
        senderName: currentUser.name,
        senderId: currentUser.id,
        recipientId: userId,
        type: NotificationType.PROFILE_VIEW,
        channel: 'list',
        data: {
          title: `${currentUser.name}`,
          body: `${currentUser.name} ${MessageUtil.getLocalizedMessage(USER_NOTIFICATIONS.PROFILE_VIEWED_NOTIFICATION.BODY, languageCode)}`,
        },
      });
    }

    /* ***** Viewing someone else: leave out their private fields (email, settings, subscription). ***** */
    const isOwnProfile = !currentUser || currentUser.id === userId;
    return isOwnProfile
      ? UserMapper.transformUserResponse(result)
      : UserMapper.transformPublicUserResponse(result);
  }

  async getUserByAppleSub(appleSub: string): Promise<any> {
    const result = await userRepository.findByAppleSub(appleSub);

    if (!result) return null;

    return UserMapper.transformUserResponse(result, true);
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return userRepository.findByEmail(email);
  }

  async getActiveUserByEmail(email: string): Promise<User | null> {
    return userRepository.findActiveUserByEmail(email);
  }

  async getActiveUserByEmailAndRole(email: string, role: string) {
    const result = await userRepository.findActiveUserByEmailAndRole(email, role);

    if (!result) return null;

    return UserMapper.transformUserResponse(result, true);
  }

  async getUserAndProfilePictureById(userId: string) {
    const result = await userRepository.findUserAndProfilePictureById(userId);

    if (!result) return null;

    return this.formatUserWithPicture(result, 'profile');
  }

  async getUserAndVerifiedPictureById(userId: string) {
    const result = await userRepository.findUserAndVerifiedPictureById(userId);

    if (!result) return null;

    return this.formatUserWithPicture(result, 'verified');
  }

  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Similar Users
   *  --------------------------------------------------------------------------
   */
  async getUsersWithSimilarFaces(userId: string, languageCode: string, filters: UserFilters) {
    const user = await this.getUserAndVerifiedPictureById(userId);

    this.validateUserHasVerifiedPicture(user, languageCode);

    const allMatches = await RekognitionUtil.searchUsersWithSimilarFaces(
      userId,
      user!.verifiedPicture!.s3Key,
    );

    /* ***** Apply the minimum match here, on the cached search, before paging: one AWS search
     * serves every level, and total / page counts only include faces at or above it. ***** */
    const minScore = filters.minScore ?? 0;
    const similarUserIds = minScore
      ? allMatches.filter((u: any) => (u.similarity ?? 0) >= minScore)
      : allMatches;

    const similarUsers = await userRepository.findActiveUsersById(
      userId,
      similarUserIds.map((u: any) => u.userId!),
      filters,
      languageCode,
    );

    return this.formatSimilarUsersResponse(similarUsers, similarUserIds, filters);
  }

  /* ***** Feed filtering (blocked / removed / suspended / reacted + filters) of a list of face
   * matches, kept in match order. Raw rows: format each with formatSimilarUser. ***** */
  async findSimilarUsersFromMatches(
    userId: string,
    matches: { userId: string; similarity?: number }[],
    filters: UserFilters,
    languageCode: string,
  ): Promise<any[]> {
    return userRepository.findActiveUsersById(
      userId,
      matches.map((m) => m.userId),
      filters,
      languageCode,
    );
  }

  /* ***** One person in the similar-faces public shape (+ matchScore, + distanceKm when known). ***** */
  formatSimilarUser(user: any, matches: { userId: string; similarity?: number }[]) {
    const similarUser = matches.find((u: any) => u.userId === user.userId);

    return {
      matchScore: similarUser?.similarity || 0,
      ...UserMapper.transformPublicUserResponse(user),
      languages: user.languages?.length ? user.languages : null,
      ...(user.distanceKm != null && { distanceKm: Number(user.distanceKm) }),
    };
  }

  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Location
   *  --------------------------------------------------------------------------
   */
  async updateLocation(userId: string, data: UpdateLocationDto) {
    const { latitude, longitude, country, city, state } = data;

    await userRepository.updateLocationAndCoordinatesById(userId, {
      latitude,
      longitude,
      country,
      city,
      state,
    });

    return { ok: true };
  }

  /*   --------------------------------------------------------------------------
   *  USER HISTORY
   *  --------------------------------------------------------------------------
   */
  async getHistory(userId: string, filters: UserHistoryFilters) {
    const userHistory = await userRepository.findUserHistory(userId, filters);

    return this.formatUserHistoryResponse(userHistory, filters);
  }

  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - User Operations
   *  --------------------------------------------------------------------------
   */
  async saveUser(userData: Partial<User>): Promise<User> {
    return userRepository.save(userData);
  }

  async updateUserPassword(email: string, hashedPassword: string) {
    return userRepository.updatePasswordByEmail(email, hashedPassword);
  }

  /*   --------------------------------------------------------------------------
   *  PUBLIC METHODS - Onboarding & Verification
   *  --------------------------------------------------------------------------
   */
  async completeOnboarding(userId: string, data: OnboardingDTO) {
    return this.executeTransaction(async (manager) => {
      const { location, profile, interests } = data;

      /* ***** Location is optional: with none, the user is saved unchanged (preload skips undefined). ***** */
      const updatedUser = await this.updateUserLocation(userId, location ?? {}, manager);

      const savedProfile: any = await userProfileService.saveUserProfile(
        { userId, ...profile },
        manager,
      );

      await interestService.saveInterests({ userId, interests }, manager);

      return {
        user: { ...updatedUser, passwordHash: undefined },
        profile: this.formatProfileResponse(savedProfile),
      };
    });
  }

  async uploadProfilePictures(
    userId: string,
    files: UploadedFiles | undefined,
    languageCode: string,
  ) {
    await this.validateUploadedFiles(files, languageCode);

    const { profilePicture, images } = files!;

    await this.validateProfilePictureHasFace(profilePicture![0].key, languageCode);

    const photos = this.preparePhotoData(userId, profilePicture!, images ?? []);

    return userPhotoService.savePhotos(photos);
  }

  async verifyUser(userId: string, file: Express.Multer.File | undefined, languageCode: string) {
    await this.validateVerificationFile(file, languageCode);

    const verificationImageBuffer = file!.buffer;

    const { profilePicture, verifiedPicture } =
      await userPhotoService.getProfileAndVerifiedPicturesByUserId(userId);

    await this.validateVerificationEligibility(profilePicture, verifiedPicture, languageCode);

    await this.validateVerificationImageHasFace(verificationImageBuffer, languageCode);

    const response: any = await RekognitionUtil.compareFace(
      {
        userId,
        sourceImageKey: profilePicture!.s3Key,
        verificationImageBuffer,
      },
      languageCode,
    );

    const s3Key = await S3Util.uploadFile(
      `users/${userId}/verification`,
      verificationImageBuffer,
      file!.mimetype,
    );

    try {
      await this.executeTransaction(async (manager) => {
        await userPhotoService.saveVerifiedPicture(
          { user: { id: userId } as DeepPartial<any>, s3Key, isVerified: true },
          manager,
        );

        await this.markUserAsVerifiedById(userId, manager);

        await CacheUtil.invalidateAll();
      });
    } catch (error) {
      /* ***** Compensate: clean up the orphaned S3 file ***** */
      await S3Util.deleteFile(s3Key);
      throw error;
    }

    return { similarity: response.FaceMatches[0].Similarity, isWaitListed: true };
  }

  /*   --------------------------------------------------------------------------
   *  FOR SETTINGS
   *  --------------------------------------------------------------------------
   */
  async editUserDetails(
    user: any,
    data: EditUserDetailsDto,
    profilePicture: Express.MulterS3.File | undefined,
    languageCode: string,
  ) {
    const { email, fullName } = data;

    const userDetails = await this.validateUserAvailability(user, languageCode);

    const isEmailChanged = email !== userDetails.email;

    if (isEmailChanged) {
      await this.validateEmailNotTaken(email, user.userId, languageCode);
      await OtpUtil.send(email, OtpAction.EditEmail);
    }

    const updatedUser = await this.executeTransaction(async (manager) => {
      const [updated] = await Promise.all([
        this.updateUserProfile(userDetails.id, { fullName }, manager),
        this.updateProfilePictureIfProvided(userDetails, profilePicture, manager),
      ]);

      return updated;
    });

    return { userDetails: updatedUser, isEmailChanged };
  }

  async updateEmail(userId: string, data: EditEmailDto, languageCode: string) {
    const { email, otp } = data;

    await OtpUtil.verify({
      email,
      action: OtpAction.EditEmail,
      otp,
      languageCode,
    });

    await this.validateEmailNotTaken(email, userId, languageCode);

    return userRepository.updateEmailById(userId, email);
  }

  async editPicture(userId: string, images: Express.MulterS3.File[], languageCode: string) {
    if (!images || images.length === 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NO_FILES_UPLOADED, languageCode),
      );
    }

    const photos = images.map((image) => ({
      user: { id: userId } as DeepPartial<any>,
      s3Key: image.key,
    }));

    const result = await userPhotoService.addPhotos(photos);

    return result.map((photo: any) => ({
      ...photo,
      s3Key: `${ENV.AWS.CLOUDFRONT.URL}/${photo.s3Key}`,
    }));
  }

  /* ***** A new main photo. The other photos stay. The old selfie was checked against the old
   * photo, so it goes too and the user has to take a new one. ***** */
  async replaceMainPicture(
    userId: string,
    picture: Express.MulterS3.File | undefined,
    languageCode: string,
  ) {
    if (!picture) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NO_FILES_UPLOADED, languageCode),
      );
    }

    let oldKeys: string[];

    try {
      await this.validateProfilePictureHasFace(picture.key, languageCode);

      oldKeys = await this.executeTransaction(async (manager) => {
        const replaced = await userPhotoService.replaceMainPhoto(userId, picture.key, manager);
        await userRepository.updateIsVerifiedById(userId, manager, false);
        return replaced;
      });
    } catch (error) {
      /* ***** Nothing was replaced: only the new file has to go ***** */
      await S3Util.deleteFile(picture.key).catch(() => {});
      throw error;
    }

    await CacheUtil.invalidateAll();
    await S3Util.deleteMultipleFiles(oldKeys).catch((error) =>
      console.error('Old photos could not be deleted:', error),
    );

    return { image: `${ENV.AWS.CLOUDFRONT.URL}/${picture.key}` };
  }

  async changePassword(userId: string, data: ChangePasswordDto, languageCode: string) {
    const passwordHash = await userRepository.findPasswordById(userId);

    await this.validatePassword(data.oldPassword, passwordHash, languageCode);
    await this.validatePasswordNotSame(data.newPassword, passwordHash, languageCode);

    const hashedPassword = await PasswordUtil.hashPassword(data.newPassword);

    return userRepository.updatePasswordById(userId, hashedPassword);
  }

  async deletePicture(userId: string, s3Key: string) {
    await Promise.all([S3Util.deleteFile(s3Key), userPhotoService.deletePicture(userId, s3Key)]);
  }

  async updateNotificationSettings(userId: string, data: NotificationSettingsDto) {
    return userRepository.updateNotificationSettingsById(userId, data);
  }

  async deleteUserProfile(userId: string, languageCode: string) {
    const userDetails = await userRepository.findActiveUserById(userId, languageCode);

    return OtpUtil.send(userDetails.email, OtpAction.DeleteProfile);
  }

  async confirmDeleteProfile(user: any, otp: number, languageCode: string) {
    const { email, userId } = user;

    await OtpUtil.verify({
      email,
      otp,
      action: OtpAction.DeleteProfile,
      languageCode,
    });

    const userDetails = await userRepository.findActiveUserById(userId, languageCode);

    if (!userDetails)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );

    if (user.hasSubscription)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          USER_ERROR_MESSAGES.CANNOT_DELETE_ACTIVE_SUBSCRIPTION,
          languageCode,
        ),
      );

    if (userDetails.authType === AuthType.Social) {
      if (userDetails?.appleRefreshToken)
        await AppleAuthService.revokeToken(userDetails.appleRefreshToken);
    }

    return userRepository.deleteUserById(userId);
  }

  async deleteAccount(userId: string, languageCode: string) {
    const userDetails = await userRepository.findById(userId);

    if (!userDetails)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );

    if (userDetails.hasSubscription)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          USER_ERROR_MESSAGES.CANNOT_DELETE_ACTIVE_SUBSCRIPTION,
          languageCode,
        ),
      );

    if (userDetails.authType === AuthType.Social) {
      if (userDetails?.appleRefreshToken)
        await AppleAuthService.revokeToken(userDetails.appleRefreshToken);
    }

    return userRepository.deleteUserById(userId);
  }

  async updatePreferredLangById(
    userId: string,
    preferredLanguage: string,
    manager?: EntityManager,
  ) {
    if (!Object.values(PreferredLanguage).includes(preferredLanguage as PreferredLanguage)) {
      throw new Error('Invalid language code');
    }

    return userRepository.updatePreferredLangById(
      userId,
      preferredLanguage as PreferredLanguage,
      manager,
    );
  }

  /*   --------------------------------------------------------------------------
   *  FOR MIDDLEWARE
   *  --------------------------------------------------------------------------
   */
  async getUserAuthStatus(
    userId: string,
    languageCode: string,
  ): Promise<{ isSuspended: boolean; hasSubscription: boolean }> {
    return userRepository.findUserAuthStatus(userId, languageCode);
  }

  /*   --------------------------------------------------------------------------
   *  FOR ADMINS
   *  --------------------------------------------------------------------------
   */
  async updateSuspendStatus(userId: string, isSuspended: boolean, manager?: EntityManager) {
    return userRepository.updateIsSuspendedById(userId, isSuspended, manager);
  }

  async isUserSuspended(userId: string) {
    return userRepository.isUserSuspended(userId);
  }

  /*   --------------------------------------------------------------------------
   *  FOR NOTIFICATION CONSUMER
   *  --------------------------------------------------------------------------
   */
  async getUsersWithTokens() {
    return userRepository.findUsersWithTokens();
  }

  async getNotificationSettingsOfUser(userId: string, manager?: EntityManager) {
    return userRepository.findNotificationSettingsById(userId, manager);
  }

  async getNotificationSettingsByOriginalTransactionId(
    originalTransactionId: string,
    manager?: EntityManager,
  ) {
    return userRepository.findNotificationSettingsByOriginalTransactionId(
      originalTransactionId,
      manager,
    );
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Validations
   *  --------------------------------------------------------------------------
   */

  private validateUserExists(user: any, languageCode: string): void {
    if (!user) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }
  }

  private validateUserNotSuspended(user: any, languageCode: string): void {
    if (user?.isSuspended) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.ACCOUNT_SUSPENDED, languageCode),
      );
    }
  }

  private validateUserHasVerifiedPicture(user: any, languageCode: string): void {
    if (!user || !user.hasVerifiedPicture) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }
  }

  private validateUploadedFiles(files: UploadedFiles | undefined, languageCode: string): void {
    if (!files) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NO_FILES_UPLOADED, languageCode),
      );
    }

    const { profilePicture } = files;

    if (!profilePicture || profilePicture.length === 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.PROFILE_PICTURE_REQUIRED, languageCode),
      );
    }

    /* ***** Extra images are optional: the new design starts with one photo. ***** */
  }

  private validateVerificationFile(
    file: Express.Multer.File | undefined,
    languageCode: string,
  ): void {
    if (!file) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          USER_ERROR_MESSAGES.NO_VERIFICATION_IMAGE_UPLOADED,
          languageCode,
        ),
      );
    }
  }

  private validateVerificationEligibility(
    profilePicture: any,
    verifiedPicture: any,
    languageCode: string,
  ): void {
    if (verifiedPicture) {
      throw new BadRequestException('You are already verified');
    }

    if (!profilePicture) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.PROFILE_PICTURE_REQUIRED, languageCode),
      );
    }
  }

  private async validateProfilePictureHasFace(s3Key: string, languageCode: string): Promise<void> {
    const detectResponse = await RekognitionUtil.detectFace(s3Key);

    if (!detectResponse.FaceDetails || detectResponse.FaceDetails.length === 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(
          USER_ERROR_MESSAGES.NO_FACE_DETECTED_IN_PROFILE_IMAGE,
          languageCode,
        ),
      );
    }
  }

  private async validateVerificationImageHasFace(
    imageBuffer: Buffer,
    languageCode: string,
  ): Promise<void> {
    const detectResponse = await RekognitionUtil.detectFace(imageBuffer);

    if (!detectResponse.FaceDetails || detectResponse.FaceDetails.length === 0) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NO_FACE_DETECTED, languageCode),
      );
    }
  }

  private async validatePassword(
    password: string,
    passwordHash: string,
    languageCode: string,
  ): Promise<void> {
    if (!passwordHash)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );

    const isPasswordValid = await PasswordUtil.comparePassword(password, passwordHash);

    if (!isPasswordValid) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );
    }
  }

  private async validatePasswordNotSame(
    newPassword: string,
    currentPasswordHash: string,
    languageCode: string,
  ): Promise<void> {
    if (!currentPasswordHash)
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.INVALID_CREDENTIALS, languageCode),
      );

    const isSameAsOld = await PasswordUtil.comparePassword(newPassword, currentPasswordHash);

    if (isSameAsOld) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.NEW_PASSWORD_SAME_AS_OLD, languageCode),
      );
    }
  }

  private async validateUserAvailability(user: any, languageCode: string) {
    const existingUser = await userRepository.findById(user.userId);

    if (!existingUser) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.USER_NOT_FOUND, languageCode),
      );
    }

    return existingUser;
  }

  private async validateEmailNotTaken(
    email: string,
    currentUserId: string,
    languageCode: string,
  ): Promise<void> {
    const existingUser = await userRepository.findByEmail(email);

    if (existingUser && existingUser.id !== currentUserId) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(USER_ERROR_MESSAGES.EMAIL_ALREADY_TAKEN, languageCode),
      );
    }
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Data Formatting
   *  --------------------------------------------------------------------------
   */

  private formatUserWithPicture(result: any, type: 'profile' | 'verified') {
    const hasPicture = type === 'profile' ? 'hasProfilePicture' : 'hasVerifiedPicture';
    const pictureKey = type === 'profile' ? 'profilePicture' : 'verifiedPicture';
    const pictureField = type === 'profile' ? 'is_primary' : 'is_verified';

    return {
      id: result.user_id,
      [hasPicture]: !!result.photo_id,
      [pictureKey]: result.photo_id
        ? {
            id: result.photo_id,
            userId: result.user_id,
            s3Key: result.s3_key,
            [type === 'profile' ? 'isPrimary' : 'isVerified']: result[pictureField],
          }
        : null,
    };
  }

  private formatProfileResponse(profile: any) {
    return {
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
    };
  }

  private formatSimilarUsersResponse(
    similarUsers: any[],
    similarUserIds: any[],
    filters: UserFilters,
  ) {
    const data = similarUsers.map((user: any) => this.formatSimilarUser(user, similarUserIds));

    const total = similarUsers.length ? Number(similarUsers[0].totalCount) : 0;
    const page = filters.page || 1;
    const totalPages = Math.ceil(total / 10);

    return {
      data,
      pagination: {
        page,
        pageSize: 10,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  private formatUserHistoryResponse(data: any[], filters: UserHistoryFilters) {
    /* ***** Format history items ***** */
    const hasValidData = data.length && data[0]?.id !== null;
    const history = hasValidData
      ? data.map((item) => ({
          category: item.category,
          id: item.id,
          createdAt: item.createdAt,
          isMatch: item.isMatch,
          matchScore: item.matchScore,
          user: {
            id: item.userId,
            fullName: item.fullName,
            age: item.age ? parseInt(item.age) : null,
            occupation: item.occupation,
            bio: item.bio,
            profilePic: item.profilePic,
            interests: item.interests,
          },
        }))
      : [];

    /* ***** Extract counts from first item ***** */
    const firstItem = data[0];
    const counts = {
      likedCount: firstItem?.likedCount || 0,
      likeMeCount: firstItem?.likeMeCount || 0,
      matchesCount: firstItem?.matchesCount || 0,
    };

    /* ***** Build pagination ***** */
    const PAGE_SIZE = 10;
    const total = data.length ? Number(firstItem.totalCount) : 0;
    const page = filters.page || 1;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    const pagination = {
      page,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };

    return {
      data: { history, counts },
      pagination,
    };
  }

  private preparePhotoData(
    userId: string,
    profilePicture: Express.MulterS3.File[],
    images: Express.MulterS3.File[],
  ) {
    return [
      {
        user: { id: userId } as DeepPartial<any>,
        s3Key: profilePicture[0].key,
        isPrimary: true,
      },
      ...images.map((image) => ({
        user: { id: userId } as DeepPartial<any>,
        s3Key: image.key,
      })),
    ];
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Database Operations
   *  --------------------------------------------------------------------------
   */

  private async updateUserLocation(userId: string, user: Partial<User>, manager: EntityManager) {
    const { country, city, state } = user;
    return userRepository.updateLocationById(userId, { country, city, state }, manager);
  }

  private async markUserAsVerifiedById(userId: string, manager: EntityManager) {
    return userRepository.updateIsVerifiedById(userId, manager);
  }

  private async updateUserProfile(userId: string, profileData: any, manager: EntityManager) {
    if (profileData && profileData.fullName)
      return userRepository.updateUserDetailsById(userId, profileData, manager);
  }

  private async updateProfilePictureIfProvided(
    userDetails: any,
    profilePicture: Express.MulterS3.File | undefined,
    manager: EntityManager,
  ): Promise<void> {
    if (!profilePicture) return;

    await S3Util.deleteFile(`users/${userDetails.id}/images/${userDetails.profilePicture}`);
    await userPhotoService.updateProfilePicture(userDetails.id, profilePicture.key, manager);
  }

  /*   --------------------------------------------------------------------------
   *  PRIVATE METHODS - Transactional Helper
   *  --------------------------------------------------------------------------
   */

  private async executeTransaction<T>(
    callback: (manager: EntityManager) => Promise<T>,
  ): Promise<T> {
    const queryRunner = AppDataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const result = await callback(queryRunner.manager);
      await queryRunner.commitTransaction();
      return result;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}

export const userService = new UserService();
