import { Router } from 'express';
import { promptController } from './controller';

const router = Router();

router.get('/all', promptController.getPrompts);

export default router;
