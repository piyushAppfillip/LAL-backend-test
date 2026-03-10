import { Request, Response } from 'express';
import { removeUserService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { REMOVED_USER_SUCCESS_MESSAGES } from './message';

class RemoveUserController {
  async remove(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const result = await removeUserService.remove(userId, req.body, languageCode);

      res.status(201).json({
        message: MessageUtil.getLocalizedMessage(
          REMOVED_USER_SUCCESS_MESSAGES.REMOVED,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const removeUserController = new RemoveUserController();
