/**
 * The one order for a club's teams (Team Structure Stage 3b, lib/team-order.ts), on the three clubs the stage is judged by:
 *   Milton     two levels × five age groups × two labels, checked
 *   Riverdale  four levels, a spanning age group, a team with no level, unlabelled teams, checked
 *   Unchecked  a club that has not checked its age groups: level, then name, nothing new
 * plus the bands' titles, the Level pill, and the one "age group or Division" decision.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVEL_ARCHIVED, LEVEL_NONE, ageOrDivision, ageOrDivisionText, bandTeams, compareTeamNames, levelChoices,
  levelsToRemember, nextLevelPick, offeredTicks, orderTeams, rememberedLevels, rowsForLevels, soleLevel,
  type PlaceAge, type PlaceLabel, type PlaceLevel, type TeamPlace,
} from '../../lib/team-order.ts';
import { TEAM_LIST_WORDS as TW } from '../../lib/team-list-words.ts';

const lvl = (id: string, order: number, name = id): PlaceLevel => ({ id, name, order });
const age = (id: string, youngestAge: number): PlaceAge => ({ id, name: id, youngestAge, born: null });
const lab = (id: string, order: number): PlaceLabel => ({ id, name: id, order });
type Row = { place: TeamPlace; archived?: boolean };
const team = (name: string, p: Partial<TeamPlace> = {}, archived = false): Row => ({
  place: { name, createdAt: null, level: null, age: null, ageNotSet: null, label: null, born: null, ...p }, archived,
});
const placeOf = (r: Row) => r.place;
const names = (rows: readonly Row[]) => rows.map(r => r.place.name);
/** A fixed shuffle, so the order never depends on the input's. */
const shuffle = <T>(xs: readonly T[]) => xs.map((x, i) => [((i * 7919) % 101), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

// ── Milton ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const AAA = lvl('AAA', 0), SELECT = lvl('Select', 1);
const MILTON_AGES = [age('U9', 8), age('U11', 10), age('U13', 12), age('U15', 14), age('U17', 16)];
const RED = lab('Red', 0), BLUE = lab('Blue', 1);
const milton: Row[] = [];
for (const level of [AAA, SELECT]) for (const a of MILTON_AGES) for (const l of [RED, BLUE]) {
  milton.push(team(`${a.name} ${level.name} ${l.name}`, { level, age: a, label: l }));
}

test('Milton: level, then age group youngest first (U9 before U17), then label in the club\'s order', () => {
  const got = names(orderTeams(shuffle(milton), placeOf, true));
  assert.deepEqual(got.slice(0, 4), ['U9 AAA Red', 'U9 AAA Blue', 'U11 AAA Red', 'U11 AAA Blue']);
  assert.equal(got[9], 'U17 AAA Blue');
  assert.equal(got[10], 'U9 Select Red');
  assert.equal(got.length, 20);
});

test('Milton banded: one band per level, one age band per age group, rows called by their label', () => {
  const bands = bandTeams(shuffle(milton), placeOf, { checked: true, clubHasLevels: true });
  assert.deepEqual(bands.map(b => [b.key, b.count, b.drawn]), [['AAA', 10, true], ['Select', 10, true]]);
  assert.deepEqual(bands[0].ages.map(a => a.age?.name), ['U9', 'U11', 'U13', 'U15', 'U17']);
  assert.deepEqual(bands[0].ages[0].rows.map(r => r.title), ['Red', 'Blue']);
});

// ── Riverdale ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// Levels share an order (Gold and Bronze both 2): two in the same place go by name.
const [ELITE, SILVER, GOLD, BRONZE] = [lvl('Elite', 0), lvl('Silver', 1), lvl('Gold', 2), lvl('Bronze', 2)];
const U10 = age('U10', 9), U12_SPAN = age('U12', 10) /* born across two years: read as the older */, U14 = age('U14', 13);
const riverdale: Row[] = [
  team('Riverdale Rebels', {}),                                                  // no level
  team('Gold U14', { level: GOLD, age: U14 }),
  team('Bronze U10', { level: BRONZE, age: U10 }),
  team('Elite Mixed', { level: ELITE, ageNotSet: 'No birth years for the 2027 season' }),
  team('Elite U12 Blue', { level: ELITE, age: U12_SPAN, label: lab('Blue', 1) }),
  team('Elite U12', { level: ELITE, age: U12_SPAN }),                            // no label: last in its age group
  team('Elite U12 Red', { level: ELITE, age: U12_SPAN, label: lab('Red', 0) }),
  team('Elite U10', { level: ELITE, age: U10 }),
  team('Silver U10', { level: SILVER, age: U10 }),
];

test('Riverdale: No level last, Age not set last in its level, no label last, tied levels by name', () => {
  assert.deepEqual(names(orderTeams(shuffle(riverdale), placeOf, true)), [
    'Elite U10', 'Elite U12 Red', 'Elite U12 Blue', 'Elite U12', 'Elite Mixed',
    'Silver U10',
    'Bronze U10', 'Gold U14',
    'Riverdale Rebels',
  ]);
});

test('Riverdale banded: No level is drawn, Age not set is its own band, an unlabelled row keeps its full name', () => {
  const bands = bandTeams(riverdale, placeOf, { checked: true, clubHasLevels: true });
  assert.deepEqual(bands.map(b => b.key), ['Elite', 'Silver', 'Bronze', 'Gold', 'none']);
  const none = bands[bands.length - 1];
  assert.equal(none.level, null);
  assert.equal(none.drawn, true);
  const elite = bands[0];
  assert.deepEqual(elite.ages.map(a => a.age?.name ?? null), ['U10', 'U12', null]);
  assert.deepEqual(elite.ages[1].rows.map(r => r.title), ['Red', 'Blue', 'Elite U12']);
  assert.deepEqual(elite.ages[2].rows.map(r => r.title), ['Elite Mixed']);
});

test('an age band says its birth years only while every team in it agrees (two seasons in one age group)', () => {
  const u13 = (born: string) => ({ ...age('U13', 12), born });
  const rows = [
    team('U13 AAA', { level: AAA, age: u13('Born 2014–2015') }),
    team('U13 AAA White', { level: AAA, age: u13('Born 2013–2014') }),
    team('U13 Select', { level: SELECT, age: u13('Born 2014–2015') }),
  ];
  const bands = bandTeams(rows, placeOf, { checked: true, clubHasLevels: true });
  assert.equal(bands[0].ages[0].age?.name, 'U13');
  assert.equal(bands[0].ages[0].age?.born, null, 'two seasons: the age group alone');
  assert.equal(bands[1].ages[0].age?.born, 'Born 2014–2015');
  assert.equal(rows[0].place.age?.born, 'Born 2014–2015', 'the team\'s own place is never changed');
});

test('a label two teams share in one age band names neither row by it', () => {
  const twins = [
    team('U11 AAA Red', { level: AAA, age: age('U11', 10), label: RED }),
    team('U11 AAA Red 2', { level: AAA, age: age('U11', 10), label: RED }),
  ];
  const rows = bandTeams(twins, placeOf, { checked: true, clubHasLevels: true })[0].ages[0].rows;
  assert.deepEqual(rows.map(r => r.title), ['U11 AAA Red', 'U11 AAA Red 2']);
});

// ── A club that has not checked ────────────────────────────────────────────────────────────────────────────────────────
test('unchecked: level then name (numbers in order); age groups and labels are ignored', () => {
  const rows = [
    team('U17 AAA', { level: AAA, age: age('U17', 16), label: BLUE }),
    team('U9 AAA', { level: AAA, age: age('U9', 8), label: RED }),
    team('U11 AAA', { level: AAA, label: RED }),
    team('Atom', {}),
    team('U9 Select', { level: SELECT }),
  ];
  assert.deepEqual(names(orderTeams(rows, placeOf, false)), ['U9 AAA', 'U11 AAA', 'U17 AAA', 'U9 Select', 'Atom']);
});

test('unchecked banded: one unnamed age band per level, every row its full name', () => {
  const rows = [team('U9 AAA Red', { level: AAA, age: age('U9', 8), label: RED })];
  const [band] = bandTeams(rows, placeOf, { checked: false, clubHasLevels: true });
  assert.equal(band.ages.length, 1);
  assert.equal(band.ages[0].age, null);
  assert.deepEqual(band.ages[0].rows.map(r => r.title), ['U9 AAA Red']);
});

test('a club with no levels: one band that draws nothing', () => {
  const bands = bandTeams([team('U13'), team('U9')], placeOf, { checked: false, clubHasLevels: false });
  assert.equal(bands.length, 1);
  assert.equal(bands[0].drawn, false);
  assert.deepEqual(bands[0].ages[0].rows.map(r => r.title), ['U9', 'U13']);
});

test('names: numbers in order, case and accents aside; a tie goes to the team added first', () => {
  assert.ok(compareTeamNames('U9', 'U17') < 0);
  assert.equal(compareTeamNames('élite', 'Elite'), 0);
  const tied = [team('Hawks', { createdAt: '2026-03-02' }), team('hawks', { createdAt: '2026-01-05' })];
  assert.deepEqual(orderTeams(tied, placeOf, true).map(r => r.place.createdAt), ['2026-01-05', '2026-03-02']);
});

// ── The Level pill ─────────────────────────────────────────────────────────────────────────────────────────────────────
const isArchived = (r: Row) => !!r.archived;

test('pill: no pill for one level with nothing archived; levels in the club\'s order, then No level, then Archived', () => {
  assert.deepEqual(levelChoices([team('A', { level: AAA })], placeOf, isArchived, [AAA, SELECT]), []);
  assert.deepEqual(levelChoices([team('A')], placeOf, isArchived, []), []);
  const rows = [team('S', { level: SELECT }), team('A', { level: AAA }), team('N'), team('Old', { level: AAA }, true)];
  assert.deepEqual(levelChoices(rows, placeOf, isArchived, [SELECT, AAA]).map(c => c.value),
    ['AAA', 'Select', LEVEL_NONE, LEVEL_ARCHIVED]);
  // A level that holds only archived teams is not offered; Archived is.
  assert.deepEqual(levelChoices([team('A', { level: AAA }), team('Old', { level: SELECT }, true)], placeOf, isArchived, [AAA, SELECT])
    .map(c => c.value), ['AAA', LEVEL_ARCHIVED]);
  // No level only when the club has levels at all.
  assert.deepEqual(levelChoices([team('A'), team('Old', {}, true)], placeOf, isArchived, []).map(c => c.value), [LEVEL_ARCHIVED]);
});

const ticks = (...v: string[]) => new Set(v);

test('pill: nothing ticked is every unarchived team; levels and No level add up; Archived shows the archived', () => {
  const rows = [team('S', { level: SELECT }), team('A', { level: AAA }), team('N'), team('Old', { level: AAA }, true)];
  const showing = (...v: string[]) => names(rowsForLevels(rows, ticks(...v), placeOf, isArchived));
  assert.deepEqual(showing(), ['S', 'A', 'N']);
  assert.deepEqual(showing('AAA'), ['A']);
  assert.deepEqual(showing('AAA', 'Select'), ['S', 'A']);
  assert.deepEqual(showing('Select', LEVEL_NONE), ['S', 'N']);
  assert.deepEqual(showing(LEVEL_ARCHIVED), ['Old']);
});

test('pill: Archived is only ever ticked alone', () => {
  const settled = (before: Set<string>, after: Set<string>) => [...nextLevelPick(before, after)];
  assert.deepEqual(settled(ticks('AAA', LEVEL_NONE), ticks('AAA', LEVEL_NONE, LEVEL_ARCHIVED)), [LEVEL_ARCHIVED]);
  assert.deepEqual(settled(ticks(LEVEL_ARCHIVED), ticks(LEVEL_ARCHIVED, 'AAA')), ['AAA']);
  assert.deepEqual(settled(ticks(LEVEL_ARCHIVED), ticks()), []);
  assert.deepEqual(settled(ticks('AAA'), ticks('AAA', 'Select')), ['AAA', 'Select']);
});

test('pill: remembered levels come back only while offered; No level and Archived are never remembered', () => {
  const choices = levelChoices([team('S', { level: SELECT }), team('A', { level: AAA }), team('N'), team('O', {}, true)],
    placeOf, isArchived, [AAA, SELECT]);
  const back = (stored: string | null) => [...rememberedLevels(stored, choices)];
  assert.deepEqual(back('Select,AAA'), ['AAA', 'Select']);
  // A single level remembered before the pill took several, and one that has since gone.
  assert.deepEqual(back('Select'), ['Select']);
  assert.deepEqual(back('Gone,AAA'), ['AAA']);
  assert.deepEqual(back(`${LEVEL_NONE},${LEVEL_ARCHIVED}`), []);
  assert.deepEqual(back(null), []);
  assert.equal(levelsToRemember(ticks('AAA', LEVEL_NONE, 'Select')), 'AAA,Select');
  assert.equal(levelsToRemember(ticks(LEVEL_NONE)), '');
  assert.equal(levelsToRemember(ticks(LEVEL_ARCHIVED)), '');
  assert.deepEqual([...offeredTicks(ticks('Gone', 'Select'), choices)], ['Select']);
});

test('pill: Add team starts in a level only when that one level is all that is ticked', () => {
  assert.equal(soleLevel(ticks('AAA')), 'AAA');
  assert.equal(soleLevel(ticks()), null);
  assert.equal(soleLevel(ticks('AAA', 'Select')), null);
  assert.equal(soleLevel(ticks(LEVEL_NONE)), null);
  assert.equal(soleLevel(ticks(LEVEL_ARCHIVED)), null);
});

test('pill: the count line names up to three ticks, then gives the numbers alone', () => {
  assert.equal(TW.narrowed(['Select'], 10, 20), 'Select, 10 of 20 teams');
  assert.equal(TW.narrowed(['Senior', 'Junior'], 8, 11), 'Senior and Junior, 8 of 11 teams');
  assert.equal(TW.narrowed(['AAA', 'AA', 'A'], 9, 20), 'AAA, AA and A, 9 of 20 teams');
  assert.equal(TW.narrowed(['AAA', 'AA', 'A', 'Select'], 18, 20), '18 of 20 teams');
});

test('a lead\'s list: given only their level\'s teams and levels, nothing else is offered', () => {
  // The server narrows first (tests/unit/team-order-guard.test.ts pins it); ordering and the pill never widen.
  const lead = [team('U9 Select', { level: SELECT }), team('U11 Select', { level: SELECT })];
  assert.deepEqual(levelChoices(lead, placeOf, isArchived, [SELECT]), []);
  const bands = bandTeams(lead, placeOf, { checked: true, clubHasLevels: true });
  assert.deepEqual(bands.map(b => b.key), ['Select']);
});

// ── "Age group or Division": one decision, each place's own words ──────────────────────────────────────────────────────
test('ageOrDivision: Division before checking; the age group, or Age not set, after; nothing when the read failed', () => {
  assert.deepEqual(ageOrDivision(false, null, 'U11 AA'), { kind: 'division', text: 'U11 AA' });
  assert.deepEqual(ageOrDivision(false, { group: 'U11' }, null), { kind: 'none' });
  assert.deepEqual(ageOrDivision(true, { group: 'U11' }, 'Atom'), { kind: 'age', name: 'U11' });
  assert.deepEqual(ageOrDivision(true, { group: null, reason: 'No season yet' }, 'Atom'), { kind: 'notSet', reason: 'No season yet' });
  assert.deepEqual(ageOrDivision(true, { group: null }, 'Atom'), { kind: 'notSet', reason: null });
  assert.deepEqual(ageOrDivision(true, null, 'Atom'), { kind: 'none' });
  assert.equal(ageOrDivisionText(ageOrDivision(false, null, 'U11 AA')), 'U11 AA');
  assert.equal(ageOrDivisionText(ageOrDivision(true, { group: 'U11' }, null)), 'U11');
  assert.equal(ageOrDivisionText(ageOrDivision(true, { group: null }, 'Atom')), null);
});

// ── Run by ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('Run by: one person with their title, two named, three or more "and N others", nobody says nothing', () => {
  assert.equal(TW.runBy([]), null);
  assert.equal(TW.runBy([{ name: 'Dana Whitfield', title: 'Select Director' }]), 'Run by Dana Whitfield, Select Director');
  assert.equal(TW.runBy([{ name: 'Dana Whitfield', title: null }]), 'Run by Dana Whitfield');
  assert.equal(TW.runBy([{ name: 'Dana', title: 'X' }, { name: 'Sam', title: null }]), 'Run by Dana and Sam');
  assert.equal(TW.runBy([{ name: 'Dana', title: null }, { name: 'Sam', title: null }, { name: 'Lee', title: null }]),
    'Run by Dana and 2 others');
});

