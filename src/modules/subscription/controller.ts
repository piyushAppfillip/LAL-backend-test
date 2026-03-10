import { Request, Response } from 'express';
import { subscriptionService } from './service';
import { GoogleWebhookService } from './webhooks/google-webhook';

class SubscriptionController {
  async purchase(req: Request, res: Response) {
    const userId = (req as any).user?.userId;

    try {
      const subscription = await subscriptionService.purchase(userId, req.body);

      res.status(200).json({
        message: 'Subscription purchase successful',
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
    }
  }
}

export const subscriptionController = new SubscriptionController();
