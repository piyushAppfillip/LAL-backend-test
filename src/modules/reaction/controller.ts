import { Request, Response } from 'express';
import { reactionService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { REACTION_SUCCESS_MESSAGES } from './message';

class ReactionController {
  async like(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const reactionGiver = {
        id: user.userId,
        name: user.name,
      };

      const result = await reactionService.like(reactionGiver, req.body, languageCode);

      const message =
        req.body.variant === 'unlike'
          ? REACTION_SUCCESS_MESSAGES.SAVE_UNLIKE
          : REACTION_SUCCESS_MESSAGES.SAVE_LIKE;

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(message, languageCode),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async dislike(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const reactionGiver = {
        id: user.userId,
        name: user.name,
      };

      const result = await reactionService.dislike(reactionGiver, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          REACTION_SUCCESS_MESSAGES.SAVE_DISLIKE,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const reactionController = new ReactionController();
