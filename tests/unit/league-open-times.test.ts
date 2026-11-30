import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  OPEN_TIMES_WORDS as W, openTimeRows, openTimesEmpty, slotsUsedByHand, type OpenTimeGame, type OpenTimeSlot, type PoolBooking,
} from '../../lib/league-open-times.ts';
import { openGameSlots } from '../../lib/league-team-facts.ts';
import { fieldPartsChoiceWords } from '../../lib/field-parts.ts';

/**
 * SCHEDULING, END TO END — STAGE 5: MOVING A GAME (drawing https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA; asks S5·1 to
 * S5·5 ruled A 2026-11-29). The fixture is the walk season's U10 (scripts/seed-generate-walk.mjs, the drawing's own data):
 * Thursdays Jul 8 to Aug 26, 2027, at 6:00 and 7:30 p.m., on Diamonds 1 and 2 — 32 slots. Six games: four on, Elks vs
 * Wolves postponed from Jul 15 6:00 on Diamond 2, Wolves vs Bears cancelled from Jul 22 6:00 on Diamond 1. Toronto is UTC−4.
 * The build prompt's walk counts: Elks vs Wolves lists 27, Lynx vs Elks 27, and 26 once a slot carries a practice by hand.
 */

const PARK = 'park';
const D = (n: number) => `d${n}`;
const DAYS = ['2027-07-08', '2027-07-15', '2027-07-22', '2027-07-29', '2027-08-05', '2027-08-12', '2027-08-19', '2027-08-26'];
/** 6:00 p.m. → 22:00Z, 7:30 p.m. → 23:30Z, 9:00 p.m. → 01:00Z the next day. */
const at = (day: string, t: 0 | 1) => (t === 0 ? `${day}T22:00:00.000Z` : `${day}T23:30:00.000Z`);
const end = (day: string, t: 0 | 1) => (t === 0 ? `${day}T23:30:00.000Z` : new Date(Date.parse(`${day}T23:30:00.000Z`) + 90 * 60_000).toISOString());
const sid = (di: number, t: 0 | 1, f: number) => `s-${di}-${t}-${f}`;

const SLOTS: OpenTimeSlot[] = DAYS.flatMap((day, di) => ([0, 1] as const).flatMap(t => [1, 2].map(f => ({
  slotId: sid(di, t, f), divisionId: 'u10', startsAt: at(day, t), endsAt: end(day, t), venueId: PARK, facilityId: D(f),
}))));

const game = (id: string, di: number, f: number, h: string, a: string, status: string): OpenTimeGame => ({
  id, homeTeamId: h, awayTeamId: a, scheduledAt: at(DAYS[di], 0), endsAt: end(DAYS[di], 0), status,
  slotUseId: sid(di, 0, f), orgVenueId: PARK, orgVenueFacilityId: D(f),
});
const GAMES: OpenTimeGame[] = [
  game('g1', 0, 1, 'bears', 'elks', 'scheduled'), game('g2', 0, 2, 'lynx', 'wolves', 'scheduled'),
  game('g3', 1, 1, 'bears', 'lynx', 'scheduled'), game('g4', 1, 2, 'elks', 'wolves', 'postponed'),
  game('g5', 2, 1, 'wolves', 'bears', 'cancelled'), game('g6', 2, 2, 'lynx', 'elks', 'scheduled'),
];
const NOW = Date.parse('2027-07-01T12:00:00.000Z');
const NAME = (_v: string, f: string | null) => (f === D(1) ? 'Diamond 1' : 'Diamond 2');
const rowsFor = (g: OpenTimeGame, slots = SLOTS, games = GAMES) => openTimeRows({
  slots, games, divisionId: 'u10', gameId: g.id, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, nowMs: NOW, nameOf: NAME,
});

