import { Request, Response } from 'express';
import { friendsService, normalizeInviteCode } from './service';

/* ***** The page an invite link opens (no login): shows the code, opens the app if it is installed,
 * otherwise links to the store. The app reads lookalike://invite/CODE and adds the friend. ***** */
const STORE = 'https://play.google.com/store/apps/details?id=com.launchbox.lal';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function invitePage(req: Request, res: Response): Promise<void> {
  const code = normalizeInviteCode(req.params.code).slice(0, 12);
  const name = await friendsService.getInviterFirstName(code).catch(() => null);
  const who = name ? esc(name) : 'A friend';
  const app = `lookalike://invite/${code}`;
  const store = `${STORE}&referrer=${encodeURIComponent(`invite=${code}`)}`;

  res.setHeader('Cache-Control', 'no-store');
  res.status(name ? 200 : 404).type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${who} invited you to LookAlike</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:linear-gradient(160deg,#eef0ff,#f8f8fc);color:#1d1d2b;min-height:100vh;display:flex;align-items:center;justify-content:center}
  .card{background:#fff;border-radius:28px;box-shadow:0 10px 40px #5a5ace22;padding:32px 26px;max-width:360px;width:calc(100% - 40px);text-align:center}
  .logo{width:64px;height:64px;border-radius:20px;background:linear-gradient(135deg,#5A5ACE,#4a8fe6);display:flex;align-items:center;justify-content:center;margin:0 auto 18px;color:#fff;font-size:34px}
  h1{font-size:22px;margin:0 0 8px}
  p{color:#6b6b80;margin:0 0 22px;line-height:1.45}
  .code{font-size:30px;letter-spacing:6px;font-weight:700;background:#f1f1f7;border-radius:16px;padding:14px 0 14px 6px;margin-bottom:22px;color:#4848b4}
  a.btn{display:block;text-decoration:none;border-radius:99px;padding:15px 0;font-weight:600;margin-top:10px}
  .main{background:linear-gradient(90deg,#5A5ACE,#4a8fe6);color:#fff}
  .alt{background:#f1f1f7;color:#4848b4}
  small{display:block;color:#9a9ab0;margin-top:18px}
</style></head>
<body><div class="card">
  <div class="logo">∞</div>
  ${name
    ? `<h1>${who} invited you to LookAlike</h1>
  <p>Join with this code and you two become friends straight away.</p>
  <div class="code">${esc(code)}</div>
  <a class="btn main" href="${esc(app)}">Open in LookAlike</a>
  <a class="btn alt" href="${esc(store)}">Get the app</a>
  <small>Already have the app? Go to Friends, then Invite a friend, and enter the code.</small>`
    : `<h1>This invite isn't valid</h1>
  <p>Ask your friend to send their invite again.</p>
  <a class="btn alt" href="${esc(STORE)}">Get LookAlike</a>`}
</div></body></html>`);
}
