import { NextResponse } from 'next/server';
import { captureAndJson, withObservability } from '@/lib/observability';
import { getSessionTwoStep } from '@/lib/api-auth';
import { createClient } from '@/lib/supabase-server';
import { requireFreshCode } from '@/lib/two-step-fresh';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { accountIsReachable } from '@/lib/account-reachable';
import { closeLinkState } from '@/lib/account-close-link';
import { closeAccountNow } from '@/lib/account-close-server';
import { CLOSE_EMAILS, closedPlanLines } from '@/lib/account-close-emails';
import { CLOSE_REFUSALS, type CloseRefusal } from '@/lib/account-close-words';
import { formatStoredDate } from '@/lib/timezone';

const MINUTE = 60_000;
/** A press of Close my account, per person (the code step has its own limit). */
const limiter = new FixedWindowRateLimiter(15 * MINUTE, 10);

const refuse = (code: CloseRefusal, status: number, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error: CLOSE_REFUSALS[code], code, ...extra }, { status });

/**
 * POST /api/account/close-by-link — Close my account from the public page's emailed link (Stage 5; plan §9.4; drawing frame
 * 12; S5-1 ruled 2026-12-15). The in-app route's twin (app/api/account/close/route.ts), with one difference: the proof.
 *
 *   - The proof is the emailed link: this session was opened by an emailed link to the account's address within the hour
 *     (lib/account-close-link.ts). A session signed in with a password is refused here and sent to the in-app close, which
 *     asks for the password again — otherwise this route would be a way around that re-check.
 *   - Two-step on: a code (or backup code) in the last 15 minutes, as everywhere (`requireFreshCode`). The confirm page asks
 *     for it first through the shipped sign-in code step, so nothing about the account shows to someone with only the email.
 *   - ⚖ A banned account is never closed here (plan §16: the undo would lift a support ban). The request route sends such an
 *     account nothing; this is the second lock.
 *
 * Then the engine, exactly as the app: `closeAccountNow(user, 'web_request', CLOSE_EMAILS)` — a club this person alone owns
 * refuses with its two ways out (12c), the closed email with the undo link goes last, and every session ends.
 */
export const POST = withObservability(async (req: Request) => {
  // The press sends JSON with `confirm: true`: a form posted from another page cannot (it would need a preflight this route
  // never answers). The cookie alone is not the press (/review 2026-12-15: the body-less in-app twin has a password instead).
  const body = req.headers.get('content-type')?.includes('application/json')
    ? await req.json().catch(() => null) as { confirm?: unknown } | null
    : null;
  if (body?.confirm !== true) return refuse('failed', 400);
  const state = await getSessionTwoStep();
  const mode = closeLinkState(state);
  if (mode === 'spent' || !state) return refuse('link_spent', 401);
  if (mode === 'password') return refuse('not_by_link', 403);
  const { user } = state;
  if (!accountIsReachable(user)) return refuse('banned', 403);
  if (!limiter.take(user.id)) return refuse('too_many_tries', 429);

  // A person with two-step off is never asked; one with it on typed the code on the confirm page (12b).
  const stale = await requireFreshCode();
  if (stale) return stale;

  try {
    const result = await closeAccountNow(user.id, 'web_request', CLOSE_EMAILS);
    if (result.outcome === 'refused') return refuse('sole_owner', 409, { clubs: result.clubs, waysOut: result.waysOut });
    if (result.outcome === 'already_closed') return refuse('in_progress', 409);

    // Every session has ended at the sign-in service; this browser's cookies go too, so it lands signed out.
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
}, { route: '/api/account/close-by-link' });
