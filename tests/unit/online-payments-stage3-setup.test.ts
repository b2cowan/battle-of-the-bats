import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { between, readCode, readSource } from './_source-code.ts';
import { cardsOff, staffPayoutsState, type PayoutsStaffRead, type PayoutsStaffState } from '../../lib/online-payment-staff-state.ts';
import type { PayoutsAccountFacts } from '../../lib/online-payment-account.ts';
import { PAYOUTS_WORDS, TERMS_WORDS, payoutsWords } from '../../lib/online-payment-words.ts';
import { PAID_WORDS } from '../../lib/club-event-paid-words.ts';
import { REFUND_WORDS as EVENT_REFUND_WORDS } from '../../lib/club-event-refund-words.ts';
import { TEAM_BILL_WORDS } from '../../lib/club-event-team-bill-words.ts';
import { EVENT_SETTINGS_WORDS } from '../../lib/event-settings-words.ts';
import { PRICE_WORDS } from '../../lib/house-league-money-words.ts';
import { priceRefundReach, type LeagueMoneyLine } from '../../lib/league-money.ts';

/**
 * Online payments, one standard — Stage 3 Session B, set-up you can find (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 3, the
 * drawing ruled 2026-12-12, "Stage 3 kept sentences"). The rulings this pins: the staff read returns the state and nothing
 * else (U3); the staff line shows only while cards are off (Ask 3); the owner's Events line only while not set up (D28); the
 * refund-policy pause is told to the owners only (U5); "Mark paid" leaves a team record that has a fee line (Ask 5).
 */

const facts = (over: Partial<PayoutsAccountFacts> = {}): PayoutsAccountFacts => ({
  stripeAccountId: 'acct_1', livemode: false, cardPayments: 'active', cardPaymentsReason: null,
  onboardingFinishedAt: '2026-11-01T00:00:00Z', requirementsDue: [], requirementsDeadline: null,
  disconnectedAt: null, feePayer: 'family', refundPolicy: 'Refunded in full until a week before.',
  bankDebit: 'active', feeSetting: null,
  ...over,
} as PayoutsAccountFacts);

describe('U3 — the staff read is the state and its reason, nothing else', () => {
  it('reads each state in the treasurer line’s order', () => {
    const on = { planOffers: true };
    assert.equal(staffPayoutsState(null, on), 'not_set_up');
    assert.equal(staffPayoutsState(facts(), on), 'taking');
    assert.equal(staffPayoutsState(facts({ disconnectedAt: '2026-11-20T00:00:00Z' }), on), 'disconnected');
    assert.equal(staffPayoutsState(facts(), { planOffers: false }), 'plan_ended');
    assert.equal(staffPayoutsState(facts({ refundPolicy: '' }), on), 'policy');
    assert.equal(staffPayoutsState(facts({ cardPayments: 'restricted', cardPaymentsReason: 'requirements_past_due', requirementsDue: ['x'] }), on), 'paused');
    assert.equal(staffPayoutsState(facts({ requirementsDue: ['x'], requirementsDeadline: '2027-01-04T00:00:00Z' }), on), 'still_on');
    assert.equal(staffPayoutsState(facts(), { planOffers: true, eventTermsClosed: true }), 'event_terms');
    // Stripe's deadline open but cards working: priced event sign-ups are still closed for unagreed terms (readEventCardClub's order).
    assert.equal(staffPayoutsState(facts({ requirementsDue: ['x'] }), { planOffers: true, eventTermsClosed: true }), 'event_terms');
    // Paused wins over the event terms: the club is already off.
    assert.equal(staffPayoutsState(facts({ refundPolicy: '' }), { planOffers: true, eventTermsClosed: true }), 'policy');
  });

  it('the route answers exactly four fields, and only to people who refund in that program or can see payouts', () => {
    const route = readCode('app/api/admin/payouts/state/route.ts');
    const read = between(route, 'const read: PayoutsStaffRead = {', '};');
    const keys = [...read.matchAll(/^\s{4}(\w+):/gm)].map(m => m[1]).sort();
    assert.deepEqual(keys, ['disconnectedOn', 'isOwner', 'policyElsewhere', 'state']);
    const shape: Record<keyof PayoutsStaffRead, true> = { state: true, isOwner: true, disconnectedOn: true, policyElsewhere: true };
    assert.deepEqual(Object.keys(shape).sort(), keys);
    for (const name of ['canRefundOnline', 'canRefundLeagueOnline', 'canRefundEventOnline', 'canSeePayouts']) assert.match(route, new RegExp(name));
    assert.match(route, /if \(!CAN_REFUND\[program\]\(member, ctx\.org\) && !canSeePayouts\(member, ctx\.org\)\) return forbidden\(\);/);
    assert.doesNotMatch(route, /terms_agreed_by|bank_last4|requirements_deadline|requirementsDeadline/);
  });

  it('the card’s own read was not widened', () => {
    const card = readCode('app/api/admin/payouts/route.ts');
    assert.match(card, /if \(!canSeePayouts\(member, ctx\.org\)\) return forbidden\(\);/);
  });
});

