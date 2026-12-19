import { OtpUtil } from '@/utils';
import { ResendOtpDto, VerifyOtpDto } from './dto';

class OtpService {
  async verifyOtp(data: VerifyOtpDto, languageCode: string): Promise<void> {
    return OtpUtil.verifyOnly({ ...data, languageCode });
  }

  async resendOtp(data: ResendOtpDto) {
    const { email, action } = data;

    await OtpUtil.send(email, action);

    return { email };
  }
}

export const otpService = new OtpService();
