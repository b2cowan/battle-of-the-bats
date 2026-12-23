import 'server-only';
import { createHash, randomBytes } from 'crypto';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from './supabase-admin';
import { getSessionTwoStep } from './api-auth';
import { FixedWindowRateLimiter } from './rate-limit';
import { reachableEmail } from './account-reachable';
import { sweepOldCodeUses } from './two-step-codes';
import { isUndeliverableAddress } from './email-undeliverable';
import { sendEmail, stepCodeHtml } from './email';
import type { SessionTwoStep } from './two-step-session';
import { digitsFor, digitsMatch, openChallenge, sealChallenge, type StepChallenge as Challenge } from './step-code-seal';
import {
  TWO_STEP_EMAIL_CODE, maskEmail,
  type CodeAgainRefusal, type StepCodeRefusalBody, type StepCodeStep,
} from './code-again';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * AN EMAILED CODE FOR ANYONE WITHOUT TWO-STEP (Club seats Stage 3, ruling 5, owner 2026-12-21; build prompt Session 3C §1).
 *
 * The three steps that hand out a club's power — making an Admin (a role change or an invitation as Admin), making a
 * co-owner, stepping down as owner — call `requireEmailedCode()` right after `requireFreshCode()`:
 *
 *     const stale = await requireFreshCode() ?? await requireEmailedCode('make_admin', org, target);
 *
 * `requireFreshCode()` is unchanged (its answer still guards every other door: turning two-step off, deleting the club, …,
 * `tests/unit/two-step-part2.test.ts`). This check answers ONLY for a person with no authenticator (with one, the fresh-code
 * check has already decided), so with two-step on nothing changes.
 *
 * ⚖ STORES NOTHING NEW (start condition 6). No table, no column:
 *   - The code is DERIVED, never kept: a challenge names the person, their session, the club, the step, the target, a random
 *     nonce and an expiry, sealed with the server's two-step key (`TWO_STEP_CODE_KEY`, already on production since
 *     2026-11-15, a different purpose string so the two uses never meet). The six digits are a second keyed digest of the
 *     same challenge. The window holds the challenge; only the email holds the digits; without the key neither gives the other.
 *   - Single use: an accepted (or replaced) challenge is marked in `two_step_code_uses`, the table that already refuses an
 *     authenticator code used twice, with its `used_at` set to the code's expiry, so the 5-minute sweep keeps the mark until
 *     the code could no longer be used anyway. The sweep runs on every send and every check here too, not only when
 *     someone enters an authenticator code (/legal 2026-12-23).
 *   - The proof: once the code is accepted, a mark for (person, session, club, step, target) goes into the same table, and
 *     the door, sent again by the window, takes it by DELETING it — used once, within 2 minutes, then gone.
 *   - Rate limits as the authenticator's window has (per person, per server instance): ten tries in 15 minutes, and five
 *     codes sent in 15 minutes.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** A code works this long (ruling 5's drawing: "It works for 10 minutes"). */
export const STEP_CODE_TTL_MS = 10 * 60_000;
/** An accepted code's proof waits this long for the window to send the step again. */
export const STEP_PROOF_TTL_MS = 2 * 60_000;

const tries = new FixedWindowRateLimiter(15 * 60_000, 10);
const sends = new FixedWindowRateLimiter(15 * 60_000, 5);

/** What a step is, in the email's words ("Type this code in FieldLogicHQ to … in {club}"). */
const STEP_WHAT: Record<StepCodeStep, string> = {
  make_admin: 'make someone an Admin',
  make_co_owner: 'make an Admin a co-owner',
  step_down: 'step down as an owner',
};

function stepKey(): string | null {
  const key = (process.env.TWO_STEP_CODE_KEY ?? '').trim();
  return key.length >= 32 ? key : null;
}

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const challengeMark = (userId: string, nonce: string) => sha256(`${userId}:step-code:${nonce}`);
const proofMark = (userId: string, sessionId: string, orgId: string, step: StepCodeStep, target: string) =>
  sha256(`${userId}:step-proof:${sessionId}:${orgId}:${step}:${target}`);

/** Mark a challenge spent, until its code could no longer be used anyway. False when it was already spent. Throws on a
 *  failed write (the caller answers "not checked", never "accepted"). */
async function spendChallenge(c: Challenge): Promise<boolean> {
  const { error } = await supabaseAdmin.from('two_step_code_uses')
    .insert({ user_id: c.u, code_hash: challengeMark(c.u, c.n), used_at: new Date(c.e).toISOString() });
  if (!error) return true;
  if (error.code === '23505') return false;
  throw error;
}

/** Has this challenge been spent (accepted, or replaced by a newer code)? A failed read counts as spent (fails closed). */
async function challengeSpent(c: Challenge): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('two_step_code_uses').select('user_id')
    .eq('user_id', c.u).eq('code_hash', challengeMark(c.u, c.n)).maybeSingle();
  return !!error || !!data;
}

