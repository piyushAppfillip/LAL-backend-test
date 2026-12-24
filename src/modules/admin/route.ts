import { Router } from 'express';
import { adminController } from './controller';
import { AnnouncementDto, PromptDto } from './dto';
import { SupportReplyDTO } from '@/modules/customer-support/dto';
import { validateDTO } from '@/middlewares/global.middleware';

const router = Router();

/* *****  Dashboard Statistics  ***** */
router.get('/dashboard/stats', adminController.getDashboardStats);

/* *****  Users  ***** */
router.get('/user/all', adminController.getUsers);
router.get('/user/:userId', adminController.getUserDetail);
router.patch('/user/:userId/suspend', adminController.suspendUser);
router.patch('/user/:userId/unsuspend', adminController.unsuspendUserOnly);
router.patch('/user/:userId/unsuspend/:reportId', adminController.unsuspendUser);

/* *****  Plans  ***** */
router.get('/plan/all', adminController.getPlans);
router.patch('/plan/:planId/cancel', adminController.cancelPlan);

/* *****  Subscriptions and revenue  ***** */
router.get('/subscription/all', adminController.getSubscribers);
router.get('/subscription/summary', adminController.getSubscriptionSummary);

/* *****  Friend invites, blocks, push notifications  ***** */
router.get('/invite/all', adminController.getInvites);
router.get('/block/all', adminController.getBlocks);
router.get('/push/summary', adminController.getPushes);

/* *****  Support messages from the app  ***** */
router.get('/support/all', adminController.getSupportMessages);
router.patch('/support/:id/status', adminController.setSupportStatus);
router.post('/support/:id/reply', validateDTO(SupportReplyDTO), adminController.replySupport);

/* *****  Announcements  ***** */
router.post('/announcement', validateDTO(AnnouncementDto), adminController.addAnnouncement);
router.get('/announcement/all', adminController.getAnnouncements);
router.delete('/announcement/:id', adminController.deleteAnnouncement);

/* *****  Prompts  ***** */
router.get('/prompt/all', adminController.getPrompts);
router.post('/prompt', validateDTO(PromptDto), adminController.savePrompt);
router.put('/prompt/:id', validateDTO(PromptDto), adminController.updatePrompt);
router.delete('/prompt/:id', adminController.deletePrompt);

/* *****  Reports  ***** */
router.get('/report/all', adminController.getReports);

export default router;
