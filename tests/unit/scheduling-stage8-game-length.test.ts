import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cutClock, cutInstants, cutSlot, pieceId } from '../../lib/slot-cut.ts';
import {
  GENERATE_WORDS as W, cutGameTime, fittingGameMinutes, gameLengthFacts, gamesEachChoices, longestMinutes,
  openingGameMinutes, planFingerprint, planGames, questionLines, slotOfPiece, summaryOf,
  type GameLengthRow, type GameTeam, type GameTimeSlot, type PlanChoice,
} from '../../lib/league-game-generator.ts';
import { gameSlotLookup, gameSlotsAt, type SeasonGameSlot } from '../../lib/league-season-calendar.ts';
import { openGameSlots, spansOverlap } from '../../lib/league-team-facts.ts';
import { openTimeRows, openTimesEmpty, type OpenTimeGame, type OpenTimeSlot } from '../../lib/league-open-times.ts';
import { LEAGUE_TIME_WORDS, timeLineWords } from '../../lib/league-time.ts';
import { addBookingDefaults } from '../../lib/league-add-defaults.ts';

/**
 * SCHEDULING, END TO END, STAGE 8 — A GAME LENGTH FOR EACH DIVISION (ruling 13; asks S8·GL1 to S8·GL12, ruled as recommended
 * 2026-12-06; drawing docs/projects/active/SCHEDULING_STAGE8_GAME_LENGTH_DRAWINGS.html; build prompt
 * SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md). The drawing's club: U9, eight teams, Saturdays 9:00–10:30 a.m. on Diamond 3
 * and Diamond 4, Jun 5 – Aug 21, 2027 (24 slots); U12, six teams, Tuesdays 6:00–8:30 p.m. on Field 2, Jun 8 – Aug 24 (12 slots).
 */

