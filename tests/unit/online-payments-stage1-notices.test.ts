import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode } from './_source-code.ts';
import { canRefundEventOnline, canRefundOnline } from '../../lib/online-payment-access.ts';
import { DISPUTE_EMAIL_WORDS } from '../../lib/online-payment-words.ts';
import { REFUND_WORDS } from '../../lib/club-event-refund-words.ts';

/**
 * Online payments, one standard — Stage 1 Session A: one set of alerts (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 1; owner
 * ruling N1 2026-12-11: who is told = the people who can refund that path's money, plus owners; only events widen).
 */

const PEOPLE = readCode('lib/money-notice-people.ts');
const LANDING = readCode('lib/online-payment-landing.ts');
const CARD = readCode('lib/club-event-card-server.ts');
const REFUND = readCode('lib/club-event-refund-server.ts');
const MOVE = readCode('lib/club-event-move-server.ts');
const NEEDS = readCode('lib/needs-attention.ts');

describe('C6 — one helper, one rule for who is told', () => {
  it('the people who can refund that path, plus the owners; the treasurer is never added for refunding', () => {
    assert.match(PEOPLE, /rows\.filter\(m => m\.role === 'owner' \|\| refunds\(m\)\)/);
    assert.match(PEOPLE, /path === 'tournament_team' \? canRefundOnline : path === 'league_signup' \? canRefundLeagueOnline : canRefundEventOnline/);
    assert.equal(canRefundOnline({ role: 'treasurer', capabilities: {} } as never, {} as never), false);
  });

  it('a failed read of the events group falls back to the owners, never to nobody, and never fails what the notice follows', () => {
    assert.match(PEOPLE, /if \(path !== 'event'\) throw e;[\s\S]*return orgOwnerUserIds\(org\.id\);/);
    assert.match(PEOPLE, /if \(org\) return await moneyNoticePeople\(org, 'event'\);\s*return await orgOwnerUserIds\(orgId\);[\s\S]*catch \(e\)[\s\S]*return \[\];/);
    // Every event caller skips the bell on an empty list: an empty list given to notify() would reach every member.
    assert.match(CARD, /const userIds = await eventMoneyPeople\(f\.org\.id\);\s*if \(!userIds\.length\) return;/);
    assert.match(REFUND, /const userIds = await eventMoneyPeople\(org\.id\);\s*if \(!userIds\.length\) return;/);
  });

  it('an event refunds through whoever opens Events (the same answer as every events route)', () => {
    assert.match(readCode('lib/online-payment-access.ts'), /export function canRefundEventOnline\(member: MemberAccessInput, org: EntitlementOrg\): boolean \{\s*return opensEvents\(member, org\);/);
    assert.equal(typeof canRefundEventOnline, 'function');
  });

  it('every path asks the helper; no list of its own is left', () => {
    assert.match(LANDING, /const refundPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'tournament_team'\);/);
    assert.match(LANDING, /const leagueRefundPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'league_signup'\);/);
    assert.match(LANDING, /const sponsorshipPeople = \(org: Organization\): Promise<string\[\]> => moneyNoticePeople\(org, 'sponsorship'\);/);
    assert.doesNotMatch(LANDING, /canRefundOnline\(m, org\)|canRefundLeagueOnline\(m, org\)/);
    for (const [name, src] of [['card', CARD], ['refund', REFUND], ['move', MOVE]] as const) {
      assert.doesNotMatch(src, /eventOwnerIds|\.eq\('role', 'owner'\)/, `${name}: no owners-only list`);
    }
    assert.match(CARD, /const userIds = await eventMoneyPeople\(f\.org\.id\);/);
    assert.match(REFUND, /const userIds = await eventMoneyPeople\(org\.id\);/);
    assert.match(MOVE, /const userIds = await eventMoneyPeople\(d\.org_id\);/);
  });

  it('a tournament’s "Payment received" keeps telling who it told (every member, staff scoped): N1 kept tournaments', () => {
    const fn = between(LANDING, 'async function tellPaymentReceived', 'function lostBookingFailed');
    assert.match(fn, /orgId: org\.id, tournamentId: op\.tournament_id \?\? undefined, eventType: 'payment_received',\s*title: W\.receivedTitle\(name\)/);
  });
});

