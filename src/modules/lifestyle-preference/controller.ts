import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil } from '@/utils';
import { lifestylePreferenceService } from './service';
import { LIFESTYLE_PREFERENCE_SUCCESS_MESSAGES } from './message';

class LifestylePreferenceController {
  async saveLifestylePreference(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await lifestylePreferenceService.saveLifestylePreference(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          LIFESTYLE_PREFERENCE_SUCCESS_MESSAGES.SAVED,
          languageCode,
        ),
        ...result,
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const lifestylePreferenceController = new LifestylePreferenceController();
