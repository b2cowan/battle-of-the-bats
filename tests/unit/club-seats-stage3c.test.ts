/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLUB SEATS STAGE 3, SESSION 3C (owner rulings 5, 6 and 7 and ask H1, 2026-12-21; build prompt
 * docs/projects/active/CLUB_SEATS_STAGE3_BUILD_PROMPT.md "Session 3C").
 *
 *   1. The emailed code's arithmetic, as behaviour: a sealed challenge opens only under the server's key, unaltered; its six
 *      digits are fixed by it and match only themselves.
 *   2. The three steps ask for it, and ONLY for a person with no two-step; the fresh-code rule every other door uses is
 *      unchanged; the code in the window never reaches a production database or a real address; the code is never in a subject.
 *   3. Step down as owner: the order that can never leave a club without an owner, the code before the record, the record
 *      before the change, Leave never deletes the account, and the member save no longer changes an owner's own role.
 *   4. The words: one home, the drawing's lines, no "seat".
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { execSync } from 'node:child_process';
import { readCode } from './_source-code.ts';
import { digitsFor, digitsMatch, openChallenge, sealChallenge, type StepChallenge } from '../../lib/step-code-seal.ts';
import { maskEmail, CODE_AGAIN_WORDS } from '../../lib/code-again.ts';
import { emailedCodeShowsInWindow } from '../../lib/step-code-test-window.ts';
import { auditChangeSentence } from '../../lib/member-audit.ts';
import {
  STEP_DOWN_WORDS, longestStandingFirst, namesText, stepDownNoticeText,
} from '../../lib/owner-step-down.ts';

const KEY = 'k'.repeat(40);
const challenge = (over: Partial<StepChallenge> = {}): StepChallenge => ({
  u: 'user-1', s: 'session-1', o: 'org-1', st: 'make_admin', t: 'member-9', n: 'nonce-a', e: 1_800_000_000_000, ...over,
});

describe('1 · the emailed code: sealed, derived, never stored', () => {
  it('a sealed challenge opens unaltered under the server key', () => {
    const sealed = sealChallenge(KEY, challenge());
    assert.deepEqual(openChallenge(KEY, sealed), challenge());
  });
  it('another key, an altered payload, or a malformed string opens nothing', () => {
    const sealed = sealChallenge(KEY, challenge());
    assert.equal(openChallenge('x'.repeat(40), sealed), null);
    const [payload, seal] = sealed.split('.');
    const altered = Buffer.from(JSON.stringify(challenge({ t: 'member-OTHER' }))).toString('base64url');
    assert.equal(openChallenge(KEY, `${altered}.${seal}`), null, 'the target cannot be swapped under the same seal');
    assert.equal(openChallenge(KEY, payload), null);
    assert.equal(openChallenge(KEY, ''), null);
  });
  it('a step outside the three is refused even when sealed', () => {
    const sealed = sealChallenge(KEY, { ...challenge(), st: 'delete_club' as StepChallenge['st'] });
    assert.equal(openChallenge(KEY, sealed), null);
  });
  it('six digits, fixed by the challenge; spaces are forgiven; anything else fails', () => {
    const sealed = sealChallenge(KEY, challenge());
    const d = digitsFor(KEY, sealed);
    assert.match(d, /^\d{6}$/);
    assert.equal(digitsFor(KEY, sealed), d);
    assert.equal(digitsMatch(KEY, sealed, d), true);
    assert.equal(digitsMatch(KEY, sealed, `${d.slice(0, 3)} ${d.slice(3)}`), true);
    const wrong = String((Number(d) + 1) % 1_000_000).padStart(6, '0');
    assert.equal(digitsMatch(KEY, sealed, wrong), false);
    assert.equal(digitsMatch(KEY, sealed, `${d}0`), false);
    assert.equal(digitsMatch(KEY, sealed, ''), false);
  });
  it('a new nonce is a new code (Email a new code)', () => {
    const codes = new Set(Array.from({ length: 20 }, (_, i) => digitsFor(KEY, sealChallenge(KEY, challenge({ n: `n${i}` })))));
    assert.ok(codes.size >= 19, 'twenty nonces give (almost always) twenty codes');
  });
  it('the address is masked to its first letter and domain', () => {
    assert.equal(maskEmail('morgan@example.com'), 'm•••••@example.com');
    assert.equal(maskEmail('nope'), '•••••');
  });
  it('the window line is the drawing’s', () => {
    assert.equal(CODE_AGAIN_WORDS.emailLead('m•••••@example.com'),
      'You don’t use two-step sign-in, so we emailed a 6-digit code to m•••••@example.com. It works for 10 minutes.');
    assert.equal(CODE_AGAIN_WORDS.emailAgain, 'Email a new code');
  });
});

