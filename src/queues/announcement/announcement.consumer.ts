import { Worker, Job } from 'bullmq';
import admin from '@/config/firebase.config';
import { userService } from '@/modules/user/service';
import { announcementQueue } from './announcement.queue';
import { createBullMQConnection } from '@/config/redis.config';

/* ***** This controls in-memory safety and query (100) rows per batch */
const BATCH_SIZE = 100;

export class AnnouncementConsumer {
  private static worker: Worker;

  static consume() {
    this.worker = new Worker(
      'announcements',
      async (job: Job) => {
        await this.processJob(job);
      },
      {
        connection: createBullMQConnection(),
        lockDuration: 10_000 /* ***** 10 seconds ***** */,
      },
    );

    this.registerConsumerEvents();
  }

  private static async processJob(job: Job) {
    if (job.name === 'announcement') {
      await this.handleAnnouncement(job);
    }

    if (job.name === 'send-announcement') {
      await this.handleSendAnnouncement(job);
    }
  }

  private static async handleAnnouncement(job: Job) {
    const { title, body, scheduledTime } = job.data;

    let offset = 0;
    let hasMore = true;
    let totalQueued = 0;

    /* ***** Calculate delay from scheduledTime if provided ***** */
    const delay = scheduledTime ? Math.max(0, new Date(scheduledTime).getTime() - Date.now()) : 0;

    while (hasMore) {
      const users = await userService.getUsersWithFcmToken(BATCH_SIZE, offset);

      if (users.length === 0) {
        hasMore = false;
        break;
      }

      await announcementQueue.addBulk(
        users.map((user: any) => ({
          name: 'send-announcement',
          data: { userId: user.id, fcmToken: user.fcm_token, title, body },
          opts: {
            delay,
            attempts: 3,
            backoff: { type: 'exponential', delay: 1000 },
          },
        })),
      );

      totalQueued += users.length;
      offset += BATCH_SIZE;
      hasMore = users.length === BATCH_SIZE;

      console.log(`📦 Queued batch — offset: ${offset}, total queued: ${totalQueued}`);
    }

    console.log(`✅ Dispatch complete — ${totalQueued} notifications queued`);
  }

  private static async handleSendAnnouncement(job: Job) {
    const { fcmToken, title, body } = job.data;

    /* ***** Send Announcement Notification ***** */
    await admin.messaging().send({
      token: fcmToken,
      notification: {
        title,
        body,
      },
    });
  }

  static async stop() {
    await this.worker.close();
    console.log('⏹️ Announcement worker stopped');
  }

  private static registerConsumerEvents() {
    this.worker.on('completed', (job) => {
      if (job.name === 'announcement') {
        console.log(`✅ Announcement broadcast — job ${job.id}`);
      }
      if (job.name === 'send-announcement') {
        console.log(`🔔 Announcement sent to user ${job.data.userId}`);
      }
    });

    this.worker.on('failed', (job, error) => {
      console.error(`❌ Announcement job ${job?.id} (${job?.name}) failed:`, error);
    });

    this.worker.on('ready', () => {
      console.log('🚀 Announcement consumer ready');
    });
  }
}
