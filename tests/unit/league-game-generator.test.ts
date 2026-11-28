import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  arrange, GENERATE_WORDS as W, gamesEachChoices, matchups, openingGamesEach, planFingerprint, planGames, questionLines,
  roundRobinRounds, summaryOf, warningWords,
  type GameTeam, type GameTimeSlot, type PlanChoice,
} from '../../lib/league-game-generator.ts';
import { mondayOfDay } from '../../lib/timezone.ts';

/**
 * SCHEDULING, END TO END, STAGE 3 — GENERATE GAMES ASKS THE REAL QUESTIONS (rulings 3 and 4, asks S3·1 to S3·5 of 2026-11-27;
 * drawing docs/projects/active/SCHEDULING_STAGE3_DRAWINGS.html). The drawing's divisions: U12, six teams, three slots every
 * Tuesday Jun 1 – Aug 24, 2027 (6:00 p.m. on Diamonds 1 and 2, 7:30 p.m. on Diamond 1) — 39 slots; U10, five teams, two slots
 * every Saturday Jun 5 – Aug 28 (9:00 and 10:30 a.m. on Diamond 3) — 26 slots.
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
const weekly = (from: number[], to: number[], make: (day: string) => GameTimeSlot[]) => {
  const out: GameTimeSlot[] = [];
  for (let d = Date.UTC(from[0], from[1], from[2]); d <= Date.UTC(to[0], to[1], to[2]); d += 7 * 86_400_000) out.push(...make(new Date(d).toISOString().slice(0, 10)));
  return out;
};
/** U12's Tuesdays (39 slots); `weeks` cuts it shorter. */
const tuesdays = (weeks = 13) => weekly([2027, 5, 1], [2027, 7, 24], day => [
  slot(day, '18:00', '19:30', 'Diamond 1'), slot(day, '18:00', '19:30', 'Diamond 2'), slot(day, '19:30', '21:00', 'Diamond 1'),
]).slice(0, weeks * 3);
/** U10's Saturdays (26 slots). */
const saturdays = () => weekly([2027, 5, 5], [2027, 7, 28], day => [slot(day, '09:00', '10:30', 'Diamond 3'), slot(day, '10:30', '12:00', 'Diamond 3')]);
const NAMES = ['Cubs', 'Jays', 'Mets', 'Rays', 'Reds', 'Twins', 'Sox', 'Cards', 'Pirates', 'Giants'];
const teams = (count: number): GameTeam[] => NAMES.slice(0, count).map((name, i) => ({ id: `t${String(i + 1).padStart(2, '0')}`, name }));
/** A choice as its row says it: the number, then why. */
const said = (c: Parameters<typeof W.choiceWhy>[0]) => [W.choiceGames(c), W.choiceWhy(c)];
const ask = (gamesEach: number, more: Partial<PlanChoice> = {}): PlanChoice => ({ gamesEach, firstWeek: null, weekLimit: 1, ...more });

function perTeam(games: { homeTeamId: string; awayTeamId: string }[], ids: string[]) {
  const m = new Map(ids.map(t => [t, { games: 0, home: 0 }]));
  for (const g of games) {
    m.get(g.homeTeamId)!.games++; m.get(g.homeTeamId)!.home++;
    m.get(g.awayTeamId)!.games++;
  }
  return m;
}
const pairCounts = (games: { homeTeamId: string; awayTeamId: string }[]) => {
  const m = new Map<string, number>();
  for (const g of games) { const k = [g.homeTeamId, g.awayTeamId].sort().join('-'); m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.values()];
};

describe('the circle method', () => {
  it('meets every pair once, and an odd count sits one team out a round', () => {
    for (const count of [2, 3, 4, 7, 10]) {
      const ids = teams(count).map(t => t.id);
      const all = roundRobinRounds(ids).flat();
      assert.equal(all.length, (count * (count - 1)) / 2, `${count} teams`);
      for (const r of roundRobinRounds(ids)) assert.equal(new Set(r.flat()).size, r.length * 2, 'no team twice in a round');
    }
  });
});

