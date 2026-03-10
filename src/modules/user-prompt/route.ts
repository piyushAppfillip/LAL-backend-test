import { Router } from 'express';
import { SavePromptDTO } from './dto';
import { userPromptController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.post('/', validateDTO(SavePromptDTO), userPromptController.saveUserPrompts);

export default router;
