import cors from 'cors';
import express from 'express';
import { ENV } from '@/config/env.config';
import otpRoutes from '@/modules/otp/route';
import userRoutes from '@/modules/user/route';
import authRoutes from '@/modules/auth/route';
import adminRoutes from '@/modules/admin/route';
import mediaRoutes from '@/modules/media/route';
import promptRoutes from '@/modules/prompt/route';
import googleRoutes from '@/modules/google/route';
import reportRoutes from '@/modules/reports/route';
import reactionRoutes from '@/modules/reaction/route';
import messageRoutes from '@/modules/chat/message/route';
import blockUserRoutes from '@/modules/blocked-user/route';
import userPromptRoutes from '@/modules/user-prompt/route';
import removeUserRoutes from '@/modules/removed-user/route';
import userProfileRoutes from '@/modules/user-profile/route';
import subscriptionRoutes from '@/modules/subscription/route';
import notificationRoutes from '@/modules/notification/route';
import loggingMiddleware from './middlewares/logging.middleware';
import conversationRoutes from '@/modules/chat/conversation/route';
import customerSupportRoutes from '@/modules/customer-support/route';
import { globalErrorHandler } from '@/middlewares/global.middleware';
import datingPreferenceRoutes from '@/modules/dating-preference/route';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import lifestylePreferenceRoutes from '@/modules/lifestyle-preference/route';
import notificationTokenRoutes from '@/modules/user/notification-tokens/route';
import friendsRoutes from '@/modules/friends/route';
import { invitePage } from '@/modules/friends/invite-page';
import plansRoutes from '@/modules/plans/route';
import familyRoutes from '@/modules/family/route';
import lookalikeRoutes from '@/modules/lookalike/route';

const app = express();

app.use(
  cors({
    origin: '*',
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ***** Logging ***** */
// app.use(loggingMiddleware);

/* *****   Health Check   ***** */
app.get('/health', (_, res) => {
  res.status(200).json({ status: 'ok', environment: ENV.APP.ENVIRONMENT || 'development' });
});

/* *****   Invite links (public: opened in a browser by people without the app)   ***** */
app.get('/i/:code', invitePage);

/* *****   Authentication & Authorization   ***** */
app.use(authenticate);
app.use(authorize);

/* *****   Routes   ***** */
app.use('/auth', authRoutes);
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);
app.use('/otp', otpRoutes);
app.use('/media', mediaRoutes);
app.use('/report', reportRoutes);
app.use('/google', googleRoutes);
app.use('/prompt', promptRoutes);
app.use('/message', messageRoutes);
app.use('/reaction', reactionRoutes);
app.use('/block-user', blockUserRoutes);
app.use('/remove-user', removeUserRoutes);
app.use('/user-prompt', userPromptRoutes);
app.use('/user-profile', userProfileRoutes);
app.use('/conversation', conversationRoutes);
app.use('/notification', notificationRoutes);
app.use('/subscription', subscriptionRoutes);
app.use('/customer-support', customerSupportRoutes);
app.use('/dating-preference', datingPreferenceRoutes);
app.use('/lifestyle-preference', lifestylePreferenceRoutes);
app.use('/notification-token', notificationTokenRoutes);
app.use('/friends', friendsRoutes);
app.use('/plans', plansRoutes);
app.use('/family', familyRoutes);
app.use('/lookalike', lookalikeRoutes);

/* *****   Global Error   ***** */
app.use(globalErrorHandler);

export default app;
