import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { accountIsReachable } from '@/lib/account-reachable';
import { accountCloseRequestHtml, sendEmail } from '@/lib/email';
import { CLOSE_REQUEST_EMAIL_WORDS } from '@/lib/account-close-words';
import { CLOSE_CONFIRM_PATH, CLOSE_OPEN_PATH } from '@/lib/account-close-link';
import { PRIVACY_EMAIL } from '@/lib/org-deletion-words';
import { withObservability } from '@/lib/observability';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';
import { FixedWindowRateLimiter, clientIpFrom } from '@/lib/rate-limit';
import { holdUntilFloor } from '@/lib/no-tell-floor';

/**
 * POST /api/account/close-request { email } — the public "close my account" page asks for its emailed link (Close my account,
 * Stage 5; plan §9.4; drawing frames 10 and 11; S5-1 to S5-3 ruled 2026-12-15). No sign-in.
 *
 * ⚖ NO-TELL (plan §10 test 8): every address gets the same body, the same status and the same timing — found, unknown, banned
 * or closed. Copied from forgot-password (app/api/auth/forgot-password/route.ts): its three limiters, its 2-second floor, and
 * a refusal that names no account (the per-address count runs for every address). No captcha: the limiters are the control.
 * ⚠ lib/rate-limit.ts counts per server instance, so the global limiter is the real ceiling.
 *
 * The link is the sign-in service's own RECOVERY link (proven on dev 2026-12-15: it refuses an unknown address and never
 * makes an account, where a magic link would create one). Its `redirectTo` is the sign-in callback, which lands on the
 * confirm page; the email carries it wrapped in our tap page (/auth/close-account/open), which follows it only on a press,
 * so a mail scanner that opens links changes nothing.
 *
 * ⚖ A banned account is sent nothing (plan §16: the public page must not close one, or the undo would lift the ban). That
 * covers a support ban and an account already closed (banned through its 14 days). The answer is the same.
 */
const MINUTE = 60_000;
const ipLimiter = new FixedWindowRateLimiter(15 * MINUTE, 10);
const emailLimiter = new FixedWindowRateLimiter(60 * MINUTE, 3);
const globalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 60);

export const POST = withObservability(async (req: NextRequest) => {
  const startedAt = Date.now();
  const body = await req.json().catch(() => ({})) as { email?: unknown };
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email) {
    await holdUntilFloor(startedAt);
    return NextResponse.json({ ok: true }); // never reveal whether an account exists
  }
  if (!ipLimiter.take(clientIpFrom(req)) || !emailLimiter.take(email) || !globalLimiter.take('global')) {
    return NextResponse.json({ error: 'Too many requests. Please wait a few minutes and try again.' }, { status: 429 });
  }
  try {
    await sendCloseLink(req, email);
  } catch (error) {
    console.error('[close-request] the link could not be sent:', error instanceof Error ? error.message : error);
  } finally {
    // Every answer leaves at the same time, so a found account (a link made, an email sent) is not slower to answer.
    await holdUntilFloor(startedAt);
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/account/close-request' });

async function sendCloseLink(req: NextRequest, email: string): Promise<void> {
  const origin = resolveTrustedAppOrigin(req);
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: 'recovery',
    email,
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(CLOSE_CONFIRM_PATH)}` },
  });
  if (error || !data?.properties?.action_link || !data.user) return; // unknown address: nothing sent, the same answer
  // A banned account (support's ban, or one already closed) is sent nothing; the answer is the same — no-tell.
  if (!accountIsReachable(data.user)) return;

  const openUrl = `${origin}${CLOSE_OPEN_PATH}?link=${encodeURIComponent(data.properties.action_link)}`;
  const result = await sendEmail(
    email,
    CLOSE_REQUEST_EMAIL_WORDS.subject,
    accountCloseRequestHtml({ openUrl, contact: PRIVACY_EMAIL }),
    { kind: 'account_close_request', orgId: null, askedBy: data.user.id },
  );
  // A test login's address never reaches the mail service: on dev the link is written to the server log, so a walk can use
  // it (the Stage 4 undo link's rule). Never in a production build.
  if (process.env.NODE_ENV !== 'production') console.info(`[close-request] dev only — the close link: ${openUrl}`);
  if (result.status !== 'sent' && result.status !== 'skipped') console.error(`[close-request] the email did not go (${result.status})`);
}
