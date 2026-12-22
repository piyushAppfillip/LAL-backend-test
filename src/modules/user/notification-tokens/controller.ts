import { Request, Response } from 'express';
import { notificationTokenService } from './service';

class NotificationTokenController {
  async updateToken(req: Request, res: Response) {
    const userId = (req as any).user?.userId;

    try {
      /* ***** The token itself, not the whole body (that saved '{"fcmToken":"…"}', which Firebase rejects). ***** */
      await notificationTokenService.updateToken(userId, req.body.fcmToken);

      res.status(200).json({
        message: 'Notification token updated',
      });
    } catch (err) {
      throw err;
    }
  }
}

export const notificationTokenController = new NotificationTokenController();
