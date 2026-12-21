/** A priced event a family is refused from: the one rule the public page and the club's screens share (2026-12-16). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAID_SHUT_WORDS, paidShutHref, paidShutReason } from '../../lib/club-event-shut';
import { signupBox } from '../../lib/club-event-signup';

const event = (paid: Record<string, unknown> = {}) => ({ paid: { howToPay: 'E-transfer', taxClass: 'taxable', ...paid } }) as never;
const club = { policy: 'No refunds after the day.', address: '1 King St', registered: true, rate: { bp: 1300 } };
const card = (ready: boolean, why?: 'paused' | 'terms') => ({ kind: 'card' as const, ready, why, feePayer: 'club' as const, bank: false });
const records = { kind: 'records' as const };

test('a ready club is not shut, card or records', () => {
  assert.equal(paidShutReason(event(), card(true), club), null);
  assert.equal(paidShutReason(event(), records, club), null);
});

test('each money reason is named, and a connected club with no policy is told the policy, not "paused"', () => {
  assert.equal(paidShutReason(event(), card(false, 'terms'), club), 'terms');
  assert.equal(paidShutReason(event(), card(false, 'paused'), club), 'paused');
  assert.equal(paidShutReason(event(), card(false, 'paused'), { ...club, policy: null }), 'policy');
  assert.equal(paidShutReason(event(), card(true), { ...club, address: null }), 'address');
  assert.equal(paidShutReason(event(), card(true), { ...club, rate: null }), 'tax');
  assert.equal(paidShutReason(event({ taxClass: 'exempt' }), card(true), { ...club, rate: null }), null);
  assert.equal(paidShutReason(event({ howToPay: null }), records, club), 'how_to_pay');
  assert.equal(paidShutReason(event({ howToPay: null }), card(true), club), null);
  // A club-wide gap is named ahead of the event's own, so the Events list and Overview still hear it.
  assert.equal(paidShutReason(event({ howToPay: null }), records, { ...club, address: null }), 'address');
});

test('only the event’s own gap has no page to go to', () => {
  const org = { slug: 'club', planId: 'club' };
  assert.equal(paidShutHref('how_to_pay', org), null);
  // Club seats Stage 2 (ruling 8): the card's own window in Accounting › Setup; Settings › Money on League Plus (ask 2B-1).
  assert.equal(paidShutHref('terms', org), '/club/admin/accounting/setup?open=online-payments');
  assert.equal(paidShutHref('policy', org), '/club/admin/accounting/setup?open=refund');
  assert.equal(paidShutHref('policy', { slug: 'club', planId: 'league' }), '/club/admin/org/settings?open=refund');
  assert.equal(paidShutHref('tax', org), '/club/admin/org/billing');
  assert.match(PAID_SHUT_WORDS.until('terms', false), /the club owner agrees/);
  assert.equal(PAID_SHUT_WORDS.until('paused', true), 'Paid sign-ups are closed until Stripe can take payments for your club.');
});

test('a family reads "not open", never "closed by the club", when money set-up is in the way', () => {
  const e: Parameters<typeof signupBox>[0] = {
    shownTo: 'everyone', cancelledAt: null, startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false, startTime: '18:00',
    signup: { on: true, spots: 10, closesOn: null, who: 'family', removedCount: null, removedAt: null },
  } as never;
  assert.deepEqual(signupBox(e, 0, '2027-06-01T12:00:00.000Z', false, 'closed'), { kind: 'closed', onDay: null, notOpen: true });
  assert.deepEqual(signupBox({ ...e, signup: { ...e.signup, on: false } }, 2, '2027-06-01T12:00:00.000Z'), { kind: 'closed', onDay: null });
});
