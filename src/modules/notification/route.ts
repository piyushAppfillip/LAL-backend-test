import { Router } from 'express';
import { notificationController } from './controller';

const router = Router();

router.get('/all', notificationController.getNotifications);

export default router;
