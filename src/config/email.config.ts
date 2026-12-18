import { ENV } from './env.config';
import nodemailer from 'nodemailer';

/* ***** Local development only: EMAIL_DRY_RUN=true logs emails instead of sending them
 * (OTP codes are printed by EmailUtil). Ignored when NODE_ENV is production. ***** */
export const EMAIL_DRY_RUN =
  process.env.EMAIL_DRY_RUN === 'true' && process.env.NODE_ENV !== 'production';

export const transporter = EMAIL_DRY_RUN
  ? nodemailer.createTransport({ jsonTransport: true })
  : nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: ENV.SMTP.USER,
        pass: ENV.SMTP.PASSWORD,
      },
    });
