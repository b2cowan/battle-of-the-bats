/**
 * PAID CLUB EVENTS, Session 2 — the pure rules (Board Ready Stage 5 Part 4; Session 1 rulings 5, 6, 7 and 9; round 2 rulings 22,
 * 24, 28 and 29). With the switch's test seam ON (paid events are closed everywhere but the local dev server; the closed state
 * is paid-events-switch-guard.test.ts's). The database's half is tests/sql/club-event-paid-fixture.sql.
 */
import './_paid-events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { paidEventsOpen } from '../../lib/paid-events-open.ts';
import { heldUntilDay, holdEndsAt, money, parseMoney, signupTotal, taxInside, unitPrices, FREE_EVENT } from '../../lib/club-event-price.ts';
import { fixedRefundLine, keptFixedRefundLine, linePromisesMoveRefund, oldFixedRefundLine, PAID_WORDS } from '../../lib/club-event-paid-words.ts';
import { signupBox } from '../../lib/club-event-signup.ts';
import { checkEventDraft, draftOf, NO_SIGNUP, type ClubEvent, type ClubEventDraft } from '../../lib/club-events.ts';

const event = (over: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
  startTime: '18:00', endTime: null, venueId: 'v1', location: 'Hall', locationAddress: null, shownTo: 'everyone', about: null,
  cancelledAt: null, signup: { ...NO_SIGNUP, on: true, spots: 120, closesOn: '2027-06-19' },
  paid: { ...FREE_EVENT, kind: 'adult_child', adultCents: 4000, childCents: 1500, howToPay: 'E-transfer to the treasurer.' }, ...over,
});

describe('the seam opens paid events for these tests', () => {
  it('is open here', () => assert.equal(paidEventsOpen(), true));
});

describe('the price (ruling 5) and the tax inside it (ruling 29, worked once on the total)', () => {
  it('reads typed dollars, refuses the rest', () => {
    assert.equal(parseMoney('40'), 4000);
    assert.equal(parseMoney('$40.5'), 4050);
    assert.equal(parseMoney('1,040.00'), 104000);
    assert.equal(parseMoney('0'), 0, '$0.00 allowed');
    assert.equal(parseMoney('10000.01'), null, 'over $10,000.00');
    assert.equal(parseMoney('4.005'), null);
    assert.equal(parseMoney('abc'), null);
  });
  it('one price is both prices; Adult and Child are their own', () => {
    assert.deepEqual(unitPrices({ kind: 'one', cents: 2500, adultCents: null, childCents: null }), { adult: 2500, child: 2500 });
    assert.deepEqual(unitPrices(event().paid), { adult: 4000, child: 1500 });
    assert.equal(unitPrices(FREE_EVENT), null);
    assert.equal(signupTotal(event().paid, 2, 3), 12500);
  });
  it('the drawing’s figures: $125.00 at 13% includes $14.38; $110.00 includes $12.65; never per ticket', () => {
    assert.equal(taxInside(12500, 1300), 1438);
    assert.equal(taxInside(11000, 1300), 1265);
    assert.equal(taxInside(4000, 1300), 460, 'the window’s hint: $4.60 HST on an adult');
    assert.equal(taxInside(1500, 1300), 173, '$1.73 on a child');
    assert.equal(taxInside(12500, null), 0);
    assert.equal(money(12500), '$125.00');
  });
});

describe('spots are held to the end of the sign-up day plus the club’s days, never past Sign up by (ruling 7)', () => {
  it('seven days from Mon Apr 12 holds until Mon Apr 19, the whole day', () => {
    const until = holdEndsAt('2027-04-12', 7, '2027-06-20T04:00:00.000Z');
    assert.equal(heldUntilDay(until), '2027-04-19');
  });
  it('a sign-up close sooner than that ends the hold with it', () => {
    const close = '2027-04-15T04:00:00.000Z';
    assert.equal(holdEndsAt('2027-04-12', 7, close), close);
  });
});

