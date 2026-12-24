import { OtpAction } from '@/constants';
import { ENV } from '@/config/env.config';
import { transporter } from '@/config/email.config';
import { buildOtpEmailHtml, buildCustomerSupportEmailHtml } from './email-template.util';

export class EmailUtil {
  private static readonly APP_NAME = 'LookALike';

  /*
   ***** OTP Email *****
   */
  static async sendOtpEmail(email: string, action: OtpAction, otp: string): Promise<void> {
    console.log(`Sending OTP ${otp} to email: ${email}`);

    const expiryMap: Record<OtpAction, number> = {
      [OtpAction.Signup]: ENV.OTP.SIGNUP_EXPIRY_SECONDS,
      [OtpAction.Login]: ENV.OTP.SIGNUP_EXPIRY_SECONDS,
      [OtpAction.ForgotPassword]: ENV.OTP.FORGOT_PASSWORD_EXPIRY_SECONDS,
      [OtpAction.EditEmail]: ENV.OTP.EDIT_EMAIL_EXPIRY_SECONDS,
      [OtpAction.DeleteProfile]: ENV.OTP.DELETE_PROFILE_EXPIRY_SECONDS,
    };

    const subjectMap: Record<OtpAction, string> = {
      [OtpAction.Signup]: `${this.APP_NAME} – Verify Your Email`,
      [OtpAction.Login]: `${this.APP_NAME} – Your Login Code`,
      [OtpAction.ForgotPassword]: `${this.APP_NAME} – Password Reset OTP`,
      [OtpAction.EditEmail]: `${this.APP_NAME} – Verify Your New Email`,
      [OtpAction.DeleteProfile]: `${this.APP_NAME} – Account Deletion Confirmation`,
    };

    const descriptionMap: Record<OtpAction, string> = {
      [OtpAction.Signup]: 'Use the OTP below to complete your signup.',
      [OtpAction.Login]: 'Use the code below to log in. Do not share it with anyone.',
      [OtpAction.ForgotPassword]: 'Use the OTP below to reset your password.',
      [OtpAction.EditEmail]: 'Use the OTP below to verify your new email address.',
      [OtpAction.DeleteProfile]: 'Use the OTP below to confirm your account deletion.',
    };

    const expiryMinutes = Math.floor(expiryMap[action] / 60);

    await transporter.sendMail({
      from: `${this.APP_NAME} <${ENV.SMTP.USER}>`,
      to: email,
      subject: subjectMap[action],
      html: buildOtpEmailHtml({
        otp,
        expiryMinutes,
        description: descriptionMap[action],
      }),
    });
  }

  /*
   ***** Customer Support Email *****
   */
  static async sendCustomerSupportEmail(
    userName: string,
    userEmail: string,
    userMessage: string,
  ): Promise<void> {
    console.log(`Sending customer support email from: ${userEmail}`);

    await transporter.sendMail({
      from: `${this.APP_NAME} <${ENV.SMTP.USER}>`,
      to: ENV.SMTP.SUPPORT_EMAIL,
      replyTo: `${userName} <${userEmail}>`,
      subject: `${this.APP_NAME} – Support Request from ${userName}`,
      html: buildCustomerSupportEmailHtml({ userMessage }),
    });
  }

  /*
   ***** Reply from the admin panel to a support message *****
   */
  static async sendSupportReplyEmail(
    userName: string,
    userEmail: string,
    reply: string,
    original: string,
  ): Promise<void> {
    const esc = (s: string) =>
      String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
    const para = (s: string) => esc(s).replace(/\n/g, '<br>');
    await transporter.sendMail({
      from: `${this.APP_NAME} <${ENV.SMTP.USER}>`,
      to: `${userName} <${userEmail}>`,
      replyTo: ENV.SMTP.SUPPORT_EMAIL,
      subject: `${this.APP_NAME} – Reply to your message`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:560px">
        <p>Hi ${esc(userName)},</p><p>${para(reply)}</p><p>— The ${esc(this.APP_NAME)} team</p>
        <hr style="border:none;border-top:1px solid #ddd;margin:24px 0">
        <p style="color:#777;font-size:13px">You wrote:<br>${para(original)}</p></div>`,
    });
  }
}
