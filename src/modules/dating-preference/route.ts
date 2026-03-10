import { Router } from 'express';
import { DatingPreferenceDTO } from './dto';
import { datingPreferenceController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/', validateDTO(DatingPreferenceDTO), datingPreferenceController.saveDatingPreference);

export default router;
