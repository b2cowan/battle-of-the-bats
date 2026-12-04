import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { JAN_1 } from '../../lib/born-years.ts';
import {
  agesOf, teamAgeGroup, readSeasonOf, proposeAgeGroups, startList, bornOfAges, clubSeasonYear, labelClash,
  checkAgeGroupInput, ageGroupHolding, suggestLabel, type AgeGroup,
} from '../../lib/team-age-group.ts';

/**
 * Team Structure Stage 1 (plan §7 rulings b, s, v; build prompt "Settled in code" items 1–2): a team's age group is READ
 * from its season's birth years against the club's age list, never stored, never read from its name (AD-3).
 */
const SEP_1 = { m: 9, d: 1 };
const g = (name: string, y: number, o: number): AgeGroup => ({ id: name, name, youngestAge: y, oldestAge: o });
const TWO_YEAR: AgeGroup[] = [g('U11', 10, 11), g('U13', 12, 13), g('U15', 14, 15), g('U17', 16, 17), g('U19', 18, 19)];

describe('agesOf: the age rule', () => {
  it('January 1, 2027, born 2016 → 11 (Milton’s U11 Purple)', () => {
    assert.deepEqual(agesOf({ from: 2016, to: 2016 }, 2027, JAN_1), { youngest: 11, oldest: 11 });
  });
  it('September 1, 2027, born Sep 1, 2015 – Aug 31, 2016 → 11', () => {
    assert.deepEqual(agesOf({ from: 2015, to: 2016 }, 2027, SEP_1), { youngest: 11, oldest: 11 });
  });
  it('a span: January 1, born 2014–2015 for 2027 → 12 and 13', () => {
    assert.deepEqual(agesOf({ from: 2014, to: 2015 }, 2027, JAN_1), { youngest: 12, oldest: 13 });
  });
  it('a one-sided pair reads the side given', () => {
    assert.deepEqual(agesOf({ from: 2014, to: null }, 2027, JAN_1), { youngest: 13, oldest: 13 });
    assert.deepEqual(agesOf({ from: null, to: 2015 }, 2027, JAN_1), { youngest: 12, oldest: 12 });
    assert.deepEqual(agesOf({ from: 2014, to: null }, 2027, SEP_1), { youngest: 12, oldest: 12 });
  });
  it('no years → null; an unshowable pair (the same year twice off January 1) → null', () => {
    assert.equal(agesOf({ from: null, to: null }, 2027, JAN_1), null);
    assert.equal(agesOf({ from: 2016, to: 2016 }, 2027, SEP_1), null);
  });
});

describe('teamAgeGroup: the entry holding the OLDEST age (ruling s)', () => {
  it('a one-year team lands in the two-year group holding its age', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: 2016, to: 2016 }, 2027, JAN_1);
    assert.equal(r.group?.name, 'U11');
  });
  it('birth years spanning two age groups read as the OLDER one', () => {
    // born 2013–2014 for 2027 → ages 13 and 14: U13 holds 13, U15 holds 14 → U15
    const r = teamAgeGroup(TWO_YEAR, { from: 2013, to: 2014 }, 2027, JAN_1);
    assert.equal(r.group?.name, 'U15');
  });
  it('no birth years → Age not set, saying which season', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: null, to: null }, 2027, JAN_1);
    assert.equal(r.group, null);
    assert.equal(r.group === null && r.reason, 'No birth years for the 2027 season');
  });
  it('no season at all → Age not set', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: 2016, to: 2016 }, null, JAN_1);
    assert.equal(r.group === null && r.reason, 'No season yet');
  });
  it('older than the list → named by the oldest age group', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: 2006, to: 2006 }, 2027, JAN_1);
    assert.equal(r.group === null && r.reason, 'Born 2006, older than U19');
  });
  it('younger than the list → named by the youngest age group', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: 2020, to: 2020 }, 2027, JAN_1);
    assert.equal(r.group === null && r.reason, 'Born 2020, younger than U11');
  });
  it('in a gap between age groups, and an empty list', () => {
    const gap = teamAgeGroup([g('U11', 10, 11), g('U15', 14, 15)], { from: 2014, to: 2014 }, 2027, JAN_1);
    assert.equal(gap.group === null && gap.reason, 'Born 2014, no age group holds age 13');
    const empty = teamAgeGroup([], { from: 2014, to: 2014 }, 2027, JAN_1);
    assert.equal(empty.group === null && empty.reason, 'Born 2014, no age group holds age 13');
  });
  it('an unshowable pair says so', () => {
    const r = teamAgeGroup(TWO_YEAR, { from: 2016, to: 2016 }, 2027, SEP_1);
    assert.equal(r.group, null);
    assert.match(r.group === null ? r.reason : '', /can’t be read/);
  });
  it('never reads the team’s name (the function takes none)', () => {
    assert.equal(teamAgeGroup.length, 4);
  });
});

