import { OtpCache } from '@/cache/otp.cache';
import { MessageUtil } from './message.util';
import { BadRequestException } from '@/exceptions';
import { EmailUtil } from './email.util';
import { OtpAction } from '@/constants';
import { TEST_OTP } from '@/config/email.config';

export const OTP_ERROR_MESSAGES = {
  EXPIRED_OR_NOT_EXIST: {
    en: 'OTP has expired or does not exist',
    fr: "Le OTP a expiré ou n'existe pas",
    es: 'El OTP ha expirado o no existe',
    ar: 'انتهت صلاحية رمز OTP أو غير موجود',
  },
  INVALID: {
    en: 'Invalid OTP',
    fr: 'OTP invalide',
    es: 'OTP inválido',
    ar: 'رمز OTP غير صالح',
  },
};

export class OtpUtil {
  static generate(): string {
    if (TEST_OTP) return TEST_OTP;
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  static async send(email: string, action: OtpAction) {
    const otp = OtpUtil.generate();
    await OtpCache.setOtp(email, action, otp);

    void EmailUtil.sendOtpEmail(email, action, otp);
  }

  static async verify({
    email,
    action,
    otp,
    languageCode,
  }: {
    email: string;
    action: string;
    otp: number;
    languageCode: string;
  }): Promise<void> {
    const storedOtp = await OtpCache.getOtp(email, action);

    if (!storedOtp) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.EXPIRED_OR_NOT_EXIST, languageCode),
      );
    }

    if (Number(storedOtp) !== otp) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.INVALID, languageCode),
      );
    }

    OtpCache.deleteOtp(email, action);
  }

  static async verifyOnly({
    email,
    action,
    otp,
    languageCode,
  }: {
    email: string;
    action: string;
    otp: number;
    languageCode: string;
  }): Promise<void> {
    const storedOtp = await OtpCache.getOtp(email, action);

    if (!storedOtp) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.EXPIRED_OR_NOT_EXIST, languageCode),
      );
    }

    if (Number(storedOtp) !== otp) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.INVALID, languageCode),
      );
    }
  }
}
