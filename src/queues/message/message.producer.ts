import { messageQueue } from './message.queue';

const BATCH_SIZE = 20;
const BATCH_DELAY_MS = 500; /* ***** 500 milliseconds ***** */

export class MessageProducer {
  private static buffer: any[] = [];
  private static flushTimer: NodeJS.Timeout | null = null;

  static async produce(messageData: any): Promise<void> {
    this.buffer.push(messageData);

    if (this.buffer.length >= BATCH_SIZE) {
      await this.flush();
      return;
    }

    this.scheduleFlush();
  }

  private static scheduleFlush(): void {
    if (this.flushTimer) return;

    this.flushTimer = setTimeout(async () => {
      await this.flush();
    }, BATCH_DELAY_MS);
  }

  private static async flush(): Promise<void> {
    this.clearTimer();

    if (this.buffer.length === 0) return;

    const batch = this.buffer.splice(0, this.buffer.length);

    await messageQueue.add('messages', { messages: batch });
    console.log(`📦 Queued batch of ${batch.length} messages`);
  }

  private static clearTimer(): void {
    if (!this.flushTimer) return;
    clearTimeout(this.flushTimer);
    this.flushTimer = null;
  }
}
