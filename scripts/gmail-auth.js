#!/usr/bin/env node
/* One-time sign-in that lets the server send email through Gmail's web API (for servers where
 * Gmail's mail ports are blocked, like Render's free plan). Sign in with the Gmail account in SMTP_EMAIL_USER.
 *
 * Before running, in Google Cloud (console.cloud.google.com), signed in as that Gmail account:
 *   1. Make a project, and turn on the "Gmail API" (APIs & Services > Library).
 *   2. Google Auth Platform (or OAuth consent screen): External, app name, your email. Then Audience >
 *      "Publish app" (status "In production"). In "Testing", Google takes the permission back after 7 days.
 *   3. Clients > Create client > "Desktop app". Download the JSON file.
 *
 * Run:   node scripts/gmail-auth.js <the downloaded JSON file> [output file, default .env.gmail]
 * A browser opens; sign in and allow "Send email on your behalf" (Google warns the app is unverified:
 * Advanced > Go to ... is fine, it's your own app). The output file gets GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET
 * and GMAIL_REFRESH_TOKEN for the server's settings. Keep it private: it lets anyone send mail as this account.
 */
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const { exec } = require('child_process');

const [file, out = '.env.gmail'] = process.argv.slice(2);
if (!file) {
  console.error('Usage: node scripts/gmail-auth.js <client JSON from Google Cloud> [output file]');
  process.exit(1);
}
const json = JSON.parse(fs.readFileSync(file, 'utf8'));
const client = json.installed ?? json.web ?? json;
if (!client.client_id || !client.client_secret) {
  console.error('That file has no client_id / client_secret. Download the JSON of a "Desktop app" client.');
  process.exit(1);
}

const state = crypto.randomBytes(16).toString('hex');
const SCOPES = 'https://www.googleapis.com/auth/gmail.send openid email';

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname !== '/') return res.writeHead(404).end();
  const done = (code, text) => {
    res.writeHead(code, { 'content-type': 'text/html; charset=utf-8' }).end(`<p style="font:16px sans-serif">${text}</p>`);
    server.close();
  };
  if (url.searchParams.get('state') !== state) return done(400, 'This sign-in link is old. Run the script again.');
  if (url.searchParams.get('error')) {
    console.error(`Not allowed: ${url.searchParams.get('error')}`);
    return done(400, 'Permission was not given. You can close this tab.');
  }
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: url.searchParams.get('code') ?? '',
        client_id: client.client_id,
        client_secret: client.client_secret,
        redirect_uri: redirect,
        grant_type: 'authorization_code',
      }),
    });
    const t = await r.json();
    if (!r.ok || !t.refresh_token) throw new Error(t.error_description || t.error || `no refresh token (${r.status})`);
    const who = t.id_token ? JSON.parse(Buffer.from(t.id_token.split('.')[1], 'base64url').toString()).email : '?';
    fs.writeFileSync(
      out,
      `# Gmail web API permission for ${who}. Private: lets anyone send mail as this account. Never commit.\n` +
        `GMAIL_CLIENT_ID=${client.client_id}\nGMAIL_CLIENT_SECRET=${client.client_secret}\nGMAIL_REFRESH_TOKEN=${t.refresh_token}\n`,
      { mode: 0o600 },
    );
    const smtpUser = (fs.existsSync('.env') ? fs.readFileSync('.env', 'utf8') : '').match(/^SMTP_EMAIL_USER=(.*)$/m)?.[1]?.trim();
    console.log(`\nDone: permission for ${who} saved in ${out}.`);
    if (smtpUser && smtpUser.toLowerCase() !== String(who).toLowerCase())
      console.log('Note: that is not the account in SMTP_EMAIL_USER in .env. Emails are sent from the account that signed in.');
    done(200, 'Done. The server can now send email from this account. You can close this tab.');
  } catch (e) {
    console.error(`Failed: ${e.message}`);
    done(500, 'Something went wrong; see the terminal. You can close this tab.');
  }
});

let redirect = '';
server.listen(0, '127.0.0.1', () => {
  redirect = `http://127.0.0.1:${server.address().port}`;
  const link =
    'https://accounts.google.com/o/oauth2/v2/auth?' +
    new URLSearchParams({
      client_id: client.client_id,
      redirect_uri: redirect,
      response_type: 'code',
      scope: SCOPES,
      access_type: 'offline',
      prompt: 'consent',
      state,
    });
  console.log(`Opening the Google sign-in in your browser. If it doesn't open, paste this link:\n\n${link}\n`);
  const open = process.platform === 'win32' ? `start "" "${link}"` : process.platform === 'darwin' ? `open "${link}"` : `xdg-open "${link}"`;
  exec(open, () => {});
});