// ── Session 2: the pieces every other list composes ─────────────────────────────────────────────────────────────────────
import { inPickOrder, pickSections, type TeamPicks } from '../../lib/team-order.ts';

test('the age-group tick (ruling g) takes exactly that age group\'s teams in that level', () => {
  const bands = bandTeams(shuffle(milton), placeOf, { checked: true, clubHasLevels: true });
  const selectU11 = bands.find(b => b.key === 'Select')!.ages.find(a => a.age?.name === 'U11')!;
  assert.deepEqual(names(selectU11.rows.map(r => r.item)), ['U11 Select Red', 'U11 Select Blue']);
  // Never the same age group in the other level.
  assert.ok(selectU11.rows.every(r => r.item.place.level?.id === 'Select'));
});

test('pickSections: runs under their heading as the server sent them; none for a club with no levels', () => {
  const picks: TeamPicks = { headed: true, teams: [
    { id: '1', name: 'U9 AAA', levelId: 'a', level: 'AAA' }, { id: '2', name: 'U11 AAA', levelId: 'a', level: 'AAA' },
    { id: '3', name: 'U9 Select', levelId: 's', level: 'Select' }, { id: '4', name: 'Rookies', levelId: null, level: null },
  ] };
  assert.deepEqual(pickSections(picks, 'No level').map(x => [x.heading, x.teams.length]), [['AAA', 2], ['Select', 1], ['No level', 1]]);
  assert.deepEqual(pickSections({ ...picks, headed: false }, 'No level').map(x => x.heading), [null]);
});

