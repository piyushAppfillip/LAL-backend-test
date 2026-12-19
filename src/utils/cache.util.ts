import crypto from 'crypto';
import redisClient from '@/config/redis.config';

export class CacheUtil {
  private static redis = redisClient;

  static generateKey(prefix: string, params: Record<string, any>): string {
    const cleaned = Object.entries(params).reduce(
      (acc, [key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          acc[key] = value;
        }
        return acc;
      },
      {} as Record<string, any>,
    );

    const sorted = Object.keys(cleaned)
      .sort()
      .reduce(
        (acc, key) => {
          acc[key] = cleaned[key];
          return acc;
        },
        {} as Record<string, any>,
      );

    const hash = crypto
      .createHash('md5')
      .update(JSON.stringify(sorted))
      .digest('hex')
      .substring(0, 16);

    return `${prefix}:${hash}`;
  }

  static async getOrFetch<T>(key: string, fetchFn: () => Promise<T>, ttl: number = 60): Promise<T> {
    try {
      const cached = await this.redis.get(key);

      if (cached) {
        return JSON.parse(cached);
      }

      const data = await fetchFn();

      await this.redis.setex(key, ttl, JSON.stringify(data));
      return data;
    } catch (err) {
      console.log('Cache error:', err);
      return await fetchFn();
    }
  }

  /**
   * Get or fetch with filter comparison
   * Automatically handles filter changes and cache invalidation
   * @param key - Cache key
   * @param filters - Current filters to compare
   * @param fetchFn - Function to fetch fresh data
   * @param ttl - Time to live in seconds
   */
  static async getOrFetchWithFilters<T, F extends Record<string, any>>(
    key: string,
    filters: F,
    fetchFn: () => Promise<T>,
    ttl: number = 60,
  ): Promise<T> {
    try {
      const cachedData = await this.get<{
        filters: F;
        result: T;
      }>(key);

      // If cache exists and filters match, return cached result
      if (cachedData && this.areFiltersEqual(cachedData.filters, filters)) {
        return cachedData.result;
      }

      // If cache exists but filters don't match, invalidate
      if (cachedData && !this.areFiltersEqual(cachedData.filters, filters)) {
        await this.invalidate(key);
      }

      // Fetch fresh data
      const result = await fetchFn();

      // Cache result with filters
      await this.set(
        key,
        {
          filters,
          result,
        },
        ttl,
      );

      return result;
    } catch (err) {
      console.log('Cache error:', err);
      return await fetchFn();
    }
  }

  /**
   * Compare two filter objects
   * @param previousFilters - Previous filter object
   * @param newFilters - New filter object
   */
  private static areFiltersEqual(previousFilters: any, newFilters: any): boolean {
    if (!previousFilters || !newFilters) return false;

    const keys1 = Object.keys(previousFilters).sort();
    const keys2 = Object.keys(newFilters).sort();

    if (keys1.length !== keys2.length) return false;

    return keys1.every((key) => previousFilters[key] === newFilters[key]);
  }

  /**
   * Store data in cache with TTL
   * @param key - Cache key
   * @param value - Value to store (will be JSON stringified)
   * @param ttl - Time to live in seconds
   */
  static async set(key: string, value: any, ttl = 0): Promise<void> {
    try {
      if (ttl === 0) {
        await this.redis.set(key, JSON.stringify(value));
        return;
      }

      await this.redis.setex(key, ttl, JSON.stringify(value));
    } catch (err) {
      console.log('Cache set error:', err);
      throw err;
    }
  }

  /**
   * Get data from cache
   * @param key - Cache key
   * @returns Parsed data or null if not found
   */
  static async get<T>(key: string): Promise<T | null> {
    try {
      const cached = await this.redis.get(key);
      if (!cached) return null;

      return JSON.parse(cached);
    } catch (err) {
      console.error('Cache get error:', err);
      return null;
    }
  }

  /**
   * Add 1 to a counter. The TTL starts at the first count, so the counter resets by itself.
   * @param key - Cache key
   * @param ttl - Time to live in seconds
   * @returns The new count
   */
  static async increment(key: string, ttl: number): Promise<number> {
    const count = await this.redis.incr(key);
    if (count === 1) await this.redis.expire(key, ttl);
    return count;
  }

  /**
   * Delete a single cache key
   * @param key - Cache key to delete
   */
  static async delete(key: string): Promise<void> {
    try {
      const result = await this.redis.del(key);
      if (result > 0) {
        console.log(`✓ Deleted: ${key}`);
      } else {
        console.log(`Key not found: ${key}`);
      }
    } catch (err) {
      console.error('Cache delete error:', err);
      throw err;
    }
  }