describe('the event alerts (N1’s table)', () => {
  it('D1/A5: a landed event payment is the events group’s quiet notice, opening the sign-up, once', () => {
    const fn = between(LANDING, 'async function tellPaymentReceived', 'function lostBookingFailed');
    assert.match(fn, /if \(op\.flow === 'event'\) \{[\s\S]*?moneyNoticePeople\(org, 'event'\)[\s\S]*?eventType: 'payment_received',\s*title: W\.receivedTitle\(rec\.event_name as string\), body: W\.receivedBody\(amount, bank\),\s*link: eventNoticeHref\(org\.slug/);
    assert.match(between(LANDING, 'async function landEvent', 'async function afterEventLanding'), /await afterEventLanding\(op\.id, card\);\s*if \(!res\.already\) await tellPaymentReceived\(op\);/);
  });

  it('D3: a refund that did not reach the family is the shared pinned item, settled by its own refund', () => {
    assert.match(REFUND, /eventType: pinned \? 'card_refund_failed' : 'event_refund'/);
    assert.match(REFUND, /RW\.notice\.failedBody\(r\.amount_cents, !r\.emailed_at\), `failed:\$\{r\.id\}`, \{ refundId: r\.id \}\);/);
    assert.match(CARD, /eventType: accepted \? 'event_late_refund' : 'card_refund_failed'/);
    const fn = between(NEEDS, 'const eventRefundFailed: Resolver', 'const withdrawRequest: Resolver');
    assert.match(fn, /else if \(f\.status === 'succeeded'\) out\.set\(r\.id, said\(W\.eventRefundSettled/);
    assert.match(fn, /else out\.set\(r\.id, 'waiting'\);/);
    assert.match(between(NEEDS, 'const cardRefundFailed: Resolver', 'const out = new Map'), /rows\.filter\(r => meta\(r, 'clubEventRefundId'\)\)/);
  });

  it('B13/D2: a returned event debit raises its own pinned item once ever, to the events group', () => {
    assert.match(between(LANDING, 'async function markReturned', 'async function raiseEventDebitReturned'), /const emailed = released === true \? await sendEventDebitFailed\(opId\) : undefined;\s*await raiseEventDebitReturned\(opId, emailed\)/);
    const fn = between(LANDING, 'async function raiseEventDebitReturned', 'async function afterDebitBack');
    assert.match(fn, /hasRecentNotification\(op\.org_id as string, 'debit_returned', \{ onlinePaymentId: opId \}, '1970-01-01T00:00:00Z'\)/);
    assert.match(fn, /userIds: await moneyNoticePeople\(org, 'event'\), eventType: 'debit_returned'/);
    // /legal SHOULD 2: "emailed" is the send's result, not "there is an address".
    assert.match(fn, /emailed \?\? \(rec\.contact_email \? 'sent' : 'no-address'\)/);
    assert.match(readCode('lib/club-event-card-server.ts'), /\)\) \? 'sent' : 'failed';/);
    assert.match(fn, /link: eventNoticeHref\(org\.slug, rec\.event_id as string \| null, rec\.signup_id as string \| null\)/);
  });

  it('B14/D4: an event dispute gets the answerer’s copy, the desk copy, the email and the reminder', () => {
    const fn = between(LANDING, 'async function afterEventDispute', 'async function afterSponsorLanding');
    assert.match(fn, /if \(!d\.answered\) \{\s*await raiseOnce\(\{\s*org, userIds: answerer\.ids, eventType: 'card_disputed'/);
    assert.match(fn, /userIds: group\.filter\(id => !answerer\.ids\.includes\(id\)\), eventType: 'card_disputed'[\s\S]*?words\(answerer\.name \?\? 'The owner'\)/);
    assert.match(fn, /if \(!d\.opened_emailed_at\) await sendDisputeOpenedEmail\(org, op, d\);/);
    assert.match(fn, /userIds: \[\.\.\.new Set\(\[\.\.\.answerer\.ids, \.\.\.group\]\)\], eventType: 'card_dispute_lost'/);
    assert.match(between(LANDING, 'async function sendDisputeOpenedEmail', 'export async function sendDisputeReminders'), /const ev = op\.flow === 'event' \|\| op\.flow === 'camp' \? await eventDisputeFacts\(org, op\) : null;/);
  });

  it('the event dispute emails name the event and the reference, never anyone coming or a receipt', () => {
    const E = DISPUTE_EMAIL_WORDS.event;
    const lead = E.lead('The cardholder’s', 'Spring Camp', 'EV-7', 'December 11, 2026', '');
    assert.equal(lead, 'The cardholder’s bank is disputing a card payment for Spring Camp (sign-up reference EV-7, December 11, 2026).');
    assert.match(E.leadInquiry('The cardholder’s', 'Spring Camp', 'EV-7', 'December 11, 2026', ''), /Spring Camp \(sign-up reference EV-7, December 11, 2026\)\. Nothing has been taken\.$/);
    assert.doesNotMatch(readCode('lib/online-dispute-email.ts'), /ev\.contact/);
    for (const line of [lead, E.act, E.button, E.reminderLead('EV-7', 'Spring Camp', 'December 20, 2026 at 10:00 a.m.')]) assert.doesNotMatch(line, /receipt/i);
    const EMAIL = readCode('lib/online-dispute-email.ts');
    assert.match(EMAIL, /warmEmailButton\(ev \? M\.event\.button : M\.button\(p\.record\), p\.link\)/);
    assert.match(EMAIL, /\(inquiry \? M\.event\.reminderLeadInquiry : M\.event\.reminderLead\)\(ev\.ref, ev\.name, dueFull\)/);
  });

  it('B12/A1: a withdraw request and its 7-day reminder go to the events group and open the sign-up', () => {
    assert.match(REFUND, /link: eventNoticeHref\(org\.slug, event\.id, signup\.id\), metadata: \{ requestId \}/);
    assert.match(MOVE, /link: eventNoticeHref\(org\.slug as string, ev\.id, \(m\?\.signup_id as string \| null\) \?\? null\)/);
  });

  it('the debit words say the spots were released (never "still held")', () => {
    const body = REFUND_WORDS.notice.debitReturnedBody(4000, 'Thu, Dec 10', null, 'sent');
    assert.match(body, /spots were released/);
    assert.doesNotMatch(body, /held/i);
    assert.match(body, /The family was emailed\.$/);
    assert.match(REFUND_WORDS.notice.debitReturnedBody(4000, 'Thu, Dec 10', null, 'failed'), /couldn’t be sent, so let them know yourself\.$/);
    assert.match(REFUND_WORDS.notice.debitReturnedBody(4000, 'Thu, Dec 10', null, 'no-address'), /no address on the sign-up\.$/);
  });
});

describe('D5 — an alert opens the row it is about', () => {
  it('the event page opens a sign-up’s window from `signup=`, once, and drops the key', () => {
    const who = readCode('components/admin/kit/club/events/WhosComing.tsx');
    assert.match(who, /const signupParam = search\.get\('signup'\);\s*const handled = useRef<string \| null>\(null\);/);
    // Once per link, and again for a later link: the guard resets when the key leaves the address.
    assert.match(who, /if \(!signupParam\) \{ handled\.current = null; return; \}\s*if \(!data \|\| handled\.current === signupParam\) return;/);
    assert.match(who, /if \(s\) setOpen\(s\);\s*window\.history\.replaceState/);
    assert.match(PEOPLE, /signupId \? `\/\$\{orgSlug\}\/admin\/events\/\$\{eventId\}\?signup=\$\{signupId\}`/);
  });

  it('a tournament item opens the team (`team=`, read by the registrations page)', () => {
    assert.match(LANDING, /return op\.team_id \? `\$\{base\}&team=\$\{op\.team_id\}` : base;/);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx'), /const teamParam = searchParams\.get\('team'\);/);
  });
});

describe('B16 — an online payment that completes the fee tells the team', () => {
  const NOTICES = readCode('lib/team-payment-notices.ts');
  it('the landing calls the one announcer on a fresh landing that made the team paid', () => {
    assert.match(LANDING, /if \(fresh && \(landed as \{ becamePaid\?: boolean \} \| null\)\?\.becamePaid === true && op\.team_id\) await announceOnlineTeamPaid\(op\);/);
    assert.match(LANDING, /await announceTeamPaid\(\{ org, user: null \}, op\.team_id, null, undefined, \{ receiptTo \}\);/);
  });
  it('the address the receipt went to gets no second email, and the host bell is not doubled', () => {
    assert.match(NOTICES, /const receiptGotIt = !!online\?\.receiptTo && !!to && to\.trim\(\)\.toLowerCase\(\) === online\.receiptTo\.trim\(\)\.toLowerCase\(\);/);
    assert.match(NOTICES, /if \(!coachEmailBlock\(settings, 'payment', team\) && !receiptGotIt\) \{/);
    assert.match(NOTICES, /if \(online\) return;\s*await notify\(\{/);
  });
});
