import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { changeGroups, labelGroup, linesAsGroups, type TeamChange } from '../../lib/club-schedule-words.ts';
import { FAMILY_LINES_MAX, familyRuns, familySummary, runsAs } from '../../lib/club-schedule-family-words.ts';
import { readCode } from './_source-code.ts';

/**
 * ⚖ WHAT A REP FAMILY IS TOLD (Scheduling end to end Stage 8, S8·1 to S8·5; /legal REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md):
 * the team, the day, the time and the place — never a child, a coach, the club's reason, a part's label or money.
 */

// The test's clock is UTC: 2027-04-08T18:00Z is "Thu, Apr 8, 6:00 p.m.".
const clockOf = (ms: number) => { const d = new Date(ms).toISOString(); return { day: d.slice(0, 10), time: d.slice(11, 16) }; };
const at = (day: string, time = '18:00') => Date.parse(`${day}T${time}:00Z`);
const move = (from: string, to: string, o: { fromPlace?: string; toPlace?: string; fromTime?: string; toTime?: string } = {}): TeamChange => ({
  kind: 'moved', fromStartMs: at(from, o.fromTime ?? '18:00'), fromPlace: o.fromPlace ?? 'Field 3',
  toStartMs: at(to, o.toTime ?? '19:15'), toEndMs: at(to, o.toTime ?? '19:15') + 5400000, toPlace: o.toPlace ?? 'Field 3',
});
const cancel = (day: string, kind: 'loses' | 'handed_back' = 'loses', time = '18:00'): TeamChange => ({ kind, startMs: at(day, time), endMs: at(day, time) + 5400000, place: 'Field 3' });
const add = (day: string, time = '09:00', place = 'Field 1'): TeamChange => ({ kind: 'gains', startMs: at(day, time), endMs: at(day, time) + 5400000, place });
const thursdays = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse('2027-04-08T12:00:00Z') + i * 7 * 86_400_000).toISOString().slice(0, 10));
const summary = (list: TeamChange[], team = '13U AA') => familySummary(team, familyRuns(changeGroups(list, clockOf)));