describe('the window’s price section (ruling 5)', () => {
  const draft = (over: Partial<ClubEventDraft> = {}): ClubEventDraft => ({ ...draftOf(event()), ...over });
  it('a stored price opens as typed dollars', () => {
    assert.equal(draft().priceAdult, '40.00');
    assert.equal(draft().holdDays, '7');
  });
  it('refuses a missing price, a hold out of range, and keeps Free free', () => {
    const bad = checkEventDraft(draft({ priceAdult: '' , holdDays: '0' }));
    assert.equal(bad.ok, false);
    if (!bad.ok) {
      assert.equal(bad.errors.priceAdult, PAID_WORDS.check.price);
      assert.equal(bad.errors.holdDays, PAID_WORDS.check.holdDays);
    }
    const free = checkEventDraft(draft({ priceKind: 'free', priceAdult: '', holdDays: '' }));
    assert.equal(free.ok, true);
    if (free.ok) assert.equal(free.value.paid.kind, 'free');
  });
  it('Taxable unless Exempt is chosen (ruling 28: Banquet, AGM and Other default Taxable)', () => {
    const ok = checkEventDraft(draft({ taxClass: '' }));
    assert.ok(ok.ok && ok.value.paid.taxClass === 'taxable');
  });
});

describe('the box (drawing tab 3; ruling 24)', () => {
  const price = { adult: 4000, child: 1500, one: false, taxed: true };
  it('an open priced event carries its price', () => {
    const box = signupBox(event(), 86, '2027-06-01T12:00:00.000Z', true, price);
    assert.ok(box.kind === 'open' && box.price === price);
  });
  it('a full priced event reads Sold out; a full free one keeps "This event is full."', () => {
    assert.deepEqual(signupBox(event(), 120, '2027-06-01T12:00:00.000Z', true, price), { kind: 'full', soldOut: true });
    assert.deepEqual(signupBox(event(), 120, '2027-06-01T12:00:00.000Z', true, null), { kind: 'full', soldOut: false });
  });
  it('a priced event that isn’t ready reads not open, never closed by the club', () => {
    assert.deepEqual(signupBox(event(), 0, '2027-06-01T12:00:00.000Z', false, 'closed'), { kind: 'closed', onDay: null, notOpen: true });
  });
});

describe('the words the rulings fixed', () => {
  it('the fixed refund line is ruling 9’s, as "A move is the club’s choice" amended it (2026-12-14, with /legal S1’s sentence)', () => {
    assert.equal(fixedRefundLine('Riverdale Minor Ball'), 'If Riverdale Minor Ball cancels this event, it refunds what you paid. If Riverdale Minor Ball moves it, Riverdale Minor Ball decides under the refund policy above.');
    // A stored line that is empty reads as the old promise (never today's line), and the old line promises a refund on a move.
    assert.equal(keptFixedRefundLine(null, 'Riverdale Minor Ball'), 'If Riverdale Minor Ball cancels or moves this event, it refunds what you paid.');
    assert.equal(keptFixedRefundLine(fixedRefundLine('X'), 'X'), fixedRefundLine('X'));
    assert.equal(linePromisesMoveRefund(null), true);
    assert.equal(linePromisesMoveRefund(oldFixedRefundLine('X')), true);
    assert.equal(linePromisesMoveRefund(fixedRefundLine('X')), false);
  });
  it('the non-owner policy line is ruling 4’s, and the released email offers no Sign up again', () => {
    assert.match(PAID_WORDS.window.noPolicyOther, /The club owner writes it, then this event’s sign-ups can open\./);
    assert.doesNotMatch(PAID_WORDS.releasedEmail.body('E', 'Sat', 'C', 'Mon', null), /sign up/i);
  });
  it('"spots", never "places"', () => {
    assert.doesNotMatch(JSON.stringify(PAID_WORDS, (_k, v) => (typeof v === 'function' ? v.toString() : v)), /\bplaces?\b/i);
  });
});