describe('readSeasonOf: the board’s rule', () => {
  const s = (id: string, status: string, year: number, createdAt: string) => ({ id, status, year, createdAt });
  it('the live season', () => {
    const r = readSeasonOf([s('a', 'completed', 2026, '2026-01-01'), s('b', 'active', 2027, '2026-09-01')]);
    assert.equal(r?.season.id, 'b');
    assert.equal(r?.live, true);
  });
  it('two live → the newest CREATED, not the highest year', () => {
    const r = readSeasonOf([s('a', 'active', 2028, '2026-01-01'), s('b', 'draft', 2027, '2026-09-01')]);
    assert.equal(r?.season.id, 'b');
  });
  it('none live → the latest closed, marked not live', () => {
    const r = readSeasonOf([s('a', 'completed', 2025, '2025-01-01'), s('b', 'archived', 2026, '2026-01-01')]);
    assert.equal(r?.season.id, 'b');
    assert.equal(r?.live, false);
  });
  it('no seasons → null', () => assert.equal(readSeasonOf([]), null));
});

describe('proposeAgeGroups (ruling v)', () => {
  const milton = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19].flatMap(a => [{ youngest: a, oldest: a }, { youngest: a, oldest: a }]);
  it('Milton’s one-year teams → two-year groups U11…U19, named by the older age', () => {
    assert.deepEqual(proposeAgeGroups(milton, 'two').map(x => `${x.name}:${x.youngestAge}-${x.oldestAge}`),
      ['U11:10-11', 'U13:12-13', 'U15:14-15', 'U17:16-17', 'U19:18-19']);
  });
  it('the one-year switch regroups the same ages one per group', () => {
    assert.deepEqual(proposeAgeGroups(milton, 'one').map(x => x.name),
      ['U10', 'U11', 'U12', 'U13', 'U14', 'U15', 'U16', 'U17', 'U18', 'U19']);
  });
  it('a team whose own pair spans two years proposes that span', () => {
    const p = proposeAgeGroups([{ youngest: 12, oldest: 13 }, { youngest: 10, oldest: 10 }, { youngest: 14, oldest: 14 }], 'two');
    assert.deepEqual(p.map(x => `${x.name}:${x.youngestAge}-${x.oldestAge}`), ['U11:10-11', 'U13:12-13', 'U15:14-15']);
  });
  it('picks the pairing that puts the most teams inside a two-year group', () => {
    // a spanning team holds 11–12, so odd pairs would split 10 and 13 into one-year groups; even pairs (9–10, 13–14) keep both
    const p = proposeAgeGroups([{ youngest: 11, oldest: 12 }, { youngest: 10, oldest: 10 }, { youngest: 13, oldest: 13 }], 'two');
    assert.deepEqual(p.map(x => `${x.name}:${x.youngestAge}-${x.oldestAge}`), ['U10:9-10', 'U12:11-12', 'U14:13-14']);
  });
  it('ages no team uses are left out; no teams → an empty proposal', () => {
    assert.deepEqual(proposeAgeGroups([{ youngest: 15, oldest: 15 }], 'two').map(x => x.name), ['U15']);
    assert.deepEqual(proposeAgeGroups([], 'two'), []);
  });
  it('the no-birth-years starts', () => {
    assert.deepEqual(startList('two').map(x => x.name), ['U9', 'U11', 'U13', 'U15', 'U17', 'U19']);
    assert.equal(startList('one')[0].name, 'U8');
    assert.equal(startList('one').length, 12);
    assert.deepEqual(startList('empty'), []);
  });
});

