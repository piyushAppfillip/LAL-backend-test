import { Router } from 'express';
import { PersonalDetailsDTO } from './dto';
import { userProfileController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.patch(
  '/personal-details',
  validateDTO(PersonalDetailsDTO),
  userProfileController.updatePersonalDetails,
);

export default router;
