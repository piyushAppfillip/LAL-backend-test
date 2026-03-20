import { Request, Response } from 'express';
import { userPromptService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { USER_PROMPTS_SUCCESS_MESSAGES } from './message';

class UserPromptController {
  async saveUserPrompts(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await userPromptService.saveUserPrompts(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(USER_PROMPTS_SUCCESS_MESSAGES.SAVED, languageCode),
        result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deletePromptAnswer(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await userPromptService.deletePromptAnswer(userId, req.params.id as string);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          USER_PROMPTS_SUCCESS_MESSAGES.DELETED,
          languageCode,
        ),
        result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const userPromptController = new UserPromptController();