/** Make a challenge for this session and step, email its code, and answer the 401 the window opens on. */
async function issue(state: SessionTwoStep, orgId: string, orgName: string, step: StepCodeStep, target: string): Promise<NextResponse> {
  const key = stepKey();
  await sweepOldCodeUses().catch(e => console.error('[step-code] sweeping old marks failed:', e));
  const to = reachableEmail(state.user);
  const masked = state.user.email ? maskEmail(state.user.email) : null;
  const refuse = (body: Omit<StepCodeRefusalBody, 'code' | 'error'>) => NextResponse.json(
    { error: 'Type the code we emailed you to continue.', code: TWO_STEP_EMAIL_CODE, ...body } satisfies StepCodeRefusalBody,
    { status: 401 },
  );
  // No key on the server, or no address we may send to: no code can be made or sent, and the step is refused, never let
  // through (fails closed).
  if (!key || !to) return refuse({ challenge: null, to: masked, unsent: 'not_sent' });
  if (!sends.take(state.user.id)) return refuse({ challenge: null, to: masked, unsent: 'too_many_sends' });

  const sealed = sealChallenge(key, {
    u: state.user.id, s: state.sessionId ?? '', o: orgId, st: step, t: target,
    n: randomBytes(16).toString('hex'), e: Date.now() + STEP_CODE_TTL_MS,
  });
  const digits = digitsFor(key, sealed);
  try {
    // The person's own security mail, so it is FieldLogicHQ's (orgId null), like a password reset: a preview club's
    // refusal to mail must not leave its owner unable to make an Admin.
    const sent = await sendEmail(to, 'Your FieldLogicHQ code', stepCodeHtml({ code: digits, what: STEP_WHAT[step], orgName }), {
      kind: 'step_code', orgId: null, askedBy: state.user.id, timeoutMs: 15_000,
    });
    if (sent.status !== 'sent' && sent.status !== 'skipped') return refuse({ challenge: null, to: masked, unsent: 'not_sent' });
  } catch (e) {
    console.error('[step-code] the code email failed:', e);
    return refuse({ challenge: null, to: masked, unsent: 'not_sent' });
  }
  // ⚠ DEVELOPMENT ONLY, and only for a reserved test address (no inbox exists, so the email is never handed to the mail
  // service): the code rides in the answer so a walk on the dev server can type it. Never on a production build (staging
  // included), never for a real address (tests/unit/club-seats-stage3c.test.ts holds both conditions).
  const devCode = process.env.NODE_ENV === 'development' && isUndeliverableAddress(to) ? digits : undefined;
  return refuse({ challenge: sealed, to: masked, ...(devCode ? { devCode } : {}) });
}

/**
 * The emailed-code check for one of the three steps. null = go on; otherwise the 401 the window answers. Call it AFTER
 * `requireFreshCode()` (which has already answered for a person with two-step on) and after every other check of the door,
 * before its first write.
 *
 * `target` binds the code to what is being done: the membership being made an Admin or a co-owner, the address invited as
 * an Admin (lower case), or the club itself for a step-down.
 */
