import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil } from '@/utils';
import { datingPreferenceService } from './service';
import { DATING_PREFERENCE_SUCCESS_MESSAGES } from './message';

class DatingPreferenceController {
  async saveDatingPreference(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await datingPreferenceService.saveDatingPreference(userId, req.body);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          DATING_PREFERENCE_SUCCESS_MESSAGES.SAVED,
          languageCode,
        ),
        ...result,
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const datingPreferenceController = new DatingPreferenceController();
