import { CacheUtil } from '@/utils';

export class AwsRekognitionCache {
  private static readonly CACHE_PREFIX = 'aws-search-similar-faces';
  private static readonly CACHE_TTL = 3600; /* ***** 1 hour ***** */

  private static getKey(userId: string): string {
    return `${this.CACHE_PREFIX}:${userId}`;
  }

  /**
   * Get or fetch similar users
   * @param userId - ID of the user
   * @param fetchFn - Function to fetch fresh data
   * @returns Cached or fresh similar users data
   */
  static async getOrFetch<T>(userId: string, fetchFn: () => Promise<T>): Promise<T> {
    const key = this.getKey(userId);
    return CacheUtil.getOrFetch(key, fetchFn, this.CACHE_TTL);
  }

  /**
   * Invalidate similar users cache for a specific user
   * @param userId - ID of the user
   */
  static async invalidate(userId: string): Promise<void> {
    const key = this.getKey(userId);
    await CacheUtil.invalidate(key);
    console.log(`✓ Invalidated AWS Rekognition cache for user: ${userId}`);
  }

  /**
   * Invalidate all similar users cache
   */
  static async invalidateAll(): Promise<void> {
    await CacheUtil.clearByPrefix(this.CACHE_PREFIX);
    console.log(`✓ Invalidated all AWS Rekognition cache`);
  }
}
