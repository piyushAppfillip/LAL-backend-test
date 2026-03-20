import { Router } from 'express';
import { CreateReportDto } from './dto';
import { upload } from '@/config/multer.config';
import { reportsController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post(
  '/',
  (req: any, _res, next) => {
    req.s3Folder = 'reports';
    next();
  },
  upload.array('screenshots', 5),
  validateDTO(CreateReportDto),
  reportsController.createReport,
);

export default router;
