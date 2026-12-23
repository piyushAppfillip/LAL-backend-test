import { Router } from 'express';
import { friendsController } from './controller';
import { validateDTO } from '@/middlewares/global.middleware';
import { RedeemInviteDto, SayHelloDto, UpdateFriendProfileDto } from './dto';

const router = Router();

router.get('/profile', friendsController.getProfile);
router.put('/profile', validateDTO(UpdateFriendProfileDto), friendsController.updateProfile);
router.get('/feed', friendsController.getFeed);
router.post('/hello', validateDTO(SayHelloDto), friendsController.sayHello);
router.get('/hellos-left', friendsController.getHellosLeft);
router.get('/requests', friendsController.getRequests);
router.post('/requests/:id/accept', friendsController.acceptRequest);
router.post('/requests/:id/decline', friendsController.declineRequest);
router.get('/invite', friendsController.getInvite);
router.post('/invite/redeem', validateDTO(RedeemInviteDto), friendsController.redeemInvite);
router.get('/', friendsController.getFriends);

export default router;
