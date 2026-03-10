import { Worker, Job } from 'bullmq';
import { createBullMQConnection } from '@/config/redis.config';
import { messageService } from '@/modules/chat/message/service';

export class MessageConsumer {
  private static worker: Worker;

  static consume() {
    this.worker = new Worker(
      'messages',
      async (job: Job) => {
        await this.processJob(job);
      },
      {
        connection: createBullMQConnection(),
        concurrency: 10,
        lockDuration: 15000,
        lockRenewTime: 7500,
      },
    );

    this.registerConsumerEvents();
  }

  private static async processJob(job: Job) {
    const { messages } = job.data;
    await messageService.saveManyMessages(messages);
  }

  static async stop() {
    await this.worker.close();
    console.log('⏹️ Message worker stopped');
  }

  private static registerConsumerEvents() {
    this.worker.on('completed', (job) => {
      console.log(`✅ Consumed batch from job ${job.id} — ${job.data.messages.length} messages`);
    });

    this.worker.on('failed', (job, error) => {
      console.error(`❌ Consumer job ${job?.id} failed:`, error);
    });

    this.worker.on('ready', () => {
      console.log('🚀 Message consumer ready');
    });
  }
}
