import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildLeagueScheduleHealth, type LeagueHealthGame, type LeagueHealthPractice, type LeagueHealthTeam } from '../../lib/league-schedule-health.ts';
import { divisionScheduleCounts, leagueDivisionFacts, openGameSlots } from '../../lib/league-team-facts.ts';

/**
 * SCHEDULING, END TO END — STAGE 2: EACH TEAM'S SEASON (drawing https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC, asks
 * S2·1 to S2·9 ruled 2026-11-27). The fixture is the drawing's U12: six teams, 13 Tuesdays at Lions Park, three games a
 * night (two at 6:00 p.m. on Diamonds 1 and 2, one at 7:30 p.m. on Diamond 1), so 39 games and 13 each; a practice each
 * team every Thursday. The schedule is two round robins and the first three rounds of a third, so every pair meets two or
 * three times. Times are Toronto's; June to August is daylight time (UTC−4).
 */

const TEAMS: LeagueHealthTeam[] = ['Cubs', 'Jays', 'Mets', 'Rays', 'Reds', 'Twins'].map(name => ({ id: name.toLowerCase(), name, divisionId: 'u12' }));
const ids = TEAMS.map(t => t.id);
const MIN = 60_000;

/** Five rounds of a six-team round robin (the circle method). */
function rounds(): [string, string][][] {
  const [fixed, ...rest] = ids;
  return [0, 1, 2, 3, 4].map(r => {
    const rot = rest.map((_, i) => rest[(i + r) % rest.length]);
    const first: [string, string] = r % 2 === 0 ? [fixed, rot[0]] : [rot[0], fixed];
    return [first, [rot[1], rot[4]], [rot[2], rot[3]]];
  });
}

const tuesday = (week: number, hourUtc: number, minute = 0) => new Date(Date.UTC(2027, 5, 1 + 7 * week, hourUtc, minute)).toISOString();
const SLOTS = [
  { hour: 22, minute: 0, facility: 'd1' },  // 6:00 p.m.
  { hour: 22, minute: 0, facility: 'd2' },  // 6:00 p.m.
  { hour: 23, minute: 30, facility: 'd1' }, // 7:30 p.m.
];

function season(): LeagueHealthGame[] {
  const rr = rounds();
  const out: LeagueHealthGame[] = [];
  for (let w = 0; w < 13; w++) {
    const round = w < 5 ? rr[w] : w < 10 ? rr[w - 5].map(([h, a]) => [a, h] as [string, string]) : rr[w - 10];
    round.forEach(([home, away], i) => {
      const s = SLOTS[i];
      const startsAt = tuesday(w, s.hour, s.minute);
      out.push({
        id: `w${w}g${i}`, divisionId: 'u12', homeTeamId: home, awayTeamId: away, scheduledAt: startsAt,
        endsAt: new Date(Date.parse(startsAt) + 90 * MIN).toISOString(), status: 'scheduled',
        venueId: 'lions', facilityId: s.facility, location: null,
      });
    });
  }
  return out;
}

function practices(): LeagueHealthPractice[] {
  return Array.from({ length: 13 }, (_, w) => ids.map((team, i) => {
    const startsAt = new Date(Date.UTC(2027, 5, 3 + 7 * w, 22 + Math.floor(i / 2), 0)).toISOString();
    return {
      id: `p${w}${team}`, divisionId: 'u12', teamId: team, scheduledAt: startsAt,
      endsAt: new Date(Date.parse(startsAt) + 60 * MIN).toISOString(), status: 'scheduled',
      venueId: 'lions', facilityId: 'd1', location: null, clubSlotId: `s${w}${Math.floor(i / 2)}`,
    };
  })).flat();
}

/** The facts as a page asks for them: with Schedule health built from the same games and practices. */
const factsOf = (games: LeagueHealthGame[], prac: LeagueHealthPractice[], nowMs: number) =>
  leagueDivisionFacts({ games, practices: prac, health: buildLeagueScheduleHealth({ games, practices: prac, teams: TEAMS }), nowMs });

const BEFORE = Date.parse('2027-05-27T16:00:00Z');
const MID = Date.parse('2027-07-14T16:00:00Z');
const AFTER = Date.parse('2027-09-10T16:00:00Z');

