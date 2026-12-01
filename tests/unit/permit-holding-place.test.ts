import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { permitHoldingPlace, type PermitTime } from '../../lib/permit-time.ts';

/**
 * S6·1 (Scheduling end to end Stage 6, owner 2026-11-30): a venue is the club's on every date a permit there runs, whatever
 * the weekday, hour or facility, dates off included. A place the club never permitted is free; so is a date after its
 * permits there ended, or before a later one starts. Time touching a permitted date is refused whole, naming the permit.
 */

const LIONS = 'v-lions', SCHOOL = 'v-school';
const block = (venueId: string, weekdays: number[], startTime: string, endTime: string, facilityIds: string[] = []) => ({
  id: `b-${venueId}-${weekdays.join('')}`, venueId, facilityIds, weekdays, startTime, endTime, fromDate: null, untilDate: null,
});

/** Summer diamonds 2027: Lions Park, Diamond 1, Tue and Thu 6:00–9:00 p.m., Jun 1 to Aug 31, Jul 1 off. */
const summer: PermitTime & { name: string } = {
  id: 'p-summer', name: 'Summer diamonds 2027', startsOn: '2027-06-01', endsOn: '2027-08-31',
  blocks: [block(LIONS, [2, 4], '18:00', '21:00', ['f-d1'])],
  datesOff: [{ day: '2027-07-01', note: 'Canada Day' }],
};
/** Spring 2027, ended May 15. */
const spring: PermitTime & { name: string } = {
  id: 'p-spring', name: 'Spring 2027', startsOn: '2027-04-01', endsOn: '2027-05-15',
  blocks: [block(LIONS, [6], '09:00', '12:00')], datesOff: [],
};
/** Fall 2027, starts Sep 10. */
const fall: PermitTime & { name: string } = {
  id: 'p-fall', name: 'Fall 2027', startsOn: '2027-09-10', endsOn: '2027-10-31',
  blocks: [block(LIONS, [2], '18:00', '21:00')], datesOff: [],
};
const permits = [spring, summer, fall];

describe('permitHoldingPlace (S6·1)', () => {
  it('another weekday, hour or facility at a permitted venue is still the permit’s', () => {
    // Saturday Jun 5, a morning, a facility the permit does not name.
    assert.equal(permitHoldingPlace(LIONS, ['2027-06-05'], permits)?.name, 'Summer diamonds 2027');
  });

  it('a date off is still the permit’s', () => {
    assert.equal(permitHoldingPlace(LIONS, ['2027-07-01'], permits)?.id, 'p-summer');
  });

  it('after an ended permit and before a later one, the place is free', () => {
    assert.equal(permitHoldingPlace(LIONS, ['2027-05-22', '2027-05-29'], permits), null);
    assert.equal(permitHoldingPlace(LIONS, ['2027-09-04'], permits), null, 'between summer and fall');
  });

  it('a venue the club never permitted is free', () => {
    assert.equal(permitHoldingPlace(SCHOOL, ['2027-06-05', '2027-07-01'], permits), null);
  });

  it('time that touches one permitted date is refused whole, naming the permit', () => {
    // May 29 is free, Jun 5 is summer's: the answer names summer (never trims the dates).
    assert.equal(permitHoldingPlace(LIONS, ['2027-05-29', '2027-06-05'], permits)?.name, 'Summer diamonds 2027');
  });

  it('names the permit of the earliest date it touches', () => {
    assert.equal(permitHoldingPlace(LIONS, ['2027-09-14', '2027-05-01'], permits)?.name, 'Spring 2027');
  });

  it('no venue or no dates is no answer', () => {
    assert.equal(permitHoldingPlace(null, ['2027-06-05'], permits), null);
    assert.equal(permitHoldingPlace(LIONS, [], permits), null);
  });
});
