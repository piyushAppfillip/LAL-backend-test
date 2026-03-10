import { Router } from 'express';
import { RemoveUserDto } from './dto';
import { removeUserController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/', validateDTO(RemoveUserDto), removeUserController.remove);

export default router;
