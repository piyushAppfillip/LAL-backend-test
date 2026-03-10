import { CacheUtil } from '@/utils';

export class BlockCache {
  private static readonly BLOCK_CACHE_KEY_PREFIX = 'blocks';
  private static readonly BLOCKED_BY_CACHE_KEY_PREFIX = 'blocked-by';

  private static getBlockKey(userId: string): string {
    return `${userId}:${this.BLOCK_CACHE_KEY_PREFIX}`;
  }

  private static getBlockedByKey(userId: string): string {
    return `${userId}:${this.BLOCKED_BY_CACHE_KEY_PREFIX}`;
  }

  // ==================== USERS I BLOCKED ====================

  /**
   * Add a user to the blocked list
   * @param blockerId - ID of user doing the blocking
   * @param blockedId - ID of user being blocked
   */
  static async addBlock(blockerId: string, blockedId: string): Promise<void> {
    const key = this.getBlockKey(blockerId);
    await CacheUtil.setAdd(key, blockedId);

    // Also add to the blocked user's "blocked by" list
    const blockedByKey = this.getBlockedByKey(blockedId);
    await CacheUtil.setAdd(blockedByKey, blockerId);

    console.log(`✓ Added block: ${blockerId} blocked ${blockedId}`);
  }

  /**
   * Remove a user from the blocked list
   * @param blockerId - ID of user doing the unblocking
   * @param blockedId - ID of user being unblocked
   */
  static async removeBlock(blockerId: string, blockedId: string): Promise<void> {
    const key = this.getBlockKey(blockerId);
    const result = await CacheUtil.setRemove(key, blockedId);

    // Also remove from the blocked user's "blocked by" list
    const blockedByKey = this.getBlockedByKey(blockedId);
    await CacheUtil.setRemove(blockedByKey, blockerId);

    if (result > 0) {
      console.log(`✓ Removed block: ${blockerId} unblocked ${blockedId}`);
    } else {
      console.log(`Block not found: ${blockerId} -> ${blockedId}`);
    }
  }

  /**
   * Check if current user has blocked another user
   * @param blockerId - ID of user who might have blocked
   * @param blockedId - ID of user who might be blocked
   * @returns true if blocked, false otherwise
   */
  static async hasBlocked(blockerId: string, blockedId: string): Promise<boolean | null> {
    const key = this.getBlockKey(blockerId);
    return await CacheUtil.setIsMember(key, blockedId);
  }

  /**
   * Get all blocked users for a user
   * @param blockerId - ID of user whose blocked list to retrieve
   * @returns Array of blocked user IDs
   */
  static async getBlockedUsers(blockerId: string): Promise<string[]> {
    const key = this.getBlockKey(blockerId);
    return await CacheUtil.setGetMembers(key);
  }

  /**
   * Load all blocks for a user from database into cache
   * @param blockerId - ID of user whose blocks to load
   * @param blockedUserIds - Array of blocked user IDs from database
   */
  static async loadUserBlocks(blockerId: string, blockedUserIds: string[]): Promise<void> {
    if (blockedUserIds.length === 0) return;

    const key = this.getBlockKey(blockerId);
    await CacheUtil.setAdd(key, blockedUserIds);
    console.log(`✓ Loaded ${blockedUserIds.length} blocks for user: ${blockerId}`);
  }

  /**
   * Clear all blocks for a user
   * @param blockerId - ID of user whose blocks to clear
   */
  static async clearUserBlocks(blockerId: string): Promise<void> {
    const key = this.getBlockKey(blockerId);
    await CacheUtil.delete(key);
    console.log(`✓ Cleared all blocks for user: ${blockerId}`);
  }

  // ==================== USERS WHO BLOCKED ME ====================

  /**
   * Check if current user is blocked by another user
   * @param userId - ID of current user
   * @param blockerId - ID of user who might have blocked current user
   * @returns true if current user is blocked, false otherwise
   */
  static async isBlockedBy(userId: string, blockerId: string): Promise<boolean | null> {
    const key = this.getBlockedByKey(userId);
    return await CacheUtil.setIsMember(key, blockerId);
  }

  /**
   * Get all users who have blocked this user
   * @param userId - ID of user
   * @returns Array of blocker user IDs
   */
  static async getBlockedByUsers(userId: string): Promise<string[]> {
    const key = this.getBlockedByKey(userId);
    return await CacheUtil.setGetMembers(key);
  }

  /**
   * Load all users who blocked this user from database into cache
   * @param userId - ID of user
   * @param blockerIds - Array of user IDs who blocked this user
   */
  static async loadBlockedBy(userId: string, blockerIds: string[]): Promise<void> {
    if (blockerIds.length === 0) return;

    const key = this.getBlockedByKey(userId);
    await CacheUtil.setAdd(key, blockerIds);
    console.log(`✓ Loaded ${blockerIds.length} blockers for user: ${userId}`);
  }

  /**
   * Clear blocked-by list for a user
   * @param userId - ID of user
   */
  static async clearBlockedBy(userId: string): Promise<void> {
    const key = this.getBlockedByKey(userId);
    await CacheUtil.delete(key);
    console.log(`✓ Cleared blocked-by list for user: ${userId}`);
  }

  /**
   * Get the number of users who blocked this user
   * @param userId - ID of user
   * @returns Number of blockers
   */
  static async getBlockedByCount(userId: string): Promise<number> {
    const key = this.getBlockedByKey(userId);
    return await CacheUtil.setGetCount(key);
  }
}
