import mime from 'mime-types';
import { v4 as uuidv4 } from 'uuid';
import { MediaFileDto } from './dto';
import { PresignedUrlEntry } from './types';
import { MessageUtil, S3Util } from '@/utils';
import { MEDIA_ERROR_MESSAGES } from './message';
import { getMessageTypeFromMimeType } from '@/constants';
import { conversationService } from '../chat/conversation/service';

const EXPIRES_IN = 300; /* ***** 5 minutes ***** */

class MediaService {
  async getPresignedUrls(
    userId: string,
    files: MediaFileDto[],
    languageCode: string,
  ): Promise<PresignedUrlEntry[]> {
    const isParticipant = await conversationService.isUserParticipant(
      userId,
      files[0].conversationId,
    );

    if (!isParticipant) {
      throw new Error(
        MessageUtil.getLocalizedMessage(MEDIA_ERROR_MESSAGES.NOT_PARTICIPANT, languageCode),
      );
    }

    return Promise.all(files.map((file) => this.buildPresignedEntry(file)));
  }

  private async buildPresignedEntry(file: MediaFileDto): Promise<PresignedUrlEntry> {
    const mimeType = this.getMimeType(file.fileName);
    const messageType = getMessageTypeFromMimeType(mimeType);

    const key = uuidv4();
    const mediaKey = `conversations/media/${file.conversationId}/${key}`;
    const uploadUrl = await S3Util.getPresignedPutUrl(mediaKey, mimeType, EXPIRES_IN);

    return { key, uploadUrl, mediaKey, mimeType, messageType, expiresIn: EXPIRES_IN };
  }

  private getMimeType(fileName: string): string {
    return mime.lookup(fileName) || 'application/octet-stream';
  }
}

export const mediaService = new MediaService();
