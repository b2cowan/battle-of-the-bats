/**
 * A venue's page (Club seats Stage 1 Session 1B): who This week names, the printed sheet's columns, the week in the
 * address, and the page's place in the header. Pins the /legal 2026-12-18 masks (docs/agents/legal/
 * CLUB_SEATS_STAGE1B_THIS_WEEK_REVIEW.md) and the owner's question-A ruling ("A team" for a level-limited reader).
 */
import './_events-open-for-test.ts';
import './_sponsorships-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  venueWeekDocument, venueWeekStart, venueWeekWords, weekRowForTournamentDay, weekRowFromCalendar, weekRowFromPool, type VenueWeekRow,
} from '../../lib/venue-week.ts';
import type { ClubBooking } from '../../lib/venue-clash.ts';
import type { CalendarBooking } from '../../lib/club-calendar-view.ts';
import { clubPlaceAt, type ClubPlaceAccess } from '../../lib/admin-kit-nav.ts';
import { readCode } from './_source-code.ts';

const at = (iso: string) => Date.parse(iso);
const pool = (over: Partial<ClubBooking>): ClubBooking => ({
  key: 'rep_event:1', program: 'rep', owner: 'team:t1', ownerName: '13U AAA', kind: 'practice',
  startMs: at('2026-12-15T23:00:00Z'), endMs: at('2026-12-16T00:30:00Z'),
  venueId: 'v1', facilityId: 'f2', venueName: 'Harbourview Park', facilityName: 'Diamond 2', ...over,
});
const nobodyHidden = () => false;

describe('This week: a booking from a program the reader does not open (ruling 6)', () => {
  it('names a rep team as the venue window does, with its kind and time, never as a link', () => {
    const row = weekRowFromPool(pool({}), nobodyHidden);
    assert.equal(row.who, '13U AAA');
    assert.equal(row.sub, 'Rep team practice');
    assert.equal(row.facility, 'Diamond 2');
    assert.equal(row.day, '2026-12-15');
    assert.match(row.time, /6:00–7:30 p\.m\./);
    assert.equal(row.href, null);
  });

  it('a booking whose end was never entered reads its start alone, as the Calendar says it', () => {
    assert.equal(weekRowFromPool(pool({ program: 'league', owner: 'league', ownerName: '2026 House League', kind: 'game', endAssumed: true }), nobodyHidden).time, '6:00 p.m.');
  });

  it('a team outside a level-limited reader’s levels reads "A team" (owner ruling 2026-12-18, question A)', () => {
    const row = weekRowFromPool(pool({}), id => id === 't1');
    assert.equal(row.who, 'A team');
    assert.equal(row.sub, 'Rep team practice', 'still busy, still its kind: a full field never reads as free');
  });

  it('names a house league booking by its season only, never its teams', () => {
    const row = weekRowFromPool(pool({ key: 'league_game:9', program: 'league', owner: 'league', ownerName: '2026 House League', kind: 'game' }), nobodyHidden);
    assert.equal(row.who, '2026 House League');
    assert.equal(row.sub, 'House league game');
    assert.equal(row.href, null);
  });

  it('never names a club event, whatever the pool row carries (/legal 2026-11-28)', () => {
    const row = weekRowFromPool(pool({ key: 'club_event:s1', program: 'event', owner: 'event:e1', ownerName: 'Opening day', kind: 'club_event' }), nobodyHidden);
    assert.equal(row.who, 'A club event');
    assert.equal(row.sub, null);
    assert.ok(!JSON.stringify(row).includes('Opening day'));
  });

  it('a tournament’s games at the venue are one row a day, each field named once', () => {
    const g = (id: string, start: string, field: string) => pool({
      key: `tournament_game:${id}`, program: 'tournament', owner: 'tournament:x', ownerName: 'Kestrel Bay Classic', kind: 'game',
      startMs: at(start), endMs: at(start) + 90 * 60_000, facilityName: field,
    });
    const row = weekRowForTournamentDay([g('2', '2026-12-19T15:00:00Z', 'Diamond 2'), g('1', '2026-12-19T13:00:00Z', 'Diamond 1'), g('3', '2026-12-19T16:30:00Z', 'Diamond 1')]);
    assert.equal(row.who, 'Kestrel Bay Classic');
    assert.equal(row.sub, '3 tournament games');
    assert.equal(row.facility, 'Diamond 1, Diamond 2');
    assert.match(row.time, /8:00 a\.m\.–1:00 p\.m\./);
  });
});

