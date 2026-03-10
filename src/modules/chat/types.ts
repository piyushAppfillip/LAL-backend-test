import { Socket } from 'socket.io';
import { MessageType } from './message/enums';

/* ============================================================================
 * SOCKET TYPES
 * ============================================================================
 */

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  user?: any;
}

/* ============================================================================
 * PAYLOAD TYPES
 * ============================================================================
 */

/* ============================================================================
 * CONVERSATION PAYLOAD
 * ============================================================================
 */
export interface JoinConversationPayload {
  conversationId: string;
}

/* ============================================================================
 * MESSAGE PAYLOAD (SENT / DELIVERED / SEEN)
 * ============================================================================
 */

export interface MediaFile {
  name: string;
  data: Buffer | ArrayBuffer;
}

export interface SendMessagePayload {
  conversationId: string;
  senderId: string;
  receiverId: string;
  message: string;
  media?: MediaFile[];
}

export interface MessageDeliveredPayload {
  senderId: string;
  messageId: string;
}

export interface MessageSeenPayload {
  conversationId: string;
  messageId: string;
}

export interface MessageDeletePayload {
  conversationId: string;
  messageId: string;
}

export interface ConversationSeenPayload {
  conversationId: string;
}

export interface MessageTypingPayload {
  conversationId: string;
  senderName: string;
  receiverId: string;
}

export interface MessageStatusUpdate {
  status: 'DELIVERED' | 'READ';
  messageId: string;
}

/* ============================================================================
 * USER ACTIVITY STATUS PAYLOAD (ONLINE / OFFLINE)
 * ============================================================================
 */
export interface UserActivityStatusPayload {
  userId: string;
}

/* ============================================================================
 * MESSAGE DATA TYPES
 * ============================================================================
 */

export interface MessageData {
  conversationId: string;
  senderId: string;
  receiverId: string;
  message: {
    id: string;
    type: MessageType;
    content?: string;
    createdAt: Date;
  };
  media?: string;
}

export interface ProcessedMedia {
  mediaKey?: string | undefined;
  messageType: MessageType;
}

/* ============================================================================
 * ACKNOWLEDFEMENT TYPES
 * ============================================================================
 */

export interface MessageAcknowledgement {
  success: boolean;
  timestamp: string;
  messageId?: string;
}

export type AcknowledgeCallback = (response: MessageAcknowledgement) => void;