describe('the drawn U12, before the season', () => {
  const [d] = factsOf(season(), practices(), BEFORE);

  it('gives every team its 13 games, 39 in all, and home counts that sum to 39', () => {
    assert.equal(d.games, 39);
    assert.deepEqual(d.teams.map(t => t.games), [13, 13, 13, 13, 13, 13]);
    assert.equal(d.teams.reduce((s, t) => s + t.home, 0), 39);
    assert.equal(d.teams.reduce((s, t) => s + t.away, 0), 39);
    assert.deepEqual(d.eachTeam, { min: 13, max: 13 });
    assert.ok(d.teams.every(t => t.plan === 13 && !t.off.games));
  });

  it('builds a pair grid that is symmetric, each row summing to 13, every pair meeting two or three times', () => {
    for (const t of d.teams) {
      assert.equal(Object.values(t.meetings).reduce((s, n) => s + n, 0), 13);
      for (const [o, n] of Object.entries(t.meetings)) {
        assert.equal(d.teams.find(x => x.teamId === o)!.meetings[t.teamId], n, `${t.teamId}–${o}`);
        assert.ok(n === 2 || n === 3);
      }
      assert.deepEqual(t.opponents, { met: 5, of: 5 });
      assert.equal(t.off.opponents, false);
    }
    assert.deepEqual(d.lowPairs, []);
  });

  it('counts games at each start time, a column each (S2·1)', () => {
    assert.deepEqual(d.startColumns, { kind: 'times', times: ['18:00', '19:30'] });
    assert.equal(d.teams.reduce((s, t) => s + t.starts[0], 0), 52);
    assert.equal(d.teams.reduce((s, t) => s + t.starts[1], 0), 26);
    assert.ok(d.teams.every(t => t.starts[0] + t.starts[1] === 13));
  });

  it('counts practices in the season and in a week', () => {
    assert.ok(d.teams.every(t => t.practices === 13 && !t.off.practices));
    assert.equal(d.practices, 78);
    assert.deepEqual(d.practicesAWeek, { min: 1, max: 1 });
  });

  it('has nothing played yet, and every team\'s next game is on the first Tuesday', () => {
    assert.equal(d.played, 0);
    assert.equal(d.anyPlayed, false);
    assert.equal(d.anyPostponed, false);
    assert.equal(d.anyByes, false, 'every team plays every Tuesday: no Byes column');
    assert.ok(d.teams.every(t => t.byes === 0 && !t.off.byes));
    assert.ok(d.teams.every(t => t.next?.startsAt.startsWith('2027-06-01')));
    const cubs = d.teams.find(t => t.teamId === 'cubs')!;
    const game = season().find(g => g.id === cubs.next!.gameId)!;
    assert.equal(cubs.next!.atHome, game.homeTeamId === 'cubs');
    assert.equal(cubs.next!.opponentId, game.homeTeamId === 'cubs' ? game.awayTeamId : game.homeTeamId);
  });

  it('reads health\'s own numbers: one source, so the two can never disagree', () => {
    const health = buildLeagueScheduleHealth({ games: season(), practices: practices(), teams: TEAMS });
    const off = new Set(health.issues.flatMap(i => (i.kind === 'home_away' ? i.teams.map(t => t.teamId) : [])));
    for (const t of d.teams) {
      const h = health.teams.find(x => x.teamId === t.teamId)!;
      assert.equal(t.games, h.have + h.postponed);
      assert.equal(t.plan, h.plan);
      assert.equal(t.home, h.home);
      assert.equal(t.byes, h.byes);
      assert.equal(t.off.homeAway, off.has(t.teamId));
    }
  });
});

