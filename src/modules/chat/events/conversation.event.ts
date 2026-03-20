import { conversationService } from '../conversation/service';
import { messageService } from '../message/service';
import { JoinConversationPayload } from '../types';

export class ConversationEvent {
  async joinConversation(userId: string | undefined, payload: JoinConversationPayload) {
    if (!userId) {
      throw new Error('User not authenticated');
    }

    const { conversationId } = payload;

    const isUserParticipant = await conversationService.isUserParticipant(userId, conversationId);

    if (!isUserParticipant) throw new Error('You are not a participant');

    /* ***** Update status of all messages as seen in database ***** */
    messageService.markAllMessagesAsSeenOfConversation(conversationId, userId);

    return { conversationId };
  }
}
