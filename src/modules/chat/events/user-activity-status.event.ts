import { BlockCache } from '@/cache/block.cache';
import { RemovedCache } from '@/cache/remove.cache';
import { conversationService } from '../conversation/service';
import { removeUserService } from '@/modules/removed-user/service';
import { blockUserService } from '@/modules/blocked-user/service';
import { AuthenticatedSocket, UserActivityStatusPayload } from '../types';
import { UserActivityStatusCache } from '@/cache/user-activity-status.cache';

export class UserActivityStatusEvent {
  async markUserOnline(socket: AuthenticatedSocket): Promise<void> {
    if (!socket.userId) return;

    socket.join(`user:${socket.userId}`);

    const userId = socket.userId;

    // const conversationIds = await conversationService.getConversationIdsByUserId(socket.userId);

    /* ***** REFRESH CACHE ***** */
    await Promise.all([
      this.loadUsersWhoRemovedCurrentUser(userId),
      this.loadUsersWhoHasBeenRemovedByCurrentUser(userId),
      this.loadUsersWhoBlockedCurrentUser(userId),
    ]);

    await UserActivityStatusCache.setOnlineStatus(userId, true);
    this.broadcastUserStatus(socket, 'user-online');
    // this.emitToConversationRooms(socket, conversationIds, 'user-online');
  }

  async markUserOffline(socket: AuthenticatedSocket): Promise<void> {
    if (!socket.userId) return;

    const userId = socket.userId;

    // const conversationIds = await conversationService.getConversationIdsByUserId(socket.userId);

    /* ***** CLEAR CACHE ***** */
    await Promise.all([
      this.clearRemovedBy(userId),
      this.clearUserRemovals(userId),
      this.clearBlockedBy(userId),
    ]);

    await UserActivityStatusCache.setOnlineStatus(socket.userId, false);
    this.broadcastUserStatus(socket, 'user-offline');
    // this.emitToConversationRooms(socket, conversationIds, 'user-online');
  }

  private broadcastUserStatus(
    socket: AuthenticatedSocket,
    event: 'user-online' | 'user-offline',
  ): void {
    if (!socket.userId) return;

    const payload: UserActivityStatusPayload = {
      userId: socket.userId,
    };

    socket.broadcast.emit(event, payload);
  }

  private emitToConversationRooms(
    socket: AuthenticatedSocket,
    conversationIds: string[],
    event: 'user-online' | 'user-offline',
  ): void {
    if (!socket.userId) return;

    const payload: UserActivityStatusPayload = {
      userId: socket.userId,
    };

    conversationIds.forEach((conversationId) => {
      socket.to(`conversation:${conversationId}`).emit(event, payload);
    });
  }

  private async loadUsersWhoBlockedCurrentUser(userId: string): Promise<void> {
    const blockerIds = await blockUserService.getBlockerIdsByBlockedId(userId);
    return BlockCache.loadBlockedBy(userId, blockerIds);
  }

  private async clearBlockedBy(userId: string): Promise<void> {
    return BlockCache.clearBlockedBy(userId);
  }

  private async loadUsersWhoRemovedCurrentUser(userId: string): Promise<void> {
    const removerIds = await removeUserService.getRemoverIdsByRemovedId(userId);
    return RemovedCache.loadRemovedBy(userId, removerIds);
  }

  private async loadUsersWhoHasBeenRemovedByCurrentUser(userId: string): Promise<void> {
    const removedIds = await removeUserService.getRemovedIdsByRemoverId(userId);
    return RemovedCache.loadUserRemovals(userId, removedIds);
  }

  private async clearUserRemovals(userId: string): Promise<void> {
    return RemovedCache.clearUserRemovals(userId);
  }

  private async clearRemovedBy(userId: string): Promise<void> {
    return RemovedCache.clearRemovedBy(userId);
  }
}
