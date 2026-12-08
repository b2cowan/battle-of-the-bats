/**
 * lib/team-order.ts — THE ONE ORDER FOR A CLUB'S TEAMS (Team Structure Stage 3b; plan §7 rulings ag, ah, c, s, u, an).
 *
 * Every admin list, picker, filter and export of rep teams orders and bands its teams HERE, and nowhere else (the build
 * fails when a list sorts teams on its own: tests/unit/team-order-guard.test.ts). The server reads each team's PLACE
 * (lib/team-order-server.ts: its level, its age group read from its season's birth years, its label) and the screen orders
 * the same places with the same function, so a screen can never disagree with the server.
 *
 *   level      the club's order (`display_order`); two in the same place by name; No level last
 *   age group  youngest first (years spanning two read as the older, ruling s); "Age not set" last in its level
 *   label      the club's order; no label last
 *   name       numbers in order ("U9" before "U17"), then the order the teams were added
 *
 * Before the club checks its age groups (ruling ah), the age and label steps are skipped: level, then name.
 *
 * ⚠ PURE AND CLIENT-SAFE: no reads, no server imports. ⚠ ORDER NEVER WIDENS: a caller hands in only the teams its reader may
 * see (a lead's list is narrowed on the server first); nothing here adds a team or a level.
 */
import type { SubHeading } from './pick-headings.ts';
import { TEAM_STRUCTURE_WORDS } from './team-structure-words.ts';

export type PlaceLevel = { id: string; name: string; order: number };
export type PlaceAge = {
  id: string; name: string; youngestAge: number;
  /** The age group's birth years for the team's season ("Born 2016–2017"), null when they can't be said. */
  born: string | null;
};
export type PlaceLabel = { id: string; name: string; order: number };

/** Where one team sits. The server fills it (`readTeamPlaces`); the screen only orders and bands it. */
export type TeamPlace = {
  /** The team's full name (the club's words, AD-3). */
  name: string;
  /** Ties after the name: the order the teams were added. */
  createdAt: string | null;
  level: PlaceLevel | null;
  /** Its age group, once the club has checked its list and the team's birth years fit one. */
  age: PlaceAge | null;
  /** Checked, and no age group can be read: the reason ("No birth years for the 2027 season"). */
  ageNotSet: string | null;
  label: PlaceLabel | null;
  /** The team's own birth years for its read season ("Born 2016"); null before checking or when none. */
  born: string | null;
};

/** A team the server gave no place (not read, or a list that carries only names): by its name alone, No level. */
export function placeByName(name: string): TeamPlace {
  return { name, createdAt: null, level: null, age: null, ageNotSet: null, label: null, born: null };
}

/** A row's place from the server's map, or by its name alone when the server gave it none. */
export function placeOr(places: ReadonlyMap<string, TeamPlace> | null | undefined, id: string, name: string): TeamPlace {
  return places?.get(id) ?? placeByName(name);
}

/** Names with their numbers in order ("U9" before "U17"), case and accents aside. */
const NAMES = new Intl.Collator('en-CA', { numeric: true, sensitivity: 'base' });
export function compareTeamNames(a: string, b: string): number {
  return NAMES.compare(a, b);
}

const last = (x: unknown) => (x == null ? 1 : 0);

/** The one comparison. `checked` = the club has checked its age list (the age and label steps run). */
export function compareTeamPlaces(a: TeamPlace, b: TeamPlace, checked: boolean): number {
  // Level: the club's order, two in the same place by name, No level last.
  const lv = last(a.level) - last(b.level)
    || (a.level && b.level ? a.level.order - b.level.order || compareTeamNames(a.level.name, b.level.name)
      || (a.level.id < b.level.id ? -1 : a.level.id > b.level.id ? 1 : 0) : 0);
  if (lv) return lv;
  if (checked) {
    // Age group: youngest first; a team with none ("Age not set") last in its level.
    const ag = last(a.age) - last(b.age) || (a.age && b.age ? a.age.youngestAge - b.age.youngestAge : 0);
    if (ag) return ag;
    // Label: the club's order; no label last.
    const lb = last(a.label) - last(b.label)
      || (a.label && b.label ? a.label.order - b.label.order || compareTeamNames(a.label.name, b.label.name) : 0);
    if (lb) return lb;
  }
  const ac = a.createdAt ?? '', bc = b.createdAt ?? '';
  return compareTeamNames(a.name, b.name) || (ac < bc ? -1 : ac > bc ? 1 : 0);
}

