import { Request, Response } from 'express';
import { subscriptionService } from './service';
import { HeaderUtil, MessageUtil } from '@/utils';
import { SUBSCRIPTION_SUCCESS_MESSAGES } from './message';

class SubscriptionController {
  async purchase(req: Request, res: Response) {
    const userId = (req as any).user?.userId;
    const languageCode = HeaderUtil.getLanguageCode(req);

    try {
      const subscription = await subscriptionService.purchase(userId, req.body, languageCode);

      res.status(200).json({
        message: MessageUtil.getLocalizedMessage(
          SUBSCRIPTION_SUCCESS_MESSAGES.SUBSCRIPTION_STARTED,
          languageCode,
        ),
        subscription,
      });
    } catch (err) {
      throw err;
    }
  }

  async cancel(req: Request, res: Response) {
    const userId = (req as any).user?.userId;

    try {
      const subscription = await subscriptionService.cancel(userId, req.body);

      res.status(200).json({
        message: 'Subscription cancelled successful',
        subscription,
      });
    } catch (err) {
      throw err;
    }
  }

  async updateIsFreeTrialModalShown(req: Request, res: Response) {
    const userId = (req as any).user?.userId;

    try {
      await subscriptionService.updateIsTrialModalShownByUserId(userId, req.body);

      res.status(200).json({
        message: 'isFreeTrialModalShown value updated',
      });
    } catch (err) {
      throw err;
    }
  }

  async listenGoogleWebhookEvents(req: Request, res: Response) {
    try {
      await subscriptionService.listenGoogleWebhookEvents(req.body);

      res.status(200).send({
        status: 'OK',
      });
    } catch (err: any) {
      console.error('[Google Webhook] Error:', err.message);
      res.status(500).send({ status: 'ERROR' });
    }
  }

  async listenAppleWebhookEvents(req: Request, res: Response) {
    try {
      await subscriptionService.listenAppleWebhookEvents(req.body);

      res.status(200).send({
        status: 'OK',
      });
    } catch (err: any) {
      console.error('[Apple Webhook] Error:', err.message);
      res.status(500).send({ status: 'ERROR' });
    }
  }
}

export const subscriptionController = new SubscriptionController();
