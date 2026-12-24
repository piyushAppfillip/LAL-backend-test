import { ENV } from './env.config';
import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer';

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

/* ***** Two ways to send, both from the Gmail account SMTP_EMAIL_USER, with the same emails:
 * - Gmail's web API, when GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET and GMAIL_REFRESH_TOKEN are set
 *   (from scripts/gmail-auth.js). Works where the mail ports are blocked, like Render's free plan.
 * - Gmail's mail server (SMTP) with SMTP_EMAIL_PASSWORD: the live server, and SEND_REAL_EMAIL=true on a test server. ***** */
const GMAIL = {
  clientId: process.env.GMAIL_CLIENT_ID?.trim() || '',
  clientSecret: process.env.GMAIL_CLIENT_SECRET?.trim() || '',
  refreshToken: process.env.GMAIL_REFRESH_TOKEN?.trim() || '',
};
const GMAIL_API = !!(GMAIL.clientId && GMAIL.clientSecret && GMAIL.refreshToken);
export const REAL_EMAIL = GMAIL_API || process.env.SEND_REAL_EMAIL === 'true';

/* ***** Local development only: EMAIL_DRY_RUN=true logs emails instead of sending them
 * (OTP codes are printed by EmailUtil). Ignored when NODE_ENV is production.
 * Also on when TEST_OTP is set and there is no real email. ***** */
export const EMAIL_DRY_RUN =
  (process.env.EMAIL_DRY_RUN === 'true' && process.env.NODE_ENV !== 'production') ||
  (TEST_OTP !== null && !REAL_EMAIL);

/* ***** The fixed test code for this address, or null when it should get a random one. ***** */
export const fixedOtpFor = (email: string): string | null =>
  TEST_OTP && (!REAL_EMAIL || isTestEmail(email)) ? TEST_OTP : null;

const smtp =
  EMAIL_DRY_RUN || GMAIL_API
    ? nodemailer.createTransport({ jsonTransport: true })
    : nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: ENV.SMTP.USER,
          pass: ENV.SMTP.PASSWORD,
        },
      });

type Mail = { from: string; to: string; subject: string; html: string; replyTo?: string };

/* ***** Gmail web API: a short-lived access key from the saved permission (refresh token), kept until it expires. ***** */
let access: { token: string; until: number } | null = null;
async function accessToken(): Promise<string> {
  if (access && Date.now() < access.until) return access.token;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GMAIL.clientId,
      client_secret: GMAIL.clientSecret,
      refresh_token: GMAIL.refreshToken,
      grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(15000),
  });
  const body = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !body.access_token) {
    // invalid_grant: the permission was taken back, or expired (the Google Cloud app is still in "Testing").
    throw new Error(`Google refused the Gmail permission (${body.error ?? res.status}). Run scripts/gmail-auth.js again.`);
  }
  access = { token: body.access_token, until: Date.now() + ((body.expires_in ?? 3600) - 120) * 1000 };
  return access.token;
}

async function gmailApi(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/${path}`, {
    ...init,
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 401) access = null; // try a fresh access key next time
  return res;
}

/* ***** The same email nodemailer sends over SMTP, as Gmail's API wants it: the whole message, base64url. ***** */
const rawMessage = async (mail: Mail): Promise<string> =>
  (await new MailComposer(mail).compile().build()).toString('base64url');

export const mailer = {
  mode: EMAIL_DRY_RUN ? 'dry-run' : GMAIL_API ? 'gmail-api' : 'gmail',

  async send(mail: Mail): Promise<void> {
    if (EMAIL_DRY_RUN || isTestEmail(mail.to)) {
      console.log(`✉️  Not sent (${EMAIL_DRY_RUN ? 'dry run' : 'test address'}): "${mail.subject}" to ${mail.to}`);
      return;
    }
    if (!GMAIL_API) {
      await smtp.sendMail(mail);
      return;
    }
    const res = await gmailApi('messages/send', { method: 'POST', body: JSON.stringify({ raw: await rawMessage(mail) }) });
    if (!res.ok) throw new Error(`Gmail said ${res.status}: ${(await res.text()).slice(0, 300)}`);
  },

  /* ***** At startup: is the mail account usable? Throws when it is not. ***** */
  async verify(): Promise<void> {
    if (EMAIL_DRY_RUN) return;
    if (!GMAIL_API) {
      await smtp.verify();
      return;
    }
    // gmail.send can't read the profile, so a fresh access key is the check that the permission still works.
    access = null;
    await accessToken();
  },
};
