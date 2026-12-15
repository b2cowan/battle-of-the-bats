import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { accountIsReachable, reachableEmail } from '../../lib/account-reachable.ts';
import { filesUnder, functionBody, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SENDERS SKIP A CLOSED ACCOUNT — Close my account, Stage 2, §10 test 11 (the census of plan §17, 2026-12-14).
 *
 * A closed account keeps its email for 14 days and its settings rows, so anything that reaches a person BY ACCOUNT would
 * still mail, bell or buzz them. The census sorted every sender:
 *   · DROPS — reaches people only through a row the close switches off (an active membership, an active staff seat, an
 *     active free-team seat, a verified family link, an active chat seat); a closed person is already gone. Most senders.
 *   · BY ACCOUNT — a stored user id, a list handed to notify(), an owner column, an address looked up in the sign-in service.
 *     These now ask ONE check, `accountIsReachable` / `reachableEmail` (lib/account-reachable.ts): banned or wiped = nothing.
 *   · Push needs nothing more: every web push address goes at close (removeAccountAlertAddresses).
 *
 * The guard: a file in app/ or lib/ that both SENDS (an email, a bell, a push) and LOOKS AN ACCOUNT UP (getUserById,
 * generateLink, findAuthUserByEmail) must ask the check, or be on REVIEWED below with the reason it needs none. A new sender
 * that resolves by account fails here until someone decides. ⚠ What it cannot see: a file that sends to an account another
 * file looked up — which is why notify() itself asks (its explicit-list path is the main road by id).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SINK = /\b(sendEmail|sendEmailBatch|sendTransactionalEmail|sendTwoStepEmail|sendWebPush|sendFamilyEmail|sendFamilyEmailBatch|sendFamilyServiceBatch|sendMarketingEmail|sendEventMail|sendExistingAccountInvite|notify)\s*\(|from\('notifications'\)\s*\.insert\(/;
const BY_ACCOUNT = /auth\.admin\.getUserById\(|\.generateLink\(|findAuthUserByEmail\(|findAuthUserIdByEmail\(/;
const ASKS = /\b(accountIsReachable|reachableEmail)\b/;

/** Files that send and look an account up but need no check, each with why (read 2026-12-14, Stage 2 census). */
const REVIEWED: Readonly<Record<string, string>> = {
  'lib/account-close-emails.ts': 'the closed email (13a) goes to the CLOSING person on purpose, after the ban: it carries the only undo link (Stage 4, plan §8). It reads the raw address because the reachable check would answer nothing for a banned account',
  'app/api/admin/members/invite/route.ts': 'an existing account goes to sendExistingAccountInvite, which asks (its `account` argument); a new address has no account yet',
  'lib/chat-service.ts': 'the account read names a sender; recipients are active chat seats (chat_room_members active), which the close flips to removed',
  'lib/club-domain-tick-deps.ts': 'the owner comes from orgOwnerUserIds (active owners only)',
  'lib/club-group-email.ts': 'recipients come from membership rows in (active, invited); the close flips both to suspended',
  'lib/family-availability-remind.ts': 'recipients come from verified family links; the close revokes them',
  'lib/online-payment-landing.ts': 'recipients come from active memberships (activeMembers / disputeAnswerer)',
  'lib/team-coach-notices.ts': 'recipients are active free-team seats (basic_coach_team_users active); the invited-coach email requires an active seat',
  'lib/two-step-emails.ts': 'board recipients are active memberships (boardRecipients)',
};

/** The by-account senders the census found, each fixed to ask: a regression here re-opens a road to a closed person. */
const FIXED: Readonly<Record<string, string>> = {
  'lib/notify.ts': 'reachableEmail(data?.user)',
  'lib/portal-free-time-reminders.ts': 'reachableEmail(u?.user)',
  'lib/purchase-details-server.ts': 'reachableEmail(u)',
  'app/api/register/route.ts': 'reachableEmail(data?.user)',
  'lib/two-step-support-reset.ts': 'reachableEmail(got?.user)',
  'lib/two-step-club-reset-run.ts': 'accountIsReachable(got?.user)',
  'app/api/admin/members/[memberId]/route.ts': 'reachableEmail(targetAuthUser)',
  'app/api/auth/forgot-password/route.ts': 'accountIsReachable(data.user)',
  'app/api/account/close-request/route.ts': 'accountIsReachable(data.user)', // Stage 5: a banned account is sent no close link
  'app/api/auth/resend-verification/route.ts': 'accountIsReachable(user)',
  'app/api/platform-admin/users/[id]/reset/route.ts': 'accountIsReachable(data.user)',
  'lib/invite-links.ts': 'accountIsReachable(p.account)',
};

const sourceFiles = () => [...filesUnder('app', '.ts'), ...filesUnder('lib', '.ts')].filter(f => !/\.test\.ts$/.test(f));

describe('the one check (lib/account-reachable.ts)', () => {
  const now = new Date('2026-12-14T15:00:00Z');
  it('a banned account (closed, or banned by support) and a wiped one are sent nothing; an unbanned one is', () => {
    assert.equal(accountIsReachable({ email: 'pat@example.com', banned_until: '2036-12-12T00:00:00Z' }, now), false);
    assert.equal(accountIsReachable({ email: 'closed-u1@closed.invalid' }, now), false);
    assert.equal(accountIsReachable({ email: 'pat@example.com', banned_until: '2026-01-01T00:00:00Z' }, now), true, 'a ban that ran out (undo sets none)');
    assert.equal(accountIsReachable({ email: 'pat@example.com', banned_until: null }, now), true);
    assert.equal(accountIsReachable(null, now), false);
    assert.equal(reachableEmail({ email: 'pat@example.com' }, now), 'pat@example.com');
  });
});

describe('every sender that reaches a person by account skips a closed one (test 11)', () => {
  it('no new by-account sender goes unexamined', () => {
    const unexamined: string[] = [];
    for (const file of sourceFiles()) {
      const code = readCode(file);
      if (!SINK.test(code) || !BY_ACCOUNT.test(code) || ASKS.test(code)) continue;
      if (!(file in REVIEWED)) unexamined.push(file);
    }
    assert.deepEqual(unexamined, [], 'ask accountIsReachable / reachableEmail before sending, or add the file to REVIEWED with why it needs none');
  });

  it('the reviewed list holds no file that no longer needs it (a stale excuse hides the next sender)', () => {
    for (const file of Object.keys(REVIEWED)) {
      const code = readCode(file);
      assert.ok(SINK.test(code) && BY_ACCOUNT.test(code) && !ASKS.test(code), `${file} no longer needs its REVIEWED entry`);
    }
  });

  for (const [file, call] of Object.entries(FIXED)) {
    it(`${file} asks before it sends`, () => {
      assert.ok(readCode(file).includes(call), `${file} lost ${call}`);
    });
  }

  it('notify() asks on BOTH roads: the explicit list and every active member', () => {
    const notify = readCode('lib/notify.ts');
    assert.equal(notify.split('reachableEmail(').length - 1, 2);
  });
});

describe('a closed account is the wipe\'s: no other door deletes it (plan §8)', () => {
  it('staff "Delete this person" refuses an open closure, asked before the record check and anything permanent', () => {
    const route = readCode('app/api/platform-admin/users/[id]/delete/route.ts');
    const body = route.slice(route.indexOf('export const DELETE'));
    const closure = body.indexOf('hasOpenClosure(id)');
    assert.ok(closure > 0, 'the delete asks whether the account is being closed');
    assert.ok(closure < body.indexOf('accountHasRecords(id)'));
    assert.ok(closure < body.indexOf('cleanupBasicCoachTeamsForUserDeletion(id)'));
    assert.ok(closure < body.indexOf('deleteUser(id)'));
    assert.match(body, /if \(closing\) \{\s*return NextResponse\.json\([\s\S]*?status: 409/);
  });

  it('Remove member never deletes the account of a person who closed it: only the club\'s row goes', () => {
    const route = readCode('app/api/admin/members/[memberId]/route.ts');
    assert.match(route, /hasOpenClosure\(target\.user_id\)/);
    assert.match(route, /if \(keep\.reason \|\| closing\) \{/);
  });

  it('the closure check counts only an OPEN closure and fails closed', () => {
    const body = functionBody(readCode('lib/account-close-server.ts'), 'hasOpenClosure');
    assert.match(body, /\.eq\('state', 'closed'\)/);
    assert.match(body, /if \(error\) throw/);
    assert.match(body, /if \(count == null\) throw/);
  });
});
