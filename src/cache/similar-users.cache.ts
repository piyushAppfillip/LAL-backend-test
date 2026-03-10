import { CacheUtil } from '@/utils';

export class SimilarUsersCache {
  private static readonly CACHE_PREFIX = 'similar-users';
  private static readonly CACHE_TTL = 3600; // 1 hour

  private static getKey(userId: string): string {
    return `${this.CACHE_PREFIX}:${userId}`;
  }

  /**
   * Get or fetch similar users with filter-aware caching
   * @param userId - ID of the user
   * @param filters - Filter parameters
   * @param fetchFn - Function to fetch fresh data
   * @returns Cached or fresh similar users data
   */
  static async getOrFetch<T>(
    userId: string,
    filters: Record<string, any>,
    fetchFn: () => Promise<T>,
  ): Promise<T> {
    const key = this.getKey(userId);
    return CacheUtil.getOrFetchWithFilters(key, filters, fetchFn, this.CACHE_TTL);
  }

  /**
   * Invalidate similar users cache for a specific user
   * @param userId - ID of the user
   */
  static async invalidate(userId: string): Promise<void> {
    const key = this.getKey(userId);
    await CacheUtil.invalidate(key);
    console.log(`✓ Invalidated similar users cache for user: ${userId}`);
  }

  /**
   * Invalidate all similar users cache
   */
  static async invalidateAll(): Promise<void> {
    await CacheUtil.clearByPrefix(this.CACHE_PREFIX);
    console.log(`✓ Invalidated all similar users cache`);
  }
}
