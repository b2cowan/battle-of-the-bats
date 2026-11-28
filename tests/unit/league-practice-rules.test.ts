import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  planPractices, type PartnerPractice, type PlannedPractice, type PracticeSettings, type PracticeTimeSlot,
} from '../../lib/league-practice-time.ts';
import {
  partnersKey, practiceRuleProblems, readStoredRules, ruleIsHere, sameRules, teamLabel, PRACTICE_RULE_WORDS as RW,
  type SeasonTeam,
} from '../../lib/league-practice-rules.ts';

/**
 * CLUB SCHEDULES STAGE 3, SESSION 3D — TEAMS AT THE SAME TIME IN HOUSE LEAGUE (round 2 Ask 6 A; drawing
 * SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html, round 2 tab 7). The drawing's numbers: U12 holds Sundays 10:30 a.m.–1:30 p.m.
 * on Fields 4 and 5, 90-minute practices, 1 per facility, 4 teams, 1 a week. U9 went first: U9 Rays practise at noon on
 * 6 of 10 Sundays and at 9:00 a.m. on the other 4 (house league's own turns). So U12 Cardinals go where the Rays are,
 * "at the same time on 6 of 10 Sundays. On the other 4, Rays are at 9:00 a.m., before U12's time starts."
 */

let n = 0;
/** One slot a week for `weeks` Sundays from Sun Jun 13, 2027 (the club's zone is Eastern, summer -04:00). */
function sundays(start: string, end: string, place: string, weeks = 10, venue = 'v1'): PracticeTimeSlot[] {
  return Array.from({ length: weeks }, (_, i) => {
    const day = new Date(Date.UTC(2027, 5, 13 + i * 7)).toISOString().slice(0, 10);
    return { id: `s${++n}`, day, weekday: 7, start, end, startsAt: `${day}T${start}:00-04:00`, place, placeKey: `${venue}|${place}` };
  });
}
const dayOf = (i: number) => new Date(Date.UTC(2027, 5, 13 + i * 7)).toISOString().slice(0, 10);
const at = (i: number, clock: string, minutes = 60, venueId: string | null = 'v1', teamId = 'u9rays'): PartnerPractice => {
  const scheduledAt = new Date(`${dayOf(i)}T${clock}:00-04:00`).toISOString();
  return { teamId, scheduledAt, endsAt: new Date(Date.parse(scheduledAt) + minutes * 60_000).toISOString(), venueId, place: 'Kinsmen Park' };
};

const u12Time = () => [...sundays('10:30', '13:30', 'Field 4'), ...sundays('10:30', '13:30', 'Field 5')];
const u12 = [
  { id: 'u12bj', name: 'Blue Jays' }, { id: 'u12c', name: 'Cardinals' }, { id: 'u12e', name: 'Expos' }, { id: 'u12m', name: 'Mariners' },
];
const drawnSettings: PracticeSettings = { practiceMinutes: 90, teamsAtOnce: 1, practicesAWeek: 1 };
/** The Rays at noon on 6 Sundays, at 9:00 a.m. on 4 (weeks 2, 5, 7 and 9). */
const rays = Array.from({ length: 10 }, (_, i) => at(i, [2, 5, 7, 9].includes(i) ? '09:00' : '12:00'));
const season: SeasonTeam[] = [
  ...u12.map(t => ({ ...t, divisionId: 'U12', divisionName: 'U12' })),
  { id: 'u9rays', name: 'Rays', divisionId: 'U9', divisionName: 'U9' },
  { id: 'u9o', name: 'Orioles', divisionId: 'U9', divisionName: 'U9' },
  { id: 'u7a', name: 'Astros', divisionId: 'U7', divisionName: 'U7' },
];
const labelOf = (id: string) => teamLabel(season.find(t => t.id === id)!);
const ms = (iso: string) => Date.parse(iso);