/** The rows in the one order (a copy). */
export function orderTeams<T>(rows: readonly T[], placeOf: (row: T) => TeamPlace, checked: boolean): T[] {
  return [...rows].sort((a, b) => compareTeamPlaces(placeOf(a), placeOf(b), checked));
}

// ── Bands ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** One team under its band and age group: what its row is called there (ruling c). */
export type BandRow<T> = { item: T; title: string };

export type AgeBand<T> = {
  key: string;
  /** Null: before checking (one unnamed age band per level), or, once checked, "Age not set". */
  age: PlaceAge | null;
  rows: BandRow<T>[];
};

export type LevelBand<T> = {
  key: string;
  /** Null with `drawn` true: the "No level" band. Null with `drawn` false: a club with no levels (no band row at all). */
  level: PlaceLevel | null;
  drawn: boolean;
  count: number;
  ages: AgeBand<T>[];
};

/**
 * The rows ordered and banded: a band per level (the club's order, No level last), inside it an age band per age group
 * (youngest first, "Age not set" last), inside that the teams. A club with NO levels gets one band that draws nothing.
 * Before checking, each level has one unnamed age band and every row is its full name.
 *
 * A row is called by its LABEL when it sits under an age group and no other team in that band shares the label; otherwise
 * (no label, a repeated label, "Age not set", before checking) by its full name.
 */
export function bandTeams<T>(
  rows: readonly T[],
  placeOf: (row: T) => TeamPlace,
  opts: { checked: boolean; clubHasLevels: boolean },
): LevelBand<T>[] {
  const ordered = orderTeams(rows, placeOf, opts.checked);
  const out: LevelBand<T>[] = [];
  for (const item of ordered) {
    const p = placeOf(item);
    const levelKey = !opts.clubHasLevels ? 'all' : p.level ? p.level.id : LEVEL_NONE;
    let band = out[out.length - 1];
    if (!band || band.key !== levelKey) {
      band = { key: levelKey, level: opts.clubHasLevels ? p.level : null, drawn: opts.clubHasLevels, count: 0, ages: [] };
      out.push(band);
    }
    band.count++;
    const ageKey = !opts.checked ? `${levelKey}-all` : p.age ? `${levelKey}-${p.age.id}` : `${levelKey}-age-not-set`;
    let age = band.ages[band.ages.length - 1];
    if (!age || age.key !== ageKey) {
      // A copy: the band's birth years are said once, so they hold only while every team in it agrees (two teams in one
      // age group can be on different seasons; /review) — otherwise the band says the age group alone.
      age = { key: ageKey, age: opts.checked && p.age ? { ...p.age } : null, rows: [] };
      band.ages.push(age);
    } else if (age.age && age.age.born !== p.age?.born) {
      age.age.born = null;
    }
    age.rows.push({ item, title: p.name });
  }
  if (opts.checked) {
    for (const band of out) for (const age of band.ages) {
      if (!age.age) continue;
      const seen = new Map<string, number>();
      for (const r of age.rows) {
        const id = placeOf(r.item).label?.id;
        if (id) seen.set(id, (seen.get(id) ?? 0) + 1);
      }
      for (const r of age.rows) {
        const label = placeOf(r.item).label;
        if (label && seen.get(label.id) === 1) r.title = label.name;
      }
    }
  }
  return out;
}

/** A team's place in a dropdown once the club has checked its age groups (owner 2026-12-08: every team dropdown groups as
 *  Email families does): the age group heading it sits under, inside its level, and what its row is called there. */
export type PickAge = { title: string; sub: SubHeading };

