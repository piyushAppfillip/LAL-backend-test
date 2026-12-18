import { Category } from './enums';
import { userService } from './service';
import { feetInToCm } from '@/constants';
import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil, S3Util } from '@/utils';
import { BadRequestException } from '@/exceptions';
import { USER_ERROR_MESSAGES, USER_SUCCESS_MESSAGES } from './message';

class UserController {
  async getUserDetails(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId as string;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await userService.getUserDetailsById(userId, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_DETAILS_RETRIEVED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getUserDetailsById(req: Request, res: Response) {
    try {
      const userId = req.params.id as string;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const currentUser = {
        id: (req as any).user?.userId,
        name: (req as any).user?.name,
      };

      const result = await userService.getUserDetailsById(userId, languageCode, currentUser);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_DETAILS_RETRIEVED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getUsersWithSimilarFaces(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId as string;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1', interestedIn, minAge, maxAge, minHeight, maxHeight, minScore } =
        req.query;

      /* ***** Minimum match %, 0-100 (the new design sends 30, 50 or 70). Missing or invalid = 0. ***** */
      const score = Number(minScore);
      const minScoreValue = Number.isFinite(score) ? Math.min(100, Math.max(0, score)) : 0;

      const filters = {
        page: Number(page),
        minScore: minScoreValue,
        interestedIn: interestedIn as string | undefined,
        minAge: minAge ? Number(minAge) : undefined,
        maxAge: maxAge ? Number(maxAge) : undefined,
        minHeightCm: minHeight ? feetInToCm(Number(minHeight)) : undefined,
        maxHeightCm: maxHeight ? feetInToCm(Number(maxHeight)) : undefined,
        minHeightFt: minHeight ? Number(minHeight) : undefined,
        maxHeightFt: maxHeight ? Number(maxHeight) : undefined,
      };

      const result = await userService.getUsersWithSimilarFaces(userId, languageCode, filters);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.SIMILAR_USERS_RETRIEVED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async getHistory(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1', name, category } = req.query;

      const filters = {
        page: Number(page),
        name: name as string | undefined,
        category: category as Category | undefined,
      };

      const result = await userService.getHistory(userId, filters);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_HISTORY_FETCHED,
          languageCode,
        ),
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async onboarding(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await userService.completeOnboarding(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.ONBOARDING_COMPLETE,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async uploadProfilePictures(req: Request, res: Response) {
    const userId = (req as any).user?.userId;

    try {
      const languageCode = HeaderUtil.getLanguageCode(req);

      const files = req.files as
        | {
            profilePicture?: Express.MulterS3.File[];
            images?: Express.MulterS3.File[];
          }
        | undefined;

      const result = await userService.uploadProfilePictures(userId as string, files, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.IMAGES_UPLOADED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      await S3Util.deleteFolder(`users/${userId}/images`);
      throw err;
    }
  }

  async verifyUser(req: Request, res: Response) {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const file = req.file as Express.Multer.File | undefined;

      const result = await userService.verifyUser(userId as string, file, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(USER_SUCCESS_MESSAGES.USER_VERIFIED, languageCode),
        result,
      });
    } catch (err: any) {
      if (err.name === 'InvalidParameterException') {
        throw new BadRequestException(
          MessageUtil.getLocalizedMessage(
            USER_ERROR_MESSAGES.IMAGE_PROCESSING_FAILED,
            languageCode,
          ),
        );
      }

      console.error('Error in verification:', err);
      throw err;
    }
  }

  async editUserDetails(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const files = req.files as { profilePicture?: Express.MulterS3.File[] };
      const profilePicture = files?.profilePicture?.[0];

      const { isEmailChanged } = await userService.editUserDetails(
        user,
        req.body,
        profilePicture,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_DETAILS_UPDATED,
          languageCode,
        ),
        result: {
          isEmailChanged,
        },
      });
    } catch (error) {
      throw error;
    }
  }

  async updateEmail(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      await userService.updateEmail(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_EMAIL_UPDATED,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }

  async editPicture(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const files = req.files as Express.MulterS3.File[] | undefined;

      const result = await userService.editPicture(
        userId as string,
        files as Express.MulterS3.File[],
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.IMAGES_UPLOADED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async changePassword(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      await userService.changePassword(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.PASSWORD_CHANGED,
          languageCode,
        ),
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deletePicture(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const url = req.body.imageUrl as string;
      const s3Key = url.split('/').slice(3).join('/');

      await userService.deletePicture(userId, s3Key);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(USER_SUCCESS_MESSAGES.IMAGE_DELETED, languageCode),
      });
    } catch (err: any) {
      throw err;
    }
  }

  async updateNotificationSettings(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      await userService.updateNotificationSettings(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.NOTIFICATION_SETTINGS_UPDATED,
          languageCode,
        ),
      });
    } catch (err: any) {
      throw err;
    }
  }

  async deleteProfile(req: Request, res: Response) {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const result = await userService.deleteUserProfile(userId as string, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.OTP_SENT_TO_DELETE_PROFILE,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      console.error('Error in deleting profile:', err);
      throw err;
    }
  }

  async confirmDeleteProfile(req: Request, res: Response) {
    const user = (req as any).user;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const result = await userService.confirmDeleteProfile(user, req.body.otp, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_PROFILE_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      console.error('Error in confirm deleting profile:', err);
      throw err;
    }
  }

  async deleteAccount(req: Request, res: Response) {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const result = await userService.deleteAccount(userId, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.USER_PROFILE_DELETED,
          languageCode,
        ),
        result,
      });
    } catch (err: any) {
      console.error('Error in deleting account:', err);
      throw err;
    }
  }

  async updatePreferredLanguage(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      await userService.updatePreferredLangById(userId, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_SUCCESS_MESSAGES.PREFERRED_LANGUAGE_UPDATED,
          languageCode,
        ),
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const userController = new UserController();
