import { Router } from 'express';
import { CreateConversationDto } from './dto';
import { validateDTO } from '@/middlewares/global.middleware';
import { conversationController } from './controller';

const router = Router();

router.post('/', validateDTO(CreateConversationDto), conversationController.createConversation);
router.get('/', conversationController.getConversationsByUserId);
router.delete('/:conversationId', conversationController.deleteConversationById);

export default router;