export async function requireEmailedCode(
  step: StepCodeStep,
  org: { id: string; name: string },
  target: string,
): Promise<NextResponse | null> {
  const state = await getSessionTwoStep();
  if (!state?.passed) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 });
  if (state.hasFactor) return null; // two-step on: the fresh-code check decided, unchanged
  // The proof the window's accepted code left for exactly this step, taken by deleting it (used once).
  const { data: taken, error } = await supabaseAdmin.from('two_step_code_uses')
    .delete()
    .eq('user_id', state.user.id)
    .eq('code_hash', proofMark(state.user.id, state.sessionId ?? '', org.id, step, target))
    .select('used_at');
  if (error) return NextResponse.json({ error: 'We couldn’t check your code just now. Try again in a moment.' }, { status: 503 });
  const at = taken?.[0]?.used_at ? new Date(taken[0].used_at as string).getTime() : null;
  if (at !== null && Date.now() - at <= STEP_PROOF_TTL_MS) return null;
  return issue(state, org.id, org.name, step, target);
}

export type EmailedCodeCheck = { ok: true } | { ok: false; refusal: CodeAgainRefusal };

/**
 * The window's check of an emailed code (the shared check route, `/api/auth/two-step/code-again`). Accepted: the challenge
 * is spent and the proof is left for the door. The challenge must be this person's, from THIS session, and unexpired.
 */
export async function checkEmailedCode(state: SessionTwoStep, sealed: unknown, typed: unknown): Promise<EmailedCodeCheck> {
  const key = stepKey();
  if (!key || typeof sealed !== 'string' || typeof typed !== 'string') return { ok: false, refusal: 'not_checked' };
  const c = openChallenge(key, sealed);
  if (!c || c.u !== state.user.id || c.s !== (state.sessionId ?? '')) return { ok: false, refusal: 'not_checked' };
  if (!tries.take(state.user.id)) return { ok: false, refusal: 'too_many_tries' };
  if (Date.now() > c.e) return { ok: false, refusal: 'code_expired' };
  if (!digitsMatch(key, sealed, typed)) return { ok: false, refusal: 'wrong_code' };
  await sweepOldCodeUses().catch(e => console.error('[step-code] sweeping old marks failed:', e));
  try {
    // Spent first: a second tab racing the same code gets "expired", never a second proof.
    if (!(await spendChallenge(c))) return { ok: false, refusal: 'code_expired' };
    const { error } = await supabaseAdmin.from('two_step_code_uses').upsert(
      { user_id: c.u, code_hash: proofMark(c.u, c.s, c.o, c.st, c.t), used_at: new Date().toISOString() },
      { onConflict: 'user_id,code_hash' },
    );
    if (error) throw error;
  } catch (e) {
    console.error('[step-code] recording the code failed:', e);
    return { ok: false, refusal: 'not_checked' };
  }
  return { ok: true };
}

export type ResendAnswer =
  | { ok: true; challenge: string; to: string | null; devCode?: string }
  | { ok: false; unsent: 'too_many_sends' | 'not_sent' | 'replaced' };

/**
 * "Email a new code": the same step, person, session, club and target as the challenge the window holds (sealed, so the
 * client can't change any of them), a new nonce and a new 10 minutes. The old code stops working.
 */
export async function resendEmailedCode(state: SessionTwoStep, sealed: unknown): Promise<ResendAnswer> {
  const key = stepKey();
  if (!key || typeof sealed !== 'string') return { ok: false, unsent: 'not_sent' };
  const c = openChallenge(key, sealed);
  if (!c || c.u !== state.user.id || c.s !== (state.sessionId ?? '')) return { ok: false, unsent: 'not_sent' };
  const { data: org } = await supabaseAdmin.from('organizations').select('id, name').eq('id', c.o).maybeSingle<{ id: string; name: string }>();
  if (!org) return { ok: false, unsent: 'not_sent' };
  // A challenge already used, or replaced from another window, mints nothing more (only the newest code works).
  if (await challengeSpent(c)) return { ok: false, unsent: 'replaced' };
  const answer = await issue(state, org.id, org.name, c.st, c.t);
  const body = await answer.json() as StepCodeRefusalBody;
  if (!body.challenge) return { ok: false, unsent: body.unsent ?? 'not_sent' };
  // Only the newest code works: the old one is spent (best effort; it would expire on its own).
  try { await spendChallenge(c); } catch { /* the old code still expires in its 10 minutes */ }
  return { ok: true, challenge: body.challenge, to: body.to, ...(body.devCode ? { devCode: body.devCode } : {}) };
}
