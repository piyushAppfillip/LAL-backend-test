import { CacheUtil } from '@/utils';

export class RemovedCache {
  private static readonly REMOVED_CACHE_KEY_PREFIX = 'removed';
  private static readonly REMOVED_BY_CACHE_KEY_PREFIX = 'removed-by';

  private static getRemovedKey(userId: string): string {
    return `${userId}:${this.REMOVED_CACHE_KEY_PREFIX}`;
  }

  private static getRemovedByKey(userId: string): string {
    return `${userId}:${this.REMOVED_BY_CACHE_KEY_PREFIX}`;
  }

  // ==================== USERS I REMOVED ====================

  /**
   * Add a user to the removed list
   * @param removerId - ID of user doing the removing
   * @param removedId - ID of user being removed
   */
  static async addRemoved(removerId: string, removedId: string): Promise<void> {
    const key = this.getRemovedKey(removerId);
    await CacheUtil.setAdd(key, removedId);

    // Also add to the removed user's "removed by" list
    const removedByKey = this.getRemovedByKey(removedId);
    await CacheUtil.setAdd(removedByKey, removerId);

    console.log(`✓ Added removal: ${removerId} removed ${removedId}`);
  }

  /**
   * Remove a user from the removed list
   * @param removerId - ID of user doing the un-removing
   * @param removedId - ID of user being un-removed
   */
  static async removeRemoved(removerId: string, removedId: string): Promise<void> {
    const key = this.getRemovedKey(removerId);
    const result = await CacheUtil.setRemove(key, removedId);

    // Also remove from the removed user's "removed by" list
    const removedByKey = this.getRemovedByKey(removedId);
    await CacheUtil.setRemove(removedByKey, removerId);

    if (result > 0) {
      console.log(`✓ Removed removal: ${removerId} un-removed ${removedId}`);
    } else {
      console.log(`Removal not found: ${removerId} -> ${removedId}`);
    }
  }

  /**
   * Check if current user has removed another user
   * @param removerId - ID of user who might have removed
   * @param removedId - ID of user who might be removed
   * @returns true if removed, false otherwise
   */
  static async hasRemoved(removerId: string, removedId: string): Promise<boolean | null> {
    const key = this.getRemovedKey(removerId);
    return await CacheUtil.setIsMember(key, removedId);
  }

  /**
   * Get all removed users for a user
   * @param removerId - ID of user whose removed list to retrieve
   * @returns Array of removed user IDs
   */
  static async getRemovedUsers(removerId: string): Promise<string[]> {
    const key = this.getRemovedKey(removerId);
    return await CacheUtil.setGetMembers(key);
  }

  /**
   * Load all removals for a user from database into cache
   * @param removerId - ID of user whose removals to load
   * @param removedUserIds - Array of removed user IDs from database
   */
  static async loadUserRemovals(removerId: string, removedUserIds: string[]): Promise<void> {
    if (removedUserIds.length === 0) return;

    const key = this.getRemovedKey(removerId);
    await CacheUtil.setAdd(key, removedUserIds);
    console.log(`✓ Loaded ${removedUserIds.length} removals for user: ${removerId}`);
  }

  /**
   * Clear all removals for a user
   * @param removerId - ID of user whose removals to clear
   */
  static async clearUserRemovals(removerId: string): Promise<void> {
    const key = this.getRemovedKey(removerId);
    await CacheUtil.delete(key);
    console.log(`✓ Cleared all removals for user: ${removerId}`);
  }

  // ==================== USERS WHO REMOVED ME ====================

  /**
   * Check if current user is removed by another user
   * @param userId - ID of current user
   * @param removerId - ID of user who might have removed current user
   * @returns true if current user is removed, false otherwise
   */
  static async isRemovedBy(userId: string, removerId: string): Promise<boolean | null> {
    const key = this.getRemovedByKey(userId);
    return await CacheUtil.setIsMember(key, removerId);
  }

  /**
   * Get all users who have removed this user
   * @param userId - ID of user
   * @returns Array of remover user IDs
   */
  static async getRemovedByUsers(userId: string): Promise<string[]> {
    const key = this.getRemovedByKey(userId);
    return await CacheUtil.setGetMembers(key);
  }

  /**
   * Load all users who removed this user from database into cache
   * @param userId - ID of user
   * @param removerIds - Array of user IDs who removed this user
   */
  static async loadRemovedBy(userId: string, removerIds: string[]): Promise<void> {
    if (removerIds.length === 0) return;

    const key = this.getRemovedByKey(userId);
    await CacheUtil.setAdd(key, removerIds);
    console.log(`✓ Loaded ${removerIds.length} removers for user: ${userId}`);
  }

  /**
   * Clear removed-by list for a user
   * @param userId - ID of user
   */
  static async clearRemovedBy(userId: string): Promise<void> {
    const key = this.getRemovedByKey(userId);
    await CacheUtil.delete(key);
    console.log(`✓ Cleared removed-by list for user: ${userId}`);
  }

  /**
   * Get the number of users who removed this user
   * @param userId - ID of user
   * @returns Number of removers
   */
  static async getRemovedByCount(userId: string): Promise<number> {
    const key = this.getRemovedByKey(userId);
    return await CacheUtil.setGetCount(key);
  }
}