  /**
   * Delete multiple keys
   * @param keys - Array of cache keys to delete
   */
  static async deleteMultiple(keys: string[]): Promise<void> {
    try {
      if (keys.length === 0) {
        console.log('No keys provided to delete');
        return;
      }

      const result = await this.redis.del(keys);
      console.log(`✓ Deleted ${result} keys out of ${keys.length} provided`);
    } catch (err) {
      console.error('Cache delete error:', err);
      throw err;
    }
  }

  /**
   * Invalidate keys matching a pattern
   * @param pattern - Redis pattern (e.g., 'user:*', 'posts:*')
   */
  static async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(keys);
        console.log(`✓ Invalidated ${keys.length} keys matching pattern: ${pattern}`);
      } else {
        console.log(`No keys found matching pattern: ${pattern}`);
      }
    } catch (err) {
      console.error('Invalidation error:', err);
    }
  }

  /**
   * Invalidate a single cache key (alias for delete)
   * @param key - The cache key to delete
   */
  static async invalidate(key: string): Promise<void> {
    await this.delete(key);
  }

  /**
   * Invalidate multiple specific keys (alias for deleteMultiple)
   * @param keys - Array of cache keys to delete
   */
  static async invalidateMultiple(keys: string[]): Promise<void> {
    await this.deleteMultiple(keys);
  }

  /**
   * Invalidate ALL cache keys in Redis
   * WARNING: This will delete everything in the current database
   */
  static async invalidateAll(): Promise<void> {
    try {
      await this.redis.flushdb();
      console.log('✓ All cache keys invalidated (FLUSHDB executed)');
    } catch (err) {
      console.error('Error invalidating all cache:', err);
      throw err;
    }
  }

  /**
   * Clear cache by prefix
   * @param prefix - Cache key prefix (e.g., 'user', 'posts')
   */
  static async clearByPrefix(prefix: string): Promise<void> {
    await this.invalidatePattern(`${prefix}:*`);
  }

  /**
   * Clear multiple prefixes at once
   * @param prefixes - Array of prefixes to clear
   */
  static async clearByPrefixes(prefixes: string[]): Promise<void> {
    try {
      for (const prefix of prefixes) {
        await this.clearByPrefix(prefix);
      }
      console.log(`✓ Cleared cache for prefixes: ${prefixes.join(', ')}`);
    } catch (err) {
      console.error('Error clearing prefixes:', err);
    }
  }

  // ==================== SET OPERATIONS ====================

  /**
   * Add member(s) to a Redis SET
   * @param key - Cache key
   * @param members - Member(s) to add
   * @param ttl - Optional TTL in seconds
   */
  static async setAdd(key: string, members: string | string[], ttl?: number): Promise<void> {
    try {
      const membersArray = Array.isArray(members) ? members : [members];
      await this.redis.sadd(key, membersArray);

      if (ttl) {
        await this.redis.expire(key, ttl);
      }
    } catch (err) {
      console.error('Set add error:', err);
      throw err;
    }
  }

  /**
   * Remove member(s) from a Redis SET
   * @param key - Cache key
   * @param members - Member(s) to remove
   */
  static async setRemove(key: string, members: string | string[]): Promise<number> {
    try {
      const membersArray = Array.isArray(members) ? members : [members];
      return await this.redis.srem(key, membersArray);
    } catch (err) {
      console.error('Set remove error:', err);
      throw err;
    }
  }

  /**
   * Check if member exists in a Redis SET
   * @param key - Cache key
   * @param member - Member to check
   * @returns true if member exists, false otherwise
   */
  static async setIsMember(key: string, member: string): Promise<boolean | null> {
    try {
      const result = await this.redis.sismember(key, member);
      return result === 1;
    } catch (err) {
      console.error('Set is member error:', err);
      return null;
    }
  }

  /**
   * Get all members from a Redis SET
   * @param key - Cache key
   * @returns Array of members
   */
  static async setGetMembers(key: string): Promise<string[]> {
    try {
      return await this.redis.smembers(key);
    } catch (err) {
      console.error('Set get members error:', err);
      return [];
    }
  }

  /**
   * Get the number of members in a Redis SET
   * @param key - Cache key
   * @returns Number of members
   */
  static async setGetCount(key: string): Promise<number> {
    try {
      return await this.redis.scard(key);
    } catch (err) {
      console.error('Set get count error:', err);
      return 0;
    }
  }
}
