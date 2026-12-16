import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { UNRECORDED_WORDS as U, notRecordedNotice, teamUnrecordedWhy } from '../../lib/online-payment-words.ts';
import { refusalMessage, type RefusalFacts } from '../../lib/team-pay-refusal.ts';

/**
 * Online payments, one standard — Stage 1 Session C: the refund door on a tournament team's record for a payment that
 * couldn't be recorded (O0-4; drawing ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html, R1–R6 ruled 2026-12-11) and the payer line
 * (P1, ruled 2026-12-11). ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 1.
 */

const LANDING = readCode('lib/online-payment-landing.ts');
const LIST = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamPayments.tsx');
const RECORD = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx');
const ROUTE = readCode('app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts');
const FACTS = readCode('lib/team-pay-facts.ts');
const SERVER = readCode('lib/team-payments-server.ts');

describe('the reason, in a plain sentence', () => {
  it('maps each refusal the landing can keep, and never shows the database text', () => {
    assert.equal(teamUnrecordedWhy('the team isn’t accepted'), 'The team was no longer accepted.');
    assert.equal(teamUnrecordedWhy('The team is no longer in the tournament.'), 'The team had been removed from the tournament.');
    assert.equal(teamUnrecordedWhy('Team not found'), 'The team had been removed from the tournament.');
    assert.equal(teamUnrecordedWhy('Stripe took 450 CAD, not the 463.35 CAD the page asked for'), 'Stripe took a different amount from what the pay page asked for.');
    assert.equal(teamUnrecordedWhy('Our team has no entry fee'), 'It was for the club’s own team, which has no entry fee.');
    assert.equal(teamUnrecordedWhy('deadlock detected'), 'We couldn’t work out why.');
    assert.equal(teamUnrecordedWhy(null), 'We couldn’t work out why.');
  });
});

describe('the staff item (R3, R4)', () => {
  it('gives its day and its plain reason, and opens the record with the confirm set (team + refund)', () => {
    assert.match(LANDING, /day: formatStoredDate\(paidAt, \{ withYear: false \}\), payer: null,/);
    assert.match(LANDING, /reason: teamUnrecordedWhy\(error\.message\), team: true, teamGone: !op\.team_id/);
    assert.match(LANDING, /link: overHref\(org, \{ id: op\.id, tournament_id: op\.tournament_id, team_id: op\.team_id \}\)/);
  });
  it('a deleted team’s item says the refund is from the tournament’s teams', () => {
    const base = { amount: '$463.35', bank: false, day: 'Dec 11', payer: null, forWhat: 'Entry', reason: 'x', team: true };
    assert.match(JSON.stringify(notRecordedNotice(base)), /from the team’s record or in Stripe/);
    assert.match(JSON.stringify(notRecordedNotice({ ...base, teamGone: true })), /from the tournament’s teams or in Stripe/);
    assert.match(JSON.stringify(notRecordedNotice({ ...base, team: false })), /Refund it to the card\./);
  });
});