/** Each team's age heading and row title, from its place. Empty before checking, so every list reads as it did. */
export function pickAges<T>(rows: readonly T[], idOf: (row: T) => string, placeOf: (row: T) => TeamPlace, checked: boolean): Map<string, PickAge> {
  if (!checked) return new Map();
  return bandPickAges(bandTeams(rows, placeOf, { checked, clubHasLevels: rows.some(r => placeOf(r).level) }), idOf, checked);
}

/** The same from bands already made (a schedule's lists). Hand in rep teams' bands only. */
export function bandPickAges<T>(bands: readonly LevelBand<T>[], idOf: (row: T) => string, checked: boolean): Map<string, PickAge> {
  const out = new Map<string, PickAge>();
  if (!checked) return out;
  for (const band of bands) {
    for (const age of band.ages) {
      const sub: SubHeading = { key: age.key, label: age.age?.name ?? TEAM_STRUCTURE_WORDS.ageNotSet, detail: age.age?.born ?? undefined };
      for (const r of age.rows) out.set(idOf(r.item), { title: r.title, sub });
    }
  }
  return out;
}

/** What a choice under an age heading adds to its row: the heading, the short title when it differs from the full name
 *  (the face shows it and still reads the full name), and, for Type to find, that title (a label need not be part of the
 *  team's name) with the heading's words ("u11" finds its teams). */
export function pickAgeChoice(name: string, age: Partial<PickAge> | undefined, level?: string | null): { sub?: SubHeading; row?: string; find?: string } {
  if (!age?.sub) return {};
  const row = age.title && age.title !== name ? age.title : null;
  return {
    sub: age.sub,
    ...(row ? { row } : {}),
    find: [row, age.sub.label, level].filter(Boolean).join(' '),
  };
}

/** The same, for the pick-one dropdown, whose `sub` already means a sentence under a row: its age heading is `subHead`. */
export function asPickOne<T extends { sub?: SubHeading }>(choice: T): Omit<T, 'sub'> & { subHead?: SubHeading } {
  const { sub, ...rest } = choice;
  return sub ? { ...rest, subHead: sub } : rest;
}

/** One choice in a short team list a picker reads (Permits held for, a Team filter): its full name, its level's heading
 *  and, once checked, its age heading and row title. */
export type TeamPick = { id: string; name: string; levelId: string | null; level: string | null } & Partial<PickAge>;
/** A picker's teams in the one order. `headed`: the club has levels, so each run of teams sits under its level's heading
 *  (a null level is "No level", last); false: one plain list. */
export type TeamPicks = { teams: TeamPick[]; headed: boolean };

/** The picks as runs under their heading, in the order given (the server's). The heading is null for a club with no levels,
 *  and the level's name otherwise, with `noLevel` for the teams that have none. */
export function pickSections(p: TeamPicks, noLevel: string): { key: string; heading: string | null; teams: TeamPick[] }[] {
  const out: { key: string; heading: string | null; teams: TeamPick[] }[] = [];
  for (const t of p.teams) {
    const key = p.headed ? t.levelId ?? LEVEL_NONE : 'all';
    const last = out[out.length - 1];
    if (last && last.key === key) last.teams.push(t);
    else out.push({ key, heading: p.headed ? t.level ?? noLevel : null, teams: [t] });
  }
  return out;
}

/** A pick-one dropdown's choices for a team field (the team picker standard, Stage 3b item 4): the server's one order,
 *  each team under its level's heading — or none for a club with no levels — with "No level" last as the server put it.
 *  Choices that are not teams ("No team", "Type a name") are the caller's, before or after these. */
export function teamPickOptions(p: TeamPicks, noLevel: string): { id: string; label: string; group?: string; sub?: SubHeading; row?: string; find?: string }[] {
  return pickSections(p, noLevel).flatMap(sec => sec.teams.map(t => ({
    id: t.id, label: t.name, ...(sec.heading == null ? {} : { group: sec.heading }), ...pickAgeChoice(t.name, t, sec.heading),
  })));
}

/** `teamPickOptions` for the pick-one dropdown. */
export function teamPickOneOptions(p: TeamPicks, noLevel: string) {
  return teamPickOptions(p, noLevel).map(asPickOne);
}