describe('the drawn U12 at mid-season: one game postponed, one cancelled', () => {
  // Reds vs Mets on the third Tuesday postponed; Cubs vs Twins on the fifth cancelled (no team in both).
  const games = season().map(g => (g.id === 'w2g1' ? { ...g, status: 'postponed' } : g.id === 'w4g0' ? { ...g, status: 'cancelled' } : g));
  const postponed = games.find(g => g.id === 'w2g1')!;
  const cancelled = games.find(g => g.id === 'w4g0')!;
  const [d] = factsOf(games, practices(), MID);
  const team = (id: string) => d.teams.find(t => t.teamId === id)!;

  it('counts 19 played of 38 on the schedule (S2·2)', () => {
    assert.equal(d.games, 38);
    assert.equal(d.played, 19);
    assert.equal(d.teams.reduce((s, t) => s + t.played, 0), 38);
    assert.equal(d.anyPlayed, true);
  });

  it('takes the cancelled game out of its teams\' totals and says they are short of the plan', () => {
    for (const id of [cancelled.homeTeamId, cancelled.awayTeamId]) {
      assert.equal(team(id).games, 12);
      assert.equal(team(id).off.games, true);
      assert.equal(team(id).played, 6);
    }
    assert.deepEqual(d.eachTeam, { min: 12, max: 13 });
    assert.deepEqual(d.lowPairs, [[cancelled.homeTeamId, cancelled.awayTeamId].sort().join('|')]);
  });

  it('keeps the postponed game in its teams\' totals, waiting, with no time to count', () => {
    for (const id of [postponed.homeTeamId, postponed.awayTeamId]) {
      assert.equal(team(id).games, 13);
      assert.equal(team(id).postponed, 1);
      assert.equal(team(id).off.games, false);
      assert.equal(team(id).starts[0] + team(id).starts[1], 12);
    }
    assert.equal(d.anyPostponed, true);
  });

  it('gives the four teams that lost a Tuesday one bye each, none of them two weeks running', () => {
    const sitting = [postponed.homeTeamId, postponed.awayTeamId, cancelled.homeTeamId, cancelled.awayTeamId];
    assert.equal(d.anyByes, true);
    for (const t of d.teams) {
      assert.equal(t.byes, sitting.includes(t.teamId) ? 1 : 0, t.teamId);
      assert.equal(t.off.byes, false, t.teamId);
    }
  });

  it('says a team with byes two weeks running is off, as Schedule health warns', () => {
    // Also take away Mets' game the Tuesday after (week 3, against Jays, who lose no other Tuesday).
    const mets = postponed.awayTeamId;
    const next = games.find(g => g.id.startsWith('w3') && (g.homeTeamId === mets || g.awayTeamId === mets))!;
    const [twice] = factsOf(games.map(g => (g.id === next.id ? { ...g, status: 'cancelled' } : g)), practices(), MID);
    const t = twice.teams.find(x => x.teamId === mets)!;
    assert.equal(t.byes, 2);
    assert.equal(t.off.byes, true);
    const partner = twice.teams.find(x => x.teamId === (next.homeTeamId === mets ? next.awayTeamId : next.homeTeamId))!;
    assert.equal(partner.byes, 1);
    assert.equal(partner.off.byes, false, 'one bye is not two running');
  });

  it('gives every team its next game on Tuesday, July 20, and never the postponed one', () => {
    assert.ok(d.teams.every(t => t.next?.startsAt.startsWith('2027-07-20')));
    assert.ok(d.teams.every(t => t.next?.gameId !== postponed.id));
  });

  it('has nothing ahead once the season is over', () => {
    const [done] = factsOf(games, practices(), AFTER);
    assert.equal(done.anyAhead, false);
    assert.ok(done.teams.every(t => t.next === null));
    assert.equal(done.played, 37);
  });
});

describe('more than three start times (S2·1)', () => {
  it('counts Earliest, In between and Latest within each day at each place', () => {
    const at = (day: number, hour: number, minute: number) => new Date(Date.UTC(2027, 5, day, hour, minute)).toISOString();
    const game = (id: string, home: string, away: string, startsAt: string): LeagueHealthGame => ({
      id, divisionId: 'u12', homeTeamId: home, awayTeamId: away, scheduledAt: startsAt, endsAt: null, status: 'scheduled',
      venueId: 'lions', facilityId: 'd1', location: null,
    });
    const games = [
      game('a', 'cubs', 'jays', at(1, 22, 0)), game('b', 'mets', 'rays', at(1, 22, 45)), game('c', 'reds', 'twins', at(1, 23, 30)),
      game('d', 'cubs', 'mets', at(3, 22, 15)), game('e', 'jays', 'reds', at(3, 23, 45)),
    ];
    const [d] = factsOf(games, [], BEFORE);
    assert.deepEqual(d.startColumns, { kind: 'bands' });
    const starts = Object.fromEntries(d.teams.map(t => [t.teamId, t.starts]));
    assert.deepEqual(starts.cubs, [2, 0, 0]);   // first on Tuesday, first on Thursday
    assert.deepEqual(starts.mets, [1, 1, 0]);   // between on Tuesday, first on Thursday
    assert.deepEqual(starts.twins, [0, 0, 1]);  // last on Tuesday
    assert.deepEqual(starts.jays, [1, 0, 1]);
    assert.equal(d.practicesAWeek, null);
  });
});

describe('the Overview\'s counts (ruling 9)', () => {
  it('give the same games and practices a week as By team, from bare rows', () => {
    const games = season().map(g => (g.id === 'w4g0' ? { ...g, status: 'cancelled' } : g));
    const [d] = factsOf(games, practices(), MID);
    const counts = divisionScheduleCounts({ games, practices: practices(), teams: TEAMS }).get('u12')!;
    assert.equal(counts.games, d.games);
    assert.deepEqual(counts.practicesAWeek, d.practicesAWeek);
  });
});

describe('open game slots (S2·6)', () => {
  it('lists the slots ahead that no game holds, earliest first', () => {
    const slots = [
      { slotId: 's3', startsAt: '2027-08-28T15:30:00Z' },
      { slotId: 's1', startsAt: '2027-07-13T22:00:00Z' }, // passed
      { slotId: 's2', startsAt: '2027-08-28T14:00:00Z' },
      { slotId: 's4', startsAt: '2027-08-28T14:00:00Z' }, // held
    ];
    const held = [{ id: 'g4', slotUseId: 's4', scheduledAt: '2027-08-28T14:00:00Z', endsAt: '2027-08-28T15:30:00Z', status: 'scheduled' }];
    assert.deepEqual(openGameSlots(slots, held, MID).map(s => s.slotId), ['s2', 's3']);
  });
});
