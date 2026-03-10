import { Router } from 'express';
import { OnboardingDTO } from './dto';
import { userController } from './controller';
import { deleteOldFilesFromS3 } from './middleware';
import { validateDTO } from '@/middlewares/global.middleware';
import { upload, uploadMemory } from '@/config/multer.config';

const router = Router();

/* *****  GET  ***** */
router.get('/history', userController.getHistory);
router.get('/details', userController.getUserDetails);
router.get('/details/:id', userController.getUserDetailsById);
router.get('/similar-faces', userController.getUsersWithSimilarFaces);

/* *****  POST  ***** */
router.post('/onboarding', validateDTO(OnboardingDTO), userController.onboarding);

/* *****  PUT  ***** */
/* Images Upload */
router.put(
  '/pictures/upload',
  deleteOldFilesFromS3,
  upload.fields([
    { name: 'profilePicture', maxCount: 1 },
    { name: 'images', maxCount: 6 },
  ]),
  userController.uploadProfilePictures,
);

/* *****  VERIFICATION  ***** */
router.post('/verify', uploadMemory.single('image'), userController.verifyUser);

/* *****  DELETE  ***** */
router.delete('/profile', userController.deleteProfile);

export default router;
