import { promptService } from './service';
import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil } from '@/utils';
import { PROMPT_SUCCESS_MESSAGES } from './message';

class PromptController {
  async getPrompts(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1' } = req.query;

      const filters = {
        page: Number(page),
      };

      const result = await promptService.getPrompts(languageCode, filters, userId);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(PROMPT_SUCCESS_MESSAGES.FETCH_LIST, languageCode),
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }
}

export const promptController = new PromptController();
