import { Worker, Job } from 'bullmq';
import { NotificationHandlerFactory } from './factory';
import { NotificationPayload } from './notification.producer';
import { createBullMQConnection } from '@/config/redis.config';

export class NotificationConsumer {
  private static worker: Worker | null = null;

  static consume(): void {
    if (this.worker) {
      console.log('⚠️ Worker already running');
      return;
    }

    this.worker = new Worker(
      'notifications',
      async (job: Job<NotificationPayload>) => {
        await this.processJob(job);
      },
      {
        connection: createBullMQConnection(),
        concurrency: 30,
        lockDuration: 15000,
        lockRenewTime: 7500,
      },
    );

    this.registerConsumerEvents();
  }

  private static async processJob(job: Job<NotificationPayload>): Promise<void> {
    try {
      await NotificationHandlerFactory.execute(job.data);
    } catch (err) {
      throw err;
    }
  }

  static async stop(): Promise<void> {
    await this.worker?.close();
    console.log('⏹️ Notification worker stopped');
  }

  private static registerConsumerEvents(): void {
    this.worker?.on('completed', (job) => {
      console.log(`✅ Notification sent — job ${job.id} (type: ${job.data.type})`);
    });

    this.worker?.on('failed', (job, error) => {
      console.error(`❌ Notification job ${job?.id} failed:`, error);
    });

    this.worker?.on('ready', () => {
      console.log('🚀 Notification consumer ready');
    });
  }
}
