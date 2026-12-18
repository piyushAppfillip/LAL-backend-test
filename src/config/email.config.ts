import { ENV } from './env.config';
import nodemailer from 'nodemailer';

/* ***** Test servers only: TEST_OTP=123456 makes every emailed code that number and sends no email.
 * Never set it on the live server. ***** */
export const TEST_OTP = /^\d{6}$/.test(process.env.TEST_OTP ?? '') ? (process.env.TEST_OTP as string) : null;

/* ***** Local development only: EMAIL_DRY_RUN=true logs emails instead of sending them
 * (OTP codes are printed by EmailUtil). Ignored when NODE_ENV is production, unless TEST_OTP is set. ***** */
export const EMAIL_DRY_RUN =
  (process.env.EMAIL_DRY_RUN === 'true' && process.env.NODE_ENV !== 'production') || TEST_OTP !== null;

export const transporter = EMAIL_DRY_RUN
  ? nodemailer.createTransport({ jsonTransport: true })
  : nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: ENV.SMTP.USER,
        pass: ENV.SMTP.PASSWORD,
      },
    });