let n = 0;
function slot(day: string, start: string, end: string, place: string): GameTimeSlot {
  const wd = ((new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7) + 1;
  return {
    id: `s${String(++n).padStart(3, '0')}`, day, weekday: wd, start, end,
    startsAt: new Date(`${day}T${start}:00-04:00`).toISOString(), endsAt: new Date(`${day}T${end}:00-04:00`).toISOString(),
    place, placeKey: `v1|${place}`, venueId: 'v1', facilityId: place,
  };
}
const weekly = (first: string, weeks: number, make: (day: string) => GameTimeSlot[]) =>
  Array.from({ length: weeks }, (_, k) => new Date(Date.parse(`${first}T12:00:00Z`) + k * 7 * 86_400_000).toISOString().slice(0, 10)).flatMap(make);
const u9Time = () => weekly('2027-06-05', 12, day => [slot(day, '09:00', '10:30', 'Diamond 3'), slot(day, '09:00', '10:30', 'Diamond 4')]);
const u12Time = () => weekly('2027-06-08', 12, day => [slot(day, '18:00', '20:30', 'Field 2')]);
const NAMES = ['Cubs', 'Jays', 'Mets', 'Rays', 'Reds', 'Twins', 'Sox', 'Cards'];
const teams = (count: number): GameTeam[] => NAMES.slice(0, count).map((name, i) => ({ id: `t${i + 1}`, name }));
const base: Omit<PlanChoice, 'gamesEach'> = { firstWeek: null, weekLimit: 1 };
const kinds = (c: { choices: { gamesEach: number; kind: string }[] }) => c.choices.map(x => [x.gamesEach, x.kind]);

describe('the cutter, one for Practice time and games (S8·GL1, GL2, GL11)', () => {
  it('cuts back to back from the start and leaves the rest empty', () => {
    assert.deepEqual(cutClock({ start: '18:00', end: '20:30' }, 60), { startMin: 1080, endMin: 1230, pieces: 2 });
    assert.deepEqual(cutSlot({ start: '09:00', end: '10:30', startsAt: '2027-06-05T13:00:00.000Z' }, 45).map(p => [p.offset, p.start, p.end, p.startsAt, p.endsAt]), [
      [0, '09:00', '09:45', '2027-06-05T13:00:00.000Z', '2027-06-05T13:45:00.000Z'],
      [45, '09:45', '10:30', '2027-06-05T13:45:00.000Z', '2027-06-05T14:30:00.000Z'],
    ]);
  });
  it('a slot that ends at midnight ends the next day; a slot shorter than a piece holds none', () => {
    assert.equal(cutClock({ start: '22:00', end: '00:00' }, 60).pieces, 2);
    assert.deepEqual(cutSlot({ start: '22:00', end: '00:00', startsAt: '2027-06-05T02:00:00.000Z' }, 60).map(p => p.end), ['23:00', '00:00']);
    assert.equal(cutClock({ start: '18:00', end: '18:40' }, 45).pieces, 0);
    assert.equal(cutInstants({ startsAt: '2027-06-05T13:00:00Z', endsAt: '2027-06-05T13:40:00Z' }, 45).length, 0);
  });
  it('null = the whole slot, ids unchanged; a piece has its own stable id and keeps the slot it is cut from', () => {
    const slots = u9Time().slice(0, 2);
    assert.deepEqual(cutGameTime(slots, null), slots);
    const pieces = cutGameTime(slots, 45);
    assert.equal(pieces.length, 4);
    assert.deepEqual(pieces.map(p => p.id), [pieceId(slots[0].id, 0), pieceId(slots[0].id, 45), pieceId(slots[1].id, 0), pieceId(slots[1].id, 45)]);
    assert.deepEqual(pieces.map(slotOfPiece), [slots[0].id, slots[0].id, slots[1].id, slots[1].id]);
    assert.deepEqual(cutGameTime(slots, 45).map(p => p.id), pieces.map(p => p.id), 'the same ids on every read');
  });
  it('a length no slot is longer than is the whole slot (S8·GL4)', () => {
    assert.equal(longestMinutes(u9Time()), 90);
    assert.equal(fittingGameMinutes(45, 90), 45);
    assert.equal(fittingGameMinutes(90, 90), null);
    assert.equal(fittingGameMinutes(120, 90), null);
    assert.equal(fittingGameMinutes(300, 480), null, 'never a length the column refuses');
    assert.equal(longestMinutes([{ startsAt: '2027-06-05T13:00:00Z', endsAt: '2027-06-05T14:30:00Z' }, { startsAt: '2027-06-06T13:00:00Z' }]), 90, 'a slot with no end counts 0');
    assert.deepEqual(openingGameMinutes(45, 90), { minutes: 45, noLongerFits: null });
    assert.deepEqual(openingGameMinutes(120, 90), { minutes: null, noLongerFits: 120 });
    assert.deepEqual(openingGameMinutes(90, 90), { minutes: null, noLongerFits: null }, 'the same as the slot: the ordinary whole slot');
  });
});

describe('the drawing\'s figures, from the planner on the cut time (tabs 2 and 3)', () => {
  it('U9, whole slot: 6 games each, all the time holds; every team once needs 28', () => {
    const c = gamesEachChoices({ ...base, slots: u9Time(), teams: teams(8) });
    assert.deepEqual(kinds(c), [[6, 'all']]);
    assert.deepEqual(c.needs && [c.needs.kind, c.needs.slots, c.needs.why], ['once', 28, 'slots']);
  });
  it('U9 at 45 minutes: 48 game slots, every team once (7) or one a week (12); twice needs 56', () => {
    const whole = u9Time();
    const slots = cutGameTime(whole, 45);
    assert.equal(slots.length, 48);
    const c = gamesEachChoices({ ...base, slots, teams: teams(8) });
    assert.deepEqual(kinds(c), [[7, 'once'], [12, 'week']]);
    assert.deepEqual(c.needs && [c.needs.kind, c.needs.slots], ['twice', 56]);
    const plan = planGames({ ...base, gamesEach: 12, slots, teams: teams(8) });
    assert.equal(plan.block, null);
    const lines = questionLines(summaryOf(plan), 8);
    assert.equal(lines[0], '48 games in 48 game slots, Jun 5 to Aug 21. No slot is left open for a make-up.');
    assert.equal(lines[2], '8 teams: no byes.');
    // Two start times on each diamond, each game 45 minutes, on its own club slot.
    assert.deepEqual([...new Set(plan.games.map(g => (Date.parse(g.endsAt) - Date.parse(g.scheduledAt)) / 60_000))], [45]);
    const byPiece = new Map(slots.map(s => [s.id, s]));
    assert.ok(plan.games.every(g => byPiece.has(g.slotId)), 'every game sits on a game slot');
    assert.equal(new Set(plan.games.map(g => slotOfPiece(byPiece.get(g.slotId)!))).size, 24, 'two games on each of the 24 slots');
    assert.equal(planFingerprint(plan.games), planFingerprint(planGames({ ...base, gamesEach: 12, slots: cutGameTime(whole, 45), teams: teams(8) }).games), 'a second read cuts the same ids');
  });
  it('U12, one 150-minute Tuesday slot: whole → 4 each; at 60 → every team once (5) or 8', () => {
    assert.deepEqual(kinds(gamesEachChoices({ ...base, slots: u12Time(), teams: teams(6) })), [[4, 'all']]);
    assert.deepEqual(kinds(gamesEachChoices({ ...base, slots: cutGameTime(u12Time(), 60), teams: teams(6) })), [[5, 'once'], [8, 'all']]);
  });
});

describe('step 1\'s Each game: counts in game slots and the line beside it (tabs 1, 3, 4)', () => {
  const u9: GameLengthRow[] = [{ key: 'u9', parts: [{ start: '09:00', end: '10:30', slots: 12 }, { start: '09:00', end: '10:30', slots: 12 }] }];
  const u12: GameLengthRow[] = [{ key: 'u12', parts: [{ start: '18:00', end: '20:30', slots: 12 }] }];
  const u14: GameLengthRow[] = [{ key: 'u14', parts: [{ start: '13:00', end: '14:30', slots: 12 }, { start: '14:30', end: '16:00', slots: 12 }] }];
  it('the whole slot: today\'s counts and today\'s sentence', () => {
    const f = gameLengthFacts(u9, null);
    assert.equal(f.aWeek.get('u9'), 2);
    assert.equal(f.inAll, 24);
    assert.deepEqual(f.lines, ['Each game is 90 minutes, the length of a slot.']);
    assert.deepEqual(f.choices, [30, 45, 60, 75], 'only lengths shorter than the longest slot');
    assert.deepEqual(gameLengthFacts([...u9, ...u12], null).lines, [W.eachGameMixed]);
  });
  it('U9 at 45: 4 game slots a week, 48 in all, two start times', () => {
    const f = gameLengthFacts(u9, 45);
    assert.equal(W.gamesAWeek(f.aWeek.get('u9')!), '4 game slots a week');
    assert.equal(f.inAll, 48);
    assert.deepEqual(f.lines, ['Games start at 9:00 a.m. and 9:45 a.m.']);
  });
  it('U12 at 60: the time left over is said, never called open', () => {
    assert.deepEqual(gameLengthFacts(u12, 60).lines, ['Games start at 6:00 p.m. and 7:00 p.m. Nothing is played 8:00–8:30 p.m.']);
  });
  it('back-to-back slots are cut on their own (S8·GL11)', () => {
    const f = gameLengthFacts(u14, 60);
    assert.equal(f.aWeek.get('u14'), 2);
    assert.deepEqual(f.lines, ['Games start at 1:00 p.m. and 2:30 p.m. Nothing is played 2:00–2:30 p.m. or 3:30–4:00 p.m.']);
  });
  it('a slot shorter than a game is counted; rows that differ each lead with their hours', () => {
    const f = gameLengthFacts([...u9, ...u12], 120);
    assert.deepEqual(f.lines, ['Games start at 6:00 p.m. Nothing is played 8:00–8:30 p.m.', '24 slots are shorter than a game, so they stay empty.'], 'every date counts: two diamonds for 12 Saturdays');
    const g = gameLengthFacts([...u9, ...u12], 45);
    assert.deepEqual(g.lines, ['9:00–10:30 a.m.: games start at 9:00 a.m. and 9:45 a.m.', '6:00–8:30 p.m.: games start at 6:00 p.m., 6:45 p.m. and 7:30 p.m. Nothing is played 8:15–8:30 p.m.']);
  });
  it('hours that overlap across weekdays are said apart, so nothing said is false on either day', () => {
    // Tuesday 6:00–7:30 and Thursday 7:00–8:00 in one row: pooled, 7:00–7:30 would read as unplayed, and Thursday plays then.
    const row: GameLengthRow[] = [{ key: 'u11', parts: [{ start: '18:00', end: '19:30', slots: 12 }, { start: '19:00', end: '20:00', slots: 12 }] }];
    assert.deepEqual(gameLengthFacts(row, 60).lines, [
      '6:00–7:30 p.m.: games start at 6:00 p.m. Nothing is played 7:00–7:30 p.m.',
      '7:00–8:00 p.m.: games start at 7:00 p.m.',
    ]);
  });
  it('the words', () => {
    // Generate the rest: games already on the schedule keep their own times, so only new ones are spoken for.
    assert.deepEqual(gameLengthFacts(u12, 60, true).lines, ['Games start at 6:00 p.m. and 7:00 p.m. No new game is played 8:00–8:30 p.m.']);
    assert.equal(W.noLongerFits(45), '45-minute games no longer fit these slots, so each game takes its whole slot.');
    assert.equal(W.tooShortForGame(1), '1 slot is shorter than a game, so it stays empty.');
    assert.equal(W.saveRest(7, 'U9', 45).startsWith('It also sets U9’s plan to 7 games each, 45 minutes long.'), true);
    assert.equal(W.saveRest(7, 'U9').startsWith('It also sets U9’s plan to 7 games each.'), true);
  });
});

describe('taken, open and linked (S8·GL1)', () => {
  const slot0: SeasonGameSlot = {
    slotId: 'S', divisionId: 'u9', startsAt: '2027-06-05T13:00:00.000Z', endsAt: '2027-06-05T14:30:00.000Z',
    venueId: 'v1', facilityId: 'd3', scheduleId: 'sch', scheduleName: 'Summer diamonds 2027',
  };
  const game = (id: string, from: string, to: string | null, more: Partial<OpenTimeGame> = {}): OpenTimeGame => ({
    id, homeTeamId: 't1', awayTeamId: 't2', scheduledAt: from, endsAt: to, status: 'scheduled', slotUseId: 'S', orgVenueId: 'v1', orgVenueFacilityId: 'd3', ...more,
  });
  const NOW = Date.parse('2027-06-01T00:00:00Z');
  it('a game at 9:45 inside a 9:00–10:30 slot is on it; one that runs past its end is not', () => {
    const at = (from: string, to: string | null) => ({ divisionId: 'u9', scheduledAt: from, endsAt: to, orgVenueId: 'v1', orgVenueFacilityId: 'd3' });
    assert.equal(gameSlotLookup([slot0])(at('2027-06-05T13:45:00.000Z', '2027-06-05T14:30:00.000Z'))?.slotId, 'S');
    assert.equal(gameSlotsAt(at('2027-06-05T13:45:00.000Z', '2027-06-05T14:30:00.000Z'), [slot0]).length, 1);
    assert.equal(gameSlotLookup([slot0])(at('2027-06-05T13:45:00.000Z', '2027-06-05T15:00:00.000Z')), null);
    assert.equal(gameSlotLookup([slot0])(at('2027-06-05T13:00:00.000Z', null))?.slotId, 'S', 'no end: inside when its start is');
  });
  it('taken is an overlap: a game after another on one slot is free, one over it is not; a game with no end lasts the default length', () => {
    const first = { startsAt: '2027-06-05T13:00:00Z', endsAt: '2027-06-05T13:45:00Z' };
    assert.equal(spansOverlap(first, { startsAt: '2027-06-05T13:45:00Z', endsAt: '2027-06-05T14:30:00Z' }), false);
    assert.equal(spansOverlap(first, { startsAt: '2027-06-05T13:30:00Z', endsAt: '2027-06-05T14:15:00Z' }), true);
    assert.equal(spansOverlap({ startsAt: '2027-06-05T13:00:00Z', endsAt: null }, first), true);
    assert.equal(spansOverlap({ startsAt: '2027-06-05T13:00:00Z', endsAt: null }, { startsAt: '2027-06-05T13:00:00Z' }), true);
    assert.equal(spansOverlap({ startsAt: '2027-06-05T13:45:00Z', endsAt: null }, first), false);
    assert.equal(spansOverlap({ startsAt: '2027-06-05T13:00:00Z', endsAt: null }, { startsAt: '2027-06-05T13:45:00Z', endsAt: '2027-06-05T14:30:00Z' }), true,
      'as the save’s booking check reads it: its second half is not offered');
  });
  it('open game slots are the free 45-minute pieces; the whole slot reads a half-used slot as taken', () => {
    const games = [game('g1', '2027-06-05T13:00:00.000Z', '2027-06-05T13:45:00.000Z')];
    const open = openGameSlots([slot0], games, NOW, { minutes: 45 });
    assert.deepEqual(open.map(s => [s.key, s.startsAt, s.endsAt, s.slotId]), [['S@45', '2027-06-05T13:45:00.000Z', '2027-06-05T14:30:00.000Z', 'S']]);
    assert.equal(openGameSlots([slot0], games, NOW).length, 0);
    assert.equal(openGameSlots([slot0], [], NOW, { minutes: 45 }).length, 2);
  });
  it('a slot under way still has its later game slot, and "none left" is when every game slot has begun', () => {
    const midway = Date.parse('2027-06-05T13:10:00Z');
    assert.deepEqual(openGameSlots([slot0], [], midway, { minutes: 45 }).map(s => s.key), ['S@45']);
    const q = { rows: [], slots: [slot0] as OpenTimeSlot[], games: [], divisionId: 'u9', gameId: null, gameMinutes: 45 };
    assert.equal(openTimesEmpty({ ...q, nowMs: midway }), 'none_for_these');
    assert.equal(openTimesEmpty({ ...q, nowMs: Date.parse('2027-06-05T13:50:00Z') }), 'none_left');
  });
  it('a game\'s open times list the free piece, with the piece\'s end (what picking it fills in)', () => {
    const games = [game('g1', '2027-06-05T13:00:00.000Z', '2027-06-05T13:45:00.000Z'), game('g2', '2027-06-12T13:00:00.000Z', '2027-06-12T13:45:00.000Z', { homeTeamId: 't3', awayTeamId: 't4', slotUseId: null })];
    const rows = openTimeRows({
      slots: [slot0] as OpenTimeSlot[], games, divisionId: 'u9', gameId: null, homeTeamId: 't3', awayTeamId: 't4', nowMs: NOW, gameMinutes: 45,
    });
    assert.deepEqual(rows.map(r => [r.key, r.startsAt, r.endsAt, r.slotIds]), [['S@45', '2027-06-05T13:45:00.000Z', '2027-06-05T14:30:00.000Z', ['S']]]);
  });
});

describe('the Schedule tab\'s time line (tab 5)', () => {
  it('says the length after the game time, and nothing new without one', () => {
    const line = { schedules: ['Summer diamonds 2027'], games: 'Sat, 9:00–10:30 a.m.', practices: null };
    assert.equal(timeLineWords(line, 'U9', 45)?.facts, 'U9 plays Sat, 9:00–10:30 a.m. Its game length is 45 minutes.');
    assert.equal(timeLineWords(line, 'U9')?.facts, 'U9 plays Sat, 9:00–10:30 a.m.');
    // With the length said between them, the source sentence names the division rather than "It".
    assert.equal(timeLineWords(line, 'U9', 45)?.from, 'U9’s time comes from ');
    assert.equal(timeLineWords(line, 'U9')?.from, 'It comes from ');
    assert.equal(LEAGUE_TIME_WORDS.line.gameLength(60), 'Its game length is 60 minutes.');
  });

  it('Add game ends at the start plus the game length (S8·GL5: the Schedule tab passes the fitted length first)', () => {
    const add = (minutes: number | null) => addBookingDefaults({ seasonStart: '2027-06-01', seasonEnd: '2027-08-31', today: '2027-06-10', minutes });
    assert.equal(add(45).endTime, '18:45');
    assert.equal(add(90).endTime, '19:30');
  });
});
