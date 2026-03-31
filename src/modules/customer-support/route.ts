import { Router } from 'express';
import { CustomerSupportDTO } from './dto';
import { customerSupportController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/', validateDTO(CustomerSupportDTO), customerSupportController.sendSupportMessage);

export default router;
