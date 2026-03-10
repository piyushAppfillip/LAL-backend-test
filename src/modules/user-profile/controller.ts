import { Request, Response } from 'express';
import { userProfileService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { USER_PROFILE_SUCCESS_MESSAGES } from './message';

class UserProfileController {
  async updatePersonalDetails(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await userProfileService.updatePersonalDetails(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_PROFILE_SUCCESS_MESSAGES.UPDATED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const userProfileController = new UserProfileController();