describe('2 · who is asked, and where', () => {
  it('the three steps ask for the emailed code right after the fresh-code check', () => {
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'),
      /requireFreshCode\(\) \?\? await requireEmailedCode\('make_admin', org, memberId\)/);
    assert.match(readCode('app/api/admin/members/invite/route.ts'),
      /requireFreshCode\(\) \?\? await requireEmailedCode\('make_admin', org, `invite:\$\{email\}`\)/);
    assert.match(readCode('app/api/admin/members/[memberId]/co-owner/route.ts'),
      /requireFreshCode\(\) \?\? await requireEmailedCode\('make_co_owner', org, target!\.id\)/);
    assert.match(readCode('app/api/admin/members/step-down/route.ts'),
      /requireFreshCode\(\) \?\? await requireEmailedCode\('step_down', org, org\.id\)/);
  });
  it('only these doors call it (every other code door keeps today’s rule)', () => {
    const hits = execSync('git grep --untracked -l "requireEmailedCode(" -- app lib', { encoding: 'utf8' }).trim().split('\n').sort();
    assert.deepEqual(hits, [
      'app/api/admin/members/[memberId]/co-owner/route.ts',
      'app/api/admin/members/[memberId]/route.ts',
      'app/api/admin/members/invite/route.ts',
      'app/api/admin/members/step-down/route.ts',
      'lib/step-code-server.ts',
    ]);
  });
  it('with two-step on, the emailed check stands aside; the fresh-code rule is unchanged', () => {
    assert.match(readCode('lib/step-code-server.ts'), /if \(state\.hasFactor\) return null;/);
    assert.match(readCode('lib/two-step-fresh.ts'), /if \(!state\.hasFactor\) return true;/);
  });
  it('the proof is taken by deleting it (used once), and only within its two minutes', () => {
    const src = readCode('lib/step-code-server.ts');
    assert.match(src, /\.from\('two_step_code_uses'\)\s*\.delete\(\)/);
    assert.match(src, /Date\.now\(\) - at <= STEP_PROOF_TTL_MS/);
    assert.match(src, /export const STEP_CODE_TTL_MS = 10 \* 60_000;/);
  });
  it('a challenge must be this person’s and this session’s; it is spent before the proof is written', () => {
    const src = readCode('lib/step-code-server.ts');
    assert.match(src, /c\.u !== state\.user\.id \|\| c\.s !== \(state\.sessionId \?\? ''\)/);
    const check = src.slice(src.indexOf('export async function checkEmailedCode'));
    assert.ok(check.indexOf('spendChallenge(c)') < check.indexOf('proofMark('), 'spent first, so a second tab cannot get a second proof');
  });
  it('no key or no reachable address refuses the step, never lets it through', () => {
    const src = readCode('lib/step-code-server.ts');
    assert.match(src, /if \(!key \|\| !to\) return refuse\(\{ challenge: null/);
  });
  it('the code in the window (follow-up ruling 1): a reserved test address on the DEV database, dev server and staging', () => {
    assert.match(readCode('lib/step-code-server.ts'), /const devCode = emailedCodeShowsInWindow\(to\) \? digits : undefined;/);
    const dev = { NEXT_PUBLIC_SUPABASE_URL: 'https://npgnrxaitgbtbtvvykto.supabase.co' };
    assert.equal(emailedCodeShowsInWindow('morgan@uat-rep-club.local', dev), true, 'dev server and staging read the same dev database');
    assert.equal(emailedCodeShowsInWindow('real.person@gmail.com', dev), false, 'never a real address');
    assert.equal(emailedCodeShowsInWindow('Morgan <morgan@uat-rep-club.local>', dev), true, 'a named reserved address');
  });
  it('the code in the window is never shown on production, an unknown or a custom-domain database (fails closed)', () => {
    const t = 'morgan@uat-rep-club.local';
    assert.equal(emailedCodeShowsInWindow(t, { NEXT_PUBLIC_SUPABASE_URL: 'https://qcttcboqysynwcdyghil.supabase.co' }), false, 'production');
    assert.equal(emailedCodeShowsInWindow(t, {}), false, 'no database named');
    assert.equal(emailedCodeShowsInWindow(t, { NEXT_PUBLIC_SUPABASE_URL: 'not a url' }), false, 'unparsable');
    assert.equal(emailedCodeShowsInWindow(t, { NEXT_PUBLIC_SUPABASE_URL: 'https://db.example-club.ca' }), false, 'a custom address hides the project');
    assert.equal(emailedCodeShowsInWindow(t, { NEXT_PUBLIC_SUPABASE_URL: 'https://npgnrxaitgbtbtvvykto.supabase.co.evil.test' }), false, 'host must match exactly');
  });
  it('one owner never demotes or removes another (follow-up ruling 2): the server refuses both, before anything is written', () => {
    const src = readCode('app/api/admin/members/[memberId]/route.ts');
    assert.match(src, /code: 'owner_row_peer'/);
    const del = src.slice(src.indexOf('export const DELETE'), src.indexOf('export const PATCH'));
    assert.match(del, /target\.role === 'owner' && target\.user_id !== ctx\.user\.id\) return anotherOwnerRowRefusal\(\)/);
    assert.ok(del.indexOf('anotherOwnerRowRefusal()') < del.indexOf('auth.admin.getUserById(target.user_id)'), 'refused before the removal');
    const patch = src.slice(src.indexOf('export const PATCH'));
    const role = patch.slice(patch.indexOf('if (roleChanging) {'));
    assert.match(role, /target\.role === 'owner' && target\.user_id !== ctx\.user\.id\) return anotherOwnerRowRefusal\(\)/);
    assert.ok(role.indexOf('anotherOwnerRowRefusal()') < role.indexOf('isAssignableRole('), 'refused before the role is looked at');
  });
  it('the code is never in the subject line', () => {
    assert.match(readCode('lib/step-code-server.ts'), /sendEmail\(to, 'Your FieldLogicHQ code', stepCodeHtml\(/);
  });
});

describe('3 · step down as owner', () => {
  const route = readCode('app/api/admin/members/step-down/route.ts');
  const post = route.slice(route.indexOf('export const POST'));
  it('who may, then the code, then the record, then the demote, then the count again', () => {
    const order = [
      "ctx.role !== 'owner'",
      "refuse('last_owner')",
      'requireFreshCode()',
      'writeOrgAuditFirst(',
      ".update({ role: 'admin' })",
      'remaining = await otherActiveOwners(',
    ].map(a => post.indexOf(a));
    order.forEach((at, i) => assert.ok(at > 0, `anchor ${i} moved`));
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'the steps are in order');
  });
  it('the demote is conditional on still being an active owner; a club left with none is put back', () => {
    assert.match(post, /\.eq\('role', 'owner'\)\.eq\('status', 'active'\)/);
    assert.match(post, /if \(!remaining \|\| remaining\.length === 0\) \{[\s\S]{0,300}\.update\(\{ role: 'owner', \.\.\.LEVEL_LIMIT_CLEARED, \.\.\.TOURNAMENT_LIMIT_CLEARED \}\)/);
    // A failed put-back is never quiet: the club may have no owner.
    assert.match(post, /if \(back\.error\) throw new Error\(/);
  });
  it('the record failing stops everything (no line, no change)', () => {
    assert.match(post, /if \(!recorded\) return refuse\('not_recorded'\);/);
  });
  it('Leave the club takes the membership and never the account', () => {
    assert.match(post, /removeMembershipKeepAccount\(org, me\.id, user\.id\)/);
    assert.doesNotMatch(route, /deleteUser/);
  });
  it('the billing email moves only when it is theirs; the card is never touched', () => {
    const server = readCode('lib/owner-step-down-server.ts');
    assert.match(server, /if \(!billed \|\| !same\(billed\.email, fromEmail\)\) return false;/);
    assert.match(server, /customers\.update\(billed\.customerId, \{ email: toEmail \}\)/);
    assert.doesNotMatch(server, /payment_method|invoice_settings|default_source/);
  });
  it('the member save refuses an owner changing their own role (the step-down is the one way)', () => {
    assert.match(readCode('app/api/admin/members/[memberId]/route.ts'),
      /if \(target\.user_id === ctx\.user\.id && ctx\.role === 'owner'\) \{[\s\S]{0,200}own_role_owner/);
  });
  it('the zero-owner guards on demote and remove stay', () => {
    const members = readCode('app/api/admin/members/[memberId]/route.ts');
    assert.match(members, /Cannot demote the last owner of the organization/);
    assert.match(members, /Cannot remove the last owner of the organization/);
  });
  it('the Audit log says what happened', () => {
    assert.equal(auditChangeSentence('role_changed', { before: 'owner', after: 'admin', steppedDown: true }), 'Stepped down as owner: now an Admin');
    assert.equal(auditChangeSentence('member_removed', { role: 'owner', steppedDown: true }), 'Stepped down as owner and left the club');
    assert.match(auditChangeSentence('role_changed', { stepDownPutBack: true }), /^Step-down put back/);
  });
  it('the longest-standing owner is first (a founding owner, with no acceptance date, before everyone)', () => {
    const rows = [
      { id: 'b', accepted_at: '2025-03-01T00:00:00Z', invited_at: null },
      { id: 'a', accepted_at: null, invited_at: null },
      { id: 'c', accepted_at: '2024-01-01T00:00:00Z', invited_at: null },
    ];
    assert.deepEqual(longestStandingFirst(rows).map(r => r.id), ['a', 'c', 'b']);
  });
});

describe('4 · the words', () => {
  it('the drawing’s lines', () => {
    assert.equal(STEP_DOWN_WORDS.door, 'Step down as owner…');
    assert.equal(STEP_DOWN_WORDS.lead('Kestrel Bay', ['Jordan Lee']),
      'You’ll stop being an owner of Kestrel Bay. Jordan Lee stays an owner. Choose what happens next.');
    assert.equal(STEP_DOWN_WORDS.onlyOwner, 'You’re the only owner. Make an Admin a co-owner first, then you can step down.');
    assert.equal(STEP_DOWN_WORDS.tellLine(['Jordan Lee']), 'We’ll email Jordan Lee that you stepped down, and send you a copy.');
  });
  it('the plan line names the move only when the email moves, and the longest-standing rule only with two or more', () => {
    const moves = STEP_DOWN_WORDS.plan({ charged: true, billedTo: 'morgan@example.com', others: ['Jordan Lee'], movesTo: 'Jordan Lee', pickedLongest: false });
    assert.match(moves, /^Plan & billing is billed to morgan@example\.com/);
    assert.match(moves, /The billing email moves to Jordan Lee\. If the card is yours, change it first\.$/);
    const stays = STEP_DOWN_WORDS.plan({ charged: true, billedTo: 'treasurer@club.ca', others: ['Jordan Lee'], movesTo: null, pickedLongest: false });
    assert.doesNotMatch(stays, /moves to/);
    const two = STEP_DOWN_WORDS.plan({ charged: true, billedTo: 'm@x.ca', others: ['Jordan Lee', 'Sam Ray'], movesTo: 'Jordan Lee', pickedLongest: true });
    assert.match(two, /moves to Jordan Lee, the longest-standing owner\./);
    assert.equal(STEP_DOWN_WORDS.plan({ charged: true, billedTo: null, others: ['Jordan Lee'], movesTo: null, pickedLongest: false }),
      'After you step down you can’t open Plan & billing; Jordan Lee can.');
    // A customer kept after a cancelled plan names no card (billing review, 2026-12-23).
    assert.equal(STEP_DOWN_WORDS.plan({ charged: false, billedTo: 'm@x.ca', others: ['Jordan Lee'], movesTo: null, pickedLongest: false }),
      'Plan & billing is billed to m@x.ca. After you step down you can’t open Plan & billing; Jordan Lee can.');
  });
  it('the two endings', () => {
    assert.equal(stepDownNoticeText({ then: 'admin', club: 'Kestrel Bay', owners: ['Jordan Lee'] }),
      'You’re now an Admin of Kestrel Bay. Jordan Lee is its owner. Plan & billing and the Audit log leave your sidebar. Jordan Lee can make you an owner again.');
    assert.equal(stepDownNoticeText({ then: 'leave', club: 'Kestrel Bay', owners: ['Jordan Lee'] }),
      'You left Kestrel Bay. Your account stays. Jordan Lee can invite you again.');
  });
  it('lists read as a person would say them', () => {
    assert.equal(namesText(['A']), 'A');
    assert.equal(namesText(['A', 'B']), 'A and B');
    assert.equal(namesText(['A', 'B', 'C']), 'A, B and C');
  });
  it('"seat" is never shown', () => {
    for (const file of ['lib/owner-step-down.ts', 'components/admin/kit/club/StepDownDialog.tsx', 'lib/code-again.ts']) {
      const words = readCode(file).split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      assert.doesNotMatch(words, /['`][^'`]*\bseat\b[^'`]*['`]/i, `${file} shows "seat"`);
    }
  });
});

describe('5 · /review 2026-12-23, pinned', () => {
  const route = readCode('app/api/admin/members/step-down/route.ts');
  const post = route.slice(route.indexOf('export const POST'));
  it('a demote that did not land is recorded as not done (the record was written first)', () => {
    assert.match(post, /if \(demoteError \|\| !demoted \|\| demoted\.length === 0\) \{\s*await recordStepDownUndone\(org\.id, user\.id, 'not_done'\);/);
    assert.equal(auditChangeSentence('role_changed', { before: 'owner', after: 'owner', stepDownNotDone: true }), 'Step-down didn’t happen: nothing changed');
    assert.equal(auditChangeSentence('role_changed', { stepDownPutBack: true, notCounted: true }), 'Step-down put back: the club’s owners couldn’t be counted');
  });
  it('a failed Leave still ends as an Admin: recorded, billing moved, owners told, then said plainly', () => {
    assert.match(post, /ended = 'admin';\s*await writeOrgAudit\(org\.id, user\.id, user\.id, 'role_changed',\s*\{ before: 'owner', after: 'admin', steppedDown: true, leaveUnfinished: true \}\);/);
    const told = post.indexOf('await tellOwnersOfStepDown('), unfinished = post.indexOf("code: 'left_unfinished'");
    assert.ok(told > 0 && unfinished > told, 'the owners are told before the left_unfinished answer');
    assert.match(readCode('components/admin/kit/club/StepDownDialog.tsx'), /if \(d\.code === 'left_unfinished'\) \{ setLanded\(/);
  });
  it('an owner whose account is closing is no one to hand the club to; the window promises a move only to a reachable owner', () => {
    const server = readCode('lib/owner-step-down-server.ts');
    assert.match(server, /hasOpenClosure\(r\.user_id\)/);
    assert.match(server, /billingMoves: same\(billed\?\.email, caller\.data\?\.user\?\.email\) && await movesToReachable\(otherOwners\[0\]\)/);
  });
  it('a re-spelled seal is refused; a spent challenge mints no new code', () => {
    const sealed = sealChallenge(KEY, challenge());
    assert.ok(openChallenge(KEY, sealed));
    const sig = sealed.slice(sealed.indexOf('.') + 1);
    assert.equal(openChallenge(KEY, `${sealed.slice(0, sealed.indexOf('.') + 1)}${sig}=`), null);
    assert.match(readCode('lib/step-code-server.ts'), /if \(await challengeSpent\(c\)\) return \{ ok: false, unsent: 'replaced' \};/);
  });
  it('an emailed-code ask never joins another window nor rides a code accepted a moment ago', () => {
    const provider = readCode('components/shared/CodeAgainProvider.tsx');
    assert.match(provider, /code !== TWO_STEP_EMAIL_CODE && now - \(page\(\)\.__flhqCodeAgainAcceptedAt \?\? 0\) < JUST_ACCEPTED_MS/);
    assert.match(provider, /if \(kind === 'email' \|\| pendingRef\.current\.kind === 'email'\) \{ resolve\(false\); return; \}/);
    assert.match(readCode('components/shared/CodeAgainWindow.tsx'), /if \(busy \|\| resending \|\| !value\.trim\(\)\) return;/);
  });
  it('the after notice is dropped when not picked up within a minute', () => {
    assert.match(readCode('lib/owner-step-down.ts'), /Date\.now\(\) - n\.at > STEP_DOWN_NOTICE_FRESH_MS/);
  });
});