describe('a family notice names the team, the day, the time and the place', () => {
  it('a run of moved practices reads once, with its first and last day', () => {
    const days = thursdays(12);
    const s = summary(days.map(d => move(d, d)))!;
    assert.equal(s.title, '13U AA — practices changed');
    assert.deepEqual(s.lines, ['12 Thursday practices move to 7:15 p.m., from Apr 8 to Jun 24.']);
  });
  it('a move to another field says the field', () => {
    const days = thursdays(3);
    assert.deepEqual(summary(days.map(d => move(d, d, { toPlace: 'Field 5' })))!.lines, ['3 Thursday practices move to 7:15 p.m. at Field 5, from Apr 8 to Apr 22.']);
    assert.deepEqual(summary(days.map(d => move(d, d, { toTime: '18:00', toPlace: 'Field 5' })))!.lines, ['3 Thursday practices move to Field 5, from Apr 8 to Apr 22.']);
  });
  it('a move to another weekday says the weekday', () => {
    const lines = summary([move('2027-04-08', '2027-04-09'), move('2027-04-15', '2027-04-16')])!.lines;
    assert.deepEqual(lines, ['2 Thursday practices move to Fridays at 7:15 p.m., from Apr 8 to Apr 15.']);
  });
  it('one moved practice reads by its day, then and now', () => {
    assert.deepEqual(summary([move('2027-05-13', '2027-05-14', { toPlace: 'Field 1' })])!.lines,
      ['The Thu, May 13 practice at 6:00 p.m. moves to Fri, May 14 at 7:15 p.m. at Field 1.']);
  });
  it('a cancelled practice reads by its day, and a run of them reads once', () => {
    const one = summary([cancel('2027-05-25')])!;
    assert.equal(one.title, '13U AA — practice cancelled');
    assert.deepEqual(one.lines, ['The Tue, May 25 practice at 6:00 p.m. is cancelled.']);
    assert.deepEqual(summary([cancel('2027-05-25', 'handed_back'), cancel('2027-06-01', 'handed_back')])!.lines,
      ['2 Tuesday practices at 6:00 p.m. are cancelled, from May 25 to Jun 1.']);
  });
  it('a run with a skipped week names its days, so "from Jun 3 to Jun 24" never reads as the skipped week too', () => {
    assert.deepEqual(summary([cancel('2027-06-03'), cancel('2027-06-10'), cancel('2027-06-24')])!.lines,
      ['3 Thursday practices at 6:00 p.m. are cancelled, on Jun 3, Jun 10 and Jun 24.']);
    const weekly = ['2027-06-03', '2027-06-10', '2027-06-17', '2027-06-24'].map(d => cancel(d));
    assert.deepEqual(summary(weekly)!.lines, ['4 Thursday practices at 6:00 p.m. are cancelled, from Jun 3 to Jun 24.']);
    const sparse = ['2027-04-01', '2027-04-08', '2027-04-15', '2027-04-22', '2027-05-06', '2027-05-13', '2027-05-20'].map(d => cancel(d));
    assert.deepEqual(summary(sparse)!.lines, ['7 Thursday practices at 6:00 p.m. are cancelled, from Apr 1 to May 20, not every week.']);
  });
  it('an addition says where and when; a take-back says it is back on', () => {
    const added = summary([add('2027-05-15')])!;
    assert.equal(added.title, '13U AA — practice added');
    assert.deepEqual(added.lines, ['A practice is added on Sat, May 15 for 9:00 a.m. at Field 1.']);
    const back = familySummary('13U AA', runsAs('back_on', changeGroups([cancel('2027-05-25'), cancel('2027-06-01')], clockOf)))!;
    assert.equal(back.title, '13U AA — practices back on');
    assert.deepEqual(back.lines, ['2 Tuesday practices at 6:00 p.m. are back on, from May 25 to Jun 1.']);
  });
  it('a mix is one notice: runs soonest first, the bell reads the same sentences as one paragraph', () => {
    const days = thursdays(12);
    const s = summary([...days.map(d => move(d, d)), cancel('2027-05-25')])!;
    assert.equal(s.lines.length, 2);
    assert.match(s.lines[0], /^12 Thursday practices move to 7:15 p\.m\./);
    assert.equal(s.lines[1], 'The Tue, May 25 practice at 6:00 p.m. is cancelled.');
    assert.equal(s.body, s.lines.join(' '));
    assert.equal(s.title, '13U AA — practices changed');
  });
  it('a long list is cut and says how many more', () => {
    const many = Array.from({ length: FAMILY_LINES_MAX + 3 }, (_, i) => cancel(`2027-06-${String(i + 1).padStart(2, '0')}`, 'loses', `${String(8 + i % 12).padStart(2, '0')}:00`));
    const s = summary(many)!;
    assert.ok(s.lines.length <= FAMILY_LINES_MAX + 1);
    assert.match(s.lines[s.lines.length - 1], /^And \d+ more changes?\. The full schedule lists every one\.$/);
  });
  it('a carried line (house league) and an empty list are no family notice', () => {
    assert.equal(familySummary('13U AA', familyRuns(linesAsGroups(['Sundays from Nov 8: Field 1 → Field 3']))), null);
    assert.equal(familySummary('13U AA', []), null);
  });
});

describe('nothing but the team, the day, the time and the place can reach a family', () => {
  it('a part’s label and the club’s words never appear', () => {
    const groups = changeGroups([...thursdays(4).map(d => move(d, d)), cancel('2027-05-25')], clockOf).map(g => labelGroup(g, 'Time added Nov 16'));
    const s = summary([...thursdays(4).map(d => move(d, d)), cancel('2027-05-25')])!;
    const fromLabelled = familySummary('13U AA', familyRuns(groups))!;
    assert.deepEqual(fromLabelled, s);
    const all = JSON.stringify(fromLabelled);
    for (const word of ['Time added', 'Gains', 'Loses', 'Moves', 'Handed back', 'No longer', '$', 'bill', 'credit', 'owe', 'reason', 'coach', 'Coach']) {
      assert.ok(!all.includes(word), `${word} reached a family`);
    }
  });
  it('the module reads no child, coach or money anywhere', () => {
    const code = readCode('lib/club-schedule-family-words.ts');
    for (const word of ['child', 'coach', 'player', 'cents', 'billed', 'reason', 'note']) {
      assert.ok(!new RegExp(`\\b${word}`, 'i').test(code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), `${word} is read in the family words`);
    }
  });
});