/** Picks from a list that already carries each team's level, in the order given (the server's one order): headed when any
 *  team has a level, so a club with no levels — or a list none of whose teams has one — reads as one plain list. */
export function picksFromLevels(teams: readonly TeamPick[]): TeamPicks {
  return {
    teams: teams.map(t => ({ id: t.id, name: t.name, levelId: t.levelId, level: t.level, ...(t.sub ? { title: t.title, sub: t.sub } : {}) })),
    headed: teams.some(t => t.levelId != null),
  };
}

/** Rows in the order of the server's picks (a filter built on the screen from a list's rows); a row the picks don't name
 *  keeps its place after them. Never a sort of its own: the server's order is the one order. */
export function inPickOrder<T>(rows: readonly T[], idOf: (row: T) => string, picks: TeamPicks | null | undefined): T[] {
  if (!picks) return [...rows];
  const at = new Map(picks.teams.map((t, i) => [t.id, i]));
  const pos = (r: T) => at.get(idOf(r)) ?? Number.MAX_SAFE_INTEGER;
  return [...rows].sort((x, y) => pos(x) - pos(y));
}

/** A team tick list's options in the server's one order, each under its level's heading (the team picker standard, Stage
 *  3b item 4) when the club has levels; one the picks don't name keeps its place after them, with no heading. */
export function inPickGroups<T extends { id: string }>(rows: readonly T[], picks: TeamPicks | null | undefined, noLevel: string): (T & { group?: string; sub?: SubHeading; row?: string; find?: string })[] {
  const ordered = inPickOrder(rows, r => r.id, picks);
  if (!picks) return ordered;
  const byId = new Map(picks.teams.map(t => [t.id, t]));
  return ordered.map(r => {
    const t = byId.get(r.id);
    if (!t) return r;
    const group = picks.headed ? t.level ?? noLevel : null;
    return { ...r, ...(group == null ? {} : { group }), ...pickAgeChoice(t.name, t, group) };
  });
}

// ── The Level pill (rulings aj, ak) ───────────────────────────────────────────────────────────────────────────────────

/** The pill's values beside a level id. What is ticked is a set of them; nothing ticked = All levels (several at once,
 *  owner 2026-12-07). */
export const LEVEL_NONE = 'none';
export const LEVEL_ARCHIVED = 'archived';

export type LevelChoice = { value: string; level: PlaceLevel | null; kind: 'level' | 'none' | 'archived' };

/**
 * The pill's choices, from the teams the reader sees (archived ones included): the levels in the club's order that hold a
 * team, "No level" only when a team has none, "Archived" only when a team is archived. Empty = no pill (a club with one
 * level and nothing archived, a club with no levels and nothing archived).
 */
export function levelChoices<T>(
  rows: readonly T[],
  placeOf: (row: T) => TeamPlace,
  isArchived: (row: T) => boolean,
  levels: readonly PlaceLevel[],
): LevelChoice[] {
  const live = rows.filter(r => !isArchived(r));
  const held = new Set(live.map(r => placeOf(r).level?.id).filter((x): x is string => !!x));
  const inOrder = [...levels].sort((a, b) => a.order - b.order || compareTeamNames(a.name, b.name)).filter(l => held.has(l.id));
  const none = levels.length > 0 && live.some(r => !placeOf(r).level);
  const archived = rows.some(isArchived);
  const choices: LevelChoice[] = [
    ...inOrder.map(l => ({ value: l.id, level: l, kind: 'level' as const })),
    ...(none ? [{ value: LEVEL_NONE, level: null, kind: 'none' as const }] : []),
  ];
  // One place to be and nothing archived: nothing to narrow, no pill.
  if (choices.length <= 1 && !archived) return [];
  return [...choices, ...(archived ? [{ value: LEVEL_ARCHIVED, level: null, kind: 'archived' as const }] : [])];
}

/**
 * The rows the ticks show. Nothing ticked = every unarchived row; levels and No level add up; Archived is not a level, so it
 * is only ever ticked alone (`nextLevelPick`) and shows the archived rows.
 */
