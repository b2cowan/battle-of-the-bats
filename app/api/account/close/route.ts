import { NextResponse } from 'next/server';
import { createClient as createPlainClient } from '@supabase/supabase-js';
import { captureAndJson, withObservability } from '@/lib/observability';
import { getSessionTwoStep } from '@/lib/api-auth';
import { createClient } from '@/lib/supabase-server';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { closeAccountNow } from '@/lib/account-close-server';
import { CLOSE_EMAILS, closedPlanLines } from '@/lib/account-close-emails';
import { accountHasPassword } from '@/lib/account-password';
import { CLOSE_REFUSALS, type CloseRefusal } from '@/lib/account-close-words';
import { formatStoredDate } from '@/lib/timezone';
import { accountIsReachable } from '@/lib/account-reachable';

const MINUTE = 60_000;
/** A press of Close my account, per person (the code window has its own limit). */
const limiter = new FixedWindowRateLimiter(15 * MINUTE, 10);

const refuse = (code: CloseRefusal, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error: CLOSE_REFUSALS[code], code, ...extra }, { status });

/**
 * POST /api/account/close { password? } — Close my account from the app (Stage 4; plan §8, §9.2; drawing frames 7 and 8).
 *
 * The person proves it is them in the last few minutes (§9.2): two-step on, a fresh code (the screen's own window asks for
 * it first; the product-wide window would too); two-step off, their password, checked on a client with NO cookies (the
 * password route's trap: a sign-in on the session's own client would replace it). A person with no password is refused
 * (they set one first, ruled 2026-12-14). Then the engine (`closeAccountNow`, all or nothing): a club this person alone owns
 * refuses with its two ways out; anything else that fails puts everything back and says try again (a plan Stripe would not
 * stop included: Stage 2 review). The closed email, with the only undo link, is the engine's last step.
 *
 * After a close every session has ended (the engine), and this device's cookies are cleared too.
 */
export const POST = withObservability(async (req: Request) => {
  const state = await getSessionTwoStep();
  if (!state?.passed) return refuse('not_signed_in', 401);
  const { user } = state;
  // A banned account (support's ban, or one already closed) cannot close again: closing would overwrite the ban and its undo link would lift it.
  if (!accountIsReachable(user)) return refuse('banned', 403);
  if (!limiter.take(user.id)) return refuse('too_many_tries', 429);

  if (state.hasFactor) {
    const stale = await requireFreshCode();
    if (stale) return stale;
  } else {
    if (!user.email || !(await accountHasPassword(user.id))) return refuse('no_password', 409);
    const body = await req.json().catch(() => ({})) as { password?: unknown };
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) return refuse('wrong_password', 400);
    const checker = createPlainClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: signedIn, error: pwErr } = await checker.auth.signInWithPassword({ email: user.email, password });
    if (signedIn?.session) {
      try { await checker.auth.signOut({ scope: 'local' }); } catch { /* it expires on its own within the hour */ }
    }
    if (pwErr || signedIn?.user?.id !== user.id) {
      if (pwErr?.code === 'over_request_rate_limit' || pwErr?.status === 429) return refuse('too_many_tries', 429);
      return refuse('wrong_password', 400);
    }
  }

  try {
    const result = await closeAccountNow(user.id, 'app', CLOSE_EMAILS);
    if (result.outcome === 'refused') return refuse('sole_owner', 409, { clubs: result.clubs, waysOut: result.waysOut });
    // Another close of this account is already open — a second press while the first still runs (its sessions have not
    // ended yet). That one may still fail and be put back, so this one never says "closed" (/review 2026-12-15).
    if (result.outcome === 'already_closed') return refuse('in_progress', 409);

    // Every session has ended at the sign-in service; this device's cookies go too, so it lands signed out.
    try {
      const supabase = await createClient();
      await supabase.auth.signOut({ scope: 'local' });
    } catch { /* the cookies hold a session that no longer exists; the next request clears them */ }

    const lines = await closedPlanLines(result.plans, result.paidFor).catch(() => ({ owned: [], paidFor: [], endedNow: [] as string[] }));
    return NextResponse.json({
      ok: true,
      until: formatStoredDate(result.purgeAfter, { withYear: true, longMonth: true }),
      email: user.email ?? null,
      plans: lines.owned,
      paidFor: lines.paidFor,
      endedNow: lines.endedNow,
    });
  } catch (error) {
    return captureAndJson(error, { error: CLOSE_REFUSALS.failed, code: 'failed' }, 500);
  }
}, { route: '/api/account/close' });
