import { Router } from 'express';
import { subscriptionController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';
import { CancelSubscriptionDto, PurchaseDto, UpdateIsFreeTrialModalShownDto } from './dto';

const router = Router();

router.post('/purchase', validateDTO(PurchaseDto), subscriptionController.purchase);
router.post('/cancel', validateDTO(CancelSubscriptionDto), subscriptionController.cancel);
router.patch(
  '/',
  validateDTO(UpdateIsFreeTrialModalShownDto),
  subscriptionController.updateIsFreeTrialModalShown,
);

router.post('/webhooks/google', subscriptionController.listenGoogleWebhookEvents);
router.post('/webhooks/apple', subscriptionController.listenAppleWebhookEvents);

export default router;
