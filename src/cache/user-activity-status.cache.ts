import { CacheUtil } from '@/utils';

export class UserActivityStatusCache {
  private static readonly CACHE_KEY = 'users-online';

  /**
   * Set user online status
   * @param userId - ID of the user
   * @param isOnline - true for online, false for offline
   */
  static async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    if (isOnline) {
      await CacheUtil.setAdd(this.CACHE_KEY, userId);
      console.log(`✓ User ${userId} is now online`);
    } else {
      await CacheUtil.setRemove(this.CACHE_KEY, userId);
      console.log(`✓ User ${userId} is now offline`);
    }
  }

  /**
   * Check if user is online
   * @param userId - ID of the user
   * @returns true if online, false otherwise
   */
  static async isUserOnline(userId: string): Promise<boolean | null> {
    return await CacheUtil.setIsMember(this.CACHE_KEY, userId);
  }

  /**
   * Get all online users
   * @returns Array of online user IDs
   */
  static async getOnlineUsers(): Promise<string[]> {
    return await CacheUtil.setGetMembers(this.CACHE_KEY);
  }

  /**
   * Get count of online users
   * @returns Number of online users
   */
  static async getOnlineUserCount(): Promise<number> {
    return await CacheUtil.setGetCount(this.CACHE_KEY);
  }

  /**
   * Clear all online users (use with caution)
   */
  static async clearAllOnlineUsers(): Promise<void> {
    await CacheUtil.delete(this.CACHE_KEY);
    console.log('✓ Cleared all online users');
  }
}
