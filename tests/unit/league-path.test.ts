import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { divisionPath, PATH_WORDS, type PathInput } from '../../lib/league-path.ts';
import type { LeagueTimeSource } from '../../lib/league-time.ts';

/**
 * SCHEDULING END TO END, STAGE 7 — THE PATH ON THE SCREEN (S7·1, 2, 6, 7). The six places the drawing shows, both roles,
 * and the season's own time. A division with games gets no steps (Stage 2's band takes the place).
 */

const U12 = 'u12';
const U10 = 'u10';

/** A source whose rows hold the slots given: 78 slots in all, 39 of them U12's games. */
function source(rows: { use: { divisionId: string; kind: 'games' | 'practices' } | null; slots: number }[], own?: boolean): LeagueTimeSource {
  let n = 0;
  return {
    scheduleId: own ? 'own' : 'club', name: own ? 'Own time' : 'Summer diamonds', dates: '', venues: [],
    ...(own ? { own: { venueId: 'v', venueName: 'St. Anne School', facilityIds: [], weekdays: [2], startTime: '18:00', endTime: '19:30', slotMinutes: 90, startsOn: '2027-06-01', endsOn: '2027-08-31', version: 1 } } : {}),
    stretches: [{
      key: 'a', title: '', minutesAWeek: 0,
      rows: rows.map((r, i) => ({
        key: `r${i}`, use: r.use, label: '', detail: '', minutesAWeek: 0,
        parts: [{
          key: `p${i}`, weekday: 2, start: '18:00', end: '19:30', place: 'D1', slotIds: Array.from({ length: r.slots }, () => `s${++n}`),
          firstDay: '2027-06-01', lastDay: '2027-08-31', minutes: 90, slotMinutes: 90, use: r.use,
        }],
      })),
    }],
  };
}

const club = source([{ use: { divisionId: U12, kind: 'games' }, slots: 39 }, { use: null, slots: 39 }]);
const clubNothingForU12 = source([{ use: null, slots: 78 }]);

const base: PathInput = {
  divisionName: 'U12', divisionId: U12, clubTime: true, canRun: true, canAsk: false, canGive: true, canAddOwn: false, canGenerate: true,
  sources: [], teams: 6, teamsPublished: false, games: 0, openGameSlots: 27,
};
const states = (p: ReturnType<typeof divisionPath>) => p?.steps.map(s => s.state).join(' ');

describe('the path: no steps where none belong', () => {
  it('a division with games shows none — the band takes its place', () => {
    assert.equal(divisionPath({ ...base, sources: [club], games: 39 }), null);
  });
  it('a hand-made single game ends the steps too', () => {
    assert.equal(divisionPath({ ...base, sources: [club], games: 1 }), null);
  });
  it('a plan with no club schedule, a reader who cannot run the season, and time not read yet show none', () => {
    assert.equal(divisionPath({ ...base, clubTime: false }), null);
    assert.equal(divisionPath({ ...base, canRun: false }), null);
    assert.equal(divisionPath({ ...base, sources: null }), null);
  });
});

