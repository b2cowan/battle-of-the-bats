/**
 * WHO'S COMING, BY VIEW (owner rulings 2, 4, 5 and 7 of 2026-12-02; lib/club-event-signup-views.ts). A table test: every sign-up
 * state × money case lands in one view with one status, on a live event and on a cancelled one; the pill offers only views
 * with rows; the search crosses views; a free event (or any while paid events are closed) offers no money view.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { placeSignup, signupMatches, viewsFor, type SignupStoredState, type SignupView } from '../../lib/club-event-signup-views.ts';

type Money = Parameters<typeof placeSignup>[0]['money'];
const m = (state: NonNullable<Money>['state'], over: Partial<NonNullable<Money>> = {}): Money =>
  ({ state, reversedAt: null, receivedAgainAt: null, refund: null, ...over });
const refund = (status: 'waiting' | 'pending' | 'succeeded' | 'by_hand') => ({ status });
// Session 4B (mig 589): a family's request to withdraw, open or answered; it never moves the sign-up out of Coming.
const request = (state: 'open' | 'approved' | 'declined' | 'closed') => ({ state });

// [case, stored state, money, live → [view, status], cancelled → [view, status]]
const CASES: [string, SignupStoredState, Money, [string, string], [string, string]][] = [
  ['free, coming', 'coming', null, ['coming', 'coming'], ['nothing', 'signed_up']],
  ['held, unpaid', 'coming', m('held'), ['coming', 'coming'], ['nothing', 'nothing_paid']],
  ['paid, no refund begun', 'coming', m('paid'), ['coming', 'coming'], ['owed', 'coming']],
  ['clearing, no refund', 'coming', m('clearing'), ['coming', 'coming'], ['owed', 'when_clears']],
  ['paid, refund by hand (the cancel’s)', 'coming', m('paid', { refund: refund('by_hand') }), ['coming', 'coming'], ['owed', 'by_hand']],
  ['clearing, refund waiting (the cancel’s)', 'coming', m('clearing', { refund: refund('waiting') }), ['coming', 'coming'], ['owed', 'when_clears']],
  ['ended, refund on its way', 'ended', m('paid', { refund: refund('pending') }), ['refunded', 'on_its_way'], ['owed', 'on_its_way']],
  ['ended, refunded', 'ended', m('paid', { refund: refund('succeeded') }), ['refunded', 'refunded'], ['refunded', 'refunded']],
  ['ended, hold the cancel ended', 'ended', m('ended'), ['released', 'ended_by_cancel'], ['nothing', 'nothing_paid']],
  ['ended, payment taken back', 'ended', m('paid', { reversedAt: '2026-11-30T00:00:00Z' }), ['released', 'ended_by_cancel'], ['nothing', 'taken_back']],
  ['taken off, refunded', 'taken_off', m('paid', { refund: refund('succeeded') }), ['refunded', 'refunded'], ['refunded', 'refunded']],
  ['taken off, refund by hand', 'taken_off', m('paid', { refund: refund('by_hand') }), ['refunded', 'by_hand'], ['owed', 'by_hand']],
  ['taken off, refund on its way', 'taken_off', m('paid', { refund: refund('pending') }), ['refunded', 'on_its_way'], ['owed', 'on_its_way']],
  ['taken off, free', 'taken_off', null, ['taken_off', 'taken_off'], ['nothing', 'taken_off']],
  ['taken off, hold ended', 'taken_off', m('ended'), ['taken_off', 'taken_off'], ['nothing', 'taken_off']],
  ['taken off, payment taken back', 'taken_off', m('paid', { reversedAt: '2026-11-30T00:00:00Z' }), ['taken_off', 'taken_off'], ['nothing', 'taken_off']],
  ['can’t come anymore, free', 'not_coming', null, ['cant_come', 'cant_come'], ['cant_come', 'cant_come']],
  ['can’t come anymore, hold ended', 'not_coming', m('ended'), ['cant_come', 'cant_come'], ['cant_come', 'cant_come']],
  ['released', 'released', m('released'), ['released', 'released'], ['nothing', 'released']],
  // Session 4B: an open request keeps the row in Coming and says so; a cancelled event places it as before (the cancel closes the request).
  ['paid, request to withdraw open', 'coming', m('paid', { request: request('open') }), ['coming', 'asked'], ['owed', 'coming']],
  ['paid, request answered no', 'coming', m('paid', { request: request('declined') }), ['coming', 'coming'], ['owed', 'coming']],
  ['paid, request answered yes', 'coming', m('paid', { request: request('approved') }), ['coming', 'coming'], ['owed', 'coming']],
  // Online payments Stage 1 Session B (O0-1, H1; B2 /review item 9): a refund held while the payer's bank disputes the payment. The
  // cancel's stays on the list until Stripe answers it; a take-off's whose refund was opened before the dispute is off already.
  ['coming, the cancel’s refund waits for the dispute', 'coming', m('paid', { refund: { status: 'pending', waitsForDispute: true } }), ['coming', 'coming'], ['owed', 'waits_for_dispute']],
  ['taken off, refund waits for the dispute', 'taken_off', m('paid', { refund: { status: 'pending', waitsForDispute: true } }), ['refunded', 'waits_for_dispute'], ['owed', 'waits_for_dispute']],
];

describe('every sign-up lands in one view with one status', () => {
  for (const [name, state, money, live, cancelled] of CASES) {
    it(name, () => {
      const priced = !!money;
      assert.deepEqual(Object.values(placeSignup({ state, money }, { cancelled: false, priced })), live, 'live');
      assert.deepEqual(Object.values(placeSignup({ state, money }, { cancelled: true, priced })), cancelled, 'cancelled');
    });
  }
  it('a free sign-up on a priced cancelled event is Nothing paid, never "Signed up"', () => {
    assert.deepEqual(placeSignup({ state: 'coming', money: null }, { cancelled: true, priced: true }), { view: 'nothing', status: 'nothing_paid' });
  });
  it('a cancelled event never calls anyone the club cancelled on "Can’t come anymore"', () => {
    for (const [, state, money] of CASES) {
      if (state === 'not_coming') continue;
      assert.notEqual(placeSignup({ state, money }, { cancelled: true, priced: true }).view, 'cant_come');
    }
  });
});

const rows = (...views: SignupView[]) => views.map(view => ({ view }));

describe('the pill offers only views with rows, and opens where the ruling says', () => {
  it('a live event: Coming always; no other view without rows', () => {
    assert.deepEqual(viewsFor(rows('coming', 'coming'), { cancelled: false, priced: true }),
      { options: [{ view: 'coming', count: 2 }], opens: 'coming' });
    assert.deepEqual(viewsFor(rows('coming', 'refunded', 'cant_come', 'released', 'taken_off'), { cancelled: false, priced: true }).options.map(o => o.view),
      ['coming', 'refunded', 'cant_come', 'released', 'taken_off']);
    assert.deepEqual(viewsFor(rows(), { cancelled: false, priced: false }).options, [{ view: 'coming', count: 0 }]);
  });
  it('a free event (or paid events closed) offers no money view: Coming, Can’t come anymore, Taken off', () => {
    assert.deepEqual(viewsFor(rows('coming', 'cant_come', 'taken_off', 'refunded'), { cancelled: false, priced: false }).options.map(o => o.view),
      ['coming', 'cant_come', 'taken_off']);
    assert.deepEqual(viewsFor(rows('nothing', 'cant_come'), { cancelled: true, priced: false }).options.map(o => o.view), ['cant_come', 'everyone']);
  });
  it('a cancelled event opens on Still to refund when it has rows, else Everyone; Everyone counts all', () => {
    const owed = viewsFor(rows('owed', 'refunded', 'refunded', 'nothing', 'cant_come'), { cancelled: true, priced: true });
    assert.deepEqual(owed.options, [
      { view: 'owed', count: 1 }, { view: 'refunded', count: 2 }, { view: 'nothing', count: 1 }, { view: 'cant_come', count: 1 }, { view: 'everyone', count: 5 },
    ]);
    assert.equal(owed.opens, 'owed');
    assert.equal(viewsFor(rows('refunded', 'nothing'), { cancelled: true, priced: true }).opens, 'everyone');
  });
});

describe('the search looks through every sign-up, whatever the view', () => {
  const s = (contactName: string, ...people: [string, string][]) => ({ contactName, people: people.map(([firstName, lastName]) => ({ firstName, lastName })) });
  it('matches the contact or any person, case and accents ignored', () => {
    assert.equal(signupMatches(s('Priya Shah', ['Maya', 'Shah']), 'shah'), true);
    assert.equal(signupMatches(s('Hélène Côté'), 'helene cote'), true);
    assert.equal(signupMatches(s('Pat Doe', ['Kai', 'Kowalski']), 'KOWAL'), true);
    assert.equal(signupMatches(s('Pat Doe'), 'shah'), false);
    assert.equal(signupMatches(s('Pat Doe'), '   '), true);
  });
  it('the card searches data.signups (every view), never the view’s rows', () => {
    const card = readFileSync('components/admin/kit/club/events/WhosComing.tsx', 'utf8');
    assert.match(card, /data\.signups\.filter\(s => signupMatches\(s, query\)\)/);
    assert.match(card, /<div className=\{searching \? wc\.stepAside : undefined\} inert=\{searching\}>/, 'the pill steps aside while searching');
  });
});

describe('no money view while paid events are closed, and the cancel’s figures have one source', () => {
  const server = readFileSync('lib/club-event-signup-server.ts', 'utf8');
  it('the server reads money only while open, and a view is priced only by money it read', () => {
    assert.match(server, /const moneyOf = paidEventsOpen\(\) \? await readSignupMoney\(orgId, named\.map\(r => r\.id\), true\) : new Map<string, SignupMoney>\(\);/);
    assert.match(server, /const at = \{ cancelled: !!event\.cancelledAt, priced: moneyOf\.size > 0 \};/);
  });
  it('a cancelled event’s band reads the server’s figures, never its own sums', () => {
    const card = readFileSync('components/admin/kit/club/events/WhosComing.tsx', 'utf8');
    // Part 4 (ask 84): plus the ended team bills, each read as its own server figure (given back; on Pending refunds and waiting),
    // never a sum of the family rows on this screen.
    assert.match(card, /value: money\(\(data\.cancel\?\.refundedCents \?\? 0\) \+ endedGiven\)/);
    assert.match(card, /money\(\(data\.cancel\?\.owedCents \?\? 0\) \+ endedOwed\)/);
    assert.match(card, /const endedGiven = ended\.reduce\(\(n, t\) => n \+ \(t\.bill\?\.backGivenCents \?\? 0\), 0\);/);
  });
  it('a cancelled event has no Refund by hand card (ruling 6), except for a refund whose sign-up the clean-up removed', () => {
    const page = readFileSync('components/admin/kit/club/events/EventPage.tsx', 'utf8');
    assert.match(page, /e\.shownTo === 'everyone' && paidEventsOpen\(\) && \(!e\.cancelledAt \|\| cardRefunds\.length > 0\) && \(\s*<RefundByHandCard[^>]*rows=\{cardRefunds\}/);
    // On a cancelled event only the refunds with no sign-up left on the list (none at all while the list is still loading).
    assert.match(page, /const cardRefunds = !e\.cancelledAt \? who\.refunds : who\.data \? who\.refunds\.filter\(r => !r\.signupId \|\| !onList\.has\(r\.signupId\)\) : \[\];/);
  });
});
