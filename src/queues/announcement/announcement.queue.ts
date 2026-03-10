import { Queue } from 'bullmq';
import { createBullMQConnection } from '@/config/redis.config';

export const announcementQueue = new Queue('announcements', {
  connection: createBullMQConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
  },
});
