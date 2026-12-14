/**
 * RELEASE SPOTS BY HAND (mig 644, owner 2026-12-14) — the pure rules. The database's half is
 * tests/sql/club-event-manual-hold-fixture.sql.
 */
import './_paid-events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MANUAL_HOLD_END, holdDay, isManualHold, FREE_EVENT } from '../../lib/club-event-price.ts';
import { PAID_WORDS as PW } from '../../lib/club-event-paid-words.ts';
import { checkEventDraft, draftOf, NO_SIGNUP, type ClubEvent } from '../../lib/club-events.ts';

const event = (paid: Partial<ClubEvent['paid']> = {}): ClubEvent => ({
  id: 'e1', name: 'Year-end banquet', kind: 'banquet', startsOn: '2027-06-26', endsOn: '2027-06-26', allDay: false,
  startTime: '18:00', endTime: null, venueId: 'v1', location: 'Hall', locationAddress: null, shownTo: 'everyone', about: null,
  cancelledAt: null, signup: { ...NO_SIGNUP, on: true, spots: 120, closesOn: '2027-06-19' },
  paid: { ...FREE_EVENT, kind: 'one', cents: 4000, howToPay: 'E-transfer.', ...paid },
});

describe('release spots by hand', () => {
  it('knows the far end of time and never turns it into a day', () => {
    assert.equal(isManualHold(MANUAL_HOLD_END), true);
    assert.equal(isManualHold('2027-06-19T04:00:00.000Z'), false);
    assert.equal(holdDay(MANUAL_HOLD_END), null);
    assert.equal(holdDay('2027-06-19T04:00:00.000Z'), '2027-06-18');
  });

  it('keeps the choice through a draft and a save, and needs no days when it is ticked', () => {
    const draft = { ...draftOf(event({ holdManual: true })), holdDays: '' };
    assert.equal(draft.holdManual, true);
    const ticked = checkEventDraft(draft);
    assert.equal(ticked.ok, true);
    if (ticked.ok) assert.equal(ticked.value.paid.holdManual, true);
    const unticked = checkEventDraft({ ...draft, holdManual: false });
    assert.equal(unticked.ok, false);
    if (!unticked.ok) assert.equal(unticked.errors.holdDays, PW.check.holdDays);
  });

  it('never prints a date for a hold the club releases by hand', () => {
    const words = [
      PW.checkStep.heldUntil(2, null), PW.held.summary(2, null, 8000), PW.held.ifNot('The Club', null, 'a@b.ca'), PW.held.ifNotNoEmail('The Club', null),
      PW.heldEmail.heldUntil(2, null), PW.mine.heldUntil(null, 8000), PW.whosComing.heldUntilPill(null), PW.whosComing.phoneHeld(2, null),
      PW.whosComing.window.heldUntil(null), PW.receive.undoBody(null), PW.checkStep.payBy('The Club', null),
    ];
    for (const w of words) assert.ok(!/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|2999|go back/.test(w), w);
    assert.match(PW.checkStep.heldUntil(1, 'Mon, Apr 19'), /held until Mon, Apr 19/);
  });

  it('tells the owner how to recover a hold that did run out', () => {
    assert.match(PW.window.holdSafety, /Mark received puts the family back/);
  });
});