describe('C2 (Scheduling simplicity pass, owner 2026-12-08): a home game on the club\'s time is told as the game it is', () => {
  const OWLS = { opponent: 'Oakville Owls 15U' };
  it('one practice and one game moved: each reads as what it is, and the notice says both', () => {
    const days = thursdays(2);
    const s = summary([move(days[0], days[0]), { ...move(days[1], days[1]), game: OWLS } as TeamChange])!;
    assert.equal(s.title, '13U AA — practices and games changed');
    assert.equal(s.intro, 'Schedule changes');
    assert.deepEqual(s.lines, [
      'The Thu, Apr 8 practice at 6:00 p.m. moves to Thu, Apr 8 at 7:15 p.m. at Field 3.',
      'The Thu, Apr 15 home game vs Oakville Owls 15U at 6:00 p.m. moves to Thu, Apr 15 at 7:15 p.m. at Field 3.',
    ]);
  });
  it('a game never runs with the practices around it', () => {
    const days = thursdays(4);
    const list = days.map((d, i) => (i === 2 ? { ...move(d, d), game: OWLS } as TeamChange : move(d, d)));
    assert.equal(summary(list)!.lines.length, 2);
    assert.equal(changeGroups(list, clockOf).filter(g => g.facts?.game).length, 1);
  });
  it('the club takes the time away: the game is off, as a game', () => {
    const s = summary([{ ...cancel('2027-04-08'), game: OWLS } as TeamChange])!;
    assert.equal(s.title, '13U AA — home game cancelled');
    assert.equal(s.intro, 'Game changes');
    assert.deepEqual(s.lines, ['The Thu, Apr 8 home game vs Oakville Owls 15U at 6:00 p.m. is cancelled.']);
  });
  it('a game with no opponent yet is a home game, never "vs" nothing', () =>
    assert.deepEqual(summary([{ ...cancel('2027-04-08'), game: { opponent: null } } as TeamChange])!.lines,
      ['The Thu, Apr 8 home game at 6:00 p.m. is cancelled.']));
  it('practices alone read as they always did', () => {
    const s = summary([cancel('2027-04-08')])!;
    assert.equal(s.intro, 'Practice changes');
    assert.equal(s.title, '13U AA — practice cancelled');
  });
  it('the club\'s own row names a run of games as games', () => {
    const days = thursdays(2);
    const groups = changeGroups(days.map(d => ({ ...move(d, d), game: OWLS } as TeamChange)), clockOf);
    assert.equal(groups[0].head, 'Moves 2 home games');
  });
});

// Owner 2026-12-09 ("option A"): a family is never told about a date already past (as the coach's own changes never are).
describe('a family is told only of dates from today on', () => {
  const told = (list: TeamChange[], today?: string) => familySummary('13U AA', familyRuns(changeGroups(list, clockOf), today));
  it('the past dates of a run are left out, the rest read as they did', () => {
    const days = thursdays(4); // Apr 8, 15, 22, 29
    const s = told(days.map(d => cancel(d)), '2027-04-22')!;
    assert.deepEqual(s.lines, ['2 Thursday practices at 6:00 p.m. are cancelled, from Apr 22 to Apr 29.']);
  });
  it('a send of past dates only tells no family at all', () => {
    assert.equal(told([cancel('2027-04-08'), cancel('2027-04-15')], '2027-05-01'), null);
  });
  it('today itself is still told', () => {
    assert.deepEqual(told([cancel('2027-04-22')], '2027-04-22')!.lines, ['The Thu, Apr 22 practice at 6:00 p.m. is cancelled.']);
  });
  it('a moved run is cut by the date it moves from, and its landing dates go with it', () => {
    const days = thursdays(3); // Apr 8, 15, 22 → Fridays
    const to = (d: string) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    const s = told(days.map(d => move(d, to(d))), '2027-04-15')!;
    assert.deepEqual(s.lines, ['2 Thursday practices move to Fridays at 7:15 p.m., from Apr 15 to Apr 22.']);
  });
  it('a move from a past date to a future one is still told: the new date is news', () => {
    const s = told([move('2027-04-08', '2027-04-23')], '2027-04-15')!;
    assert.deepEqual(s.lines, ['The Thu, Apr 8 practice at 6:00 p.m. moves to Fri, Apr 23 at 7:15 p.m. at Field 3.']);
    assert.equal(told([move('2027-04-08', '2027-04-09')], '2027-04-15'), null, 'past to past is not');
  });
  it('with no day given nothing is cut (the hand-back notices, and every caller that did not ask)', () => {
    assert.equal(told([cancel('2020-01-02')])!.lines.length, 1);
  });
  it('the Send window’s preview and the send itself both cut at today, the club’s today', () => {
    const send = readCode('lib/club-schedule-send.ts');
    assert.equal(send.match(/familyRuns\([\w.]+, tournamentToday\(\)\)/g)?.length, 2, 'one rule, read by the preview and by the send');
  });
});