describe('the record (R1, R3, R5, R6)', () => {
  it('reads the payments that never landed, and the refunded ones as history, never counting them', () => {
    assert.match(SERVER, /\.is\('landed_at', null\)\.in\('status', \['paid', 'partly_refunded', 'refunded'\]\)/);
    assert.match(readCode('app/api/admin/tournaments/[tournamentId]/registrations/payments/route.ts'), /listUnrecordedTeamPayments\(\{ teamId: teamId as string \}\)/);
    assert.doesNotMatch(LIST, /sumPaid\(unrecorded/);
  });
  it('sits in its own group between Received and Still due', () => {
    const received = LIST.indexOf('{W.received}');
    const group = LIST.indexOf('{UW.group}');
    const due = LIST.indexOf('{W.stillDue}');
    assert.ok(received > 0 && group > received && due > group);
  });
  it('the section opens for a team no longer accepted that holds one; such a team reads no summary and records nothing', () => {
    // A finished tournament adds a third reason: the hand-refund door (finished-tournament-hand-refund.test.ts).
    assert.match(RECORD, /\(liveMoney \|\| unrecordedHere \|\| finishedRefundDoor\)/);
    assert.match(RECORD, /\{liveMoney && <div className=\{styles\.payHead\}>/);
    assert.match(RECORD, /canRecord=\{canWrite && recordsPayments && liveMoney\}/);
  });
  it('the refund is behind the refund right, never while one is on its way or a dispute blocks it', () => {
    assert.match(LIST, /\{online\?\.refunds && unrecordedRefundable\(u\) && \(/);
    assert.match(LIST, /!u\.refunded && !u\.amountDiffers && u\.online\.refund !== 'pending' && !blocksRefund/);
    assert.match(LIST, /if \(online\.refunds && unrecordedRefundable\(u\)\) setUnrecRefund\(u\)/);
  });
  it('when Stripe took a different amount, no door here: the row and the R4 read send it to Stripe (/accounting C SHOULD 2)', () => {
    assert.match(LIST, /!u\.refunded && !u\.amountDiffers &&/);
    assert.match(SERVER, /amountDiffers: \(r\.land_error \?\? ''\)\.startsWith\('Stripe took'\)/);
    assert.match(ROUTE, /if \(found\.amountDiffers\) return json\(\{ error: UNRECORDED_WORDS\.inStripe \}, 409\)/);
  });
  it('the confirm refunds in full, with the fee, and every figure is what the card was charged', () => {
    assert.match(LIST, /action: 'refund', onlinePaymentId: p\.id, feeIncluded: true, reason: null, note: null/);
    assert.match(LIST, /formatPaymentMoney\(o\.totalCents \/ 100\)/);
    assert.match(LIST, /RW\.doneToast\(money\(p\.totalCents \/ 100\)/);
  });
});

describe('the confirm’s words', () => {
  it('a card refund names the card company, never a business-day count; a bank debit names its days', () => {
    const card = U.opening({ amount: '$463.35', day: 'Dec 11, 2026', bank: false, card: 'Visa •••• 4242', bankLast4: null, gone: null });
    assert.equal(card, '$463.35 was paid by card on Dec 11, 2026 but couldn’t go on this team’s record. It goes back to the card, Visa •••• 4242. The team’s card company decides when it shows.');
    assert.doesNotMatch(card, /business days/);
    assert.match(U.opening({ amount: '$285.00', day: 'Dec 11, 2026', bank: true, card: '', bankLast4: '6789', gone: null }), /bank account ending 6789\. It takes about 3 business days, and the team’s bank decides when it shows/);
  });
  it('a deleted team’s window names the tournament and says no email goes', () => {
    assert.match(U.opening({ amount: '$463.35', day: 'Dec 11, 2026', bank: false, card: 'Visa', bankLast4: null, gone: 'Harvest Classic' }), /, but the team has since been removed from Harvest Classic\./);
    assert.match(U.emailGone, /No email goes out, because the team has been removed/);
  });
});

describe('R4 — a deleted team’s payment opens over the Teams list', () => {
  it('the read is behind the same doors as the refund, and answers only a payment still to refund', () => {
    const get = ROUTE.slice(ROUTE.indexOf('export const GET'), ROUTE.indexOf('export const POST'));
    assert.ok(get.indexOf('canRefundOnline(') > 0 && get.indexOf('canRefundOnline(') < get.indexOf('listUnrecordedTeamPayments('));
    assert.match(get, /requireTournamentInOrg/);
    assert.match(get, /if \(!found \|\| found\.refunded\) return json/);
  });
});

describe('R2 — the team list chip', () => {
  it('reads what is still to refund per team, and shows the chip only while some is', () => {
    assert.match(readCode('app/api/registrations/route.ts'), /unrecorded_to_refund: unrecorded\.get\(r\.id\)\?\.toRefund \?\? 0/);
    assert.match(readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx'), /\(team\.unrecordedToRefund \?\? 0\) > 0 \? <RepChip tone="warn">\{UNRECORDED_WORDS\.listChip\}/);
  });
});

describe('P1 — the payer reads that the organizer will refund it', () => {
  const facts = (over: Partial<RefusalFacts> = {}): RefusalFacts => ({
    refusal: 'unrecorded_payment', teamName: 'Lakeshore Lightning 12U', teamStatus: 'rejected', totalPaid: 0,
    org: { name: 'Milton Minor' }, tournament: { name: 'Harvest Classic' }, unrecordedCents: 46335, ...over,
  });
  it('names the amount, the team’s record, the organizer and where questions go', () => {
    assert.equal(refusalMessage(facts({ clubContact: 'info@milton.example' })),
      'Your payment of $463.35 couldn’t be added to Lakeshore Lightning 12U’s record. Milton Minor will refund it. Questions? Write to info@milton.example.');
    assert.match(refusalMessage(facts())!, /Questions\? Contact Milton Minor\.$/);
    assert.doesNotMatch(refusalMessage(facts())!, /still being recorded/);
  });
  it('is checked before "not accepted" and "over", so a team no longer accepted reads it', () => {
    assert.ok(FACTS.indexOf("refusal = 'unrecorded_payment'") < FACTS.indexOf("refusal = 'not_accepted'"));
    assert.ok(FACTS.indexOf("refusal = 'unrecorded_payment'") < FACTS.indexOf("refusal = 'tournament_over'"));
  });
});

describe('review 2026-12-12: when Stripe took a different amount, and a team deleted after the alert', () => {
  it('the payer line names no figure, since the stored one is not what the card was charged', () => {
    assert.match(FACTS, /startsWith\('Stripe took'\)\) \? null/);
    const W = refusalMessage({ refusal: 'unrecorded_payment', teamName: 'Lakeshore Lightning 12U', teamStatus: 'rejected', totalPaid: 0, org: { name: 'Milton Minor' }, tournament: { name: 'Harvest Classic' }, unrecordedCents: null } as RefusalFacts);
    assert.ok(W?.startsWith('Your payment couldn’t be added to'), W ?? '');
  });
  it('the staff notice sends the refund to Stripe alone', () => {
    const n = notRecordedNotice({ amount: '$100.00', bank: false, day: null, payer: null, forWhat: 'x', reason: 'r', team: true, inStripeOnly: true });
    assert.match(JSON.stringify(n), /Refund it to the card in Stripe\./);
    assert.match(LANDING, /inStripeOnly: error\.message\.startsWith\('Stripe took'\)/);
  });
  it('the refund POST refuses it on the server too, not only the screen', () => {
    assert.match(ROUTE, /notRecorded && body\.action === 'refund' && String\(op\.land_error \?\? ''\)\.startsWith\('Stripe took'\)\) return json\(\{ error: UNRECORDED_WORDS\.inStripe \}, 409\)/);
  });
  it('an item that still names a deleted team opens the confirm over the Teams list', () => {
    const PAGE = readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx');
    assert.match(PAGE, /const teamGoneFromList = !!teamParam && hasLoadedInitial && !loading && !errorMsg && !regs\.some/);
    assert.match(PAGE, /\(teamParam && !teamGoneFromList\) \|\| !refundParam\) return;/);
    assert.match(PAGE, /if \(data\.refunds !== true\) \{ setGoneSaid\(UNRECORDED_WORDS\.goneNoAccount\); return; \}/);
  });
});
