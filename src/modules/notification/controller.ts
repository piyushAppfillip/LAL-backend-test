import { Request, Response } from 'express';
import { HeaderUtil, MessageUtil } from '@/utils';
import { notificationService } from './service';
import { NOTIFICATION_SUCCESS_MESSAGES } from './message';

class NotificationController {
  async getNotifications(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.userId;
      const languageCode = HeaderUtil.getLanguageCode(req);

      const { page = '1', markRead } = req.query;

      const filters = {
        page: Number(page),
        /* ***** Default true (current app). markRead=false leaves them unread. ***** */
        markRead: markRead !== 'false',
      };
      const result = await notificationService.getNotifications(userId, languageCode, filters);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          NOTIFICATION_SUCCESS_MESSAGES.FETCHED,
          languageCode,
        ),
        result: result,
      });
    } catch (err: any) {
      throw err;
    }
  }

  async markAsRead(req: Request, res: Response) {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    await notificationService.markAsRead(userId, req.body?.ids);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(
        NOTIFICATION_SUCCESS_MESSAGES.MARKED_READ,
        languageCode,
      ),
    });
  }
}

export const notificationController = new NotificationController();
