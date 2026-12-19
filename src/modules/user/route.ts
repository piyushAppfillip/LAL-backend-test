import { Router } from 'express';
import {
  ChangePasswordDto,
  DeletePictureDto,
  DeleteProfileDto,
  EditEmailDto,
  EditUserDetailsDto,
  NotificationSettingsDto,
  OnboardingDTO,
  UpdateLocationDto,
} from './dto';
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

/* *****  SETTINGS  ***** */
router.put(
  '/details',
  upload.fields([{ name: 'profilePicture', maxCount: 1 }]),
  validateDTO(EditUserDetailsDto),
  userController.editUserDetails,
);
router.put('/email', validateDTO(EditEmailDto), userController.updateEmail);
router.put('/picture', upload.array('images'), userController.editPicture);
/* Replace only the main photo: the other photos stay, the selfie check starts again */
router.put('/picture/main', upload.single('profilePicture'), userController.replaceMainPicture);
router.put('/password', validateDTO(ChangePasswordDto), userController.changePassword);
router.put(
  '/notification-settings',
  validateDTO(NotificationSettingsDto),
  userController.updateNotificationSettings,
);
router.delete('/picture', validateDTO(DeletePictureDto), userController.deletePicture);

/* *****  DELETE PROFILE  ***** */
router.delete('/profile', userController.deleteProfile);
router.delete(
  '/profile/confirm',
  validateDTO(DeleteProfileDto),
  userController.confirmDeleteProfile,
);
router.delete('/v2/profile', userController.deleteAccount);

/* ***** PREFERRED LANGUAGE ***** */
router.patch('/preferred-language', userController.updatePreferredLanguage);

/* ***** LOCATION ***** */
router.patch('/location', validateDTO(UpdateLocationDto), userController.updateLocation);

export default router;
