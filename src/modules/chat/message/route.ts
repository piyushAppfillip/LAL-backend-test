import { Router } from 'express';
import { messageController } from './controller';

const router = Router();

router.get('/:conversationId', messageController.getMessagesByConversationId);
router.delete('/:messageId', messageController.deleteById);

export default router;
