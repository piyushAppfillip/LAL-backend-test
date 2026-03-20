import { Router } from 'express';
import { BlockUserDto, UnblockUserDto } from './dto';
import { blockUserController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.get('/list', blockUserController.getBlockersList);
router.post('/', validateDTO(BlockUserDto), blockUserController.block);
router.patch('/unblock', validateDTO(UnblockUserDto), blockUserController.unblock);

export default router;