describe('bornOfAges and clubSeasonYear', () => {
  it('U11 (10 and 11) for the 2027 season: born 2016–2017 on January 1', () => {
    assert.deepEqual(bornOfAges({ youngestAge: 10, oldestAge: 11 }, 2027, JAN_1), { from: 2016, to: 2017 });
  });
  it('off January 1 the from-year moves back one', () => {
    assert.deepEqual(bornOfAges({ youngestAge: 11, oldestAge: 11 }, 2027, SEP_1), { from: 2015, to: 2016 });
  });
  it('the year most live seasons carry, else this year', () => {
    assert.equal(clubSeasonYear([2027, 2027, 2026], 2026), 2027);
    assert.equal(clubSeasonYear([], 2026), 2026);
    assert.equal(clubSeasonYear([2026, 2027], 2026), 2027);
  });
});

describe('labelClash', () => {
  const t = (id: string, name: string, groupId: string | null, labelId: string | null, ageGroupId: string | null) =>
    ({ id, name, groupId, labelId, ageGroupId });
  const others = [t('1', 'U13 Rep Purple', 'rep', 'purple', 'U13'), t('2', 'U13 Select Purple', 'sel', 'purple', 'U13')];
  it('the same level, age group and label is a clash, named', () => {
    assert.equal(labelClash(t('new', 'x', 'rep', 'purple', 'U13'), others)?.name, 'U13 Rep Purple');
  });
  it('another level, another age group, no label, or no age group is not', () => {
    assert.equal(labelClash(t('new', 'x', 'rep', 'purple', 'U15'), others), null);
    assert.equal(labelClash(t('new', 'x', 'rep', null, 'U13'), others), null);
    assert.equal(labelClash(t('new', 'x', 'rep', 'purple', null), others), null);
    assert.equal(labelClash(t('1', 'U13 Rep Purple', 'rep', 'purple', 'U13'), others), null, 'a team never clashes with itself');
  });
});

describe('suggestLabel (Start next season)', () => {
  const labels = [{ id: 'purple' }, { id: 'white' }];
  it('the older birth year of the age group takes the first label, the younger the second', () => {
    assert.equal(suggestLabel({ oldestAge: 13 }, { youngest: 13, oldest: 13 }, labels, 'white'), 'purple');
    assert.equal(suggestLabel({ oldestAge: 13 }, { youngest: 12, oldest: 12 }, labels, 'purple'), 'white');
  });
  it('a place past the club’s labels keeps the current label', () => {
    assert.equal(suggestLabel({ oldestAge: 13 }, { youngest: 11, oldest: 11 }, labels, 'white'), 'white');
    assert.equal(suggestLabel({ oldestAge: 13 }, { youngest: 13, oldest: 13 }, [], null), null);
  });
  it('a team with no label is never handed one', () => {
    assert.equal(suggestLabel({ oldestAge: 13 }, { youngest: 13, oldest: 13 }, labels, null), null);
  });
});

describe('checkAgeGroupInput and ageGroupHolding', () => {
  it('refuses an overlap by name, a duplicate name, and bad ages', () => {
    assert.deepEqual(checkAgeGroupInput({ name: 'U12', youngestAge: 11, oldestAge: 12 }, TWO_YEAR),
      { ok: false, error: 'U11 already holds age 11.' });
    assert.equal(checkAgeGroupInput({ name: 'u11', youngestAge: 20, oldestAge: 21 }, TWO_YEAR).ok, false);
    assert.equal(checkAgeGroupInput({ name: 'U9', youngestAge: 9, oldestAge: 8 }, TWO_YEAR).ok, false);
    assert.equal(checkAgeGroupInput({ name: '', youngestAge: 8, oldestAge: 9 }, TWO_YEAR).ok, false);
  });
  it('a row may keep its own ages when renamed', () => {
    assert.equal(checkAgeGroupInput({ name: 'Mosquito', youngestAge: 10, oldestAge: 11 }, TWO_YEAR, 'U11').ok, true);
  });
  it('ageGroupHolding finds the entry for an age', () => {
    assert.equal(ageGroupHolding(TWO_YEAR, 12)?.name, 'U13');
    assert.equal(ageGroupHolding(TWO_YEAR, 20), null);
  });
});
