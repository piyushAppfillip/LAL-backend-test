import { plansRepository } from './repo';
import { UUID_REGEX } from '@/modules/friends/sql';
import { AuthenticatedSocket } from '@/modules/chat/types';

/* ============================================================================
 * PLAN CHAT ROOMS
 * Clients join `plan:{planId}` to get 'plan-message' events. Only members may join.
 * ============================================================================
 */

export const planRoom = (planId: string) => `plan:${planId}`;

export const registerPlanSocketHandlers = (socket: AuthenticatedSocket): void => {
  socket.on(
    'join-plan',
    async (payload: { planId: string }, ack?: (res: { success: boolean }) => void) => {
      try {
        const planId = payload?.planId;

        if (!socket.userId) throw new Error('User not authenticated');
        if (!planId || !UUID_REGEX.test(planId)) throw new Error('Plan not found');

        const isMember = await plansRepository.isMember(planId, socket.userId);
        if (!isMember) throw new Error('You are not in this plan');

        socket.join(planRoom(planId));
        if (typeof ack === 'function') ack({ success: true });
      } catch (error: any) {
        console.error('Error joining plan room:', error);
        socket.emit('error-message', { message: error?.message || 'Failed to join plan' });
        if (typeof ack === 'function') ack({ success: false });
      }
    },
  );

  socket.on('leave-plan', (payload: { planId: string }) => {
    try {
      if (payload?.planId) socket.leave(planRoom(payload.planId));
    } catch (error) {
      console.error('Error leaving plan room:', error);
    }
  });
};
