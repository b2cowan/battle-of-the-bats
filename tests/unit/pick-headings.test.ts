/**
 * Headings that tick (lib/pick-headings.ts — Team Structure Stage 3b item 4, the team picker standard): a heading's tick
 * takes its level (a dash for some), a list that stores the level keeps storing it, and the closed box names a whole level.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstUncovered, headTick, headedRuns, headedSummary, isCovered, subRuns, tickHeading, tickOf, type HeadedChoice } from '../../lib/pick-headings.ts';

const teams: HeadedChoice[] = [
  { id: 'r9', label: 'U9 Rep', group: 'Rep' },
  { id: 'r11', label: 'U11 Rep', group: 'Rep' },
  { id: 's11', label: 'U11 Select', group: 'Select' },
  { id: 's13', label: 'U13 Select', group: 'Select' },
  { id: 'n', label: 'Sluggers', group: 'No level' },
];
const runs = headedRuns(teams);
const [rep] = runs;

test('runs follow the order given, one per heading', () => {
  assert.deepEqual(runs.map(r => [r.heading, r.choices.map(c => c.id)]), [['Rep', ['r9', 'r11']], ['Select', ['s11', 's13']], ['No level', ['n']]]);
  assert.deepEqual(headedRuns([{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]).map(r => r.heading), [null]);
});

test('a heading reads on, some (the dash) or off', () => {
  assert.equal(headTick(rep, new Set()), 'off');
  assert.equal(headTick(rep, new Set(['r9'])), 'some');
  assert.equal(headTick(rep, new Set(['r9', 'r11'])), 'on');
});

test('a tick on the heading takes the level; again, and it lets it go', () => {
  assert.deepEqual([...tickHeading(rep, new Set(['r9', 's11']))].sort(), ['r11', 'r9', 's11']);
  assert.deepEqual([...tickHeading(rep, new Set(['r9', 'r11', 's11']))], ['s11']);
});

test('a list that stores the level keeps storing the level, and its teams read as covered', () => {
  const who: HeadedChoice[] = [
    { id: 't:r9', label: 'U9 Rep', group: 'Rep', headId: 'g:rep' },
    { id: 't:r11', label: 'U11 Rep', group: 'Rep', headId: 'g:rep' },
  ];
  const [run] = headedRuns(who);
  const ticked = tickHeading(run, new Set(['t:r9']));
  assert.deepEqual([...ticked], ['g:rep'], 'the level replaces its teams ticked one by one');
  assert.equal(headTick(run, ticked), 'on');
  assert.equal(isCovered(run, ticked), true);
  assert.equal(headTick(run, new Set(['t:r9', 't:r11'])), 'some', 'every team by hand is not the level');
  assert.deepEqual([...tickHeading(run, ticked)], []);
  assert.equal(headedSummary(who, ticked, 'Choose'), 'Rep');
});

test('the closed box names a whole level, then the rest, up to three names', () => {
  assert.equal(headedSummary(teams, new Set(), 'All teams'), 'All teams');
  assert.equal(headedSummary(teams, new Set(['s11', 's13']), 'All teams'), 'Select');
  assert.equal(headedSummary(teams, new Set(['r9', 's11', 's13']), 'All teams'), 'U9 Rep, Select');
  assert.equal(headedSummary(teams, new Set(['r9', 'r11', 's11', 's13', 'n']), 'All teams'), 'Rep, Select, No level');
  assert.equal(headedSummary(teams, new Set(['r9', 's11', 'n', 'r11x']), 'All teams'), '4 selected');
  assert.equal(headedSummary(teams, new Set(['r9', 's11', 'r11x']), 'All teams'), '3 selected', 'a choice no longer offered');
});

test('a tick list with no headings is unchanged', () => {
  const plain = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];
  assert.equal(headedSummary(plain, new Set(['a', 'b']), 'All'), 'A, B');
});

test('a long list reads a nested heading by the ids under it (a level, an age group inside it)', () => {
  assert.equal(tickOf(['a', 'b'], new Set()), 'off');
  assert.equal(tickOf(['a', 'b'], new Set(['a', 'x'])), 'some');
  assert.equal(tickOf(['a', 'b'], new Set(['b', 'a'])), 'on');
  assert.equal(tickOf([], new Set(['a'])), 'off');
});

test('Enter in the search never ticks a team its level already covers (/review 2026-12-07)', () => {
  const rules: HeadedChoice[] = [
    { id: 't:a', label: 'U9 Rep A', group: 'U9 Rep', headId: 'g:9' },
    { id: 't:b', label: 'U9 Rep B', group: 'U9 Rep', headId: 'g:9' },
    { id: 't:c', label: 'U11 Rep', group: 'U11 Rep', headId: 'g:11' },
  ];
  assert.equal(firstUncovered(rules, rules, new Set(['g:9']))?.id, 't:c');
  assert.equal(firstUncovered(rules.slice(0, 2), rules, new Set(['g:9'])), undefined);
  assert.equal(firstUncovered(rules, rules, new Set())?.id, 't:a');
});

test('two levels that share a name stay two headings', () => {
  const same: HeadedChoice[] = [
    { id: 'a', label: 'A', group: 'Rep', headId: 'g:1' },
    { id: 'b', label: 'B', group: 'Rep', headId: 'g:2' },
  ];
  assert.equal(headedRuns(same).length, 2);
});

test('a second heading takes the consecutive choices that share its key', () => {
  const u11 = { key: 'a-u11', label: 'U11' };
  const u13 = { key: 'a-u13', label: 'U13' };
  const parts = subRuns([
    { id: '1', label: 'One', sub: u11 }, { id: '2', label: 'Two', sub: u11 },
    { id: '3', label: 'Three', sub: u13 }, { id: '4', label: 'Four' },
  ]);
  assert.deepEqual(parts.map(p => [p.sub?.label ?? null, p.choices.map(c => c.id)]), [['U11', ['1', '2']], ['U13', ['3']], [null, ['4']]]);
});
