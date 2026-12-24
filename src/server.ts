import 'module-alias/register';
import 'reflect-metadata';

import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from '@/app';
import '@/config/sentry.config';
import { ENV } from '@/config/env.config';
import { MessageConsumer } from '@/queues/message';
import { EMAIL_DRY_RUN, REAL_EMAIL, TEST_OTP, mailer } from './config/email.config';
import { AppDataSource } from '@/config/data-source';
import { connectRedis } from '@/config/redis.config';
import { subscriptionEvents } from '@/modules/subscription/events';
import { initializeSocket } from './modules/chat/socket';
import { AnnouncementConsumer } from './queues/announcement/announcement.consumer';
import { NotificationConsumer } from './queues/notification/notification.consumer';
import { SubscriptionScheduler } from './schedulers/subscription.scheduler';

const PORT = ENV.APP.PORT || 3000;

const startServer = async () => {
  /* ─────────────────────────────── Database ─────────────────────────────── */
  await AppDataSource.initialize();
  console.log('🚀 Database Connected');

  /* ***** Payment history for subscriptions from before it existed (only touches ones with none). ***** */
  subscriptionEvents
    .backfill()
    .then((n) => n && console.log(`🚀 Payment history filled for ${n} older subscriptions`))
    .catch((err) => console.error('Payment history fill failed:', err));

  /* ─────────────────────────────── Redis ─────────────────────────────── */
  await connectRedis();
  console.log('🚀 Redis Connected');

  /* ─────────────────────────────── Socket ─────────────────────────────── */
  const server = http.createServer(app);

  initializeSocket(server);
  console.log('🚀 Socket Initialized');

  /* ─────────────────────────────── Nodemailer ─────────────────────────────── */
  if (TEST_OTP && !REAL_EMAIL) {
    console.warn(`⚠️  TEST_OTP is on: every code is ${TEST_OTP} and no email is sent. Test servers only.`);
  } else if (EMAIL_DRY_RUN) {
    console.log('✉️  EMAIL_DRY_RUN is on: emails are logged, not sent');
  } else {
    if (TEST_OTP) console.warn(`⚠️  TEST_OTP is on for test addresses only (code ${TEST_OTP}). Test servers only.`);
    try {
      await mailer.verify();
      console.log(`🚀 Email is ready (${mailer.mode})`);
    } catch (e) {
      console.error(`❌ Email is not working (${mailer.mode}): ${(e as Error).message}`);
    }
  }

  /* ─────────────────────────────── Consumers ─────────────────────────────── */
  await MessageConsumer.consume();
  console.log('🚀 Message Consumer Started');

  await NotificationConsumer.consume();
  console.log('🚀 Notification Consumer Started');

  await AnnouncementConsumer.consume();
  console.log('🚀 Announcement Consumer Started');

  /* ─────────────────────────────── Schedulers ─────────────────────────────── */

  /* ***** Marks ended trials and subscriptions as expired, daily at 00:00 UTC. Access itself
   * already stops at current_period_end; this keeps the stored status (shown in the app and admin) right. ***** */
  SubscriptionScheduler.start();
  console.log('🚀 Subscription Scheduler Started');

  /* ─────────────────────────────── Server ─────────────────────────────── */
  server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
};

startServer().catch((err) => {
  console.error('💥 Failed to start server:', err);
  process.exit(1);
});
