import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  askedNames, everyoneTicked, partLines, tickedNames, toggleEveryone, toggleOne, withdrawDoorShows, withdrawTicks,
  type WithdrawPerson,
} from '../../lib/club-event-withdraw-family.ts';

const person = (id: string, firstName: string, extra: Partial<WithdrawPerson> = {}): WithdrawPerson =>
  ({ id, firstName, coming: true, withdrawn: false, refused: false, ...extra });

const family = [
  person('a', 'Daniel'), person('b', 'Ngozi'), person('c', 'Ada', { withdrawn: true }),
  person('d', 'Tobi', { refused: true }), person('e', 'Kemi'), person('f', 'Zed', { coming: false }),
];

describe('Ask to withdraw: who gets a tick', () => {
  it('is everyone still coming whose door is open (not withdrawn, not refused, not already off)', () => {
    assert.deepEqual(withdrawTicks(family).map(x => x.id), ['a', 'b', 'e']);
  });
  it('ticks one person at a time, in the sign-up order, and Everyone ticks all or none', () => {
    const ticks = withdrawTicks(family);
    assert.deepEqual(toggleOne(ticks, [], 'e'), ['e']);
    assert.deepEqual(toggleOne(ticks, ['e'], 'a'), ['a', 'e']);
    assert.deepEqual(toggleOne(ticks, ['a', 'e'], 'e'), ['a']);
    assert.deepEqual(toggleEveryone(ticks, ['a']), ['a', 'b', 'e']);
    assert.deepEqual(toggleEveryone(ticks, ['a', 'b', 'e']), []);
  });
  it('reads Everyone as ticked only when every open door is ticked', () => {
    const ticks = withdrawTicks(family);
    assert.equal(everyoneTicked(ticks, ['a', 'b']), false);
    assert.equal(everyoneTicked(ticks, ['a', 'b', 'e']), true);
    assert.equal(everyoneTicked([], []), false, 'nobody to tick is not everyone');
  });
  it('names the ticked people by first name, never a last name', () => {
    assert.deepEqual(tickedNames(withdrawTicks(family), ['e', 'a']), ['Daniel', 'Kemi']);
  });
  it('names the people a request named, even those who have since come off', () => {
    assert.deepEqual(askedNames(family, ['c', 'e']), ['Ada', 'Kemi']);
  });
});

describe('Ask to withdraw: the money card\'s part refunds and what stands', () => {
  it('works what stands running from the charge, and the last line takes what is left', () => {
    const lines = partLines([
      { status: 'succeeded', amountCents: 1500, refundedOn: '2027-04-21' },
      { status: 'succeeded', amountCents: 5000, refundedOn: '2027-04-25' },
    ], 13088, 7088);
    assert.deepEqual(lines.map(l => l.standsCents), [11588, 7088]);
    assert.deepEqual(lines.map(l => l.kind), ['refunded', 'refunded']);
  });
  it('keeps a lone line honest to the books even when the charge disagrees', () => {
    assert.equal(partLines([{ status: 'succeeded', amountCents: 1571, refundedOn: '2027-05-10' }], 13088, 11517)[0].standsCents, 11517);
  });
  it('says on its way for a pending refund, by hand for a hand refund, and nothing for one waiting on a clearing debit', () => {
    const lines = partLines([
      { status: 'waiting', amountCents: 900, refundedOn: null },
      { status: 'pending', amountCents: 1500, refundedOn: null },
      { status: 'by_hand', amountCents: 500, refundedOn: null },
    ], 13088, 11088);
    assert.deepEqual(lines.map(l => l.kind), ['pending', 'by_hand']);
  });
  it('never invents a day: a refund Stripe accepted with none recorded reads as on its way', () => {
    assert.equal(partLines([{ status: 'succeeded', amountCents: 1500, refundedOn: null }], 13088, 11588)[0].kind, 'pending');
  });
  it('never lets what stands go below nothing', () => {
    assert.equal(partLines([{ status: 'pending', amountCents: 20000, refundedOn: null }, { status: 'pending', amountCents: 1, refundedOn: null }], 13088, 0)[0].standsCents, 0);
  });
});

describe('Ask to withdraw: the door', () => {
  const base = { open: true, coming: true, canEnd: true, moneyState: 'paid', takenBack: false, requestOpen: false, tickable: 2 };
  it('shows on a paid sign-up before the event starts', () => assert.equal(withdrawDoorShows(base), true));
  it('is shut while paid events are closed', () => assert.equal(withdrawDoorShows({ ...base, open: false }), false));
  it('is gone once a request is open (one at a time) and returns after the answer', () => {
    assert.equal(withdrawDoorShows({ ...base, requestOpen: true }), false);
    assert.equal(withdrawDoorShows({ ...base, requestOpen: false }), true);
  });
  it('is gone for a held sign-up, a debit still clearing and a payment taken back', () => {
    assert.equal(withdrawDoorShows({ ...base, moneyState: 'held' }), false);
    assert.equal(withdrawDoorShows({ ...base, moneyState: 'clearing' }), false);
    assert.equal(withdrawDoorShows({ ...base, takenBack: true }), false);
  });
  it('is gone once the event starts, and when the no named everyone left', () => {
    assert.equal(withdrawDoorShows({ ...base, canEnd: false }), false);
    assert.equal(withdrawDoorShows({ ...base, tickable: 0 }), false);
  });
  it('is gone for a sign-up that is no longer coming', () => assert.equal(withdrawDoorShows({ ...base, coming: false }), false));
});
