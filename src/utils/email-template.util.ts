const baseWrapper = (content: string): string => `
  <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px; margin: 0 auto;">
    ${content}
    <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;" />
    <p style="font-size: 12px; color: #aaa;">
      If you did not request this, please ignore this email.
    </p>
  </div>
`;

/*
 ***** OTP Template *****
 */
interface OtpTemplateOptions {
  otp: string;
  expiryMinutes: number;
  description: string;
}

export const buildOtpEmailHtml = ({
  otp,
  expiryMinutes,
  description,
}: OtpTemplateOptions): string =>
  baseWrapper(`
    <p style="font-size: 16px; color: #666;">${description}</p>

    <div style="background-color: #f4f4f4; padding: 15px; text-align: center; margin: 20px 0; border-radius: 6px;">
      <h1 style="color: #007bff; letter-spacing: 6px; margin: 0;">${otp}</h1>
    </div>

    <p style="font-size: 14px; color: #999;">
      This code will expire in <strong>${expiryMinutes} minutes</strong>.
      Please do not share this code with anyone.
    </p>
  `);

/*
 ***** Customer Support Template *****
 */
interface CustomerSupportTemplateOptions {
  userMessage: string;
}

export const buildCustomerSupportEmailHtml = ({
  userMessage,
}: CustomerSupportTemplateOptions): string =>
  baseWrapper(`
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background-color: #ffffff; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
      
      <h2 style="font-size: 22px; color: #222222; margin-bottom: 10px; text-align: center;">
        New Support Request
      </h2>

      <p style="font-size: 14px; color: #666666; text-align: center; margin-bottom: 20px;">
        You have received a new message from a user. Please check below:
      </p>

      <div style="background-color: #f4f6f9; border-left: 5px solid #007bff; padding: 20px; border-radius: 6px; word-break: break-word; white-space: pre-wrap;">
        <p style="font-size: 15px; color: #333333; line-height: 1.6; margin: 0;">
          ${userMessage}
        </p>
      </div>

      <p style="font-size: 12px; color: #999999; margin-top: 30px; text-align: center;">
        This is an automated notification from <strong>LookALike</strong>.
      </p>
    </div>
  `);
