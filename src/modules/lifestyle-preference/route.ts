import { Router } from 'express';
import { LifestylePreferenceDTO } from './dto';
import { lifestylePreferenceController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post(
  '/',
  validateDTO(LifestylePreferenceDTO),
  lifestylePreferenceController.saveLifestylePreference,
);

export default router;
