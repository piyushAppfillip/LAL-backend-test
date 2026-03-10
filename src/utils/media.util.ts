import mime from 'mime-types';
import { S3Util } from '@/utils';
import { MessageType } from '@/modules/chat/message/enums';
import { ProcessedMedia, SendMessagePayload } from '@/modules/chat/types';
import { convertToBuffer, getMessageTypeFromMimeType } from '@/constants';

export class MediaUtil {
  static async process(
    conversationId: string,
    media: SendMessagePayload['media'],
  ): Promise<ProcessedMedia> {
    if (!media || media.length === 0) {
      return {
        mediaKey: undefined,
        messageType: MessageType.TEXT,
      };
    }

    /* ***** Get message type from first file ***** */
    const firstMimeType = this.getMimeType(media[0].name);
    const messageType = this.getMessageType(firstMimeType);

    /* ***** Upload all files in parallel ***** */
    const uploadPromises = media.map(async (file) => {
      const buffer = this.convertMediaToBuffer(file.data);
      const mimeType = this.getMimeType(file.name);
      const key = await this.uploadToS3(conversationId, buffer, mimeType);
      return key;
    });

    const mediaKeys = await Promise.all(uploadPromises);

    return {
      mediaKey: JSON.stringify(mediaKeys),
      messageType,
    };
  }

  private static convertMediaToBuffer(data: Buffer | ArrayBuffer): Buffer {
    return convertToBuffer(data);
  }

  private static getMimeType(fileName: string): string {
    return mime.lookup(fileName) || 'application/octet-stream';
  }

  private static getMessageType(mimeType: string): MessageType {
    return getMessageTypeFromMimeType(mimeType);
  }

  private static async uploadToS3(
    conversationId: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    return S3Util.uploadFile(`conversations/media/${conversationId}`, buffer, mimeType);
  }
}
