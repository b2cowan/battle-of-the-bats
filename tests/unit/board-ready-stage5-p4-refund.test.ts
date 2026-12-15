/**
 * MONEY GOING BACK ON A CLUB EVENT (Board Ready Stage 5 Part 4 Session 4A; rulings 8, 9 and 4A-1 to 4A-13; mig 584). The database's
 * own rules are tests/sql/club-event-refund-fixture.sql; this holds the words, the pure rules and the source:
 *   1. the words /legal set: no Stripe, "receipt" or "credit note" in a family email (but the credit note's own block); "back the
 *      way you paid" only for a refund Stripe accepted; the card and bank lines; "Refund on its way", never "pending";
 *   2. the cancel window's figures and who stands where;
 *   3. our fee is never returned on a club refund, and a refund's metadata carries ids only (/accounting MUST 5, /legal MUST 12);
 *   4. every new door asks the paid events switch;
 *   5. the shared payment code: a club event's refund event never falls to the team, league or late-payment writer.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { REFUND_WORDS as RW, refundFailureWords } from '../../lib/club-event-refund-words.ts';
import { cancelPreview, eventDayPassed, refundAmountCents, refundStanding } from '../../lib/club-event-refund.ts';
import type { SignupMoney } from '../../lib/club-event-money-server.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');

const familyEmails = (): string[] => {
  const E = RW.email;
  const C = E.cancelled, T = E.takenOff;
  return [
    C.refunded('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 13088, 'card'),
    C.refunded('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 12913, 'bank_debit'),
    C.clearing('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 4000),
    C.direct('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 5500, 'info@club.ca'),
    C.refused('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 13088, 'card', null),
    C.held('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', null),
    C.takenBack('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', 'bank_debit'),
    T.refunded('Riverdale Minor Ball', 'Year-end banquet', 13088, 'card'),
    T.direct('Riverdale Minor Ball', 'Year-end banquet', 5500, null),
    T.refused('Riverdale Minor Ball', 'Year-end banquet', 13088, 'bank_debit', 'info@club.ca'),
    T.takenBack('Riverdale Minor Ball', 'Year-end banquet', 12913, 'Fri, Jun 4', 'bank_debit'),
    E.backOn.paid('Riverdale Minor Ball', 'Year-end banquet', 'Sat, Jun 26', null),
    E.didntReach.body('Riverdale Minor Ball', 'Year-end banquet', 13088, 'card', 'expired_or_canceled_card', null),
    E.fromStripe.whole('Riverdale Minor Ball', 'Year-end banquet', 13088, 'card'),
    E.fromStripe.part('Riverdale Minor Ball', 'Year-end banquet', 4000, 13088, 'card'),
    E.takenBack.body('Riverdale Minor Ball', 'Year-end banquet', 12913, 'Fri, Jun 4', null),
    RW.mine.takenBack(12913, 'Fri, Jun 4', 'Riverdale Minor Ball', 'bank_debit'),
    RW.mine.refunded(13088, 'card', 'Riverdale Minor Ball'),
    RW.mine.onItsWay(13088, 'card'),
    RW.mine.byHand(5500, 'Riverdale Minor Ball'),
  ];
};

describe('the family’s words (/legal 4A MUST 2, 5; /marketing’s pass as /legal re-checked it)', () => {
  it('never names Stripe, never says receipt, credit note, pending or places', () => {
    for (const w of familyEmails()) {
      assert.doesNotMatch(w, /Stripe|receipt|credit note|pending|places/i, w);
    }
  });
  it('says "back the way you paid" only of a refund Stripe accepted, with the card or the bank line', () => {
    const E = RW.email.cancelled;
    assert.match(E.refunded('C', 'E', 'w', 100, 'card'), /back to the card you paid with\. Your card company decides when it shows\./);
    assert.match(E.refunded('C', 'E', 'w', 100, 'bank_debit'), /back to the bank account you paid from\. It takes about 3 business days, and your bank decides when it shows\./);
    for (const w of [E.direct('C', 'E', 'w', 100, null), E.refused('C', 'E', 'w', 100, 'card', null), RW.email.takenOff.direct('C', 'E', 100, null)]) {
      assert.doesNotMatch(w, /back to the|decides when it shows/, w);
    }
    // A card payer whose refund Stripe refused is never told it paid the club directly (/legal re-check 6).
    assert.doesNotMatch(E.refused('C', 'E', 'w', 100, 'card', null), /paid C directly/);
  });
  it('the credit note carries what SOR/91-44 s.3 prescribes, and says it is one', () => {
    const N = RW.email.creditNote;
    assert.match(N.heading('RFND0001-C1'), /^Credit note RFND0001-C1$/);
    assert.match(N.seller('Riverdale Minor Ball', '81234 5678 RT0001'), /GST\/HST number/);
    assert.match(N.credited(13088, 1506, 'HST', '13'), /\$130\.88, which includes \$15\.06 HST \(13%\)/);
    assert.match(N.keep, /This email is your credit note/);
  });
  it('a closed card is named only for the two closed reasons; Stripe’s raw words never reach a family', () => {
    assert.match(RW.email.didntReach.body('C', 'E', 100, 'card', 'lost_or_stolen_card', null), /for example because it was closed/);
    assert.doesNotMatch(RW.email.didntReach.body('C', 'E', 100, 'card', 'insufficient_funds', null), /closed|balance|insufficient/);
    assert.match(refundFailureWords('insufficient_funds'), /Stripe balance/);
    assert.equal(refundFailureWords('something_new'), 'Stripe couldn’t complete the refund.');
  });
  it('on a screen a refund Stripe has is "Refund on its way", and the row says to check Stripe before paying by hand (/legal MUST 3)', () => {
    for (const rail of ['card', 'bank_debit'] as const) {
      const line = RW.club.byHand.onItsWay(rail);
      assert.match(line, /^Refund on its way\./);
      assert.match(line, /Check your Stripe dashboard before you send the money another way\./);
      assert.doesNotMatch(line, /waiting for your Stripe balance/);
    }
  });
  it('the cancel window names both fees and the balance (/legal MUST 11); its button is the danger button (ruling 4A-13)', () => {
    assert.match(RW.club.cancel.fees(18, 8440), /^Stripe’s fee and FieldLogicHQ’s fee on these 18 payments aren’t returned to you: \$84\.40\./);
    assert.match(RW.club.cancel.balance(164000), /come out of your Stripe balance/);
    assert.equal(RW.club.cancel.go(164000), 'Cancel and refund $1,640.00');
  });
});

const money = (over: Partial<SignupMoney>): SignupMoney => ({
  id: 'm', signupId: 's', state: 'paid', priceKind: 'adult_child', adults: 2, children: 3, adultCents: 4000, childCents: 1500,
  totalCents: 12500, taxCents: 1438, taxName: 'HST', taxNumber: '812345678RT0001', taxClass: 'taxable', heldUntil: '2026-12-01T00:00:00Z', paidOn: '2026-12-01',
  paidMethod: 'card', releasedAt: null, rail: 'card', chargeCents: 13088, startedAt: '2026-12-01T00:00:00Z', reversedAt: null,
  refundPolicy: 'p', refundFixedLine: null, howToPay: '', sellerName: 'C', marks: [], feeCents: 588, receivedAgainAt: null, refund: null,
  parts: [], inStripeCents: 0, leftCents: 13088, request: null, refusedPeople: [], movedAt: null, movePromisedAt: null, disputed: false,
  ...over,
});

describe('who stands where, and the cancel window’s figures (/accounting 4A §6)', () => {
  it('standing follows the money', () => {
    assert.equal(refundStanding(null), 'none');
    assert.equal(refundStanding(money({})), 'refundable');
    assert.equal(refundStanding(money({ state: 'clearing' })), 'clearing');
    assert.equal(refundStanding(money({ reversedAt: '2026-12-01T00:00:00Z' })), 'taken_back');
    assert.equal(refundStanding(money({ reversedAt: '2026-12-01T00:00:00Z', receivedAgainAt: '2026-12-02T00:00:00Z' })), 'refundable');
    assert.equal(refundStanding(money({ state: 'held', rail: null })), 'none');
  });
  it('a card refund sends back the whole charge, the fee line in (ruling 4A-5); a payment received again by hand, what was received', () => {
    assert.equal(refundAmountCents(money({})), 13088);
    assert.equal(refundAmountCents(money({ rail: null, chargeCents: 12500, leftCents: 12500 })), 12500);
    assert.equal(refundAmountCents(money({ receivedAgainAt: '2026-12-02T00:00:00Z', leftCents: 12500 })), 12500);
  });
  it('the preview counts each sign-up still coming once, and the fees only on card and bank', () => {
    const p = cancelPreview([
      { state: 'coming', money: money({}) },
      { state: 'coming', money: money({ rail: null, chargeCents: 12500, leftCents: 12500, feeCents: 0 }) },
      { state: 'coming', money: money({ state: 'held', rail: null, feeCents: 0 }) },
      { state: 'coming', money: money({ state: 'clearing', rail: 'bank_debit', chargeCents: 4000 }) },
      { state: 'coming', money: null },
      { state: 'not_coming', money: money({}) },
      // Online payments Stage 1 Session B (O0-1): a disputed card payment's refund waits, out of the press's figure and the fees.
      { state: 'coming', money: money({ disputed: true, leftCents: 5750 }) },
    ]);
    assert.deepEqual(p, { online: { n: 1, cents: 13088 }, direct: { n: 1, cents: 12500 }, held: 1, clearing: { n: 1, cents: 4000 },
      disputed: { n: 1, cents: 5750 }, feesCents: 588, emails: 6 });
  });
  it('the day has passed only after the event’s last day', () => {
    assert.equal(eventDayPassed('2026-12-01', '2026-12-01'), false);
    assert.equal(eventDayPassed('2026-11-30', '2026-12-01'), true);
  });
});

describe('our fee stays ours on a club refund, and nothing about a person reaches Stripe', () => {
  const src = code('lib/club-event-refund-server.ts');
  it('the club refund never asks Stripe to return our application fee (/accounting 4A §8 MUST 5)', () => {
    assert.match(src, /refundToCard\(\{/);
    assert.doesNotMatch(src, /refundApplicationFee/);
    // Nor does the late-payment refund, since Stage 0 S0-6 (owner 2026-12-11).
    assert.doesNotMatch(code('lib/club-event-card-server.ts'), /refundApplicationFee/);
  });
  it('a refund’s metadata is ids only (/legal MUST 12)', () => {
    const meta = src.slice(src.indexOf('metadata: { club_event_refund_id'), src.indexOf('}', src.indexOf('metadata: { club_event_refund_id')));
    assert.doesNotMatch(meta, /contact|name|email|answer/i);
  });
  it('the database refuses a fee-return column on a club refund', () => {
    assert.match(read('supabase/migrations/584_money_goes_back_on_a_club_event.sql'),
      /\(reason = 'late_payment' or \(fee_returned_cents is null and stripe_fee_refund_id is null and fee_return_error is null\)\)/);
  });
});

describe('every new door asks the paid events switch', () => {
  it('the routes', () => {
    assert.match(code('app/api/admin/events/[eventId]/refunds/[refundId]/route.ts'), /if \(!paidEventsOpen\(\)\) return /);
    assert.match(code('app/api/admin/events/[eventId]/signups/[signupId]/route.ts'), /body\?\.act === 'refund_take_off'/);
    assert.match(code('app/api/admin/events/[eventId]/signups/[signupId]/route.ts'), /if \(money && !paidEventsOpen\(\)\) return /);
    assert.match(code('app/api/admin/events/[eventId]/cancel/route.ts'), /if \(paidEventsOpen\(\)\) \{/);
    assert.match(code('app/api/admin/events/[eventId]/signups/route.ts'), /paidEventsOpen\(\) \? readRefundList\(ctx\.org\.id, event\.id\) : Promise\.resolve\(\[\]\)/);
  });
});

describe('the shared payment code (live today) never hands a club event refund to another writer', () => {
  const landing = code('lib/online-payment-landing.ts');
  it('the refund event: the late refund first, then the club’s, and nothing falls through', () => {
    assert.match(landing, /if \(op\.flow === 'event'\) \{\s+if \(await settleEventRefundEvent\(refund\)\) return;\s+if \(!\(await applyClubRefundEvent\(refund\)\)\)/);
  });
  it('the late-payment door answers only the late-payment refund (the club’s share the table and the metadata key)', () => {
    const card = code('lib/club-event-card-server.ts');
    const fn = card.slice(card.indexOf('export async function settleEventRefundEvent'), card.indexOf('async function refundFacts'));
    assert.equal((fn.match(/\.eq\('reason', 'late_payment'\)/g) ?? []).length, 2);
  });
  it('a bank debit taken back after it cleared tells the event’s family and club (ruling 4A-9)', () => {
    assert.match(landing, /if \(op\.flow === 'event'\) await tellTakenBack\(op\.id as string\)/);
  });
  it('the lost-dispute notice no longer says "receipt" or "decide whether it stays" (/legal MUST 10)', () => {
    assert.doesNotMatch(RW.notice.disputeLostBody('$130.88', 'Fri, Jun 4', 'Pat', 'RFND0001'), /receipt|decide whether/i);
    assert.match(RW.notice.disputeLostBody('$130.88', 'Fri, Jun 4', 'Pat', 'RFND0001'), /Don’t refund this payment/);
  });
  it('the dispute takes the event record before its payment (the lock order)', () => {
    const mig = read('supabase/migrations/584_money_goes_back_on_a_club_event.sql');
    const fn = mig.slice(mig.indexOf('CREATE OR REPLACE FUNCTION public.online_payment_dispute_apply'));
    assert.ok(fn.indexOf('FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE') <
      fn.indexOf('SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE'));
  });
});