export function rowsForLevels<T>(
  rows: readonly T[], picked: ReadonlySet<string>, placeOf: (row: T) => TeamPlace, isArchived: (row: T) => boolean,
): T[] {
  if (picked.has(LEVEL_ARCHIVED)) return rows.filter(isArchived);
  const live = rows.filter(r => !isArchived(r));
  if (picked.size === 0) return live;
  return live.filter(r => picked.has(placeOf(r).level?.id ?? LEVEL_NONE));
}

/** One tick or untick, settled: ticking Archived clears the levels, and ticking a level clears Archived. */
export function nextLevelPick(before: ReadonlySet<string>, after: ReadonlySet<string>): Set<string> {
  const next = new Set(after);
  if (!next.has(LEVEL_ARCHIVED)) return next;
  if (!before.has(LEVEL_ARCHIVED)) return new Set([LEVEL_ARCHIVED]);
  if (next.size > 1) next.delete(LEVEL_ARCHIVED);
  return next;
}

/** A tick that names a level, not No level or Archived. */
const isLevelId = (v: string) => v !== LEVEL_NONE && v !== LEVEL_ARCHIVED;

/** The ticks the pill can still offer: one that has gone (deleted, its last team moved) drops without a word. */
export function offeredTicks(picked: ReadonlySet<string>, choices: readonly LevelChoice[]): Set<string> {
  return new Set(choices.filter(c => picked.has(c.value)).map(c => c.value));
}

/** What a device keeps of the ticks: the levels only ('' = keep nothing). No level and Archived are never remembered. */
export function levelsToRemember(picked: ReadonlySet<string>): string {
  return [...picked].filter(isLevelId).join(',');
}

/** The remembered levels the pill still offers. A single level remembered before the pill took several reads the same. */
export function rememberedLevels(stored: string | null, choices: readonly LevelChoice[]): Set<string> {
  return offeredTicks(new Set(stored?.split(',')), choices.filter(c => c.kind === 'level'));
}

/** The level Add team starts in: the one ticked level, when exactly one thing is ticked and it is a level. */
export function soleLevel(picked: ReadonlySet<string>): string | null {
  const [only] = picked;
  return picked.size === 1 && isLevelId(only) ? only : null;
}

// ── "Age group or Division" (ruling an) ───────────────────────────────────────────────────────────────────────────────

/**
 * What a team shows beside its name: ONE decision for every place that used to make it by hand (twelve: the board, the
 * teams and past routes and page, tournament entry and its picker, the public lists, team page and tryout page, the coach
 * route and its two pages). Each place keeps its own words for each outcome; only the decision is shared.
 *   age      the club has checked and the team's age group is read
 *   notSet   the club has checked and the team has none (its reason, when known)
 *   division the club has not checked (or the team is a coach's own, standalone): the typed Division
 *   none     nothing to show: no Division typed, or a checked club whose age read failed or didn't return the team
 */
export type ShownAge =
  | { kind: 'age'; name: string }
  | { kind: 'notSet'; reason: string | null }
  | { kind: 'division'; text: string }
  | { kind: 'none' };

/**
 * `checked`: may the age layer show here. Rep teams passes its `ordered` (checked AND its age read answered), so a failed
 * read falls back to the Division, as before checking. The other places pass the stored fact (tournament entry, a team's
 * own pages, the public pages) and get "none" when their read fails: the line is left out rather than showing a Division
 * the club has replaced. Both are each place's behaviour from before Stage 3b, kept.
 */
export function ageOrDivision(
  checked: boolean,
  read: { group: string | null; reason?: string | null } | null | undefined,
  division: string | null | undefined,
): ShownAge {
  if (!checked) return division ? { kind: 'division', text: division } : { kind: 'none' };
  if (!read) return { kind: 'none' };
  return read.group ? { kind: 'age', name: read.group } : { kind: 'notSet', reason: read.reason ?? null };
}

/** The decision as one value: the age group or the Division, null otherwise (the places that show one name or nothing). */
export function ageOrDivisionText(s: ShownAge): string | null {
  return s.kind === 'age' ? s.name : s.kind === 'division' ? s.text : null;
}
