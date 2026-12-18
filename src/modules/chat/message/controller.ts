import { messageService } from './service';
import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil } from '@/utils';
import { MESSAGE_SUCCESS_MESSAGES } from './message';

class MessageController {
  async getMessagesByConversationId(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);
      const result = await messageService.getMessagesByConversationId(
        userId,
        req.params.conversationId as string,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(MESSAGE_SUCCESS_MESSAGES.FETCHED, languageCode),
        result: result,
      });
    } catch (error) {
      throw error;
    }
  }

  async deleteById(req: Request, res: Response): Promise<void> {
    try {
      const languageCode = HeaderUtil.getLanguageCode(req);
      const userId = (req as any).user?.userId;
      const result = await messageService.deleteOwnMessage(
        req.params.messageId as string,
        userId,
        languageCode,
      );

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(MESSAGE_SUCCESS_MESSAGES.DELETED, languageCode),
        result: result,
      });
    } catch (error) {
      throw error;
    }
  }
}

export const messageController = new MessageController();
