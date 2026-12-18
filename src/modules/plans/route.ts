import { Router } from 'express';
import { plansController } from './controller';
import { CreatePlanDto, SendPlanMessageDto } from './dto';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

router.get('/', plansController.getPlans);
router.post('/', validateDTO(CreatePlanDto), plansController.createPlan);
router.get('/:id', plansController.getPlan);
router.delete('/:id', plansController.cancelPlan);
router.post('/:id/join', plansController.joinPlan);
router.post('/:id/leave', plansController.leavePlan);
router.post('/:id/hide', plansController.hidePlan);
router.get('/:id/messages', plansController.getMessages);
router.post('/:id/messages', validateDTO(SendPlanMessageDto), plansController.sendMessage);

export default router;