/** The hand-out step's floors (mig 393/552): teams at once per slot, one practice per slot per team, never twice at once. */
function assertFloors(rows: readonly PlannedPractice[], teamsAtOnce: number) {
  for (const a of rows) {
    const together = rows.filter(b => b.slotId === a.slotId && b.scheduledAt <= a.scheduledAt && b.endsAt > a.scheduledAt);
    assert.ok(together.length <= teamsAtOnce, `slot ${a.slotId} holds ${together.length}`);
    assert.equal(rows.filter(b => b !== a && b.teamId === a.teamId && ms(b.scheduledAt) < ms(a.endsAt) && ms(a.scheduledAt) < ms(b.endsAt)).length, 0);
  }
  assert.equal(new Set(rows.map(r => `${r.slotId}|${r.teamId}`)).size, rows.length);
}

describe('House league same-time rule: the drawing', () => {
  const slots = u12Time();
  const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays });
  const cardinals = plan.rows.filter(r => r.teamId === 'u12c');

  it('Cardinals go where the Rays are on the 6 Sundays the Rays are inside U12’s time', () => {
    const together = cardinals.filter(c => rays.some(r => r.scheduledAt === c.scheduledAt));
    assert.equal(together.length, 6);
    assert.equal(plan.kept.length, 1);
    assert.deepEqual([plan.kept[0].wanted, plan.kept[0].together, plan.kept[0].weekday], [10, 6, 7]);
  });

  it('no team loses a practice to match (R4), and the step’s floors hold', () => {
    for (const t of u12) assert.equal(plan.rows.filter(r => r.teamId === t.id).length, 10, t.name);
    assertFloors(plan.rows, 1);
  });

  it('the notice says it in the drawing’s two sentences', () => {
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), [
      'U12 Cardinals and U9 Rays are at the same time on 6 of 10 Sundays.',
      'On the other 4, U9 Rays practices at 9:00 a.m., before U12’s practice time starts.',
    ]);
  });

  it('with no rule nothing moves: the plan is the one it always was', () => {
    const plain = planPractices({ slots, teams: u12, settings: drawnSettings });
    assert.deepEqual(planPractices({ slots, teams: u12, settings: drawnSettings, rules: [], partners: rays }).rows, plain.rows);
    // A rule naming none of this division's teams is another division's: nothing moves here either.
    assert.deepEqual(planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u9rays', 'u7a'], when: 'same' }], partners: rays }).rows, plain.rows);
    assert.deepEqual(plain.kept, []);
  });

  it('the server plans again from the same inputs and agrees with the window', () => {
    const again = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays });
    assert.deepEqual(again.rows, plan.rows);
  });
});

describe('House league same-time rule: the other faces', () => {
  const slots = u12Time();

  it('every week kept: "every Sunday"', () => {
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays.map((_, i) => at(i, '12:00')) });
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), ['U12 Cardinals and U9 Rays are at the same time every Sunday.']);
  });

  it('never at the same time: Blue Jays are kept off the Orioles’ start', () => {
    const orioles = Array.from({ length: 10 }, (_, i) => at(i, '10:30', 60, 'v1', 'u9o'));
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12bj', 'u9o'], when: 'never' }], partners: orioles });
    for (const r of plan.rows.filter(x => x.teamId === 'u12bj')) {
      assert.ok(!orioles.some(o => ms(o.scheduledAt) < ms(r.endsAt) && ms(r.scheduledAt) < ms(o.endsAt)), r.scheduledAt);
    }
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), ['U12 Blue Jays and U9 Orioles are never at the same time.']);
    assertFloors(plan.rows, 1);
  });

  it('two teams of one division: side by side at one start', () => {
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u12e'], when: 'same' }] });
    const c = plan.rows.filter(r => r.teamId === 'u12c'), e = plan.rows.filter(r => r.teamId === 'u12e');
    assert.ok(c.every(x => e.some(y => y.scheduledAt === x.scheduledAt && y.slotId !== x.slotId)));
    assert.equal(plan.kept[0].together, 10);
    assertFloors(plan.rows, 1);
  });

  it('a partner at another venue is never together, and says where it is', () => {
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays.map((_, i) => at(i, '12:00', 60, 'v2')) });
    assert.equal(plan.kept[0].together, 0);
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), ['U12 Cardinals and U9 Rays aren’t at the same time in any week.', 'Each time, U9 Rays practices at Kinsmen Park.']);
  });

  it('a partner with no practices: said, never counted as a miss', () => {
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: [] });
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), ['U12 Cardinals and U9 Rays aren’t at the same time: U9 Rays has no practices yet.']);
  });
});

