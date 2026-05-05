import { ENV } from './env.config';
import nodemailer from 'nodemailer';

export const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: ENV.SMTP.USER,
    pass: ENV.SMTP.PASSWORD,
  },
});
