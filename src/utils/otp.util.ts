import { OtpCache } from '@/cache/otp.cache';
import { MessageUtil } from './message.util';
import { BadRequestException } from '@/exceptions';
import { EmailUtil } from './email.util';
import { OtpAction } from '@/constants';
import { fixedOtpFor } from '@/config/email.config';

/* ***** Tries per code, and codes per email and action each hour. Without these a code can be guessed. ***** */
const MAX_TRIES = 5;
const MAX_SENDS_PER_HOUR = 10;

interface OtpCheck {
  email: string;
  action: string;
  otp: number;
  languageCode: string;
}

export const OTP_ERROR_MESSAGES = {
  TOO_MANY_CODES: {
    en: 'Too many codes requested. Try again in an hour.',
    fr: 'Trop de codes demandés. Réessayez dans une heure.',
    es: 'Has pedido demasiados códigos. Inténtalo de nuevo en una hora.',
    ar: 'تم طلب عدد كبير من الرموز. حاول مرة أخرى بعد ساعة.',
  },
  NOT_SENT: {
    en: "We couldn't send the code. Try again in a moment.",
    fr: "Impossible d'envoyer le code. Réessayez dans un instant.",
    es: 'No pudimos enviar el código. Inténtalo de nuevo en un momento.',
    ar: 'تعذر إرسال الرمز. حاول مرة أخرى بعد قليل.',
  },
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
  static generate(email: string): string {
    const fixed = fixedOtpFor(email);
    if (fixed) return fixed;
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  static async send(email: string, action: OtpAction, languageCode = 'en') {
    if ((await OtpCache.countSend(email, action)) > MAX_SENDS_PER_HOUR) {
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.TOO_MANY_CODES, languageCode),
      );
    }

    const otp = OtpUtil.generate(email);
    await OtpCache.setOtp(email, action, otp);

    try {
      await EmailUtil.sendOtpEmail(email, action, otp);
    } catch (error) {
      console.error(`Could not send the ${action} code email:`, error);
      throw new BadRequestException(
        MessageUtil.getLocalizedMessage(OTP_ERROR_MESSAGES.NOT_SENT, languageCode),
      );
    }
  }

  /* ***** Checks a code and uses it up ***** */
  static async verify(data: OtpCheck): Promise<void> {
    await OtpUtil.check(data);
    await OtpCache.deleteOtp(data.email, data.action);
  }

  /* ***** Checks a code without using it up ***** */
  static async verifyOnly(data: OtpCheck): Promise<void> {
    await OtpUtil.check(data);
  }

  private static async check({ email, action, otp, languageCode }: OtpCheck): Promise<void> {
    const storedOtp = await OtpCache.getOtp(email, action);

    if (!storedOtp || (await OtpCache.countTry(email, action)) > MAX_TRIES) {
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