describe('Ask 3 — the staff line shows only while cards are off', () => {
  it('nothing on a working day, nothing while not set up', () => {
    for (const s of ['not_set_up', 'setting_up', 'taking', 'still_on'] as PayoutsStaffState[]) assert.equal(cardsOff(s), false, s);
    for (const s of ['paused', 'policy', 'disconnected', 'plan_ended', 'event_terms'] as PayoutsStaffState[]) assert.equal(cardsOff(s), true, s);
  });

  it('the component gates the staff branch on cardsOff, and the owner never reads it', () => {
    const line = readCode('components/admin/kit/club/PayoutsStatusLine.tsx');
    assert.match(line, /if \(!staff \|\| staff\.isOwner \|\| !cardsOff\(staff\.state\)\) return null;/);
    // The two reads go out together (no 403-first waterfall); the owner's branch returns before the staff gate is reached.
    assert.match(line, /Promise\.all\(\[loadPayouts\(orgSlug\), program \? loadPayoutsState\(orgSlug, program\)/);
    assert.ok(line.indexOf('if (view?.isOwner) {') < line.indexOf('!cardsOff(staff.state)'), 'the owner returns before the staff gate');
  });

  it('each working screen names its program', () => {
    assert.match(readSource('app/[orgSlug]/admin/tournaments/registrations/page.tsx'), /program="tournament"/);
    assert.match(readSource('app/[orgSlug]/admin/house-league/seasons/[seasonId]/money/page.tsx'), /program="league"/);
  });
});

describe('D28 — the owner’s quiet line on the Events list, only while payouts are not set up', () => {
  it('the Events list mounts the same line, owner and staff, only while paid events are open', () => {
    const list = readCode('components/admin/kit/club/events/EventsScreen.tsx');
    assert.match(list, /paidEventsOpen\(\) && \(\s*<PayoutsStatusLine [^>]*home="club" treasurerLine=\{false\} program="event" \/>/);
  });
  it('the owner’s branch is the quiet line while not set up, and nothing else', () => {
    const line = readCode('components/admin/kit/club/PayoutsStatusLine.tsx');
    const owner = between(line, 'if (view?.isOwner) {', '\n  }');
    assert.match(owner, /if \(view\.state !== 'not_set_up'\) return null;/);
    assert.match(owner, /W\.quiet\.line/);
  });
});

describe('U5 — the refund-policy pause is told to the owners only', () => {
  it('the item reaches owners for the policy, owner and treasurer for Stripe', () => {
    const landing = readCode('lib/online-payment-landing.ts');
    assert.match(landing, /userIds: await payoutsPeople\(org, \{ ownersOnly: forPolicy \}\)/);
    assert.match(landing, /canConnectPayouts\(m\) \|\| \(!opts\.ownersOnly && isPayoutsTreasurer\(m, org\)\)/);
  });
  it('the line says the product never applies the policy, with the event exceptions where events are open', () => {
    assert.match(PAYOUTS_WORDS.refundNotApplied, /doesn’t apply it: you decide each refund\.$/);
    assert.match(PAYOUTS_WORDS.refundNotAppliedEvents, /except for events/);
    assert.match(readSource('components/admin/kit/club/RefundPolicyCard.tsx'), /source === 'event'\) \? PAYOUTS_WORDS\.refundNotAppliedEvents/);
  });
});

describe('Ask 5 — "Mark paid · $475" is gone wherever the Still owing rows show', () => {
  it('the head’s Mark paid needs a team with no fee line', () => {
    const record = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx');
    assert.match(record, /canWrite && recordsPayments && !clearingNow && !line && \(/);
    assert.match(record, /W\.markPaid\(null\)/);
    assert.doesNotMatch(record, /W\.markPaid\(line \?/);
  });
});

describe('U4 — the terms words are true for a club whose priced event sign-ups wait on them', () => {
  it('the events variants say what is closed; Tournament Plus keeps today’s', () => {
    assert.match(TERMS_WORDS.noticeBodyEvents('December 11, 2026'), /Other online payments stay on, but priced event sign-ups are closed until you agree\./);
    assert.match(TERMS_WORDS.itemBodyEvents('December 11, 2026'), /Priced event sign-ups are closed until you agree\./);
    assert.match(TERMS_WORDS.noticeBody('December 11, 2026'), /Online payments stay on\./);
    const job = readCode('lib/online-payment-owner-notices.ts');
    assert.match(job, /hasModuleEntitlement\(org, 'module_events'\) && paidEventsOpen\(\) && !eventTermsAgreed\(agreed\)/);
  });
});

describe('Stage 3 kept sentences (copied verbatim from the plan)', () => {
  it('U2, U7, U6, U8', () => {
    // Club seats Stage 2 (ruling 2): one name, Online payments — the two sentences' feature name changed, nothing else.
    assert.equal(PAID_WORDS.online.window.setUpHint, 'Families can pay by card or bank debit when they sign up, instead of holding their spots, once your club turns on online payments.');
    assert.equal(PAID_WORDS.online.window.noHold, 'While online payments are on, families can’t use Hold my spots and pay you later.');
    assert.equal(PAYOUTS_WORDS.disconnect.pricedEvents, 'Priced events go back to Hold my spots: families sign up and pay the club directly.');
    assert.equal(payoutsWords('club').whoDoes.rows.length, 4);
    assert.equal(payoutsWords('tournament').whoDoes.rows[1].body, 'The owner and whoever runs tournaments. The treasurer never refunds.');
    assert.equal(EVENT_SETTINGS_WORDS.payoutsHint.on, 'Teams can pay this fee online, from their pay link or Pay now.');
    assert.equal(EVENT_REFUND_WORDS.club.byHand.line, 'Refunds that haven’t gone back yet. Where the club sends the money itself, by e-transfer, cash or cheque, send it, then open the row and choose Mark refunded.');
    assert.doesNotMatch(TEAM_BILL_WORDS.club.receive.teamBooksLine('$240.00'), /Club tab/);
  });
});

describe('L2 — a lowered price names every target its refund reaches', () => {
  const line = (over: Partial<LeagueMoneyLine>): LeagueMoneyLine => ({
    id: Math.random().toString(36), regId: 'r', dir: 'in', amount: 0, day: '2026-03-01', method: 'online_card', status: 'posted',
    note: null, createdAt: '2026-03-01T10:00:00Z', ...over,
  });
  const lines = [
    line({ amount: 100, day: '2026-03-01', method: 'online_bank' }),
    line({ amount: 95, day: '2026-04-01', method: 'online_card' }),
  ];
  it('within the newest payment: one refund, to its rail', () => {
    assert.deepEqual(priceRefundReach(lines, 40), { card: true, bank: false, payments: 1 });
  });
  it('past it: two refunds, card and bank, newest first', () => {
    assert.deepEqual(priceRefundReach(lines, 120), { card: true, bank: true, payments: 2 });
    assert.match(PRICE_WORDS.spreadLine, /newest payment first/);
  });
  it('money already given back comes off the newest first', () => {
    assert.deepEqual(priceRefundReach([...lines, line({ dir: 'out', amount: 95, method: 'online_card' })], 20), { card: false, bank: true, payments: 1 });
  });
  it('a debit the bank took back is not money given back, and its payment is not refunded to', () => {
    // The server drops the reversed bank payment, so the refund lands on the card payment.
    const returned = line({ dir: 'out', amount: 100, method: 'online_bank', returned: true, day: '2026-03-10' });
    assert.deepEqual(priceRefundReach([...lines, returned], 20), { card: true, bank: false, payments: 1 });
  });
});
