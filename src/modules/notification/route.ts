import { Router } from 'express';
import { notificationController } from './controller';
import { MarkNotificationsReadDTO } from './dto';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.get('/all', notificationController.getNotifications);
router.post('/read', validateDTO(MarkNotificationsReadDTO), notificationController.markAsRead);

export default router;
