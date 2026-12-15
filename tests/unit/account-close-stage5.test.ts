/**
 * CLOSE MY ACCOUNT, STAGE 5 — THE PUBLIC PAGE AND THE EMAILED LINK (plan §9.4, §10 tests 8 and 10, §16 "Stage 5 asks",
 * S5-1 to S5-3 ruled 2026-12-15).
 *
 * Pins:
 *   - TEST 8, NO-TELL: the request route answers every address with the same body, the same status and the same timing —
 *     forgot-password's three limiters at the same budgets, its 2-second floor in a `finally`, one success answer; the page
 *     shows the same "check your email" for every 200 and reads nothing from the body.
 *   - The link: the sign-in service's RECOVERY link (it refuses an unknown address and never makes an account; a magic link
 *     would make one), wrapped in our tap page, followed only on a press.
 *   - ⚖ A banned account (a support ban, or one already closed) is sent nothing, and the confirm route refuses it before the
 *     engine (plan §16: the undo would lift the ban).
 *   - The confirm acts only for a session an emailed link opened within the hour; a password session is sent to the app.
 *   - Opening the confirm page changes nothing: the close is a press.
 *   - Test 10: the new words name no price or plan.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';
import { arrivedByEmailLink, closeLinkState, CLOSE_LINK_MINUTES } from '../../lib/account-close-link.ts';
import { emailLinkSignedInAt } from '../../lib/two-step-session.ts';
import { accountIsReachable } from '../../lib/account-reachable.ts';
import { CLOSE_LINK_WORDS, CLOSE_REQUEST_EMAIL_WORDS, CLOSE_REQUEST_WORDS } from '../../lib/account-close-words.ts';

const NOW = Date.UTC(2026, 11, 15, 18, 0, 0);
const MIN = 60_000;

describe('the emailed link’s hour (S5-1)', () => {
  it('an emailed link marks the session `otp`; a password sign-in does not', () => {
    const t = Math.floor(NOW / 1000) - 600;
    assert.equal(emailLinkSignedInAt({ amr: [{ method: 'otp', timestamp: t }] }), t * 1000);
    assert.equal(emailLinkSignedInAt({ amr: [{ method: 'password', timestamp: t }] }), null);
    assert.equal(emailLinkSignedInAt({ amr: [{ method: 'otp', timestamp: t }, { method: 'totp', timestamp: t + 60 }] }), t * 1000, 'a code typed after keeps the link');
    assert.equal(emailLinkSignedInAt(null), null);
  });

  it('within the hour it counts; after it, or further in the future than the clock allowance, it never does', () => {
    assert.equal(CLOSE_LINK_MINUTES, 60);
    assert.equal(arrivedByEmailLink({ emailLinkAt: NOW - 59 * MIN }, NOW), true);
    assert.equal(arrivedByEmailLink({ emailLinkAt: NOW - 61 * MIN }, NOW), false);
    assert.equal(arrivedByEmailLink({ emailLinkAt: NOW + 1000 }, NOW), true, 'the sign-in service’s clock a second ahead (dev, 2026-12-15)');
    assert.equal(arrivedByEmailLink({ emailLinkAt: NOW + 5 * MIN }, NOW), false);
    assert.equal(arrivedByEmailLink({ emailLinkAt: null }, NOW), false);
    assert.equal(arrivedByEmailLink(null, NOW), false);
  });

  it('the confirm page’s four states', () => {
    assert.equal(closeLinkState(null, NOW), 'spent');
    assert.equal(closeLinkState({ emailLinkAt: null, passed: true }, NOW), 'password', 'a password session goes to the in-app close');
    assert.equal(closeLinkState({ emailLinkAt: NOW - 2 * 60 * MIN, passed: true }, NOW), 'spent', 'a link past its hour reads as expired, not as a password session');
    assert.equal(closeLinkState({ emailLinkAt: NOW - 5 * MIN, passed: false }, NOW), 'code', '12b: two-step on, no code yet');
    assert.equal(closeLinkState({ emailLinkAt: NOW - 5 * MIN, passed: true }, NOW), 'ready');
  });
});

describe('test 8: the request route never says whether an account exists', () => {
  const route = readCode('app/api/account/close-request/route.ts');
  const forgot = readCode('app/api/auth/forgot-password/route.ts');

  it('forgot-password’s three limiters, at the same budgets, taken for every address', () => {
    for (const limiter of [
      'const ipLimiter = new FixedWindowRateLimiter(15 * MINUTE, 10);',
      'const emailLimiter = new FixedWindowRateLimiter(60 * MINUTE, 3);',
      'const globalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 60);',
    ]) {
      assert.ok(route.includes(limiter), limiter);
      assert.ok(forgot.includes(limiter), `forgot-password still has ${limiter}`);
    }
    assert.match(route, /if \(!ipLimiter\.take\(clientIpFrom\(req\)\) \|\| !emailLimiter\.take\(email\) \|\| !globalLimiter\.take\('global'\)\)/);
  });

  it('one success answer, every path held to the floor (the found path in a finally)', () => {
    assert.equal(route.match(/NextResponse\.json\(\{ ok: true \}\)/g)?.length, 2, 'the empty address and the rest: the same body');
    assert.match(route, /if \(!email\) \{\s*await holdUntilFloor\(startedAt\);/);
    assert.match(route, /try \{\s*await sendCloseLink\(req, email\);\s*\} catch[\s\S]{0,200}\} finally \{[\s\S]{0,200}await holdUntilFloor\(startedAt\);\s*\}/);
    assert.doesNotMatch(route, /status: (?!429)\d+/, 'no status but the limiter’s, which runs for every address');
  });

  it('a recovery link (never a magic link, which would make an account), wrapped in the tap page', () => {
    assert.match(route, /generateLink\(\{\s*type: 'recovery',/);
    assert.doesNotMatch(route, /magiclink/);
    assert.match(route, /\$\{origin\}\$\{CLOSE_OPEN_PATH\}\?link=\$\{encodeURIComponent\(data\.properties\.action_link\)\}/);
  });

  it('⚖ a banned or closed account is sent nothing, before the send; the send is awaited', () => {
    const ask = route.indexOf('if (!accountIsReachable(data.user)) return;');
    const send = route.indexOf('await sendEmail(');
    assert.ok(ask > 0 && send > ask, 'the reachable check comes before the send');
    assert.equal(accountIsReachable({ email: 'a@x.ca', banned_until: '2999-01-01T00:00:00Z' }), false, 'a support ban');
    assert.equal(accountIsReachable({ email: 'a@x.ca', banned_until: null }), true);
  });

  it('the page shows the same "check your email" for every answer and reads nothing from it', () => {
    const page = readCode('app/(consumer)/auth/close-account/CloseRequestClient.tsx');
    assert.match(page, /if \(res\.status === 429\) \{ setStatus\('limited'\); return; \}\s*if \(!res\.ok\) throw[^\n]*\n\s*setStatus\('sent'\);/);
    assert.doesNotMatch(page, /res\.json\(/, 'nothing in the body could tell');
    assert.match(CLOSE_REQUEST_WORDS.sent.before, /^If an account exists for $/);
  });
});

describe('the confirm route: the link, the code, never a banned account', () => {
  const route = readCode('app/api/account/close-by-link/route.ts');
  it('the link’s hour first, then the ban, then the fresh code, then the engine with web_request', () => {
    const at = (s: string) => { const i = route.indexOf(s); assert.ok(i > 0, s); return i; };
    const order = [
      "if (body?.confirm !== true) return refuse('failed', 400);",
      'const mode = closeLinkState(state);',
      "if (mode === 'password') return refuse('not_by_link', 403);",
      "if (!accountIsReachable(user)) return refuse('banned', 403);",
      'const stale = await requireFreshCode();',
      "closeAccountNow(user.id, 'web_request', CLOSE_EMAILS)",
    ].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  });
});

describe('opening a page changes nothing; only a press acts', () => {
  it('the tap page follows the link on a press, never as an href', () => {
    const tap = readCode('app/(consumer)/auth/close-account/open/page.tsx');
    assert.match(tap, /const link = authActionLink\(searchParams\.get\('link'\)\);/);
    assert.match(tap, /onClick=\{\(\) => \{ window\.location\.href = link; \}\}/);
    assert.doesNotMatch(tap, /href=\{link\}/);
  });
  it('the confirm page sends the close only from its button', () => {
    const confirm = readCode('app/(consumer)/auth/close-account/confirm/CloseConfirmClient.tsx');
    assert.doesNotMatch(confirm, /useEffect/);
    assert.equal(confirm.match(/fetch\('\/api\/account\/close-by-link'/g)?.length, 1);
    assert.match(confirm, /onClick=\{\(\) => void close\(\)\}/);
  });
  it('an expired close link returns to the close pages, not sign-in', () => {
    const callback = readCode('app/(consumer)/auth/callback/page.tsx');
    assert.match(callback, /if \(headed && headed\.split\('\?'\)\[0\] === CLOSE_CONFIRM_PATH\) \{\s*router\.replace\(headed\);/);
  });
});

describe('test 10: no price or plan name in Stage 5’s words', () => {
  it('the request page, the link’s pages and the email', () => {
    const words = JSON.stringify([CLOSE_REQUEST_WORDS, CLOSE_LINK_WORDS, CLOSE_REQUEST_EMAIL_WORDS, CLOSE_REQUEST_EMAIL_WORDS.notYou('x'), CLOSE_LINK_WORDS.soleOwnerLead(['A'])]);
    assert.doesNotMatch(words, /\$\d|\bPremium\b|\bTournament\b|\bLeague\b|\bper (month|year)\b|\bupgrade\b/i);
  });
});
