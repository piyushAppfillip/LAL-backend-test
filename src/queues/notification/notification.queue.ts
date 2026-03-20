import { Queue } from 'bullmq';
import { createBullMQConnection } from '@/config/redis.config';

export const notificationQueue = new Queue('notifications', {
  connection: createBullMQConnection(),
  defaultJobOptions: {
    delay: 500 /* ***** 500 milliseconds ***** */,
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  },
});
