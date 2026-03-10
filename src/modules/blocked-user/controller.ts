import { Request, Response } from 'express';
import { blockUserService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { BLOCKED_USER_SUCCESS_MESSAGES } from './message';

export class BlockUserController {
  async block(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await blockUserService.block(userId, req.body, languageCode);

      res.status(201).json({
        message: MessageUtil.getLocalizedMessage(
          BLOCKED_USER_SUCCESS_MESSAGES.BLOCKED,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async unblock(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      await blockUserService.unblock(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          BLOCKED_USER_SUCCESS_MESSAGES.UNBLOCKED,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }
}

export const blockUserController = new BlockUserController();
