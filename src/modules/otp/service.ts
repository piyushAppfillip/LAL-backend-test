import { OtpUtil, EmailUtil } from '@/utils';
import { OtpCache } from '@/cache/otp.cache';
import { ResendOtpDto, VerifyOtpDto } from './dto';

class OtpService {
  async verifyOtp(data: VerifyOtpDto, languageCode: string): Promise<void> {
    return OtpUtil.verifyOnly({ ...data, languageCode });
  }

  async resendOtp(data: ResendOtpDto) {
    const { email, action } = data;

    const otp = OtpUtil.generate();
    await OtpCache.setOtp(email, action, otp);

    void EmailUtil.sendOtpEmail(email, action, otp);

    return { email };
  }
}

export const otpService = new OtpService();
