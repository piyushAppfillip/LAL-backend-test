import { otpService } from './service';
import { Request, Response } from 'express';
import { OTP_SUCCESS_MESSAGES } from './message';
import { HeaderUtil, MessageUtil } from '@/utils';

class OtpController {
  async verifyOtp(req: Request, res: Response): Promise<void> {
    const languageCode = HeaderUtil.getLanguageCode(req);
    await otpService.verifyOtp(req.body, languageCode);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(OTP_SUCCESS_MESSAGES.VERIFIED, languageCode),
    });
  }

  async resendOtp(req: Request, res: Response): Promise<void> {
    const languageCode = HeaderUtil.getLanguageCode(req);
    const result = await otpService.resendOtp(req.body);

    res.status(200).json({
      message: MessageUtil.getLocalizedMessage(OTP_SUCCESS_MESSAGES.RESENT, languageCode),
      ...result,
    });
  }
}

export const otpController = new OtpController();