describe('the six places on the path', () => {
  it('A · no time at all: step one open, two and four wait, the teams step still carries its button', () => {
    const p = divisionPath({ ...base, divisionName: 'U10', divisionId: U10 })!;
    assert.equal(states(p), 'open later open later');
    assert.equal(p.countWords, '0 of 4 done');
    assert.equal(p.steps[3].line, 'Once U10 has game time.');
    assert.equal(p.steps[2].door?.kind, 'teams');
    assert.equal(p.steps[1].door, null);
    assert.equal(p.steps[3].door, null);
  });
  it('B · the season has time, U12 has none of it: the division step carries House league’s time', () => {
    const p = divisionPath({ ...base, sources: [clubNothingForU12] })!;
    assert.equal(states(p), 'done open open later');
    assert.equal(p.countWords, '1 of 4 done');
    assert.equal(p.steps[0].line, 'The club gave house league 78 slots.');
    assert.equal(p.steps[1].door?.kind, 'time');
    assert.match(p.steps[1].line, /None is given to U12’s games yet/);
  });
  it('C · game share given, teams not published: games carry their button without waiting on the teams', () => {
    const p = divisionPath({ ...base, sources: [club] })!;
    assert.equal(states(p), 'done done open open');
    assert.equal(p.countWords, '2 of 4 done');
    assert.equal(p.steps[1].line, 'U12 has 39 game slots.');
    assert.equal(p.steps[3].door?.kind, 'generate');
    assert.equal(p.steps[3].line, '27 game slots are open for U12.');
  });
  it('C · with a game length, the division’s step counts game slots, as the games step does (Stage 8, S8·GL7)', () => {
    const p = divisionPath({ ...base, sources: [club], gameMinutes: 45, openGameSlots: 78 })!;
    assert.equal(p.steps[0].line, 'The club gave house league 78 slots.', 'the club’s slot stays a slot');
    assert.equal(p.steps[1].line, 'U12 has 78 game slots.');
    assert.equal(p.steps[3].line, '78 game slots are open for U12.');
  });
  it('D · ready for games: three done, only the games step open', () => {
    const p = divisionPath({ ...base, sources: [club], teamsPublished: true })!;
    assert.equal(states(p), 'done done done open');
    assert.equal(p.countWords, '3 of 4 done');
    assert.equal(p.steps[2].line, 'The teams are published.');
    assert.equal(p.steps[2].door, null);
  });
  it('E · fewer than two teams: the games step says why and has no button; the teams step still opens its tab', () => {
    const p = divisionPath({ ...base, sources: [club], teams: 1 })!;
    assert.equal(states(p), 'done done open later');
    assert.equal(p.steps[3].line, 'U12 needs at least 2 teams.');
    assert.equal(p.steps[3].door, null);
    assert.equal(p.steps[2].door?.kind, 'teams');
  });
  it('no teams at all says so, and still points at Teams & draft', () => {
    const p = divisionPath({ ...base, sources: [club], teams: 0 })!;
    assert.match(p.steps[2].line, /has no teams yet/);
    assert.equal(p.steps[2].door?.kind, 'teams');
  });
  it('game time given but no slot left open would be refused: it says why and has no button (S7·6)', () => {
    const p = divisionPath({ ...base, sources: [club], openGameSlots: 0 })!;
    assert.equal(p.steps[3].state, 'later');
    assert.equal(p.steps[3].door, null);
    assert.match(p.steps[3].line, /no open game slots left/);
  });
  it('the closing sentence names what follows, and is the same everywhere', () => {
    assert.equal(divisionPath({ ...base, sources: [club] })!.closing, PATH_WORDS.closing);
    assert.match(PATH_WORDS.closing, /publish the schedule, then hand out practices and tell the families/);
  });
  it('the count is "n of 4": publish, practices and telling families are never counted (S7·2)', () => {
    assert.equal(divisionPath({ ...base, sources: [club], teamsPublished: true })!.total, 4);
  });
  it('a game slot count of one reads singular, and an unread count says what it can', () => {
    assert.equal(divisionPath({ ...base, sources: [club], openGameSlots: 1 })!.steps[3].line, '1 game slot is open for U12.');
    assert.equal(divisionPath({ ...base, sources: [club], openGameSlots: null })!.steps[3].line, 'U12 has game time to play on.');
  });
});

describe('step one names who is waiting on whom (S7·1)', () => {
  it('an owner or an admin gets one button, "Give house league time", and no second door', () => {
    const s = divisionPath({ ...base, canGive: true, canAsk: false, canAddOwn: true })!.steps[0];
    assert.equal(s.door?.kind, 'give');
    assert.equal(s.door?.label, 'Give house league time');
    assert.equal(s.ownDoor, null);
    assert.doesNotMatch(s.line, /hasn’t given/);
  });
  it('a league admin gets Ask for time as the button and "Add your own time" as a text door', () => {
    const s = divisionPath({ ...base, canGive: false, canAsk: true, canAddOwn: true })!.steps[0];
    assert.equal(s.door?.kind, 'ask');
    assert.equal(s.ownDoor?.label, 'Add your own time');
    assert.equal(s.line, 'The club hasn’t given this season any time yet.');
  });
  it('a league admin on a plan with no own-time door gets no text door', () => {
    assert.equal(divisionPath({ ...base, canGive: false, canAsk: true, canAddOwn: false })!.steps[0].ownDoor, null);
  });
  it('once the season has time, step one has no door for anyone', () => {
    for (const role of [{ canGive: true, canAsk: false }, { canGive: false, canAsk: true, canAddOwn: true }]) {
      const s = divisionPath({ ...base, ...role, sources: [club] })!.steps[0];
      assert.equal(s.state, 'done');
      assert.equal(s.door, null);
      assert.equal(s.ownDoor, null);
    }
  });
});

describe('the season’s own time moves the step on (Stage 6)', () => {
  it('own time alone ticks step one, and says it is the season’s own', () => {
    const own = source([{ use: null, slots: 39 }], true);
    const p = divisionPath({ ...base, canGive: false, canAsk: true, canAddOwn: true, sources: [own] })!;
    assert.equal(states(p), 'done open open later');
    assert.equal(p.steps[0].line, 'You added 39 slots of your own at St. Anne School.');
    assert.equal(p.steps[1].door?.kind, 'time');
  });
  it('the club’s time and the season’s own are both said', () => {
    const own = source([{ use: null, slots: 10 }], true);
    const p = divisionPath({ ...base, sources: [club, own] })!;
    assert.equal(p.steps[0].line, 'The club gave house league 78 slots, and you added 10 of your own at St. Anne School.');
  });
});
