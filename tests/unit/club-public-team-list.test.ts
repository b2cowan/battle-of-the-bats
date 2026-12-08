/**
 * Team Structure Stage 4 — a club's teams as its public pages list them (lib/club-public-team-list.ts; plan §7b, drawing
 * 2HG1xkvStaEkXU4TTr56vr tabs 2, 4, 5). The shape per state, the five edge rows, Born in marking with its count, and S4-6.
 *
 * "Nothing changes before a club checks" is PROVED here, not claimed: the unchecked list is compared with the code it
 * replaced (`oldTeamsPage`, copied from app/[orgSlug]/teams/page.tsx and lib/club-site-home.ts before Stage 4).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  publicTeamList, fitsBornYear, levelAnchor, OTHER_TEAMS_BAND, ageColumn,
  homeTeamLines, bornRangeMeta, publicLevelChoices, pickedLevels, listPickHref, pickQuery, levelPlaces, PUBLIC_LEVEL_WORDS,
} from '../../lib/club-public-team-list.ts';
import { bornFactsOf, keepsBornYear, type BornFacts } from '../../lib/club-born-public.ts';
import type { PlaceAge, PlaceLevel, TeamPlace } from '../../lib/team-order.ts';

type T = { id: string; name: string; groupId: string | null; born: BornFacts; live: boolean };

const REP: PlaceLevel = { id: 'rep', name: 'Rep', order: 1 };
const SELECT: PlaceLevel = { id: 'sel', name: 'Select', order: 2 };
const LEVELS = [REP, SELECT];
const U11: PlaceAge = { id: 'u11', name: 'U11', youngestAge: 10, born: 'Born 2016–2017' };
const U13: PlaceAge = { id: 'u13', name: 'U13', youngestAge: 12, born: 'Born 2014–2015' };
const PURPLE = { id: 'purple', name: 'Purple', order: 1 };
const WHITE = { id: 'white', name: 'White', order: 2 };

const facts = (from: number | null, to: number | null = from) => bornFactsOf({ from, to }, undefined, 'softball');

type Spec = { name: string; level?: PlaceLevel | null; age?: PlaceAge | null; label?: typeof PURPLE | null; years?: [number | null, number | null]; live?: boolean };
function club(specs: Spec[]) {
  const teams: T[] = [];
  const places = new Map<string, TeamPlace>();
  specs.forEach((s, i) => {
    const id = `t${i}`;
    const [from, to] = s.years ?? [null, null];
    teams.push({ id, name: s.name, groupId: s.level?.id ?? null, born: facts(from, to), live: s.live ?? true });
    places.set(id, { name: s.name, createdAt: null, level: s.level ?? null, age: s.age ?? null, ageNotSet: null, label: s.label ?? null, born: null });
  });
  return { teams, placeOf: (t: T) => places.get(t.id)! };
}
const titles = (l: ReturnType<typeof publicTeamList<T>>) => l.levels.map(b => [b.heading, b.ages.map(a => [a.name, a.rows.map(r => r.title)])]);

// ── The code this replaced, kept to prove the unchecked list did not move ────────────────────────────────────────────
function oldTeamsPage(teams: readonly T[], pick: number | null) {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, 'en-CA', { numeric: true });
  const groups = LEVELS.map(l => ({ id: l.id, name: l.name, displayOrder: l.order }));
  const known = new Set(groups.map(g => g.id));
  const bands: { name: string | null; teams: T[] }[] = groups
    .map(g => ({ name: g.name, teams: teams.filter(t => t.groupId === g.id).sort(byName) }))
    .filter(b => b.teams.length > 0);
  const loose = teams.filter(t => !t.groupId || !known.has(t.groupId)).sort(byName);
  if (loose.length > 0) bands.push({ name: bands.length > 0 ? 'Other teams' : null, teams: loose });
  const shown = pick == null ? bands : bands.map(b => ({ ...b, teams: b.teams.filter(t => keepsBornYear(t.born, pick)) })).filter(b => b.teams.length > 0);
  return { bands: shown.map(b => [b.name, b.teams.map(t => t.name)]), places: shown.reduce((n, b) => n + b.teams.length, 0) };
}
const flat = (l: ReturnType<typeof publicTeamList<T>>) => ({
  bands: l.levels.map(b => [b.heading, b.ages.flatMap(a => a.rows.map(r => r.title))]),
  places: l.places,
});

// Lakeshore, unchecked: levels, no level, an undated team, numbers in names.
const LAKESHORE = club([
  { name: '15U AA', level: SELECT, years: [2012, 2013] },
  { name: '9U Rep', level: REP, years: [2018, 2018] },
  { name: '11U Rep', level: REP, years: [2016, 2016] },
  { name: '14U AA', level: SELECT, years: [2013, 2013] },
  { name: '10U Development', level: SELECT },
  { name: 'Alumni', level: null, years: [2000, 2001] },
]);

test('unchecked: the list, its order and its filter are exactly what the old page drew', () => {
  for (const pick of [null, 2013, 2016, 2018, 2001]) {
    const now = publicTeamList(LAKESHORE.teams, LAKESHORE.placeOf, { shaped: false, pick });
    assert.deepEqual(flat(now), oldTeamsPage(LAKESHORE.teams, pick), `pick ${pick}`);
    assert.equal(now.undated.length, 0, 'no S4-6 list before checking');
    assert.ok(now.levels.every(l => l.ages.every(a => a.name == null && a.born == null)), 'no age group is said');
    assert.ok(now.levels.every(l => l.ages.every(a => a.rows.every(r => !r.marked))), 'nothing is marked');
  }
  // Numbers in order, not text order; the undated team stays under a pick, as before.
  const picked = publicTeamList(LAKESHORE.teams, LAKESHORE.placeOf, { shaped: false, pick: 2013 });
  assert.deepEqual(flat(picked).bands, [['Select', ['10U Development', '14U AA', '15U AA']]]);
  assert.equal(picked.places, 3, 'today the undated team counts as a place, unchanged before checking');
});

test('unchecked: a club with no levels is one list with no band; teams in no level beside levels are "Other teams"', () => {
  const one = club([{ name: 'B team' }, { name: 'A team' }]);
  assert.deepEqual(titles(publicTeamList(one.teams, one.placeOf, { shaped: false, pick: null })), [[null, [[null, ['A team', 'B team']]]]]);
  const other = publicTeamList(LAKESHORE.teams, LAKESHORE.placeOf, { shaped: false, pick: null });
  assert.equal(other.levels.at(-1)!.heading, OTHER_TEAMS_BAND);
});

// Milton, checked: two levels, labels Purple and White, U11 and U13.
const MILTON = club([
  { name: 'Milton Bats U13 Select White', level: SELECT, age: U13, label: WHITE, years: [2015, 2015] },
  { name: 'Milton Bats U13 Rep White', level: REP, age: U13, label: WHITE, years: [2015, 2015] },
  { name: 'Milton Bats U11 Rep White', level: REP, age: U11, label: WHITE, years: [2017, 2017] },
  { name: 'Milton Bats U11 Rep Purple', level: REP, age: U11, label: PURPLE, years: [2016, 2016] },
  { name: 'Milton Bats U13 Rep Purple', level: REP, age: U13, label: PURPLE, years: [2014, 2014] },
  { name: 'Milton Bats U13 Select Purple', level: SELECT, age: U13, label: PURPLE, years: [2014, 2014] },
]);

test('checked: level band, the age group said once with its years, each team by its label (ruling c)', () => {
  const l = publicTeamList(MILTON.teams, MILTON.placeOf, { shaped: true, pick: null });
  assert.deepEqual(titles(l), [
    ['Rep', [['U11', ['Purple', 'White']], ['U13', ['Purple', 'White']]]],
    ['Select', [['U13', ['Purple', 'White']]]],
  ]);
  assert.equal(l.levels[0].ages[0].born, 'Born 2016–2017');
  assert.equal(l.levels[0].anchor, levelAnchor('rep'), 'the anchor is the level id, never its name');
  assert.equal(l.levels[0].value, 'rep');
  assert.equal(l.places, 6);
});

test('checked, Born in 2014: each level keeps its U13 with both teams and marks Purple; the count counts the marks (ruling p)', () => {
  const l = publicTeamList(MILTON.teams, MILTON.placeOf, { shaped: true, pick: 2014 });
  assert.deepEqual(titles(l), [['Rep', [['U13', ['Purple', 'White']]]], ['Select', [['U13', ['Purple', 'White']]]]]);
  assert.deepEqual(l.levels.flatMap(b => b.ages.flatMap(a => a.rows.map(r => r.marked))), [true, false, true, false]);
  assert.equal(l.places, 2);
  assert.equal(l.undated.length, 0);
});

test('the five edge rows (tab 5): no label, spanning years, no live season, no birth years, no level', () => {
  const U15: PlaceAge = { id: 'u15', name: 'U15', youngestAge: 14, born: 'Born 2012–2013' };
  const edge = club([
    { name: 'Milton Bats Select Development', level: SELECT, years: [null, null] },                     // 4: no birth years
    { name: 'Milton Bats U15 Select White', level: SELECT, age: { ...U15, born: 'Born 2011–2012' }, label: WHITE, live: false }, // 3
    { name: 'Milton Bats U15 Select Purple', level: SELECT, age: U15, label: PURPLE, years: [2013, 2014] }, // 2: spans, read U15
    { name: 'Milton Bats U13 Select', level: SELECT, age: U13, years: [2015, 2015] },                      // 1: no label
    { name: 'Milton Bats U13 Select Purple', level: SELECT, age: U13, label: PURPLE, years: [2014, 2014] },
    { name: 'Milton Bats Alumni', level: null },                                                           // 5: no level
  ]);
  const l = publicTeamList(edge.teams, edge.placeOf, { shaped: true, pick: null });
  assert.deepEqual(titles(l), [
    ['Select', [
      ['U13', ['Purple', 'Milton Bats U13 Select']],
      ['U15', ['Purple', 'White']],
      [null, ['Milton Bats Select Development']],
    ]],
    [OTHER_TEAMS_BAND, [[null, ['Milton Bats Alumni']]]],
  ]);
  // 3: the age group's years come from the team playing this season, not the one between seasons.
  assert.equal(l.levels[0].ages[1].born, 'Born 2012–2013');
  // 4 and 5: an empty age cell, never "Age not set".
  assert.equal(l.levels[0].ages[2].name, null);
  assert.equal(l.levels[1].ages[0].name, null);
});

test('S4-6: under a pick, teams with no birth years leave the matches for their own list, under their level, uncounted', () => {
  const lake = club([
    { name: '15U AAA', level: REP, age: { ...U13, id: 'u15', name: 'U15' }, years: [2012, 2013] },
    { name: '14U AA', level: SELECT, age: { ...U13, id: 'u15', name: 'U15' }, years: [2013, 2013] },
    { name: '10U Development', level: SELECT },
    { name: '9U Rep', level: REP, age: { ...U11, id: 'u9', name: 'U9', youngestAge: 8 }, years: [2018, 2018] },
  ]);
  const l = publicTeamList(lake.teams, lake.placeOf, { shaped: true, pick: 2013 });
  assert.deepEqual(titles(l), [['Rep', [['U15', ['15U AAA']]]], ['Select', [['U15', ['14U AA']]]]]);
  assert.deepEqual(l.undated.map(b => [b.heading, b.ages.flatMap(a => a.rows.map(r => r.title))]), [['Select', ['10U Development']]]);
  assert.equal(l.undated[0].anchor, null, 'the level band above holds the anchor');
  assert.equal(l.places, 2, 'the undated team is not one of the places');
});

test('the computer table draws its Age group column only while some listed team has an age group', () => {
  const lake = club([
    { name: '15U AAA', level: REP, age: { ...U13, id: 'u15', name: 'U15' }, years: [2012, 2013] },
    { name: '10U Development', level: SELECT },
  ]);
  const l = publicTeamList(lake.teams, lake.placeOf, { shaped: true, pick: 2013 });
  assert.equal(ageColumn(true, l.levels), true);
  assert.equal(ageColumn(true, l.undated), false, 'the undated teams carry no age group: no empty column');
  assert.equal(ageColumn(false, l.levels), false, 'before checking: no column');
  const bare = club([{ name: 'UAT Free Team', level: REP }, { name: 'UAT Test Team', level: null }]);
  assert.equal(ageColumn(true, publicTeamList(bare.teams, bare.placeOf, { shaped: true, pick: null }).levels), false,
    'checked, but no team has birth years (UAT Rep Club): no empty column');
});

test('S4-6: a labelled team away from its age group reads its full name', () => {
  const c = club([
    { name: 'Milton Bats U11 Rep Purple', level: REP, age: U11, label: PURPLE, live: false },
    { name: 'Milton Bats U13 Rep Purple', level: REP, age: U13, label: PURPLE, years: [2014, 2014] },
  ]);
  const l = publicTeamList(c.teams, c.placeOf, { shaped: true, pick: 2014 });
  assert.deepEqual(l.undated[0].ages[0].rows.map(r => r.title), ['Milton Bats U11 Rep Purple']);
});

test('a club with no levels: no band, the age groups straight away, each with an anchor for the home', () => {
  const north = club([
    { name: 'Northside U11 Blue', age: U11, label: WHITE, years: [2017, 2017] },
    { name: 'Northside U11 Red', age: U11, label: PURPLE, years: [2016, 2016] },
  ]);
  const l = publicTeamList(north.teams, north.placeOf, { shaped: true, pick: 2016 });
  assert.equal(l.levels.length, 1);
  assert.equal(l.levels[0].heading, null);
  assert.equal(l.levels[0].anchor, null);
  assert.equal(l.levels[0].ages[0].anchor, 'age-u11');
  assert.deepEqual(l.levels[0].ages[0].rows.map(r => [r.title, r.marked]), [['Purple', true], ['White', false]]);
});

test('fitsBornYear: a team with no years never fits a year', () => {
  assert.equal(fitsBornYear(facts(null), 2014), false);
  assert.equal(fitsBornYear(facts(2014), 2014), true);
  assert.equal(fitsBornYear(facts(2013, 2014), 2014), true);
  assert.equal(fitsBornYear(facts(2015), 2014), false);
});

// ── Session 2: the home's Teams section (S4-1) ───────────────────────────────────────────────────────────────────────

type H = T & { tryoutsOpen: boolean };
function homeClub(specs: (Spec & { open?: boolean })[]) {
  const c = club(specs);
  const teams: H[] = c.teams.map((t, i) => ({ ...t, tryoutsOpen: !!specs[i].open }));
  return { teams, placeOf: (t: H) => c.placeOf(t) };
}

test('home: one line per level, its teams and their birth years, opening the Teams page at its band', () => {
  const m = homeClub([
    { name: 'Rep U11 Purple', level: REP, age: U11, label: PURPLE, years: [2016, 2016], open: true },
    { name: 'Rep U11 White', level: REP, age: U11, label: WHITE, years: [2017, 2017], open: true },
    { name: 'Rep U13 Purple', level: REP, age: U13, label: PURPLE, years: [2014, 2014] },
    { name: 'Select U13 Purple', level: SELECT, age: U13, label: PURPLE, years: [2014, 2014] },
    { name: 'Select U13 White', level: SELECT, age: U13, label: WHITE, years: [2015, 2015] },
  ]);
  const lines = homeTeamLines(publicTeamList(m.teams, m.placeOf, { shaped: true, pick: null }))!;
  assert.deepEqual(lines.map(l => [l.name, l.sub, l.chip, l.anchor]), [
    ['Rep', '3 teams · born 2014–2017', 'U11 tryouts open', 'level-rep'],
    ['Select', '2 teams · born 2014–2015', null, 'level-sel'],
  ]);
});

test('home: the chip says "Tryouts open" when several age groups are open, or before checking', () => {
  const m = homeClub([
    { name: 'Rep U11', level: REP, age: U11, years: [2016, 2017], open: true },
    { name: 'Rep U13', level: REP, age: U13, years: [2014, 2015], open: true },
    { name: 'Select U13', level: SELECT, age: U13, years: [2014, 2015] },
  ]);
  assert.equal(homeTeamLines(publicTeamList(m.teams, m.placeOf, { shaped: true, pick: null }))![0].chip, 'Tryouts open');
  const lake = homeTeamLines(publicTeamList(m.teams, m.placeOf, { shaped: false, pick: null }))!;
  assert.deepEqual(lake.map(l => [l.name, l.chip]), [['Rep', 'Tryouts open'], ['Select', null]], 'levels read without age groups');
});

test('home: a club with no levels has a line per age group; with neither, null (the tiles stay)', () => {
  const north = homeClub([
    { name: 'U11 Red', age: U11, years: [2016, 2016], open: true },
    { name: 'U11 Blue', age: U11, years: [2017, 2017], open: true },
    { name: 'U13', age: U13, years: [2014, 2015] },
  ]);
  const lines = homeTeamLines(publicTeamList(north.teams, north.placeOf, { shaped: true, pick: null }))!;
  assert.deepEqual(lines.map(l => [l.name, l.sub, l.chip, l.anchor]), [
    ['U11', '2 teams · born 2016–2017', 'U11 tryouts open', 'age-u11'],
    ['U13', '1 team · born 2014–2015', null, 'age-u13'],
  ]);
  assert.equal(homeTeamLines(publicTeamList(north.teams, north.placeOf, { shaped: false, pick: null })), null);
  // Checked, but no team has an age group and there are no levels: the tiles, never one line called "Other teams".
  const bare = homeClub([{ name: 'A team' }, { name: 'B team' }]);
  assert.equal(homeTeamLines(publicTeamList(bare.teams, bare.placeOf, { shaped: true, pick: null })), null);
});

test('home: the birth-year range leaves out teams between seasons and never mixes two birthday cut-offs', () => {
  assert.equal(bornRangeMeta([facts(2014), facts(2017), facts(null)]), 'born 2014–2017');
  assert.equal(bornRangeMeta([]), null);
  const sept = bornFactsOf({ from: 2015, to: 2016 }, { softball: { m: 9, d: 1 } }, 'softball');
  assert.equal(bornRangeMeta([facts(2014), sept]), null);
  // A pair the cut-off made unshowable says nothing on any row, so it adds nothing to the range.
  const unshowable = bornFactsOf({ from: 2012, to: 2012 }, { softball: { m: 9, d: 1 } }, 'softball');
  assert.equal(unshowable.line, null);
  assert.equal(bornRangeMeta([facts(2014), unshowable]), 'born 2014');
});

// ── Session 3: the Level pill (S4-7) ────────────────────────────────────────────────────────────────────────────────
const RIV_AAA: PlaceLevel = { id: 'id-aaa', name: 'Girls AAA', order: 1 };
const RIV_AA: PlaceLevel = { id: 'id-aa', name: 'Girls AA', order: 2 };
const RIV = club([
  { name: 'Riverdale U11 Girls AA Blue', level: RIV_AA, years: [2016, 2016] },
  { name: 'Riverdale U11 Girls AAA', level: RIV_AAA, years: [2016, 2017] },
  { name: 'Riverdale U11 Girls AA Gold', level: RIV_AA, years: [2017, 2017] },
  { name: 'Riverdale Alumni', level: null },
]);

test('a pair the birthday cut-off made unshowable is never marked for a year: it lists with the undated teams', () => {
  const sept = (from: number, to: number) => bornFactsOf({ from, to }, { softball: { m: 9, d: 1 } }, 'softball');
  const c = club([{ name: 'One year', level: REP }, { name: 'Two years', level: REP, age: U11 }]);
  c.teams[0].born = sept(2014, 2014);
  c.teams[1].born = sept(2016, 2018);
  assert.equal(fitsBornYear(c.teams[0].born, 2016), false);
  const l = publicTeamList(c.teams, c.placeOf, { shaped: true, pick: 2016 });
  assert.equal(l.places, 1);
  assert.deepEqual(l.undated[0].ages[0].rows.map(r => r.title), ['One year']);
});

test('pill: "other" stays Other teams\' own spelling, whatever a level is called', () => {
  const c = club([{ name: 'A', level: { id: 'x1', name: 'None', order: 1 } }, { name: 'B', level: { id: 'x2', name: 'Other', order: 2 } }, { name: 'C' }]);
  assert.deepEqual(publicLevelChoices(c.teams, c.placeOf).map(x => x.param), ['none', 'x2', 'other']);
});

test('pill: the levels on the page in the club\'s order with their counts, then Other teams; none at one level', () => {
  assert.deepEqual(publicLevelChoices(RIV.teams, RIV.placeOf), [
    { value: 'id-aaa', param: 'girls-aaa', name: 'Girls AAA', count: 1 },
    { value: 'id-aa', param: 'girls-aa', name: 'Girls AA', count: 2 },
    { value: 'none', param: 'other', name: OTHER_TEAMS_BAND, count: 1 },
  ]);
  const one = club([{ name: 'A', level: REP }, { name: 'B', level: REP }]);
  assert.deepEqual(publicLevelChoices(one.teams, one.placeOf), [], 'one level: no pill');
  const none = club([{ name: 'A' }, { name: 'B' }]);
  assert.deepEqual(publicLevelChoices(none.teams, none.placeOf), [], 'no levels: no pill');
  // Two names that spell the same: the later one falls back to its id.
  const twins = club([{ name: 'A', level: { id: 'x1', name: 'Girls AA', order: 1 } }, { name: 'B', level: { id: 'x2', name: 'Girls-AA', order: 2 } }]);
  assert.deepEqual(publicLevelChoices(twins.teams, twins.placeOf).map(c => c.param), ['girls-aa', 'x2']);
});

test('pill: the address round-trip — a shared link opens the same; an unknown level is dropped and the rest stand', () => {
  const choices = publicLevelChoices(RIV.teams, RIV.placeOf);
  assert.equal(listPickHref('/riv/teams', 2016, ['girls-aaa', 'girls-aa']), '/riv/teams?born=2016&level=girls-aaa,girls-aa');
  assert.equal(listPickHref('/riv/teams', null, []), '/riv/teams');
  assert.deepEqual(pickedLevels('girls-aaa,girls-aa', choices).map(c => c.value), ['id-aaa', 'id-aa']);
  assert.deepEqual(pickedLevels('girls-aaa,renamed-level', choices).map(c => c.value), ['id-aaa']);
  assert.deepEqual(pickedLevels('renamed-level', choices), [], 'nothing left: All levels');
  assert.deepEqual(pickedLevels(['GIRLS-AA'], choices).map(c => c.value), ['id-aa']);
  assert.equal(pickQuery({ born: '2016', level: 'girls-aaa,girls-aa' }), '?born=2016&level=girls-aaa,girls-aa');
  assert.equal(pickQuery({ born: ['2016', '2017'] }), '', 'a repeated parameter is not a pick');
});

test('pill: both pills together — each level\'s places for the year, and the words', () => {
  const list = publicTeamList(RIV.teams, RIV.placeOf, { shaped: false, pick: 2016 });
  assert.deepEqual(levelPlaces(list, 2016), { 'id-aaa': 1, 'id-aa': 1, none: 1 });
  assert.equal(PUBLIC_LEVEL_WORDS.placesIn(1, ['Girls AA'], 2016), '1 place in Girls AA for a player born in 2016');
  assert.equal(PUBLIC_LEVEL_WORDS.nothingLeft(['Girls AAA'], 2019), 'No places in Girls AAA for a player born in 2019.');
});

// ── The pages, pinned at the source ───────────────────────────────────────────────────────────────────────────────────
const src = (f: string) => readFileSync(f, 'utf8');

test('Teams page: the one list, the house league line only without a pick and only with the tab; Back resets the ticks', () => {
  const s = src('app/[orgSlug]/teams/page.tsx');
  assert.match(s, /publicTeamList\(read\.teams, placeOf, \{ shaped: read\.shaped, pick \}\)/);
  assert.match(s, /afterLine=\{pick == null && hlTab && /);
  assert.match(s, /houseLeagueTabShows\(org, site\)/);
  // The ticks follow the address inside the tool line (not by remounting it, which lost the keyboard's place).
  assert.match(src('components/public/ClubListTools.tsx'), /if \(saidWas !== said\) \{\s*setSaidWas\(said\);\s*if \(said !== asked\) \{/);
  assert.doesNotMatch(s, /\.sort\(/, 'the page keeps the one order');
});

test('Tryouts: carries the team, reads its place, the When column, the same Born in marking', () => {
  const s = src('app/[orgSlug]/tryouts/page.tsx');
  assert.match(s, /readTeamPlaces\(org, withBorn\.map\(t => \(\{ id: t\.teamId, name: t\.name, groupId: t\.groupId, labelId: t\.labelId \}\)\)\)/);
  assert.match(s, /ageCol=\{ageCol\}\s+head\s+whenOf=\{hasWhen \? whenOf : undefined\}/, 'the Age group and When columns only while a team fills them');
  // Each table asks for its own rows: a pick never leaves a When column over empty cells.
  assert.ok(s.includes('const hasWhen = hasDay(list.levels);'));
  assert.ok(s.includes('whenOf={hasDay(list.undated) ? whenOf : undefined}'));
  assert.match(s, /seasonOf = \(t: Row\) => \(year == null \? tryoutSeasonMeta\(t\.season\) : null\)/);
  assert.match(src('lib/club-tryouts.ts'), /teamId: r\.team_id,/);
});

test('Home: the Teams section reads S4-1 and keeps its tiles only for a club with neither levels nor checked age groups', () => {
  const s = src('components/public/ClubSiteHome.tsx');
  assert.match(s, /S4-1 \(Team Structure Stage 4, ruled 2026-12-08; replaces DC-01's tiles/);
  assert.match(s, /p\.teamLines \? \(/);
  assert.match(src('lib/club-home-data.ts'), /teamLines: homeTeamLines\(publicTeamList\(/);
});

test('Level pill: a tick never moves the address; the address is written when the list closes, after the sheet\'s Back', () => {
  const s = src('components/public/ClubListTools.tsx');
  assert.match(s, /onChange=\{setTicks\}/);
  assert.match(s, /onClosed=\{viaSheet => write\(ticked, viaSheet\)\}/);
  assert.match(s, /router\.push\(href, \{ scroll: false \}\)/, 'a push on a computer, so Back undoes a pick');
  // Owner 2026-12-08: never an entry added after the phone sheet's own Back (Chrome skips it, past the whole site).
  assert.match(s, /if \(phone \|\| viaSheet \|\| href === [^\n]+\) router\.replace\(href, \{ scroll: false \}\);/);
  assert.match(s, /if \(want === asked \|\| leaving\.current\) return;/, 'never over a click that leaves the page, never a no-op');
  assert.match(s, /levels=\{ticked\.map\(c => c\.param\)\}/, 'a year pick keeps the ticks as they are now');
  assert.doesNotMatch(s, /localStorage/, 'the public pill remembers nothing on the device');
  // One wait for the sheet's Back step, both pills.
  assert.match(src('components/coaches/usePhonePillSheet.ts'), /window\.addEventListener\('popstate', settle\);\s*timer = window\.setTimeout\(settle, 800\);/);
  assert.match(src('components/coaches/MultiSelectDropdown.tsx'), /return afterSheetBack\(\(\) => onClosedRef\.current\?\.\(true\)\);/);
  assert.match(src('components/coaches/SingleSelectDropdown.tsx'), /pendingPick\.current = afterSheetBack\(\(\) => onChange\(id\)\);/);
});