test('inPickOrder: a filter built on a screen follows the server\'s order; a team it didn\'t name keeps its place after', () => {
  const picks: TeamPicks = { headed: false, teams: [{ id: 'b', name: 'U9', levelId: null, level: null }, { id: 'a', name: 'U17', levelId: null, level: null }] };
  assert.deepEqual(inPickOrder([{ id: 'a' }, { id: 'x' }, { id: 'b' }], r => r.id, picks).map(r => r.id), ['b', 'a', 'x']);
  assert.deepEqual(inPickOrder([{ id: 'a' }, { id: 'b' }], r => r.id, null).map(r => r.id), ['a', 'b']);
});

test('the mid-season edges: nothing is stored, so a moved team, a deleted label and a reorder read on the next load', () => {
  // A label deleted: its teams list last in their age group, by name.
  const before = [team('U11 AAA White', { level: AAA, age: MILTON_AGES[1], label: BLUE }), team('U11 AAA Purple', { level: AAA, age: MILTON_AGES[1], label: RED })];
  const after = before.map(r => team(r.place.name, { ...r.place, label: r.place.name.endsWith('Purple') ? null : r.place.label }));
  assert.deepEqual(names(orderTeams(after, placeOf, true)), ['U11 AAA White', 'U11 AAA Purple']);
  // Levels reordered: the bands follow at once.
  const flipped = milton.map(r => team(r.place.name, { ...r.place, level: r.place.level?.id === 'AAA' ? lvl('AAA', 5) : r.place.level }));
  assert.deepEqual(bandTeams(flipped, placeOf, { checked: true, clubHasLevels: true }).map(b => b.key), ['Select', 'AAA']);
});
