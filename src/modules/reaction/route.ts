import { Router } from 'express';
import { SaveLikeDto } from './dto';
import { reactionController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/like', validateDTO(SaveLikeDto), reactionController.like);
router.post('/dislike', validateDTO(SaveLikeDto), reactionController.dislike);

export default router;
