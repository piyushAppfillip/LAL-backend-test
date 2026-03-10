import { CacheUtil } from '@/utils';
import { OtpAction } from '@/constants';
import { ENV } from '@/config/env.config';

export class OtpCache {
  private static readonly CACHE_PREFIX = 'otp';

  private static getKey(email: string, action: string): string {
    return `${this.CACHE_PREFIX}:${email}:${action}`;
  }

  private static getExpiry(action: string): number {
    return action === OtpAction.Signup
      ? ENV.OTP.SIGNUP_EXPIRY_SECONDS
      : ENV.OTP.FORGOT_PASSWORD_EXPIRY_SECONDS;
  }

  /**
   * Store OTP in cache
   * @param email - User email
   * @param action - OTP action (signup, forgot-password)
   * @param otp - Generated OTP
   */
  static async setOtp(email: string, action: string, otp: string): Promise<void> {
    const key = this.getKey(email, action);
    const expiry = this.getExpiry(action);
    await CacheUtil.set(key, otp, expiry);
    console.log(`✓ Stored OTP for ${email} (action: ${action})`);
  }

  /**
   * Get OTP from cache
   * @param email - User email
   * @param action - OTP action
   * @returns Stored OTP or null
   */
  static async getOtp(email: string, action: string): Promise<string | null> {
    const key = this.getKey(email, action);
    return CacheUtil.get(key);
  }

  /**
   * Delete OTP from cache
   * @param email - User email
   * @param action - OTP action
   */
  static async deleteOtp(email: string, action: string): Promise<void> {
    const key = this.getKey(email, action);
    await CacheUtil.delete(key);
    console.log(`✓ Deleted OTP for ${email} (action: ${action})`);
  }

  /**
   * Invalidate all OTPs for a specific email
   * @param email - User email
   */
  static async invalidateAll(email: string): Promise<void> {
    await CacheUtil.clearByPrefix(`${this.CACHE_PREFIX}:${email}`);
    console.log(`✓ Invalidated all OTPs for ${email}`);
  }
}
