import multer, { FileFilterCallback } from 'multer';
import { Router } from 'express';
import { familyController } from './controller';
import { BadRequestException } from '@/exceptions';
import { validateDTO } from '@/middlewares/global.middleware';
import {
  CompareFamilyDto,
  CreateFamilyMemberDto,
  ReplaceFamilyPhotoDto,
  UpdateFamilyMemberDto,
} from './dto';

const ALLOWED_IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg'];

/* ***** Family photos are kept in memory (bytes go to Rekognition), then uploaded to S3 by the
 * service. Never indexed into the Rekognition collection. ***** */
const uploadFamilyPhoto = multer({
  storage: multer.memoryStorage(),

  fileFilter: (_, file: Express.Multer.File, cb: FileFilterCallback) => {
    if (ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestException('Only png, jpg, jpeg image files are allowed'));
    }
  },

  limits: { fileSize: 10 * 1024 * 1024 /* ***** 10 MB ***** */, files: 1 },
});

const router = Router();

/* *****  GET  ***** */
router.get('/', familyController.getFamily);

/* *****  MEMBERS  ***** */
router.post(
  '/members',
  uploadFamilyPhoto.single('photo'),
  validateDTO(CreateFamilyMemberDto),
  familyController.addMember,
);
router.patch('/members/:id', validateDTO(UpdateFamilyMemberDto), familyController.updateMember);
router.put(
  '/members/:id/photo',
  uploadFamilyPhoto.single('photo'),
  validateDTO(ReplaceFamilyPhotoDto),
  familyController.replaceMemberPhoto,
);
router.delete('/members/:id', familyController.deleteMember);

/* *****  COMPARE  ***** */
router.post('/compare', validateDTO(CompareFamilyDto), familyController.compare);

/* *****  DELETE ALL  ***** */
router.delete('/', familyController.deleteFamily);

export default router;