describe('This week: a booking the reader’s own Calendar shows', () => {
  const cal = (over: Partial<CalendarBooking>): CalendarBooking => ({
    key: 'rep_event:1', program: 'rep', kind: 'practice', day: '2026-12-15', startMs: at('2026-12-15T23:00:00Z'), endMs: at('2026-12-16T00:30:00Z'),
    hasEnd: true, allDay: false, teamId: 't1', ownerName: '13U AAA', colour: null, who: '13U AAA', what: 'Practice', sport: 'softball',
    where: { venueId: 'v1', venueName: 'Harbourview Park', facility: 'Diamond 2', part: 'side A', address: null, text: null },
    headCoach: 'Pat Doe, head coach', clash: null, clashesWith: [], door: { label: 'Open 13U AAA', href: '/o/admin/rep-teams/teams/t1/schedule' }, state: null,
    ...over,
  });

  it('keeps the Calendar’s door and never carries the head coach', () => {
    const row = weekRowFromCalendar(cal({}));
    assert.equal(row.href, '/o/admin/rep-teams/teams/t1/schedule');
    assert.equal(row.facility, 'Diamond 2, side A');
    assert.ok(!JSON.stringify(row).includes('Pat Doe'));
  });

  it('a house league game reads as its matchup with the season under it', () => {
    const row = weekRowFromCalendar(cal({ program: 'league', kind: 'game', who: 'Lynx vs Ospreys', ownerName: '2026 House League', door: { label: 'Open', href: '/o/admin/house-league/seasons/s/schedule' } }));
    assert.equal(row.who, 'Lynx vs Ospreys');
    assert.equal(row.sub, '2026 House League game');
  });

  it('says the time as the Calendar does: All day, or the start alone when it holds no end (never an invented end)', () => {
    assert.equal(weekRowFromCalendar(cal({ program: 'event', kind: 'club_event', allDay: true, hasEnd: true })).time, 'All day');
    assert.equal(weekRowFromCalendar(cal({ hasEnd: false })).time, '6:00 p.m.');
    assert.match(weekRowFromCalendar(cal({})).time, /6:00–7:30 p\.m\./);
  });

  it('a tournament door (which sets the current tournament first) is never a bare link', () => {
    const row = weekRowFromCalendar(cal({ program: 'tournament', door: { label: 'Open', href: '/o/admin/tournaments', tournamentId: 'x' } }));
    assert.equal(row.href, null);
  });
});

describe('Print this week (ruling 12b; /legal MUST 2)', () => {
  it('a section per day, three columns, nothing but what the page shows', () => {
    const rows: VenueWeekRow[] = [
      { key: 'a', day: '2026-12-15', startMs: 1, time: '6:00–7:30 p.m.', facility: 'Diamond 2', who: '13U AAA', sub: 'Rep team practice', href: '/x' },
      { key: 'b', day: '2026-12-19', startMs: 2, time: '9:00–10:30 a.m.', facility: null, who: 'A club event', sub: null, href: null },
    ];
    const doc = venueWeekDocument(rows);
    assert.deepEqual(doc.headers, ['Time', 'Facility', 'Booking']);
    assert.equal(doc.groups.length, 2);
    assert.match(doc.groups[0].label, /Tuesday/);
    assert.deepEqual(doc.groups[0].rows[0], ['6:00–7:30 p.m.', 'Diamond 2', '13U AAA, Rep team practice']);
    assert.deepEqual(doc.groups[1].rows[0], ['9:00–10:30 a.m.', '', 'A club event']);
  });
});

describe('The week in the address (ruling 5)', () => {
  it('any day lands on its Monday; a missing or broken one is this week', () => {
    assert.equal(venueWeekStart('2026-12-19', '2026-12-01'), '2026-12-14');
    assert.equal(venueWeekStart('2026-12-14', '2026-12-01'), '2026-12-14');
    assert.equal(venueWeekStart(null, '2026-12-18'), '2026-12-14');
    assert.equal(venueWeekStart('nonsense', '2026-12-18'), '2026-12-14');
    // A date-shaped value that is no real day, or is outside 2000 to 2099, is this week too (never a 500 on a typed address).
    assert.equal(venueWeekStart('2026-02-30', '2026-12-18'), '2026-12-14');
    assert.equal(venueWeekStart('9999-12-31', '2026-12-18'), '2026-12-14');
    assert.equal(venueWeekStart('0000-00-00', '2026-12-18'), '2026-12-14');
    assert.equal(venueWeekWords('2026-12-14', '2026-12-20'), 'Dec 14 to 20');
  });
});

describe('The venue’s page in the header (ruling 4)', () => {
  const access = { canUse: () => true, seasonAccess: null, orgTabs: [], runsRepTeams: true, hasPayouts: false, opensFamilies: false, opensPermits: true } as unknown as ClubPlaceAccess;
  it('is a record one level down: "← Venues", no tab row', () => {
    const place = clubPlaceAt('/o/admin/permits/venues/0b6f7f8e-1111-4222-8333-944445555666', '/o/admin', access);
    assert.equal(place?.tabs.length, 0);
    assert.deepEqual(place?.back, { href: '/o/admin/permits/venues', label: 'Venues' });
    assert.equal(clubPlaceAt('/o/admin/permits/venues', '/o/admin', access)?.activeId, 'venues', 'the tab itself still lights');
  });
  it('is nobody’s who cannot open Permits & venues', () => {
    assert.equal(clubPlaceAt('/o/admin/permits/venues/abc', '/o/admin', { ...access, opensPermits: false }), null);
  });
});

describe('A shared club slot is one row (/review 1B: the Calendar keeps only its first team’s key)', () => {
  it('the server read covers every team of a merged slot by team and start', () => {
    const code = readCode('lib/venue-week-server.ts');
    assert.match(code, /sharedWith \?\? \[\]\)\.map\(t => `team:\$\{t\.teamId\}\|\$\{b\.startMs\}`\)/);
    assert.match(code, /sharedSlot\.has\(`\$\{b\.owner\}\|\$\{b\.startMs\}`\)/);
  });
});

describe('The week’s route refuses by the venue window’s own gate (/legal MUST 4)', () => {
  it('checks canReadVenueLibrary and asks for the level limit', () => {
    const code = readCode('app/api/admin/org/venues/week/route.ts');
    assert.match(code, /if \(!canReadVenueLibrary\(member, ctx\.org\)\) return forbidden\(\);/);
    assert.match(code, /teamIdsInScope\(limited\)/);
  });
});