describe('games each: the match-ups (S3·5)', () => {
  it('every team plays the same number, each pair as evenly as it allows, for every size and number', () => {
    for (const count of [4, 5, 6, 7, 9]) {
      const ids = teams(count).map(t => t.id);
      for (let g = 1; g <= 3 * (count - 1); g++) {
        if (count % 2 === 1 && g % 2 === 1) continue;
        const items = matchups(ids, g);
        const games = items.map(i => ({ homeTeamId: i.home, awayTeamId: i.away }));
        const t = perTeam(games, ids);
        for (const id of ids) assert.equal(t.get(id)!.games, g, `${count} teams, ${g} each`);
        const counts = pairCounts(games);
        if (games.length >= (count * (count - 1)) / 2) assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${count} teams, ${g} each: pairs even`);
        // Home and away within one, every team (13 each: 6 or 7 at home).
        for (const id of ids) assert.ok(Math.abs(2 * t.get(id)!.home - g) <= 1, `${count} teams, ${g} each: ${id} home ${t.get(id)!.home}`);
      }
    }
  });
});

describe('planGames: the drawn U12 (tab 1)', () => {
  const six = teams(6);
  it('13 each over 39 slots uses every slot once, every pair 2 or 3 times, 6 or 7 at home', () => {
    const slots = tuesdays();
    const p = planGames({ ...ask(13), slots, teams: six });
    assert.equal(p.block, null);
    assert.equal(p.games.length, 39);
    assert.equal(new Set(p.games.map(g => g.slotId)).size, 39, 'every slot once');
    assert.deepEqual(p.meetings, { min: 2, max: 3 });
    assert.deepEqual(p.home, { min: 6, max: 7 });
    assert.equal(p.oneAWeek, true);
  });

  it('shares the places out as it shares the start times (S3·2): every team 4 or 5 on Diamond 2 and at 7:30 p.m.', () => {
    const slots = tuesdays();
    for (const seed of [0, 1, 2, 3, 4]) {
      const p = planGames({ ...ask(13), slots, teams: six, seed });
      const at = new Map(slots.map(s => [s.id, s]));
      for (const t of six) {
        const mine = p.games.filter(g => g.homeTeamId === t.id || g.awayTeamId === t.id).map(g => at.get(g.slotId)!);
        const d2 = mine.filter(s => s.place === 'Diamond 2').length, late = mine.filter(s => s.start === '19:30').length;
        assert.ok(d2 >= 3 && d2 <= 6, `seed ${seed}: ${t.name} on Diamond 2 ${d2}`);
        assert.ok(late >= 3 && late <= 6, `seed ${seed}: ${t.name} at 7:30 ${late}`);
      }
      if (seed === 0) {
        for (const t of six) {
          const mine = p.games.filter(g => g.homeTeamId === t.id || g.awayTeamId === t.id).map(g => at.get(g.slotId)!);
          assert.ok([4, 5].includes(mine.filter(s => s.place === 'Diamond 2').length), `${t.name} Diamond 2`);
        }
      }
    }
  });

  it('one a week never places a team twice in a week, whatever the seed', () => {
    for (const seed of [0, 7, 19]) {
      const p = planGames({ ...ask(13), slots: tuesdays(), teams: six, seed });
      const seen = new Set<string>();
      for (const g of p.games) for (const t of [g.homeTeamId, g.awayTeamId]) {
        const k = `${t}|${mondayOfDay(new Date(g.scheduledAt).toISOString().slice(0, 10))}`;
        assert.ok(!seen.has(k), `seed ${seed}: ${k}`);
        seen.add(k);
      }
    }
  });

  it('a first week leaves the earlier slots open: from Jun 15, 11 each in 33 slots, the 6 on Jun 1 and Jun 8 open', () => {
    const slots = tuesdays();
    const c = gamesEachChoices({ slots, teams: six, firstWeek: '2027-06-14', weekLimit: 1 });
    assert.equal(c.most, 11);
    const p = planGames({ ...ask(11, { firstWeek: '2027-06-14' }), slots, teams: six });
    assert.equal(p.games.length, 33);
    assert.ok(p.games.every(g => g.scheduledAt >= slots[6].startsAt), 'nothing before Jun 15');
    assert.deepEqual(p.before, { slots: 6, days: ['2027-06-01', '2027-06-08'] });
    assert.match(questionLines(summaryOf(p), 6)[0], /The 6 game slots before the first week, on Jun 1 and Jun 8, stay open\.$/);
  });

  it('the same seed gives the same draft; another seed another arrangement', () => {
    const slots = tuesdays();
    const a = planGames({ ...ask(13), slots, teams: six, seed: 5 });
    const b = planGames({ ...ask(13), slots: [...slots].reverse(), teams: [...six].reverse(), seed: 5 });
    assert.equal(planFingerprint(a.games), planFingerprint(b.games));
    const others = [1, 2, 3, 4, 6].map(seed => planFingerprint(planGames({ ...ask(13), slots, teams: six, seed }).games));
    assert.ok(others.some(f => f !== planFingerprint(a.games)));
  });

  it('a season that stops part-way through a round robin: 13 each is two times through and 3 rounds of a third', () => {
    const p = planGames({ ...ask(13), slots: tuesdays(), teams: six });
    const counts = pairCounts(p.games);
    assert.equal(counts.filter(c => c === 3).length, 9, '9 of the 15 pairs meet a third time');
    assert.equal(counts.filter(c => c === 2).length, 6);
  });

  it('step 2 offers once, twice and one a week; it opens on the plan, else all the time holds (S3·3)', () => {
    const c = gamesEachChoices({ slots: tuesdays(), teams: six, firstWeek: null, weekLimit: 1 });
    assert.deepEqual(c.choices.map(x => [x.gamesEach, x.kind]), [[5, 'once'], [10, 'twice'], [13, 'week']]);
    assert.deepEqual(c.choices.map(said), [['5 games', 'Every team once'], ['10 games', 'Every team twice'], ['13 games', 'One a week']]);
    assert.equal(openingGamesEach(null, c.most), 13);
    assert.equal(openingGamesEach(10, c.most), 10);
  });

  it('says the drawn lines under the questions', () => {
    const p = summaryOf(planGames({ ...ask(13), slots: tuesdays(), teams: six }));
    assert.deepEqual(questionLines(p, 6), [
      '39 games in 39 game slots, Jun 1 to Aug 24. No slot is left open for a make-up.',
      'Every team meets every other team 2 or 3 times.',
      '6 teams: no byes.',
    ]);
  });
});

describe('planGames: when the time is short (tab 2, S3·4)', () => {
  const six = teams(6);
  it('four Tuesdays: only 4 games, one a week, and what every team once would need', () => {
    const c = gamesEachChoices({ slots: tuesdays(4), teams: six, firstWeek: null, weekLimit: 1 });
    assert.deepEqual(c.choices.map(said), [['4 games', 'One a week']]);
    assert.deepEqual(c.needs, { kind: 'once', gamesEach: 5, slots: 15, why: 'slots' });
    assert.equal(W.needs('once', 15, 'U12', 12), 'Every team once needs 15 game slots. U12’s game time has 12.');
    assert.match(questionLines(summaryOf(planGames({ ...ask(4), slots: tuesdays(4), teams: six })), 6)[1], /^Each team meets 4 of its 5 opponents\.$/);
  });
  it('eight Tuesdays: once fits, twice does not', () => {
    const c = gamesEachChoices({ slots: tuesdays(8), teams: six, firstWeek: null, weekLimit: 1 });
    assert.deepEqual(c.choices.map(said), [['5 games', 'Every team once'], ['8 games', 'One a week']]);
    assert.deepEqual(c.needs, { kind: 'twice', gamesEach: 10, slots: 30, why: 'slots' });
    assert.match(questionLines(summaryOf(planGames({ ...ask(8), slots: tuesdays(8), teams: six })), 6)[1], /once or twice/);
  });
  it('one evening a week: the slots are there, but twice in a day is why twice does not fit (/review 2026-11-28)', () => {
    // Five teams, 24 Tuesday slots: every team twice is 20 games, but a team plays once an evening, so 16 fit.
    const c = gamesEachChoices({ slots: tuesdays(8), teams: teams(5), firstWeek: null, weekLimit: null });
    assert.deepEqual(c.needs, { kind: 'twice', gamesEach: 8, slots: 20, why: 'crowded', fit: 16 });
    assert.equal(W.needsCrowded('twice', 20, 16), 'Every team twice is 20 games, and only 16 fit without a team playing twice in a day.');
  });
  it('a number that does not fit is blocked, with the slots and the last day', () => {
    const p = planGames({ ...ask(15), slots: tuesdays(), teams: six });
    assert.deepEqual(p.block, { kind: 'short', needed: 45, have: 39, lastDay: '2027-08-24' });
    assert.equal(p.games.length, 0);
    assert.equal(W.blockShort(45, 'U12', 39, 'Aug 24'), 'That is 45 games, and U12’s game time has 39 game slots by Aug 24.');
    assert.equal(W.shortHint('U12', 13), 'Give U12 more time, or choose 13 games or fewer.');
  });
  it('the weekly limit holds fewer than the slots would', () => {
    const wide = weekly([2027, 5, 1], [2027, 7, 24], day => ['Diamond 1', 'Diamond 2', 'Diamond 3', 'Diamond 4'].flatMap(d => [slot(day, '18:00', '19:30', d), slot(day, '19:30', '21:00', d)]));
    assert.deepEqual(planGames({ ...ask(20), slots: wide, teams: six }).block, { kind: 'weeks', most: 13, weeks: 13, limit: 1 });
    // Two a week on one evening: never twice in a day, so it still cannot.
    assert.equal(planGames({ ...ask(20, { weekLimit: 2 }), slots: wide, teams: six }).block?.kind, 'crowded');
    // Allowed by the season's rule, two a week fits.
    assert.equal(planGames({ ...ask(20, { weekLimit: 2 }), slots: wide, teams: six, twiceInADayAllowed: true }).block, null);
  });
});

describe('planGames: a five-team division (U10, S3·5)', () => {
  const five = teams(5);
  it('offers even numbers only; all the time holds is 10 each, 25 games in 26 slots, one team out each Saturday', () => {
    const c = gamesEachChoices({ slots: saturdays(), teams: five, firstWeek: null, weekLimit: 1 });
    assert.deepEqual(c.choices.map(said), [['4 games', 'Every team once'], ['8 games', 'Every team twice'], ['10 games', 'As many as the game time fits']]);
    const p = planGames({ ...ask(10), slots: saturdays(), teams: five });
    assert.equal(p.games.length, 25);
    assert.equal(p.open.slots, 1);
    assert.deepEqual(p.home, { min: 5, max: 5 });
    assert.equal(p.warnings.length, 0, 'no byes two weeks running');
    assert.deepEqual(questionLines(summaryOf(p), 5).slice(1), [
      'Every team meets every other team 2 or 3 times.',
      '5 teams: one team sits out each Saturday, never two in a row. Each team sits out 3 of the 13 weeks.',
    ]);
  });
  it('an odd number says why and offers the even numbers either side', () => {
    assert.deepEqual(planGames({ ...ask(9), slots: saturdays(), teams: five }).block, { kind: 'odd', teams: 5, below: 8, above: 10 });
    assert.equal(W.blockOdd(5), 'With 5 teams, every team plays the same number of games only when the number is even.');
    assert.equal(W.oddHint(8, 10), 'Choose 8 or 10 games each.');
    // Only numbers the time holds: 3 teams on 8 Saturdays' worth of slots hold 4 each, not 6 (9 games).
    const three = (gamesEach: number) => planGames({ ...ask(gamesEach), slots: saturdays().filter((_, i) => i % 2 === 0).slice(0, 8), teams: teams(3) }).block;
    assert.deepEqual(three(5), { kind: 'odd', teams: 3, below: 4, above: 0 });
    assert.deepEqual(three(15), { kind: 'odd', teams: 3, below: 4, above: 0 });
    assert.deepEqual(three(1), { kind: 'odd', teams: 3, below: 0, above: 2 });
    assert.equal(W.oddHint(4, 0), 'Choose 4 games each.');
    assert.equal(W.oddHint(0, 2), 'Choose 2 games each.');
    // No room for any: neither side is offered.
    assert.deepEqual(planGames({ ...ask(3), slots: saturdays().slice(0, 1), teams: teams(3) }).block, { kind: 'odd', teams: 3, below: 0, above: 0 });
  });
});

describe('planGames: blocks', () => {
  it('blocks a division with fewer than two teams, and no games each', () => {
    assert.deepEqual(planGames({ ...ask(4), slots: tuesdays(), teams: teams(1) }).block, { kind: 'teams' });
    assert.deepEqual(planGames({ ...ask(0), slots: tuesdays(), teams: teams(4) }).block, { kind: 'none' });
  });
  it('never twice in a day unless the season allows it', () => {
    const oneDay = [slot('2027-06-05', '09:00', '10:30', 'Diamond 1'), slot('2027-06-05', '10:30', '12:00', 'Diamond 1'), slot('2027-06-05', '12:00', '13:30', 'Diamond 1')];
    assert.equal(planGames({ ...ask(2, { weekLimit: null }), slots: oneDay, teams: teams(3) }).block?.kind, 'crowded');
    const allowed = planGames({ ...ask(2, { weekLimit: null }), slots: oneDay, teams: teams(3), twiceInADayAllowed: true });
    assert.equal(allowed.block, null);
    assert.equal(allowed.warnings.filter(w => w.kind === 'twice_in_a_day').length, 3);
  });
});

describe('arrange: the rest of a season (S3·7)', () => {
  it('places games around the ones already played, never a team twice in a day', () => {
    const open = [slot('2027-08-28', '10:00', '11:30', 'Diamond 1'), slot('2027-08-28', '10:00', '11:30', 'Diamond 2'), slot('2027-08-28', '11:30', '13:00', 'Diamond 1')];
    const prior = [{ homeTeamId: 'a', awayTeamId: 'b', day: '2027-08-28', weekday: 6, start: '08:30', startsAt: new Date('2027-08-28T08:30:00-04:00').toISOString(), endsAt: new Date('2027-08-28T10:00:00-04:00').toISOString(), placeKey: 'v1|Diamond 1' }];
    const items = [{ home: 'a', away: 'c', round: 0 }, { home: 'd', away: 'e', round: 0 }];
    assert.equal(arrange({ slots: open, items, prior, weekLimit: null, twiceInADayAllowed: false, seed: 0 }).left.length, 1, 'a plays that morning already');
    const r = arrange({ slots: open, items: [{ home: 'c', away: 'f', round: 0 }, ...items.slice(1)], prior, weekLimit: null, twiceInADayAllowed: false, seed: 0 });
    assert.equal(r.placed.length, 2);
    assert.equal(r.left.length, 0);
  });
});

describe('the words', () => {
  it('says each warning in the generator\'s sentence', () => {
    const team = (id: string) => ({ t01: 'Cubs' } as Record<string, string>)[id] ?? id;
    assert.equal(warningWords({ kind: 'permit', venue: 'Lions Park', line: '', permitId: null }, 'U12', team), 'U12’s game time is outside the club’s permit for Lions Park.');
    assert.equal(warningWords({ kind: 'twice_in_a_day', teamId: 't01', day: '2027-06-05' }, 'U12', team), 'Cubs plays twice on Sat, Jun 5.');
  });
  it('a clock that ends in a full stop is not given a second one', () => {
    assert.equal(W.leftOne('Aug 28', '10:30 a.m.'), '1 slot is left open, Aug 28 at 10:30 a.m.');
  });
});

describe('the plan fingerprint (the save refuses a plan that is not the one shown)', () => {
  const base = { slotId: 's1', homeTeamId: 'a', awayTeamId: 'b', scheduledAt: '2027-06-01T22:00:00.000Z', endsAt: '2027-06-01T23:30:00.000Z' };
  it('is the same for the same plan, and changes with a pairing, a slot, a time, a swap or a moved game', () => {
    assert.equal(planFingerprint([base]), planFingerprint([{ ...base }]));
    for (const other of [{ ...base, awayTeamId: 'c' }, { ...base, slotId: 's2' }, { ...base, scheduledAt: '2027-06-01T22:30:00.000Z' }, { ...base, homeTeamId: 'b', awayTeamId: 'a' }, { ...base, gameId: 'g1' }]) {
      assert.notEqual(planFingerprint([base]), planFingerprint([other]));
    }
  });
});
