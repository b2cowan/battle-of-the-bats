import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planPractices, type PracticeSettings, type PracticeTimeSlot, type PracticeTimeTeam, type PracticeRule } from '../../lib/league-practice-time.ts';
import { practiceFigures, PRACTICE_FIGURES_WORDS as W } from '../../lib/league-practice-figures.ts';
import { startColumnLabels } from '../../lib/league-by-team-words.ts';

/**
 * SCHEDULING, END TO END, STAGE 4 — each team's practices before they are handed out (S4·1–S4·3). The drawing's numbers
 * (https://claude.ai/artifact/2ikX1f4jjRufXWw4HEqYBg): screen F's U12, six teams, Thursdays 6:00–9:00 p.m. on Lions Park's
 * Diamond 1, the 13 Thursdays Jun 10 – Sep 2, 2027.
 */

let n = 0;
/** One slot a week for `weeks` weeks from Mon Jun 7, 2027 (Eastern summer, -04:00). */
function weekly(weekday: number, start: string, end: string, place: string, weeks = 13, o: { from?: number; venue?: string; field?: true } = {}): PracticeTimeSlot[] {
  const venue = o.venue ?? 'v1';
  return Array.from({ length: weeks }, (_, i) => {
    const day = new Date(Date.UTC(2027, 5, 7 + ((o.from ?? 0) + i) * 7 + weekday - 1)).toISOString().slice(0, 10);
    return {
      id: `s${++n}`, day, weekday, start, end, startsAt: `${day}T${start}:00-04:00`, place, placeKey: `${venue}|${place}`,
      venue: venue === 'v1' ? 'Lions Park' : 'Kinsmen Park',
      ...(o.field ? { field: { id: 'f1', name: 'Field 1', sections: 2, mask: 0 } as never } : {}),
    };
  });
}
const SIX = ['Cubs', 'Jays', 'Mets', 'Rays', 'Reds', 'Twins'];
const teams = (names: string[] = SIX): PracticeTimeTeam[] => names.map(name => ({ id: name, name }));
const S = (practiceMinutes = 60, teamsAtOnce = 2, practicesAWeek = 1): PracticeSettings => ({ practiceMinutes, teamsAtOnce, practicesAWeek });
const thu = () => weekly(4, '18:00', '21:00', 'Diamond 1');

function figures(slots: PracticeTimeSlot[], settings: PracticeSettings, names?: string[], rules: PracticeRule[] = []) {
  const ts = teams(names);
  const plan = planPractices({ slots, teams: ts, settings, rules });
  return { plan, f: practiceFigures({ rows: plan.rows, slots, teams: ts })! };
}
const row = (f: NonNullable<ReturnType<typeof practiceFigures>>, name: string) => f.teams.find(t => t.name === name)!;

