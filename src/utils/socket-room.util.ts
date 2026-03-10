import { Server } from 'socket.io';
import { AuthenticatedSocket } from '@/modules/chat/types';

export class SocketRoomUtil {
  /**
   * Check if a user is present in a specific room
   */
  static isUserInRoom(io: Server, roomId: string, userId: string): boolean {
    const room = io.sockets.adapter.rooms.get(roomId);

    if (!room) {
      return false;
    }

    for (const socketId of room) {
      const socket = io.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;

      if (socket?.userId === userId) {
        return true;
      }
    }

    return false;
  }

  /**
   * Get all user IDs in a specific room
   */
  static getUsersInRoom(io: Server, roomId: string): string[] {
    const room = io.sockets.adapter.rooms.get(roomId);

    if (!room) {
      return [];
    }

    const userIds: string[] = [];

    for (const socketId of room) {
      const socket = io.sockets.sockets.get(socketId) as AuthenticatedSocket | undefined;

      if (socket?.userId) {
        userIds.push(socket.userId);
      }
    }

    return userIds;
  }

  /**
   * Get socket count in a room
   */
  static getRoomSize(io: Server, roomId: string): number {
    const room = io.sockets.adapter.rooms.get(roomId);
    return room?.size ?? 0;
  }

  /**
   * Check if room exists
   */
  static roomExists(io: Server, roomId: string): boolean {
    return io.sockets.adapter.rooms.has(roomId);
  }
}
