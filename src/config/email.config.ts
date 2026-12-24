import { ENV } from './env.config';
import nodemailer from 'nodemailer';

/* ***** Test servers only: TEST_OTP=123456 makes emailed codes that number. Never set it on the live server.
 * Without real email (below), every address gets it and no email is sent.
 * With real email, only test addresses (TEST_EMAIL_DOMAINS) get it; everyone else gets a real code by email. ***** */
export const TEST_OTP = /^\d{6}$/.test(process.env.TEST_OTP ?? '') ? (process.env.TEST_OTP as string) : null;

/* ***** Addresses that never get real email: the made-up test people. ***** */
const TEST_DOMAINS = (process.env.TEST_EMAIL_DOMAINS ?? 'example.com,lookalike.test,local.test')
  .split(',')
  .map(d => d.trim().toLowerCase())
  .filter(Boolean);
export const isTestEmail = (email: string): boolean =>
  TEST_DOMAINS.includes((email.split('@')[1] ?? '').trim().toLowerCase());

/* ***** Real email can go out: through Brevo's web API when BREVO_API_KEY is set (works on Render's free plan,
 * which blocks the mail ports Gmail needs), or through Gmail when SEND_REAL_EMAIL=true. ***** */
const BREVO_KEY = process.env.BREVO_API_KEY?.trim() || null;
export const REAL_EMAIL = !!BREVO_KEY || process.env.SEND_REAL_EMAIL === 'true';

/* ***** Local development only: EMAIL_DRY_RUN=true logs emails instead of sending them
 * (OTP codes are printed by EmailUtil). Ignored when NODE_ENV is production.
 * Also on when TEST_OTP is set and there is no real email. ***** */
export const EMAIL_DRY_RUN =
  (process.env.EMAIL_DRY_RUN === 'true' && process.env.NODE_ENV !== 'production') ||
  (TEST_OTP !== null && !REAL_EMAIL);

/* ***** The fixed test code for this address, or null when it should get a random one. ***** */
export const fixedOtpFor = (email: string): string | null =>
  TEST_OTP && (!REAL_EMAIL || isTestEmail(email)) ? TEST_OTP : null;

const smtp = EMAIL_DRY_RUN
  ? nodemailer.createTransport({ jsonTransport: true })
  : nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: ENV.SMTP.USER,
        pass: ENV.SMTP.PASSWORD,
      },
    });

type Mail = { from: string; to: string; subject: string; html: string; replyTo?: string };

/* ***** "Name <address>" -> its parts. ***** */
const split = (from: string) => {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return m ? { name: m[1] || undefined, email: m[2] } : { name: undefined, email: from.trim() };
};

export const mailer = {
  mode: EMAIL_DRY_RUN ? 'dry-run' : BREVO_KEY ? 'brevo' : 'gmail',

  async send(mail: Mail): Promise<void> {
    if (EMAIL_DRY_RUN || isTestEmail(mail.to)) {
      console.log(`✉️  Not sent (${EMAIL_DRY_RUN ? 'dry run' : 'test address'}): "${mail.subject}" to ${mail.to}`);
      return;
    }
    if (!BREVO_KEY) {
      await smtp.sendMail(mail);
      return;
    }
    const from = split(mail.from);
    const sender = { name: from.name ?? 'LookALike', email: process.env.BREVO_SENDER?.trim() || from.email };
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender,
        to: [{ email: mail.to }],
        subject: mail.subject,
        htmlContent: mail.html,
        ...(mail.replyTo && { replyTo: { email: mail.replyTo } }),
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Brevo said ${res.status}: ${(await res.text()).slice(0, 300)}`);
  },

  /* ***** At startup: is the mail account usable? Throws when it is not. ***** */
  async verify(): Promise<void> {
    if (EMAIL_DRY_RUN) return;
    if (!BREVO_KEY) {
      await smtp.verify();
      return;
    }
    const res = await fetch('https://api.brevo.com/v3/account', {
      headers: { 'api-key': BREVO_KEY, accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`Brevo key not accepted (${res.status})`);
  },
};
