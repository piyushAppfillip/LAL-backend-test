import { MessageType } from './modules/chat/message/enums';

export enum OtpAction {
  Signup = 'signup',
  Login = 'login',
  ForgotPassword = 'forgot-password',
  EditEmail = 'edit-email',
  DeleteProfile = 'delete-profile',
}

export enum GenderEnum {
  MALE = 'male',
  FEMALE = 'female',
  NON_BINARY = 'non_binary',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

export enum NotificationType {
  PROFILE_VIEW = 'profile_view',
  LIKE = 'like',
  MATCH = 'match',
  MESSAGE = 'message',
  SUBSCRIPTION_STARTED = 'subscription_started',
  SUBSCRIPTION_RENEWED = 'subscription_renewed',
  FRIEND_REQUEST = 'friend_request',
  FRIEND_ACCEPTED = 'friend_accepted',
  PLAN_JOINED = 'plan_joined',
  PLAN_CANCELLED = 'plan_cancelled',
  SUPPORT_REPLY = 'support_reply',
}

export enum PreferredLanguage {
  EN = 'en',
  AR = 'ar',
  FR = 'fr',
  ES = 'es',
}

export type NotificationChannel = 'push' | 'list' | 'both';

export function generateRequestID() {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

export const sanitizeUser = (user: any): any => {
  return { ...user, passwordHash: undefined };
};

export function feetInToCm(height: number | undefined): number | undefined {
  if (height === undefined) return undefined;

  let feet = 0;
  let inches = 0;

  // Get feet and inches
  if (height >= 100) {
    feet = Math.floor(height / 100); // 510 → 5
    inches = height % 100; // 510 → 10
  } else if (height >= 10) {
    feet = Math.floor(height / 10); // 41 → 4
    inches = height % 10; // 41 -> 1
  }

  // Convert to cm
  return feet * 30.48 + inches * 2.54; // 1 ft = 30.48 cm, 1 in = 2.54 cm
}

export const convertToBuffer = (data: string | Buffer | ArrayBuffer): Buffer => {
  if (typeof data === 'string') {
    /* ***** Check if it's a data URL ***** */

    if (data.startsWith('data:')) {
      /* ***** Extract the base64 part after the comma ***** */
      const base64Data = data.split(',')[1];
      return Buffer.from(base64Data, 'base64');
    }

    /* ***** If it's already base64 without prefix ***** */
    return Buffer.from(data, 'base64');
  } else if (data instanceof ArrayBuffer) {
    return Buffer.from(data);
  } else {
    return data;
  }
};

export const getMessageTypeFromMimeType = (mimeType: string): MessageType => {
  // Image types
  if (
    mimeType === 'image/jpeg' ||
    mimeType === 'image/png' ||
    mimeType === 'image/gif' ||
    mimeType === 'image/webp' ||
    mimeType.startsWith('image/')
  ) {
    return MessageType.IMAGE;
  }

  // Audio types
  if (
    mimeType === 'audio/mpeg' ||
    mimeType === 'audio/mp3' ||
    mimeType === 'audio/wav' ||
    mimeType === 'audio/ogg' ||
    mimeType.startsWith('audio/')
  ) {
    return MessageType.AUDIO;
  }

  // Video types
  if (
    mimeType === 'video/mp4' ||
    mimeType === 'video/webm' ||
    mimeType === 'video/ogg' ||
    mimeType.startsWith('video/')
  ) {
    return MessageType.VIDEO;
  }

  return MessageType.TEXT;
};
