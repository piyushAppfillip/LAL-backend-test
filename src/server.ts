import 'module-alias/register';
import 'reflect-metadata';

import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import app from '@/app';
import '@/config/sentry.config';
import { ENV } from '@/config/env.config';
import { MessageConsumer } from '@/queues/message';
import { AppDataSource } from '@/config/data-source';
import { connectRedis } from '@/config/redis.config';
import { initializeSocket } from './modules/chat/socket';
import { AnnouncementConsumer } from './queues/announcement/announcement.consumer';
import { NotificationConsumer } from './queues/notification/notification.consumer';
import { SubscriptionScheduler } from './schedulers/subscription.scheduler';

const PORT = ENV.APP.PORT || 3000;

const server = http.createServer(app);

initializeSocket(server);

AppDataSource.initialize()
  .then(async () => {
    console.log('🚀 Database Connected');

    await connectRedis();

    server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));

    await MessageConsumer.consume();
    await NotificationConsumer.consume();
    await AnnouncementConsumer.consume();
    // await SubscriptionScheduler.start();
  })
  .catch((err) => console.error('DB Connection error:', err));
