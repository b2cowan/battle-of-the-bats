/**
 * CAMPS AND CLINICS — the rules (Board Ready Stage 7 Session 2; lib/club-event-camp.ts). Opened through the test seam, so a camp
 * is offered here; the closed state is camps-switch-guard.test.ts's. Riverdale's Summer skills camp (two weeks) and the Pitching
 * clinic (four Tuesdays) are the build prompt's own examples.
 */
import './_camps-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  campDays, campPayingLine, campPublicWho, campSpan, campTaxWarnings, campWhoLine, checkCampSettings, checkSessionDraft, newSessionDraft,
  sessionDaysLine, sessionPriceAdmin, sessionPricePublic, sessionTimeLine, type CampSession, type SessionDraft,
} from '../../lib/club-event-camp.ts';
import { CAMP_WORDS } from '../../lib/club-event-camp-words.ts';
import { FREE_PRICE_DRAFT, checkEventDraft, offeredEventKinds, type ClubEventDraft } from '../../lib/club-events.ts';
import { clubEventDayRows, type TeamClubEvent } from '../../lib/club-event-team-row.ts';

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const VENUE = '33333333-3333-4333-8333-333333333333';

const week = (id: string, name: string, first: string, last: string, extra: Partial<SessionDraft> = {}): SessionDraft => ({
  id, name, mode: 'run', firstDay: first, lastDay: last, dates: [], startTime: '09:00', endTime: '15:00', spots: '24', price: '225.00', earlyPrice: '200.00', ...extra,
});
const proved = (d: SessionDraft): CampSession => { const r = checkSessionDraft(d); assert.ok(r.ok, JSON.stringify(!r.ok && r.errors)); return r.value; };

const W1 = proved(week(ID1, 'Week 1', '2027-07-05', '2027-07-09'));
const W2 = proved(week(ID2, 'Week 2', '2027-07-12', '2027-07-16'));
const TUESDAYS = proved({ id: ID1, name: 'May Tuesdays', mode: 'dates', firstDay: '', lastDay: '', dates: ['2027-05-25', '2027-05-04', '2027-05-18', '2027-05-11', '2027-05-11'], startTime: '18:00', endTime: '19:30', spots: '12', price: '120', earlyPrice: '100' });

describe('a session', () => {
  it('a run of days is every day from the first to the last', () => {
    assert.deepEqual(W1.days, ['2027-07-05', '2027-07-06', '2027-07-07', '2027-07-08', '2027-07-09']);
    assert.equal(W1.priceCents, 22500);
    assert.equal(W1.earlyPriceCents, 20000);
  });
  it('chosen dates are sorted and kept once', () => {
    assert.deepEqual(TUESDAYS.days, ['2027-05-04', '2027-05-11', '2027-05-18', '2027-05-25']);
  });
  it('refuses what a family could not read', () => {
    const r = checkSessionDraft(week(ID1, '', '2027-07-09', '2027-07-05', { startTime: '15:00', endTime: '09:00', spots: '0', price: '200', earlyPrice: '225' }));
    assert.equal(r.ok, false);
    if (r.ok) return;
    assert.equal(r.errors.name, CAMP_WORDS.check.name);
    assert.equal(r.errors.lastDay, CAMP_WORDS.check.lastBeforeFirst);
    assert.equal(r.errors.endTime, CAMP_WORDS.check.endBeforeStart);
    assert.equal(r.errors.spots, CAMP_WORDS.check.spots);
    assert.equal(r.errors.earlyPrice, CAMP_WORDS.check.earlyNotLower);
  });
  it('a run is at most 120 days', () => {
    const r = checkSessionDraft(week(ID1, 'Summer', '2027-01-01', '2027-06-01'));
    assert.equal(r.ok, false);
  });
  it('needs the id its window made (a save sent twice adds it once)', () => {
    assert.equal(checkSessionDraft(week('not-a-uuid', 'Week 1', '2027-07-05', '2027-07-09')).ok, false);
  });
  it('a new one starts with the last one\'s time, spots and price, and empty days; a clinic\'s first on chosen dates', () => {
    const next = newSessionDraft('camp', week(ID1, 'Week 1', '2027-07-05', '2027-07-09'), ID2);
    assert.equal(next.id, ID2);
    assert.deepEqual([next.name, next.firstDay, next.lastDay, next.dates], ['', '', '', []]);
    assert.deepEqual([next.startTime, next.spots, next.price], ['09:00', '24', '225.00']);
    assert.equal(newSessionDraft('clinic', null, ID1).mode, 'dates');
    assert.equal(newSessionDraft('camp', null, ID1).mode, 'run');
  });
});

