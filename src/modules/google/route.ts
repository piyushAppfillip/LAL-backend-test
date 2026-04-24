import { Router } from 'express';
import { TranslateDto } from './dto';
import { googleController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/translate', validateDTO(TranslateDto), googleController.translate);

export default router;
