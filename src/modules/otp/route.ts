import { Request, Router } from 'express';
import rateLimit from 'express-rate-limit';
import admin from '@/config/firebase.config';
import { otpController } from './controller';
import { ResendOtpDto, VerifyOtpDto } from './dto';
import { validateDTO } from '@/middlewares/global.middleware';

const resendOtpLimiter = rateLimit({
  windowMs: 60 * 1000 /* ***** 1 minute ***** */,
  max: 1 /* ***** limit each IP to 1 request per windowMs ***** */,
  message: { message: 'Too many OTP resend requests. Please try again after 1 minute.' },
  standardHeaders: true /* ***** Return rate limit info in the `RateLimit-*` headers ***** */,
  legacyHeaders: false /* ***** Disable the `X-RateLimit-*` headers ***** */,
  keyGenerator: (req, res) => {
    const userId = req.body.userId || req.body.email || req.body.phone || 'anonymous';
    return `${userId}`;
  },
});

const router = Router();

router.post('/verify', validateDTO(VerifyOtpDto), otpController.verifyOtp);
router.post('/resend', resendOtpLimiter, validateDTO(ResendOtpDto), otpController.resendOtp);

router.post('/test-push', async (req: Request, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'FCM token is required' });
    }

    await admin.messaging().send({
      token,
      notification: {
        title: 'Test Notification',
        body: 'This is a test push notification',
      },
    });

    return res.status(200).json({ success: true, message: 'Notification sent' });
  } catch (error: any) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
