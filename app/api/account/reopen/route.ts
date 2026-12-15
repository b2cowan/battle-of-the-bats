import { NextResponse } from 'next/server';
import { captureAndJson, withObservability } from '@/lib/observability';
import { FixedWindowRateLimiter, clientIpFrom } from '@/lib/rate-limit';
import { undoCloseNow } from '@/lib/account-close-server';
import { CLOSE_EMAILS } from '@/lib/account-close-emails';
import { REOPEN_WORDS as W } from '@/lib/account-close-words';

const MINUTE = 60_000;
const perIp = new FixedWindowRateLimiter(15 * MINUTE, 20);

/**
 * POST /api/account/reopen { token } — the closed email's undo button lands on /auth/reopen, whose ONE button posts here
 * (Close my account, Stage 4 by the owner's 2026-12-15 ruling; plan §8; drawing frame 9). No sign-in: the token is the proof,
 * and it reached only the account's own mailbox. Opening the link changes nothing (an email scanner cannot use it); only
 * this press does. One use, 14 days (`undoClose`: a conditional reopen, then the snapshot put back, unban, Keep my plan).
 */
export const POST = withObservability(async (req: Request) => {
  if (!perIp.take(clientIpFrom(req))) return NextResponse.json({ error: W.failed, code: 'too_many_tries' }, { status: 429 });
  const body = await req.json().catch(() => ({})) as { token?: unknown };
  const token = typeof body.token === 'string' ? body.token : '';
  try {
    const result = await undoCloseNow(token, CLOSE_EMAILS);
    if (result.outcome !== 'reopened') return NextResponse.json({ code: 'spent' }, { status: 410 });
    return NextResponse.json({ ok: true, planPassed: result.plans.some(p => p.outcome === 'not_restored' && p.why === 'date_passed') });
  } catch (error) {
    return captureAndJson(error, { error: W.failed, code: 'failed' }, 500);
  }
}, { route: '/api/account/reopen' });
