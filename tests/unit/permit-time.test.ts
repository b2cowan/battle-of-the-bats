import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  fieldPrices, heldTime, overlappingBlocks, permitAnswer, permitUse, weekdayOf,
  type PermitTime, type UseBooking, type VenueFacilities,
} from '../../lib/permit-time.ts';
import {
  PERMIT_WORDS as W, facilityListWords, fieldHourSentence, fieldPricesSentence, hoursWords, permitCalendarLine, permitLine, permitMoney,
  permitSeriesLine, permitNoun, priceGroups, renewedName, shareWords, type PermitOutside, type PricePlace,
} from '../../lib/permit-words.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * THE PERMIT'S ANSWER, CASE BY CASE (Club Tier Stage 10a, Ask 3 — the build prompt's table) and the permit's arithmetic
 * (Ask 21: the dome's $72.00 / $36.00; the use's Held − Booked = Unused, totals = Σ rows). The names are the test club's
 * (scripts/seed-club-fixture.mjs --club-permits); the dates are fixed here so the cases never drift.
 */

const LIONS = 'v-lions', KINSMEN = 'v-kinsmen', DOME = 'v-dome', WESTFIELD = 'v-westfield';
const D1 = 'f-d1', D2 = 'f-d2', D3 = 'f-d3', DA = 'f-da', DB = 'f-db';
const FIELDS = ['f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6'];
const venues: VenueFacilities = new Map<string, string[]>([
  [LIONS, [D1, D2, D3]], [KINSMEN, [DA, DB]], [DOME, FIELDS], [WESTFIELD, []],
]);

/** Fall diamonds 2026: Lions Park Diamond 2 Tue + Thu 5:30–9:00 p.m., Kinsmen Park Diamond B Tue 6:00–9:00 p.m. */
const fall: PermitTime = {
  id: 'p-fall', startsOn: '2026-09-08', endsOn: '2026-10-29',
  blocks: [
    { id: 'b-1', venueId: LIONS, facilityIds: [D2], weekdays: [2, 4], startTime: '17:30', endTime: '21:00', fromDate: null, untilDate: null },
    { id: 'b-2', venueId: KINSMEN, facilityIds: [DB], weekdays: [2], startTime: '18:00', endTime: '21:00', fromDate: null, untilDate: null },
  ],
  datesOff: [{ day: '2026-10-13', note: 'Thanksgiving week' }],
};
/** The winter dome: Fields 1–6, Sundays 8:00–11:00 a.m., Oct 4, 2026 – Mar 28, 2027, Dec 27 off. */
const dome: PermitTime = {
  id: 'p-dome', startsOn: '2026-10-04', endsOn: '2027-03-28',
  blocks: [{ id: 'b-dome', venueId: DOME, facilityIds: [], weekdays: [7], startTime: '08:00', endTime: '11:00', fromDate: null, untilDate: null }],
  datesOff: [{ day: '2026-12-27', note: 'the dome is closed' }],
};

const at = (day: string, from: string, to: string) => ({ startMs: Date.parse(zonedWallClockToUtc(day, from)!), endMs: Date.parse(zonedWallClockToUtc(day, to)!) });
const booking = (venueId: string | null, facilityId: string | null, day: string, from: string, to: string) => ({ venueId, facilityId, ...at(day, from, to) });

describe('the permit\'s answer (Ask 3) — case by case', () => {
  it('weekdays are Monday first: Tue Sep 8, 2026 is 2, Sun Oct 4 is 7', () => {
    assert.equal(weekdayOf('2026-09-08'), 2);
    assert.equal(weekdayOf('2026-10-04'), 7);
  });
  it('inside: a Tuesday 6:00–7:30 p.m. on Diamond 2', () => {
    assert.deepEqual(permitAnswer(booking(LIONS, D2, '2026-10-20', '18:00', '19:30'), [fall], venues), { kind: 'inside' });
  });
  it('outside by day: a Wednesday on Diamond 2 — the line says what it covers', () => {
    const a = permitAnswer(booking(LIONS, D2, '2026-10-21', '18:00', '19:30'), [fall], venues);
    assert.equal(a.kind, 'outside');
    if (a.kind !== 'outside') return;
    assert.equal(a.onFacility, true);
    assert.deepEqual(a.covers, [{ facilityIds: [D2], weekdays: [2, 4], startTime: '17:30', endTime: '21:00' }]);
    assert.equal(a.until, '2026-10-29');
    assert.equal(a.dateOff, null);
  });
  it('outside by hour: a 5:00 p.m. start on a 5:30 block', () => {
    assert.equal(permitAnswer(booking(LIONS, D2, '2026-10-20', '17:00', '18:30'), [fall], venues).kind, 'outside');
  });
  it('partly outside: 8:30–9:30 p.m. on a block to 9:00 is outside (the WHOLE time must be held)', () => {
    assert.equal(permitAnswer(booking(LIONS, D2, '2026-10-22', '20:30', '21:30'), [fall], venues).kind, 'outside');
  });
  it('touching the ends is inside: 5:30–9:00 exactly', () => {
    assert.equal(permitAnswer(booking(LIONS, D2, '2026-10-22', '17:30', '21:00'), [fall], venues).kind, 'inside');
  });
  it('a facility the permit doesn\'t hold at that venue is outside, and the line names the venue\'s blocks', () => {
    const a = permitAnswer(booking(LIONS, D1, '2026-10-20', '18:00', '19:30'), [fall], venues);
    assert.equal(a.kind, 'outside');
    if (a.kind === 'outside') assert.equal(a.onFacility, false);
  });
  it('facility not set: inside when ANY block at the venue holds the time; outside when none does', () => {
    assert.equal(permitAnswer(booking(LIONS, null, '2026-10-20', '18:00', '19:30'), [fall], venues).kind, 'inside');
    const a = permitAnswer(booking(LIONS, null, '2026-10-21', '18:00', '19:30'), [fall], venues);
    assert.equal(a.kind, 'outside');
    if (a.kind === 'outside') assert.equal(a.onFacility, false);
  });
  it('a date off is outside, and the answer names it', () => {
    const a = permitAnswer(booking(LIONS, D2, '2026-10-13', '18:00', '19:30'), [fall], venues);
    assert.equal(a.kind, 'outside');
    if (a.kind === 'outside') assert.deepEqual(a.dateOff, { day: '2026-10-13', note: 'Thanksgiving week' });
  });
  it('two permits at one venue: inside any one is inside', () => {
    const wednesdays: PermitTime = {
      id: 'p-wed', startsOn: '2026-10-01', endsOn: '2026-10-31',
      blocks: [{ id: 'b-w', venueId: LIONS, facilityIds: [D2], weekdays: [3], startTime: '17:00', endTime: '20:00', fromDate: null, untilDate: null }],
      datesOff: [],
    };
    assert.equal(permitAnswer(booking(LIONS, D2, '2026-10-21', '18:00', '19:30'), [fall, wednesdays], venues).kind, 'inside');
    assert.equal(permitAnswer(booking(LIONS, D2, '2026-10-20', '18:00', '19:30'), [fall, wednesdays], venues).kind, 'inside');
  });
  it('a venue the club holds no permit at says nothing', () => {
    assert.deepEqual(permitAnswer(booking(WESTFIELD, null, '2026-10-20', '18:00', '19:30'), [fall], venues), { kind: 'none' });
  });
  it('a date before the club\'s first permit there says nothing (no permit there had started)', () => {
    assert.deepEqual(permitAnswer(booking(LIONS, D2, '2026-09-01', '18:00', '19:30'), [fall], venues), { kind: 'none' });
  });
  it('a date after every permit there ended is outside, ENDED, naming the last one (9d2a·H)', () => {
    const a = permitAnswer(booking(LIONS, D2, '2027-06-17', '18:00', '19:30'), [fall], venues);
    assert.deepEqual(a, { kind: 'outside', day: '2027-06-17', onFacility: true, covers: [], until: '2026-10-29', dateOff: null, ended: true, permitId: 'p-fall' });
    // a facility the ended permit never held: about the venue
    const v = permitAnswer(booking(LIONS, D1, '2027-06-17', '18:00', '19:30'), [fall], venues);
    assert.equal(v.kind === 'outside' && v.onFacility, false);
    // the LAST one to end is named; a later permit not yet started doesn't hold the day either
    const spring: PermitTime = { ...fall, id: 'p-spring', startsOn: '2027-04-01', endsOn: '2027-05-31', datesOff: [] };
    const next: PermitTime = { ...fall, id: 'p-next', startsOn: '2027-09-01', endsOn: '2027-10-31', datesOff: [] };
    const b = permitAnswer(booking(LIONS, D2, '2027-06-17', '18:00', '19:30'), [fall, spring, next], venues);
    assert.equal(b.kind === 'outside' && b.until, '2027-05-31');
    assert.equal(b.kind === 'outside' && b.permitId, 'p-spring');
    // two that ended the same day: the line is about both, so no door
    const twin: PermitTime = { ...spring, id: 'p-twin' };
    const c = permitAnswer(booking(LIONS, D2, '2027-06-17', '18:00', '19:30'), [spring, twin], venues);
    assert.equal(c.kind === 'outside' && c.permitId, null);
  });
  it('the permit the line is about: the one permit, the date off\'s own, or none when it is about two', () => {
    const one = permitAnswer(booking(LIONS, D2, '2026-10-21', '18:00', '19:30'), [fall], venues);
    assert.equal(one.kind === 'outside' && one.permitId, 'p-fall');
    assert.equal(one.kind === 'outside' && one.ended, false);
    const wednesdays: PermitTime = {
      id: 'p-wed', startsOn: '2026-10-01', endsOn: '2026-10-31',
      blocks: [{ id: 'b-w', venueId: LIONS, facilityIds: [D2], weekdays: [3], startTime: '17:00', endTime: '18:00', fromDate: null, untilDate: null }],
      datesOff: [],
    };
    const two = permitAnswer(booking(LIONS, D2, '2026-10-21', '18:00', '19:30'), [fall, wednesdays], venues);
    assert.equal(two.kind === 'outside' && two.permitId, null);
    const off = permitAnswer(booking(LIONS, D2, '2026-10-13', '18:00', '19:30'), [fall, wednesdays], venues);
    assert.equal(off.kind === 'outside' && off.permitId, 'p-fall');
  });
  it('a club with no permits says nothing', () => {
    assert.deepEqual(permitAnswer(booking(LIONS, D2, '2026-10-21', '18:00', '19:30'), [], venues), { kind: 'none' });
  });
  it('a place that isn\'t one of the club\'s venues says nothing', () => {
    assert.deepEqual(permitAnswer(booking(null, null, '2026-10-21', '18:00', '19:30'), [fall], venues), { kind: 'none' });
  });
  it('across a daylight-saving change: the dome\'s 8:00 a.m. is 8:00 a.m. on both sides of Nov 1 and Mar 14', () => {
    assert.equal(permitAnswer(booking(DOME, FIELDS[0], '2026-10-25', '08:00', '09:30'), [dome], venues).kind, 'inside'); // EDT
    assert.equal(permitAnswer(booking(DOME, FIELDS[0], '2026-11-01', '08:00', '09:30'), [dome], venues).kind, 'inside'); // the change's own Sunday
    assert.equal(permitAnswer(booking(DOME, FIELDS[0], '2026-11-08', '08:00', '09:30'), [dome], venues).kind, 'inside'); // EST
    assert.equal(permitAnswer(booking(DOME, FIELDS[5], '2027-03-14', '09:30', '11:00'), [dome], venues).kind, 'inside'); // back to EDT
    assert.equal(permitAnswer(booking(DOME, FIELDS[0], '2026-11-08', '07:30', '09:00'), [dome], venues).kind, 'outside');
  });
  it('the fixture\'s 11U AA Wednesday at Lions Park, no diamond set: outside, the line names Diamond 2\'s nights', () => {
    const a = permitAnswer(booking(LIONS, null, '2026-10-21', '18:00', '19:30'), [fall], venues);
    assert.equal(a.kind, 'outside');
    if (a.kind === 'outside') assert.deepEqual(a.covers.map(c => c.facilityIds), [[D2]]);
  });
});

const named = (o: Partial<PermitOutside>): PermitOutside => ({
  kind: 'outside', day: '2026-10-21', venueName: 'Lions Park', facilityName: 'Diamond 2', onFacility: true,
  covers: [{ facilities: ['Diamond 2'], weekdays: [2, 4], startTime: '17:30', endTime: '21:00' }],
  until: '2026-10-29', dateOff: null, ended: false, permitId: 'p-fall', ...o,
});

describe('the quiet line\'s words (specimen 3)', () => {
  it('says the drawing\'s sentence', () => {
    assert.equal(permitLine(named({}), 'baseball'), 'Outside the club’s permit for Diamond 2. It covers Tue and Thu, 5:30–9:00 p.m., until Oct 29.');
  });
  it('about the venue when the facility isn\'t the permit\'s, naming the facility it covers', () => {
    assert.equal(
      permitLine(named({ facilityName: null, onFacility: false }), 'baseball'),
      'Outside the club’s permit at Lions Park. It covers Diamond 2 on Tue and Thu, 5:30–9:00 p.m., until Oct 29.',
    );
  });
  it('names a date off', () => {
    assert.equal(
      permitLine(named({ dateOff: { day: '2026-10-13', note: 'Thanksgiving week' } }), 'baseball'),
      'Outside the club’s permit for Diamond 2: Oct 13 is a date off (Thanksgiving week).',
    );
  });
  it('the calendar says it once, short — "a permit the club holds" when no facility is set', () => {
    assert.equal(permitCalendarLine(named({ facilityName: null, onFacility: false }), 'baseball'), 'Outside the club’s permit at Lions Park.');
    assert.equal(permitCalendarLine(named({}), 'baseball'), 'Outside the club’s permit for Diamond 2.');
  });
  it('a series counts its dates and says what the permit covers once', () => {
    assert.equal(
      permitSeriesLine([named({}), null, named({ day: '2026-10-28' })], ['2026-10-21', '2026-10-24', '2026-10-28'], 'baseball'),
      '2 of 3 dates are outside the club’s permit for Diamond 2. It covers Tue and Thu, 5:30–9:00 p.m., until Oct 29.',
    );
  });
  it('says when the permit ended (9d2a·H): the year when it isn\'t the booking\'s, "It ended" in a series', () => {
    const ended = named({ day: '2027-06-17', covers: [], until: '2026-09-30', ended: true });
    assert.equal(permitLine(ended, 'baseball'), 'Outside the club’s permit for Diamond 2: the permit ended Sep 30, 2026.');
    assert.equal(permitCalendarLine(ended, 'baseball'), 'Outside the club’s permit for Diamond 2: the permit ended Sep 30, 2026.');
    assert.equal(permitLine(named({ day: '2026-11-03', covers: [], until: '2026-10-29', ended: true }), 'baseball'), 'Outside the club’s permit for Diamond 2: the permit ended Oct 29.');
    assert.equal(
      permitSeriesLine([ended, ended], ['2027-06-17', '2027-06-24'], 'baseball'),
      'Both dates are outside the club’s permit for Diamond 2. It ended Sep 30, 2026.',
    );
  });
  it('a run of numbered fields reads as a range', () => {
    assert.equal(facilityListWords(['Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5', 'Field 6']), 'Fields 1–6');
    assert.equal(facilityListWords(['Lane 1', 'Lane 2']), 'Lane 1 and Lane 2');
  });
});

describe('what a permit holds and what an hour costs (Ask 21)', () => {
  it('Fall diamonds: 80 h held, 10 h a week, $40.00 an hour held', () => {
    const h = heldTime(fall, venues);
    // The Thanksgiving-week Tuesday is a date off: 15 Diamond 2 nights (3.5 h) and 7 Diamond B Tuesdays (3 h).
    assert.equal(h.heldMinutes / 60, 15 * 3.5 + 7 * 3);
    const noOff = heldTime({ ...fall, datesOff: [] }, venues);
    assert.equal(noOff.heldMinutes / 60, 80);
    assert.equal(noOff.weekMinutes / 60, 10);
    const p = fieldPrices({ ...fall, datesOff: [] }, venues, new Map(), 3200);
    assert.equal(p.fullHour, 40);
    assert.equal(p.allFull, true);
  });
  it('the dome: Fields 1–4 full + 5–6 half, 25 Sundays × 3 h, $27,000.00 → $72.00 a full field, $36.00 a half', () => {
    const h = heldTime(dome, venues);
    assert.equal(h.heldMinutes / 60, 450);
    const shares = new Map([[FIELDS[4], 0.5], [FIELDS[5], 0.5]]);
    const p = fieldPrices(dome, venues, shares, 27000);
    assert.equal(p.fullFieldHours, 375);
    assert.equal(p.fullHour, 72);
    assert.equal(p.hourOf(FIELDS[0]), 72);
    assert.equal(p.hourOf(FIELDS[5]), 36);
    assert.equal(p.allFull, false);
  });
  it('no cost: no price', () => {
    assert.equal(fieldPrices(dome, venues, new Map(), null).fullHour, null);
  });
  it('a percent is of a FULL field\'s hour, never of the cost: Field 1 at 75%, 2–6 full → $62.61 and $46.96 (owner 2026-10-11)', () => {
    const p = fieldPrices(dome, venues, new Map([[FIELDS[0], 0.75]]), 27000);
    assert.equal(p.fullFieldHours, 75 * 5.75);
    assert.equal(permitMoney(p.fullHour), '$62.61');
    assert.equal(W.anHour(p.hourOf(FIELDS[0])!), '$46.96 an hour');
    assert.equal(fieldPricesSentence([0.75, 1, 1, 1, 1, 1], 27000, p.fullHour!, 'field'),
      '5 full fields and 1 field at 75% share the $27,000.00: a full field is $62.61 an hour.');
  });
  it('the prices line names each kind once — never "at a share share the"', () => {
    assert.equal(fieldPricesSentence([1, 1, 1, 1, 0.5, 0.5], 27000, 72, 'field'),
      '4 full fields and 2 half fields share the $27,000.00: a full field is $72.00 an hour, a half field $36.00.');
    assert.equal(fieldPricesSentence([1, 0.5, 0.75, 0.6, 0.75], 1000, 10, 'field'),
      '1 full field, 1 half field, 2 fields at 75% and 1 field at 60% share the $1,000.00: a full field is $10.00 an hour, a half field $5.00.');
    assert.equal(fieldPricesSentence([1], 3200, 40, 'field'), '1 full field pays the $3,200.00: a full field is $40.00 an hour.');
  });
  it('a field\'s price in words: its size, and the workbook\'s cell', () => {
    assert.deepEqual(shareWords(1, 'field'), { size: 'Full field', short: 'Full' });
    assert.deepEqual(shareWords(0.5, 'field'), { size: 'Half field', short: 'Half' });
    assert.deepEqual(shareWords(0.3333, 'field'), { size: '33.3% of a full field', short: '33.3%' });
  });
  it('two blocks holding one place at one time are refused', () => {
    const twice: PermitTime = { ...fall, blocks: [fall.blocks[0], { ...fall.blocks[0], id: 'b-x', weekdays: [4], startTime: '20:00', endTime: '22:00' }] };
    assert.deepEqual(overlappingBlocks(twice, venues), ['b-1', 'b-x']);
    assert.equal(overlappingBlocks(fall, venues), null);
  });
  it('hours read as the drawings say them', () => {
    assert.equal(hoursWords(80 * 60), '80 h');
    assert.equal(hoursWords(51.5 * 60), '51.5 h');
  });
});

describe('the use: Held − Booked = Unused per block, totals = Σ rows, a place counted once', () => {
  const ub = (key: string, owner: string, venueId: string, facilityId: string | null, day: string, from: string, to: string): UseBooking =>
    ({ key, ownerName: owner, ...booking(venueId, facilityId, day, from, to) });
  const bookings: UseBooking[] = [
    ub('a', '14U AA', LIONS, D2, '2026-10-20', '17:30', '19:30'),
    ub('b', '13U AAA', LIONS, D2, '2026-10-20', '18:00', '20:00'),     // overlaps 14U AA: the place counts once
    ub('c', '11U AA', LIONS, null, '2026-10-21', '18:00', '19:30'),    // Wednesday, no diamond: outside
    ub('d', '11U AA', KINSMEN, DB, '2026-10-20', '18:00', '19:30'),
    ub('e', 'Reds', KINSMEN, DB, '2026-10-22', '18:00', '19:30'),      // Thursday on Diamond B: outside (Tuesdays only)
    ub('f', '12U AA', LIONS, D2, '2026-10-22', '20:30', '21:30'),      // half inside, half outside
  ];
  const use = permitUse({ ...fall, datesOff: [] }, bookings, { venueFacilities: venues });

  it('booked per block: the Tuesday 5:30–8:00 once, plus Thursday 8:30–9:00', () => {
    const d2 = use.blocks.find(b => b.blockId === 'b-1')!;
    assert.equal(d2.heldMinutes / 60, 56);
    assert.equal(d2.bookedMinutes / 60, 2.5 + 0.5);
    assert.deepEqual(d2.who, ['14U AA', '13U AAA', '12U AA']);
    const db = use.blocks.find(b => b.blockId === 'b-2')!;
    assert.equal(db.heldMinutes / 60, 24);
    assert.equal(db.bookedMinutes / 60, 1.5);
  });
  it('held − booked = unused for every block, and the totals are the sum of the rows', () => {
    for (const b of use.blocks) assert.ok(b.heldMinutes - b.bookedMinutes >= 0);
    assert.equal(use.totals.heldMinutes, use.blocks.reduce((n, b) => n + b.heldMinutes, 0));
    assert.equal(use.totals.bookedMinutes, use.blocks.reduce((n, b) => n + b.bookedMinutes, 0));
    assert.equal(use.totals.unusedMinutes, use.totals.heldMinutes - use.totals.bookedMinutes);
    assert.equal(use.totals.heldMinutes, use.days.reduce((n, d) => n + d.heldMinutes, 0));
    assert.equal(use.totals.bookedMinutes, use.days.reduce((n, d) => n + d.bookedMinutes, 0));
  });
  it('a booking outside every block counts nowhere in the use, and the use lists none (owner 2026-10-11)', () => {
    // The Wednesday, the Thursday on Diamond B (Tuesdays only) and the half hour past 9:00 are outside the permit: they
    // add no Booked time and no name to a row. A permit never lists them — the booking says so where it is made.
    const db = use.blocks.find(b => b.blockId === 'b-2')!;
    assert.equal(db.who.includes('Reds'), false);
    assert.equal('outside' in use, false);
    assert.deepEqual(Object.keys(use.totals).sort(), ['bookedMinutes', 'heldMinutes', 'unusedMinutes']);
  });
  it('a booking with no diamond set inside a block counts on the block and says so, never past what it holds', () => {
    const u = permitUse({ ...fall, datesOff: [] }, [ub('n', '11U AA', LIONS, null, '2026-10-20', '18:00', '19:30')], { venueFacilities: venues });
    const d2 = u.blocks.find(b => b.blockId === 'b-1')!;
    assert.equal(d2.unplacedMinutes, 90);
    assert.equal(d2.bookedMinutes, 90);
  });
  it('a booking with no field set counts once, however many of the permit\'s blocks hold those hours', () => {
    // The dome held as two blocks at the same hours — Fields 1–3 and Fields 4–6 (/review 10a).
    const split: PermitTime = {
      ...dome, datesOff: [],
      blocks: [
        { ...dome.blocks[0], id: 'b-low', facilityIds: FIELDS.slice(0, 3) },
        { ...dome.blocks[0], id: 'b-high', facilityIds: FIELDS.slice(3) },
      ],
    };
    const u = permitUse(split, [ub('n', '13U AAA', DOME, null, '2026-10-04', '08:00', '10:00')], { venueFacilities: venues });
    assert.equal(u.blocks.reduce((n, b) => n + b.unplacedMinutes, 0), 120);
    assert.equal(u.totals.bookedMinutes, 120);
    // A booking past one block's hours into the next is counted in both parts, once each.
    const later: PermitTime = {
      ...split,
      blocks: [split.blocks[0], { ...split.blocks[1], startTime: '11:00', endTime: '13:00' }],
    };
    const v = permitUse(later, [ub('m', '13U AAA', DOME, null, '2026-10-04', '10:00', '12:00')], { venueFacilities: venues });
    assert.equal(v.totals.bookedMinutes, 120);
  });
});

describe('Renew names next year\'s copy', () => {
  it('a season span moves both ends, keeping its dash', () => {
    assert.equal(renewedName('Dome 2026–27'), 'Dome 2027–28');
    assert.equal(renewedName('Dome 2026-27 winter'), 'Dome 2027-28 winter');
    assert.equal(renewedName('Dome 2099–00'), 'Dome 2100–01');
  });
  it('a single year moves on one', () => {
    assert.equal(renewedName('Fall diamonds 2026'), 'Fall diamonds 2027');
  });
  it('a four-digit span moves both ends; a date in the name moves its year, never its month (/review 10a)', () => {
    assert.equal(renewedName('Fall 2026-2027'), 'Fall 2027-2028');
    assert.equal(renewedName('2026-10-11 dome'), '2027-10-11 dome');
    assert.equal(renewedName('Lions Park 2026-10'), 'Lions Park 2027-10');
  });
  it('a name with no year says so, never a silent duplicate', () => {
    assert.equal(renewedName('Lions Park diamonds'), 'Lions Park diamonds (next year)');
    assert.ok(renewedName('x'.repeat(130)).length <= 120);
  });
});

describe('the cost as rows: one row per price, and how the hour was worked out (owner 2026-10-11)', () => {
  const place = (venueId: string, venueName: string, facilityName: string | null, share: number, hour: number): PricePlace =>
    ({ venueId, venueName, facilityName, share, hour });
  it('the dome: Fields 1–4 full and Field 5 and Field 6 half read as two rows, each with its hour', () => {
    const rows = priceGroups([1, 2, 3, 4, 5, 6].map(n => place(DOME, 'Lakeshore Dome', `Field ${n}`, n > 4 ? 0.5 : 1, n > 4 ? 36 : 72)), 'field');
    assert.deepEqual(rows.map(r => [r.title, r.size, r.hour]), [['Fields 1–4', 'Full field', 72], ['Field 5 and Field 6', 'Half field', 36]]);
  });
  it('nine fields at four prices read as four rows, in the fields\' order', () => {
    const shares = [1, 1, 1, 1, 0.5, 0.5, 0.75, 0.25, 0.25];
    const rows = priceGroups(shares.map((s, i) => place(DOME, 'Lakeshore Dome', `Field ${i + 1}`, s, 57.6 * s)), 'field');
    assert.deepEqual(rows.map(r => [r.title, r.size]), [
      ['Fields 1–4', 'Full field'], ['Field 5 and Field 6', 'Half field'], ['Field 7', '75% of a full field'], ['Field 8 and Field 9', '25% of a full field'],
    ]);
  });
  it('a row never joins two parks, even at one price; each names its park', () => {
    const rows = priceGroups([
      place(LIONS, 'Lions Park', 'Diamond 2', 1, 40),
      place(KINSMEN, 'Kinsmen Park', 'Diamond A', 0.5, 20), place(KINSMEN, 'Kinsmen Park', 'Diamond B', 0.5, 20),
      place(KINSMEN, 'Kinsmen Park', 'Diamond C', 1, 40),
    ]);
    assert.deepEqual(rows.map(r => r.title), ['Lions Park · Diamond 2', 'Kinsmen Park · Diamond A and Diamond B', 'Kinsmen Park · Diamond C']);
  });
  it('a venue with no facilities is one place, named by the venue', () => {
    assert.deepEqual(priceGroups([place(WESTFIELD, 'Westfield School', null, 0.5, 10)]).map(r => r.title), ['Westfield School']);
  });
  it('the line under the rows says the arithmetic once, never the prices again', () => {
    assert.equal(fieldHourSentence(27000, 375, 72, 'field'), '$27,000.00 over 375 full-field hours: a full field is $72.00 an hour.');
    assert.equal(fieldHourSentence(27000, 468.75, 57.6, 'field'), '$27,000.00 over 468.75 full-field hours: a full field is $57.60 an hour.');
    assert.equal(fieldHourSentence(27000, 374.99999999, 72, 'field'), '$27,000.00 over 375 full-field hours: a full field is $72.00 an hour.');
    assert.equal(fieldHourSentence(90000, 1250, 72, 'field'), '$90,000.00 over 1,250 full-field hours: a full field is $72.00 an hour.');
  });
});

describe('a permit says the facility’s own word (Scheduling end to end Stage 1, W13)', () => {
  it('the noun follows the kinds of the permit’s places: one kind its own word, a mix "facility", none "facility"', () => {
    assert.equal(permitNoun(['diamond']), 'diamond');
    assert.equal(permitNoun(['diamond', 'diamond']), 'diamond');
    assert.equal(permitNoun(['court']), 'court');
    assert.equal(permitNoun(['diamond', 'field']), 'facility');
    assert.equal(permitNoun([]), 'facility');
    assert.equal(permitNoun(null), 'facility');
    assert.equal(permitNoun(['other']), 'facility', 'Other says nothing');
  });
  it('the sentences take the noun: the drawing’s diamond, a court, and facility with its own plural', () => {
    assert.equal(fieldPricesSentence([1, 1, 1, 1, 0.5, 0.5], 27000, 72, 'diamond'),
      '4 full diamonds and 2 half diamonds share the $27,000.00: a full diamond is $72.00 an hour, a half diamond $36.00.');
    assert.equal(fieldPricesSentence([0.75, 1, 1], 1000, 10, 'diamond'), '2 full diamonds and 1 diamond at 75% share the $1,000.00: a full diamond is $10.00 an hour.');
    assert.equal(fieldPricesSentence([1, 1, 0.5], 1000, 10, 'facility'), '2 full facilities and 1 half facility share the $1,000.00: a full facility is $10.00 an hour, a half facility $5.00.');
    assert.equal(fieldHourSentence(27000, 375, 72, 'diamond'), '$27,000.00 over 375 full-diamond hours: a full diamond is $72.00 an hour.');
    assert.deepEqual(shareWords(1, 'court'), { size: 'Full court', short: 'Full' });
    assert.deepEqual(shareWords(0.5, 'court'), { size: 'Half court', short: 'Half' });
    assert.equal(shareWords(0.75, 'diamond').size, '75% of a full diamond');
    assert.equal(W.sectionPrices('diamond'), 'What each diamond costs');
    assert.equal(W.aFullFieldHour('court'), 'A full court, an hour');
    assert.equal(W.pricesPending('diamond'), 'A diamond at a percent costs that percent of a full diamond. Each diamond’s price an hour shows here once the permit has its cost and its time.');
    assert.equal(W.percentLabel('Diamond 2', 'diamond'), 'Diamond 2: the percent of a full diamond’s price');
    assert.equal(W.deleteBody, 'Its blocks, prices, dates off and document go with it. Nothing booked at its venues changes.');
  });
});

describe('a permit that runs in a year it did not start in (Scheduling end to end Stage 1, S1·1)', () => {
  it('the cell and the export say where its money is counted', () => {
    assert.equal(W.countedIn('2026'), 'Counted in 2026');
    assert.equal(W.exportSubtitle('2027', 0, 4), 'The permits that start in 2027 · 4 permits');
    assert.equal(W.exportSubtitle('2027', 1, 4), 'The permits that start in 2027, and 1 that started in an earlier year · 4 permits');
    assert.equal(W.exportSubtitle('2027', 2, 5), 'The permits that start in 2027, and 2 that started in earlier years · 5 permits');
  });
});

describe('the by-venue permit read names its join', () => {
  it('a block points at a permit twice (permit_id, from_permit_id), so an unnamed join is refused and the read fails', () => {
    const src = readFileSync('lib/permit-lookup.ts', 'utf8');
    assert.match(src, /org_time_blocks!org_time_blocks_permit_id_fkey!inner\(org_venue_id\)/);
    assert.doesNotMatch(src, /org_time_blocks!inner\(/);
  });
});