describe('the words a family and the club read', () => {
  it('days', () => {
    assert.equal(sessionDaysLine(W1), 'Mon to Fri, Jul 5–9');
    assert.equal(sessionDaysLine(TUESDAYS), 'Tuesdays, May 4, 11, 18 and 25');
  });
  it('time, through the one clock', () => {
    assert.equal(sessionTimeLine(W1), '9:00 a.m.–3:00 p.m.');
  });
  it('the early bird (C16): "$200.00 until May 31, then $225.00" while it runs, then the price', () => {
    const settings = { earlyBirdUntil: '2027-05-31' };
    assert.equal(sessionPricePublic(W1, settings, '2027-05-31'), '$200.00 until May 31, then $225.00');
    assert.equal(sessionPricePublic(W1, settings, '2027-06-01'), '$225.00');
    assert.equal(sessionPriceAdmin(W1, settings), '$225.00, $200.00 until May 31');
    assert.equal(sessionPricePublic({ priceCents: null, earlyPriceCents: null }, settings, '2027-05-01'), 'Free');
  });
  it('who it is for (C16): "For children born 2015–2019 · day camp"', () => {
    const settings = { bornFrom: 2015, bornTo: 2019, overnight: false, earlyBirdUntil: null, restDueOn: null, autoAccept: false, offerDays: 3 };
    assert.equal(campPublicWho('camp', settings), 'For children born 2015–2019 · day camp');
    assert.equal(campWhoLine('camp', settings), 'Born 2015–2019 · day camp');
    assert.equal(campPublicWho('clinic', { ...settings, bornFrom: null, bornTo: null }), null, 'a clinic for any age says nothing');
  });
  it('paying: a deposit and its day, or all of it; nothing on a free camp', () => {
    const settings = { bornFrom: null, bornTo: null, overnight: false, earlyBirdUntil: null, restDueOn: '2027-06-28', autoAccept: false, offerDays: 3 };
    const D1 = { ...W1, depositCents: 5000 };
    assert.equal(campPayingLine({ settings, sessions: [D1] }), '$50.00 deposit a session · the rest by Mon, Jun 28');
    // Owner 2026-12-21: each session has its own deposit, so two that differ are said on their rows, never as one figure.
    assert.equal(campPayingLine({ settings, sessions: [D1, { ...W1, id: W2.id, depositCents: 7500 }] }), CAMP_WORDS.page.deposits('Mon, Jun 28'));
    assert.equal(sessionPriceAdmin(D1, settings, [D1, { ...W1, id: W2.id, depositCents: 7500 }]), CAMP_WORDS.page.withDeposit('$225.00', '$50.00'));
    assert.equal(campPayingLine({ settings: { ...settings, restDueOn: null }, sessions: [W1] }), CAMP_WORDS.page.allOfIt);
    assert.equal(campPayingLine({ settings, sessions: [{ ...W1, priceCents: null, earlyPriceCents: null }] }), null);
  });
});

describe('GST/HST (C14): /accounting\'s three warnings, never a block', () => {
  const s = { bornFrom: 2015, bornTo: 2019, overnight: false };
  it('none for a day camp for children 14 and under', () => {
    assert.deepEqual(campTaxWarnings('camp', s, [W1], 2027), []);
  });
  it('older birth years, overnight, and a one-day clinic session', () => {
    assert.deepEqual(campTaxWarnings('camp', { ...s, bornFrom: 2011 }, [W1], 2027), [CAMP_WORDS.tax.olderYears]);
    assert.deepEqual(campTaxWarnings('camp', { ...s, overnight: true }, [W1], 2027), [CAMP_WORDS.tax.overnight]);
    assert.deepEqual(campTaxWarnings('clinic', s, [{ days: ['2027-05-04'] }], 2027), [CAMP_WORDS.tax.oneSession]);
  });
  it('a new camp starts Exempt; Taxable only when chosen', () => {
    const r = checkEventDraft(campDraft());
    assert.ok(r.ok);
    if (r.ok) assert.equal(r.value.paid.taxClass, 'exempt');
    const t = checkEventDraft({ ...campDraft(), taxClass: 'taxable' });
    assert.ok(t.ok && t.value.paid.taxClass === 'taxable');
  });
});