describe('House league same-time rule: the /review fixes (2026-11-27)', () => {
  const slots = u12Time();
  const noonRays = rays.map((_, i) => at(i, '12:00'));

  it('two U12 teams and a U9 team: both U12 teams move to the U9 team’s noon (a step toward the time counts)', () => {
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12bj', 'u12e', 'u9rays'], when: 'same' }], partners: noonRays });
    assert.deepEqual([plan.kept[0].wanted, plan.kept[0].together], [10, 10]);
    for (const t of u12) assert.equal(plan.rows.filter(r => r.teamId === t.id).length, 10, t.name);
    assertFloors(plan.rows, 1);
  });

  it('a never rule of two U12 teams that can’t be split counts each Sunday once', () => {
    const one = sundays('10:30', '12:00', 'Field 1');
    const plan = planPractices({ slots: one, teams: u12.slice(0, 2), settings: { practiceMinutes: 90, teamsAtOnce: 2, practicesAWeek: 1 }, rules: [{ teamIds: ['u12bj', 'u12c'], when: 'never' }] });
    assert.equal(plan.kept[0].together, 10);
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), [
      'U12 Blue Jays and U12 Cardinals are at the same time on 10 Sundays, though a rule keeps them apart.',
      'Their practice times leave nowhere else to put them.',
    ]);
  });

  it('a partner inside U12’s time but not at one of its starts is "between", not "after the time ends"', () => {
    const between = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays.map((_, i) => at(i, '12:30')) });
    assert.equal(between.kept[0].why?.miss.kind, 'between');
    const after = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: rays.map((_, i) => at(i, '13:30')) });
    assert.equal(after.kept[0].why?.miss.kind, 'after');
  });

  it('a reason is said of as many times as it explains', () => {
    const mixed = rays.map((_, i) => (i < 6 ? at(i, '09:00') : at(i, '12:00', 60, 'v2')));
    const plan = planPractices({ slots, teams: u12, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: mixed });
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), [
      'U12 Cardinals and U9 Rays aren’t at the same time in any week.',
      'On 6 of the 10, U9 Rays practices at 9:00 a.m., before U12’s practice time starts.',
    ]);
  });

  it('two teams that never practice in the same week are said so, not "has no practices yet"', () => {
    // Five teams on four seats: one goes without each week. The Rays practice only in a week the Cardinals go without.
    const five = [...u12, { id: 'u12r', name: 'Royals' }];
    const plain = planPractices({ slots, teams: five, settings: drawnSettings });
    const off = Array.from({ length: 10 }, (_, i) => i).find(i => !plain.rows.some(r => r.teamId === 'u12c' && r.scheduledAt.startsWith(dayOf(i))))!;
    const plan = planPractices({ slots, teams: five, settings: drawnSettings, rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], partners: [at(off, '12:00')] });
    assert.deepEqual(RW.kept(plan.kept[0], labelOf, 'U12'), ['U12 Cardinals and U9 Rays aren’t at the same time: they never practice in the same week.']);
  });
});

