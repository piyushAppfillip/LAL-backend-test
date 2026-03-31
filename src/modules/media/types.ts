import { MessageType } from '@/modules/chat/message/enums';

export interface PresignedUrlEntry {
  key: string;
  uploadUrl: string;
  mediaKey: string;
  mimeType: string;
  messageType: MessageType;
  expiresIn: number;
}