describe('open times (Scheduling end to end Stage 5)', () => {
  it('Elks vs Wolves, postponed: 27 rows — 28 open, Jul 22 6:00 on Diamond 1 left off (Elks plays then, S5·3a)', () => {
    const rows = rowsFor(GAMES[3]);
    assert.equal(rows.length, 27);
    assert.ok(!rows.some(r => r.key === sid(2, 0, 1)), 'a team in another game at that very time is off');
  });
  it('its own old slot is listed, as "Its time before"', () => {
    const rows = rowsFor(GAMES[3]);
    const old = rows.find(r => r.key === sid(1, 0, 2));
    assert.ok(old?.before);
    assert.equal(rows.filter(r => r.before).length, 1);
  });
  it('orders both free first, then one plays that day, then both; by date, time and place within each', () => {
    const rows = rowsFor(GAMES[3]);
    assert.equal(rows.filter(r => r.thatDay.kind === 'free').length, 23);
    const kinds = rows.map(r => r.thatDay.kind);
    assert.deepEqual(kinds.slice(23), ['one', 'one', 'both', 'both']);
    // Jul 22 at 7:30: Elks played at 6:00 (one); Jul 8 at 7:30: both did.
    assert.deepEqual(rows.slice(23, 25).map(r => r.key), [sid(2, 1, 1), sid(2, 1, 2)]);
    assert.deepEqual(rows[23].thatDay, { kind: 'one', teamId: 'elks', startsAt: at(DAYS[2], 0) });
    assert.deepEqual(rows.slice(25).map(r => r.key), [sid(0, 1, 1), sid(0, 1, 2)]);
    const free = rows.filter(r => r.thatDay.kind === 'free');
    // Jul 15: its old time on Diamond 2 (6:00 on Diamond 1 is Bears vs Lynx's), then 7:30 on Diamonds 1 and 2.
    assert.deepEqual(free.slice(0, 3).map(r => r.key), [sid(1, 0, 2), sid(1, 1, 1), sid(1, 1, 2)]);
    for (let i = 1; i < free.length; i++) assert.ok(Date.parse(free[i - 1].startsAt) <= Date.parse(free[i].startsAt));
  });
  it('Lynx vs Elks, on: 27 rows — its own slot is where it is, and Jul 15 6:00 on Diamond 2 is off (Lynx plays then)', () => {
    const rows = rowsFor(GAMES[5]);
    assert.equal(rows.length, 27);
    assert.ok(!rows.some(r => r.key === sid(2, 0, 2)), 'its own slot');
    assert.ok(!rows.some(r => r.key === sid(1, 0, 2)), 'Lynx is in Bears vs Lynx at that time');
    assert.ok(rows.some(r => r.key === sid(2, 0, 1)), 'the cancelled game left its slot free');
  });
  it('a slot a practice put there by hand uses is off (S5·3c): 26, and the figure agrees', () => {
    const practice: PoolBooking = {
      id: 'p1', kind: 'practice', startsAt: at(DAYS[3], 0), endsAt: end(DAYS[3], 0), status: 'scheduled', orgVenueId: PARK, orgVenueFacilityId: D(1),
    };
    const used = slotsUsedByHand(SLOTS, [practice]);
    assert.deepEqual([...used.keys()], [sid(3, 0, 1)]);
    const slots = SLOTS.map(s => (used.has(s.slotId) ? { ...s, usedBy: used.get(s.slotId)! } : s));
    assert.equal(rowsFor(GAMES[3], slots).length, 26);
    const held = new Set(GAMES.filter(g => g.status === 'scheduled').map(g => g.slotUseId!));
    assert.equal(openGameSlots(slots, held, NOW).length, 27, 'the Open game slots figure: 28 open less the one used by hand');
  });
  it('a game that holds the slot is its use, not a booking by hand; another field, the other side, or a game moving off it is not a use', () => {
    const own: PoolBooking = { id: 'g1', kind: 'game', startsAt: at(DAYS[0], 0), endsAt: end(DAYS[0], 0), status: 'scheduled', orgVenueId: PARK, orgVenueFacilityId: D(1), slotUseId: sid(0, 0, 1) };
    assert.equal(slotsUsedByHand(SLOTS, [own]).size, 0);
    const sides: OpenTimeSlot[] = [
      { slotId: 'a', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 3 },
      { slotId: 'b', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 12 },
    ];
    const onA: PoolBooking = { id: 'p2', kind: 'practice', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), status: 'scheduled', orgVenueId: PARK, orgVenueFacilityId: 'f1', sectionMask: 3 };
    assert.deepEqual([...slotsUsedByHand(sides, [onA]).keys()], ['a'], 'side A beside side B is no clash');
    // A game sitting on a slot's time without its link uses it — except for itself, when it is the game being moved.
    const unlinked: OpenTimeSlot[] = [SLOTS[4]];
    const sitting: PoolBooking = { id: 'g9', kind: 'game', startsAt: SLOTS[4].startsAt, endsAt: SLOTS[4].endsAt, status: 'scheduled', orgVenueId: PARK, orgVenueFacilityId: D(1), slotUseId: null };
    const used = slotsUsedByHand(unlinked, [sitting]).get(SLOTS[4].slotId)!;
    assert.deepEqual(used, ['game:g9']);
    const s = { ...SLOTS[4], usedBy: used };
    assert.equal(openGameSlots([s], new Set(), NOW).length, 0);
    assert.equal(openGameSlots([s], new Set(), NOW, 'g9').length, 1);
  });
  it('both sides of one field open at one time make one row (S5·3b): "Field 1, side A or B"', () => {
    const sides: OpenTimeSlot[] = [
      { slotId: 'a', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 3 },
      { slotId: 'b', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 12 },
    ];
    const rows = rowsFor(GAMES[3], sides, []);
    assert.equal(rows.length, 1);
    assert.deepEqual(rows[0].slotIds, ['a', 'b']);
    assert.deepEqual(rows[0].masks, [3, 12]);
    assert.equal(fieldPartsChoiceWords('Field 1', rows[0].masks, 2), 'Field 1, side A or B');
    assert.equal(fieldPartsChoiceWords('Field 1', [12], 2), 'Field 1, side B');
    assert.equal(fieldPartsChoiceWords('Field 1', [1, 4, 8], 4), 'Field 1, quarter A, C or D');
    assert.equal(fieldPartsChoiceWords('Field 1', [0], 2), 'Field 1');
  });
  it('a held slot, a begun slot and another division\'s slot are off', () => {
    const other = { ...SLOTS[10], slotId: 'other', divisionId: 'u12' };
    const rows = openTimeRows({ slots: [...SLOTS, other], games: GAMES, divisionId: 'u10', gameId: 'g4', homeTeamId: 'elks', awayTeamId: 'wolves', nowMs: Date.parse(at(DAYS[1], 1)), nameOf: NAME });
    assert.ok(!rows.some(r => r.key === 'other'));
    assert.ok(rows.every(r => Date.parse(r.startsAt) > Date.parse(at(DAYS[1], 1))), 'begun or past slots are off');
    assert.ok(!rows.some(r => r.key === sid(2, 0, 2)), 'Lynx vs Elks holds Jul 22 6:00 on Diamond 2');
  });
  it('Add game reads the teams picked: with no game, the rows follow Home and Away', () => {
    const rows = openTimeRows({ slots: SLOTS, games: GAMES, divisionId: 'u10', gameId: null, homeTeamId: 'bears', awayTeamId: 'lynx', nowMs: NOW, nameOf: NAME });
    // Bears and Lynx both play at 6:00 on Jul 8 (g1, g2) and Jul 15 (g3): those times are off; Jul 22 6:00 Lynx plays.
    assert.ok(!rows.some(r => r.key === sid(2, 0, 1)));
    assert.ok(rows.some(r => r.thatDay.kind === 'both'));
    assert.ok(!rows.some(r => r.before));
  });
  it('an evening slot meets a booking that starts after midnight UTC (/review 2026-11-30): 8:00 p.m. is the next UTC day', () => {
    // 6:30 to 8:30 p.m. in Toronto is 22:30Z to 00:30Z; a practice put there by hand at 8:00 p.m. starts on the 16th in UTC.
    const evening: OpenTimeSlot = {
      slotId: 'late', divisionId: 'u10', startsAt: '2027-07-15T22:30:00.000Z', endsAt: '2027-07-16T00:30:00.000Z', venueId: PARK, facilityId: D(1),
    };
    const practice: PoolBooking = {
      id: 'p9', kind: 'practice', startsAt: '2027-07-16T00:00:00.000Z', endsAt: '2027-07-16T01:00:00.000Z', status: 'scheduled', orgVenueId: PARK, orgVenueFacilityId: D(1),
    };
    assert.deepEqual(slotsUsedByHand([evening], [practice]).get('late'), ['practice:p9']);
  });
  it('a game that is on lists nothing at its own time and place: the other side of its field is not a move', () => {
    const sides: OpenTimeSlot[] = [
      { slotId: 'a', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 3 },
      { slotId: 'b', divisionId: 'u10', startsAt: at(DAYS[4], 0), endsAt: end(DAYS[4], 0), venueId: PARK, facilityId: 'f1', sectionMask: 12 },
    ];
    const onA: OpenTimeGame = { ...game('g7', 4, 1, 'elks', 'wolves', 'scheduled'), slotUseId: 'a', orgVenueFacilityId: 'f1' };
    assert.equal(rowsFor(onA, sides, [onA]).length, 0);
    // Postponed, the same field and time is where it can go again.
    const off = { ...onA, status: 'postponed' };
    assert.equal(rowsFor(off, sides, [off]).length, 1);
  });
  it('the empty states: never given game time, none open, none left this season, none for this game', () => {
    const empty = (slots: OpenTimeSlot[], games: OpenTimeGame[], nowMs = NOW, g = GAMES[3]) => openTimesEmpty({
      rows: openTimeRows({ slots, games, divisionId: 'u10', gameId: g.id, homeTeamId: g.homeTeamId, awayTeamId: g.awayTeamId, nowMs }),
      slots, games, divisionId: 'u10', gameId: g.id, nowMs,
    });
    assert.equal(empty([], []), 'never');
    assert.equal(empty([SLOTS[0]], GAMES), 'none', 'the one slot is held');
    assert.equal(empty(SLOTS, GAMES, Date.parse('2027-09-01T00:00:00.000Z')), 'none_left');
    // The one open slot is at a time Elks is already playing: open for the division, not for this game.
    assert.equal(empty([SLOTS[8]], [game('g8', 2, 2, 'lynx', 'elks', 'scheduled')]), 'none_for_these');
    assert.equal(empty(SLOTS, GAMES), null);
  });
  it('the words: a team is the singular subject, the clock is house style', () => {
    assert.equal(W.plays('Elks', at(DAYS[2], 0)), 'Elks plays at 6:00 p.m.');
    assert.equal(W.door('U10'), 'See U10’s open times');
  });
});
