import { Worker, Job } from 'bullmq';
import admin from '@/config/firebase.config';
import { userService } from '@/modules/user/service';
import { createBullMQConnection } from '@/config/redis.config';
import { AnnouncementStatus } from '@/modules/annoucement/enums';
import { announcementService } from '@/modules/annoucement/service';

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
        lockDuration: 60_000 /* ***** 60 seconds ***** */,
      },
    );

    this.registerConsumerEvents();
  }

  private static async processJob(job: Job) {
    await this.handleAnnouncement(job);
  }

  private static async handleAnnouncement(job: Job) {
    const { announcementId, title, body } = job.data;

    const users: { userId: string; fcmTokens: string[] }[] = await userService.getUsersWithTokens();

    const tokens: string[] = users.flatMap((u) => u.fcmTokens);

    await announcementService.updateStatus(announcementId, AnnouncementStatus.DELIVERED);

    await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
    });

    console.log(`✅ Announcement sent to ${tokens.length} tokens`);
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
  }
}