describe('House league same-time rule: refused on entry (R6 from both divisions’ time)', () => {
  const mine = { slots: u12Time(), settings: drawnSettings };
  const u9 = (start: string, end: string) => ({ divisionId: 'U9', name: 'U9', settings: { practiceMinutes: 60, teamsAtOnce: 1, practicesAWeek: 1 }, slots: sundays(start, end, 'Field 1') });

  it('two divisions whose practice times never start together at one venue', () => {
    const [p] = practiceRuleProblems({ rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], teams: season, divisionId: 'U12', mine, others: [u9('09:00', '10:00')] });
    assert.equal(p?.short, 'U12 Cardinals and U9 Rays can never be at the same time. Change the rule, or remove it.');
    assert.equal(p?.open, 'U12 Cardinals and U9 Rays can never be at the same time: U12’s and U9’s practice times never share a start at one venue.');
  });

  it('a start both offer is enough (U9 at noon meets U12’s second practice)', () => {
    assert.deepEqual(practiceRuleProblems({ rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }], teams: season, divisionId: 'U12', mine, others: [u9('09:00', '13:00')] }), [null]);
  });

  it('three of one division with two places at a start', () => {
    const [p] = practiceRuleProblems({ rules: [{ teamIds: ['u12c', 'u12e', 'u12m'], when: 'same' }], teams: season, divisionId: 'U12', mine, others: [] });
    assert.equal(p?.open, 'U12 Cardinals, U12 Expos and U12 Mariners can never be at the same time: U12’s practice time never has 3 places at one start.');
  });

  it('a division with no practice time yet refuses nothing; never rules are never refused for time', () => {
    assert.deepEqual(practiceRuleProblems({ rules: [{ teamIds: ['u12c', 'u7a'], when: 'same' }, { teamIds: ['u12e', 'u9o'], when: 'never' }], teams: season, divisionId: 'U12', mine, others: [u9('09:00', '10:00')] }), [null, null]);
  });

  it('the club’s refusals, asked as they are: a team in two at-the-same-time rules', () => {
    const problems = practiceRuleProblems({ rules: [{ teamIds: ['u12c', 'u9rays'], when: 'same' }, { teamIds: ['u12c', 'u12e'], when: 'same' }], teams: season, divisionId: 'U12', mine, others: [u9('09:00', '13:00')] });
    assert.match(problems[0]?.short ?? '', /U12 Cardinals is in two “at the same time” rules/);
  });

  it('another division’s rule is that division’s to answer for', () => {
    const rule = { teamIds: ['u9rays', 'u7a'], when: 'same' as const };
    assert.equal(ruleIsHere(rule, 'U12', season), false);
    assert.deepEqual(practiceRuleProblems({ rules: [rule], teams: season, divisionId: 'U12', mine, others: [] }), [null]);
  });
});

describe('House league same-time rule: stored, sent and seen', () => {
  it('a stored rule drops a team gone since, and a rule left with one team', () => {
    const known = new Set(['a', 'b', 'c']);
    assert.deepEqual(readStoredRules([{ teamIds: ['A', 'b', 'gone'], when: 'same' }, { teamIds: ['c', 'gone'], when: 'never' }, { teamIds: ['a', 'b'], when: 'x' }], known),
      [{ teamIds: ['a', 'b'], when: 'same' }]);
    assert.deepEqual(readStoredRules(null, known), []);
  });

  it('the partners’ fingerprint moves when a named team’s practice moves, and only then', () => {
    const rules = [{ teamIds: ['u12c', 'u9rays'], when: 'same' as const }];
    const key = partnersKey(rays, rules);
    assert.equal(partnersKey([...rays].reverse(), rules), key, 'any order');
    assert.equal(partnersKey([...rays, at(0, '12:00', 60, 'v1', 'u7a')], rules), key, 'a team no rule names');
    assert.notEqual(partnersKey([at(0, '10:30'), ...rays.slice(1)], rules), key);
  });

  it('the same list, rule for rule', () => {
    assert.equal(sameRules([{ teamIds: ['a', 'b'], when: 'same' }], [{ teamIds: ['a', 'b'], when: 'same' }]), true);
    assert.equal(sameRules([{ teamIds: ['a', 'b'], when: 'same' }], [{ teamIds: ['a', 'b'], when: 'never' }]), false);
  });

  it('a team is named with its division first, once', () => {
    assert.equal(teamLabel({ name: 'Rays', divisionName: 'U9' }), 'U9 Rays');
    assert.equal(teamLabel({ name: 'U12 Team 1', divisionName: 'U12' }), 'U12 Team 1');
  });
});
