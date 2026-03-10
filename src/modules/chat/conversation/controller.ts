import { Request, Response } from 'express';
import { conversationService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { CONVERSATION_SUCCESS_MESSAGES } from './message';

class ConversationController {
  async createConversation(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await conversationService.createConversation(userId, req.body);

      res.status(201).json({
        message: MessageUtil.getLocalizedMessage(
          CONVERSATION_SUCCESS_MESSAGES.CREATED,
          languageCode,
        ),
        ...result,
      });
    } catch (error) {
      throw error;
    }
  }

  async getConversationsByUserId(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const { page = '1', name } = req.query;

      const filters = {
        page: Number(page),
        name: name as string | undefined,
      };

      const result = await conversationService.getConversationsByUserId(userId, filters);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          CONVERSATION_SUCCESS_MESSAGES.FETCHED,
          languageCode,
        ),
        result: result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteConversationById(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      await conversationService.deleteConversationById(userId, req.params.conversationId as string);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          CONVERSATION_SUCCESS_MESSAGES.DELETED,
          languageCode,
        ),
      });
    } catch (error) {
      throw error;
    }
  }
}

export const conversationController = new ConversationController();