describe('Practice time: each team’s figures (Stage 4)', () => {
  it('screen F: 13 each, a column a start time, the rows summed', () => {
    const { plan, f } = figures(thu(), S());
    assert.deepEqual(f.columns, { kind: 'times', times: ['18:00', '19:00', '20:00'] });
    assert.deepEqual(f.teams.map(t => [t.name, t.practices, t.starts.join(' ')]), [
      ['Cubs', 13, '5 4 4'], ['Jays', 13, '5 4 4'], ['Mets', 13, '4 5 4'], ['Rays', 13, '4 5 4'], ['Reds', 13, '4 4 5'], ['Twins', 13, '4 4 5'],
    ]);
    assert.equal(f.teams.reduce((s, t) => s + t.practices, 0), plan.rows.length, 'the counts sum to the planned rows');
    for (const t of f.teams) assert.equal(t.starts.reduce((a, b) => a + b, 0), t.practices, 'a team’s starts sum to its practices');
    assert.equal(f.anyWeeksOff, false);
    assert.ok(f.teams.every(t => !t.off && t.where === null), 'nothing amber; one diamond on one night says no place');
    assert.equal(W.caption(f.from, f.to), 'What each team gets, Jun 10 to Sep 2');
  });

  it('changes with each of the three settings', () => {
    const base = figures(thu(), S()).f;
    const longer = figures(thu(), S(90)).f;
    assert.deepEqual(longer.columns, { kind: 'times', times: ['18:00', '19:30'] }, 'Each practice moves the start times');
    const oneAtOnce = figures(thu(), S(60, 1)).f;
    assert.notDeepEqual(oneAtOnce.teams.map(t => t.practices), base.teams.map(t => t.practices), 'Teams at once changes the counts');
    // Practices a week: a Tuesday as well holds 2 a week for six teams at 2 at once (never two the same night: they overlap).
    const two = [...thu(), ...weekly(2, '18:00', '21:00', 'Diamond 1')];
    assert.ok(figures(two, S(60, 2, 2)).f.teams.every(t => t.practices === 26));
    assert.ok(figures(two, S(60, 2, 1)).f.teams.every(t => t.practices === 13));
  });

  it('changes with a same-time rule: the two linked teams read the same row', () => {
    const { f, plan } = figures(thu(), S(), undefined, [{ teamIds: ['Cubs', 'Rays'], when: 'same' }]);
    assert.equal(plan.kept[0].together, 13);
    assert.deepEqual(row(f, 'Cubs').starts, row(f, 'Rays').starts);
    assert.notDeepEqual(row(f, 'Cubs').starts, row(figures(thu(), S()).f, 'Cubs').starts, 'Cubs moved to Rays’ times');
  });

  it('short time: amber on By team’s test, and Weeks off', () => {
    const { f } = figures(thu(), S(90));
    assert.deepEqual(f.teams.map(t => [t.name, t.practices, t.weeksOff, t.off]), [
      ['Cubs', 9, 4, false], ['Jays', 8, 5, true], ['Mets', 8, 5, true], ['Rays', 9, 4, false], ['Reds', 9, 4, false], ['Twins', 9, 4, false],
    ]);
    assert.equal(f.anyWeeksOff, true);
  });

  it('a short week under a good line: two teams miss it', () => {
    const slots = thu().map(x => (x.day === '2027-07-15' ? { ...x, end: '20:00' } : x));
    const { plan, f } = figures(slots, S());
    assert.equal(plan.perTeam, 1, 'the line still says every team gets 1 a week');
    assert.deepEqual(f.teams.filter(t => t.off).map(t => [t.name, t.practices, t.weeksOff]), [['Mets', 12, 1], ['Rays', 12, 1]]);
  });

  it('four start times fold into Earliest, In between and Latest as By team folds them', () => {
    const eight = [...SIX, 'Astros', 'Giants'];
    const { f } = figures(thu(), S(45), eight);
    assert.deepEqual(f.columns, { kind: 'bands' });
    assert.deepEqual(startColumnLabels({ startColumns: f.columns }), ['Earliest', 'In between', 'Latest']);
    assert.deepEqual(row(f, 'Cubs').starts, [3, 6, 4], '6:00, then 6:45 and 7:30, then 8:15');
    assert.deepEqual(row(f, 'Mets').starts, [3, 7, 3]);
  });

  it('two nights at two parks: the night and the place, only because they differ', () => {
    const slots = [...thu(), ...weekly(2, '18:00', '20:00', 'Diamond 4', 13, { venue: 'v2' })];
    const { f } = figures(slots, S());
    assert.equal(row(f, 'Cubs').where, 'Tuesdays, Diamond 4');
    assert.equal(row(f, 'Reds').where, 'Thursdays, Diamond 1');
    assert.deepEqual(row(f, 'Reds').starts, [13, 0]);
    assert.equal(W.caption(f.from, f.to), 'What each team gets, Jun 8 to Sep 2');
  });

  it('a split field: a side is a place', () => {
    const slots = [
      ...weekly(4, '18:00', '20:00', 'Field 1 side A', 13, { field: true }), ...weekly(4, '18:00', '20:00', 'Field 1 side B', 13, { field: true }),
      ...weekly(4, '18:00', '20:00', 'Field 3'),
    ];
    const { f } = figures(slots, S());
    assert.equal(row(f, 'Cubs').where, 'Thursdays, Field 1 side A');
    assert.equal(row(f, 'Mets').where, 'Thursdays, Field 1 side B');
    assert.equal(row(f, 'Reds').where, 'Thursdays, Field 3');
  });

  it('two venues with a facility of the same name say the venue', () => {
    const slots = [...weekly(2, '18:00', '21:00', 'Diamond 1'), ...weekly(4, '18:00', '21:00', 'Diamond 1', 13, { venue: 'v2' })];
    const { f } = figures(slots, S(60, 1, 1));
    const lines = new Set(f.teams.map(t => t.where));
    assert.ok([...lines].some(l => l === 'Tuesdays, Lions Park Diamond 1'));
    assert.ok([...lines].some(l => l === 'Thursdays, Kinsmen Park Diamond 1'));
  });

  it('mid-season: only what is still to come (S4·1)', () => {
    const { f } = figures(weekly(4, '18:00', '21:00', 'Diamond 1', 7, { from: 6 }), S());
    assert.ok(f.teams.every(t => t.practices === 7));
    assert.equal(W.caption(f.from, f.to), 'What each team gets, Jul 22 to Sep 2');
  });

  it('nothing handed out: no table', () => {
    assert.equal(figures(thu(), S(240)).f, null, 'a practice longer than every slot');
    assert.equal(practiceFigures({ rows: [], slots: thu(), teams: teams() }), null);
  });

  it('dates across a new year carry the year; one day is one date', () => {
    assert.equal(W.caption('2027-12-20', '2028-01-10'), 'What each team gets, Dec 20, 2027 to Jan 10, 2028');
    assert.equal(W.caption('2027-06-10', '2027-06-10'), 'What each team gets on Jun 10');
  });

  it('a team with no practice is no reason to show the others’ line', () => {
    // Two Thursdays still to come, one seat each week at 1 at once, three teams: one team goes without both weeks.
    const slots = weekly(4, '18:00', '19:00', 'Diamond 1', 2);
    const { f } = figures(slots, S(60, 1), ['Cubs', 'Jays', 'Mets']);
    assert.ok(f.teams.some(t => t.practices === 0), 'a team without a practice');
    assert.ok(f.teams.every(t => t.where === null), 'every practising team reads the same night and place');
  });
});
