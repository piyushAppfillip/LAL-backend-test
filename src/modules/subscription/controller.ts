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

  /* ***** Test servers only: start or end a free test subscription ***** */
  async testPurchase(req: Request, res: Response) {
    if (process.env.TEST_PURCHASES !== 'true') return res.status(404).json({ success: false, status: 404, error: 'Not found' });
    const userId = (req as any).user?.userId;
    const plan = req.body?.plan === 'yearly' ? 'yearly' : 'monthly';
    const subscription = await subscriptionService.testPurchase(userId, plan);
    res.status(200).json({ message: 'Test subscription started (no payment)', subscription });
  }

  async testCancel(req: Request, res: Response) {
    if (process.env.TEST_PURCHASES !== 'true') return res.status(404).json({ success: false, status: 404, error: 'Not found' });
    const userId = (req as any).user?.userId;
    await subscriptionService.testCancel(userId);
    res.status(200).json({ message: 'Test subscription ended' });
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
