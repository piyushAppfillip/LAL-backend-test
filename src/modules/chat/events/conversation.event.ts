import { messageService } from '../message/service';
import { JoinConversationPayload } from '../types';

export class ConversationEvent {
  async joinConversation(userId: string | undefined, payload: JoinConversationPayload) {
    if (!userId) {
      throw new Error('User not authenticated');
    }

    const { conversationId } = payload;

    /* ***** Update status of all messages as seen in database ***** */
    messageService.markAllMessagesAsSeenOfConversation(conversationId, userId);

    return { conversationId };
  }
}
