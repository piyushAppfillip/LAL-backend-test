import { Router } from 'express';
import { NotificationTokenDto } from './dto';
import { notificationTokenController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.put('/', validateDTO(NotificationTokenDto), notificationTokenController.updateToken);

export default router;
