import { Router } from 'express';
import { GetPresignedUrlsDto } from './dto';
import { mediaController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/presigned-urls', validateDTO(GetPresignedUrlsDto), mediaController.getPresignedUrls);

export default router;