describe('the camp\'s own settings', () => {
  it('an early-bird price needs its date, on or before the first day', () => {
    const none = checkCampSettings({}, [W1, W2], 2026);
    assert.ok(!none.ok && none.errors.earlyBirdUntil === CAMP_WORDS.check.earlyBirdNeeded);
    const late = checkCampSettings({ earlyBirdUntil: '2027-07-06' }, [W1, W2], 2026);
    assert.ok(!late.ok && late.errors.earlyBirdUntil === CAMP_WORDS.check.earlyBirdAfter);
    assert.ok(checkCampSettings({ earlyBirdUntil: '2027-05-31' }, [W1, W2], 2026).ok);
  });
  it('a deposit needs the day the rest is due; a free camp drops both rather than refusing', () => {
    const r = checkCampSettings({ earlyBirdUntil: '2027-05-31' }, [{ ...W1, depositCents: 5000 }], 2026);
    assert.ok(!r.ok && r.errors.restDueOn === CAMP_WORDS.check.restDueNeeded);
    const free = { ...W1, priceCents: null, earlyPriceCents: null, depositCents: null };
    const f = checkCampSettings({ restDueOn: '2027-06-28', earlyBirdUntil: '2027-05-31' }, [free], 2026);
    assert.ok(f.ok && f.value.restDueOn === null && f.value.earlyBirdUntil === null);
  });
});

function campDraft(kind = 'camp'): ClubEventDraft {
  return {
    name: 'Summer skills camp', kind, startsOn: '', endsOn: '', severalDays: false, allDay: false, startTime: '', endTime: '',
    venueId: VENUE, shownTo: 'everyone', about: '', signupsOn: true, signupSpots: '', signupClosesOn: '', signupWho: 'family', ...FREE_PRICE_DRAFT, taxClass: '',
    sessions: [week(ID2, 'Week 2', '2027-07-12', '2027-07-16'), week(ID1, 'Week 1', '2027-07-05', '2027-07-09')],
    bornFrom: '2015', bornTo: '2019', earlyBirdUntil: '2027-05-31',
  };
}

describe('the event a camp makes', () => {
  it('Camp and Clinic are offered while open, in the drawing\'s order', () => {
    assert.deepEqual([...offeredEventKinds()], ['banquet', 'agm', 'camp', 'clinic', 'other']);
  });
  it('its days and time are read from the sessions, never typed; Session 3: it takes family sign-ups with no spots of its own', () => {
    const r = checkEventDraft(campDraft());
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(r.value.startsOn, '2027-07-05');
    assert.equal(r.value.endsOn, '2027-07-16');
    assert.equal(r.value.startTime, '09:00');
    // Session 3 (C1): a camp takes sign-ups when ticked and Everyone; always a family's, the spots are each session's.
    assert.equal(r.value.signup.on, true);
    assert.equal(r.value.signup.who, 'family');
    assert.equal(r.value.signup.spots, null);
    const staff = checkEventDraft({ ...campDraft(), shownTo: 'staff' });
    assert.ok(staff.ok && staff.value.signup.on === false, 'a Club staff camp takes none');
    assert.equal(r.value.camp?.sessions.length, 2);
    assert.equal(r.value.camp?.settings.bornFrom, 2015);
  });
  it('a camp keeps at least one session', () => {
    const r = checkEventDraft({ ...campDraft(), sessions: [] });
    assert.ok(!r.ok && r.errors.sessions === CAMP_WORDS.check.sessions);
  });
  it('the span is the sessions\'', () => {
    assert.deepEqual(campSpan([W2, W1]), { first: '2027-07-05', last: '2027-07-16' });
  });
});

describe('one calendar and team-schedule entry per session day (C3)', () => {
  it('the clinic\'s four Tuesdays are four entries, each titled with the session', () => {
    const days = campDays([TUESDAYS]);
    assert.deepEqual(days.map(d => d.day), ['2027-05-04', '2027-05-11', '2027-05-18', '2027-05-25']);
  });
  it('a team schedule row per session day, "Summer skills camp · Week 1", at the session\'s time; nothing between the weeks', () => {
    const e = {
      id: 'e1', name: 'Summer skills camp', kind: 'camp', startsOn: '2027-07-05', endsOn: '2027-07-16', allDay: false, startTime: '09:00', endTime: '15:00',
      sessionDays: campDays([W1, W2]).map(d => ({ day: d.day, name: d.session.name, startTime: d.session.startTime, endTime: d.session.endTime })),
    } as unknown as TeamClubEvent;
    const rows = clubEventDayRows(e);
    assert.equal(rows.length, 10);
    assert.equal(rows[0].event.name, 'Summer skills camp · Week 1');
    assert.equal(rows[9].event.name, 'Summer skills camp · Week 2');
    assert.ok(!rows.some(r => r.day === '2027-07-10' || r.day === '2027-07-11'), 'the weekend between is not a camp day');
  });
});
