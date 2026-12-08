/**
 * lib/club-public-team-list.ts — A CLUB'S TEAMS AS ITS PUBLIC PAGES LIST THEM (Team Structure Stage 4; plan §7b, rulings c,
 * p, r, s, ag, ah and asks S4-2, S4-5, S4-6; drawing 2HG1xkvStaEkXU4TTr56vr tabs 2, 4 and 5).
 *
 * The one order (`bandTeams`, lib/team-order.ts) shaped for a family: a band per level (the club's own name; "Other teams"
 * for a team with none, S4-2, never the club screens' "No level"), the age group said once beside its teams with its birth
 * years, and each team called by its label. Pure and client-safe: the Teams and Tryouts pages draw what this decides.
 *
 * ⚠ BEFORE THE CLUB CHECKS ITS AGE GROUPS NOTHING CHANGES (rulings r, ah): `shaped` is false, so the order is level then
 * name, every row reads its full name, no age group is said, and Born in still FILTERS (a team with no years stays, as
 * before) — there is no age group to keep. tests/unit/club-public-team-list.test.ts pins that against the old code.
 *
 * Once checked (ruling p), Born in KEEPS each age group with a team for the year, all of its teams, and MARKS the team(s)
 * for that year. A team with no birth years this season leaves the matches for a list of its own, after them (S4-6).
 * "No birth years" is what a family is shown: `born.line` null, which also covers a pair the club's birthday rule made
 * unshowable (such a pair matches every year, so it must never be marked as a team for one).
 */
import { bandTeams, levelChoices, rowsForLevels, LEVEL_NONE, type AgeBand, type LevelBand, type PlaceLevel, type TeamPlace } from './team-order';
import { bornPlacesSentence, joinSub, keepsBornYear, type BornFacts } from './club-born-public';
import { bornMeta } from './born-years';
import { MAX_NAMES } from './filter-summary';
import { TEAM_STRUCTURE_WORDS } from './team-structure-words';
import { joinWithAnd, pluralize, slugifyOrgName } from './utils';

/** The band for teams with no level, beside teams with one (/marketing 2026-10-20; kept on the public site by S4-2). */
export const OTHER_TEAMS_BAND = 'Other teams';

/** The Teams page's own sentences (Stage 4; /marketing, plan §10). */
export const TEAMS_PAGE_WORDS = {
  /** S4-4: under the count, with no year picked, when the club shows its House league tab. The whole line is the link. */
  houseLeagueLine: 'Looking for house league? See House league.',
  /** S4-6: over the teams with no birth years this season, after the matches under a Born in pick. */
  undatedLine: 'The club hasn’t listed birth years for these teams yet.',
} as const;

/** What a listed row must carry: its birth years this season, and whether it has a live season (S4-5: none = no born line,
 *  no chip, and its age group's years are not said from it). */
export type PublicListItem = { born: BornFacts; live: boolean };

export type PublicTeamRow<T> = {
  item: T;
  /** What the row is called: its label once checked (ruling c), otherwise its full name. */
  title: string;
  /** Born in, once checked: this team is for the picked year (tinted, its year bold, `aria-current`). */
  marked: boolean;
};

export type PublicAgeRun<T> = {
  key: string;
  /** The age group, once checked; null before checking and for teams whose age can't be read (an empty age cell). */
  name: string | null;
  /** The age group's birth years ("Born 2016–2017"), from its teams with a live season, only while they agree. */
  born: string | null;
  /** A club with no levels: the home's age group line opens the page here (S4-1). */
  anchor: string | null;
  rows: PublicTeamRow<T>[];
};

export type PublicLevel<T> = {
  key: string;
  /** The band's words: the level's name, "Other teams", or null for a club with no levels (no band at all). */
  heading: string | null;
  /** The home's level line opens the page here (S4-1): the level's id, never its name, so a rename keeps old links. */
  anchor: string | null;
  /** The Level pill's value for this band (the level's id, or `LEVEL_NONE`); null for a club with no levels. */
  value: string | null;
  ages: PublicAgeRun<T>[];
};

export type PublicTeamList<T> = {
  /** The club has checked its age groups and the read answered: age cells, labels and Born in marking. */
  shaped: boolean;
  levels: PublicLevel<T>[];
  /** S4-6: under a Born in pick, the teams with no birth years this season, after the matches. Empty otherwise. */
  undated: PublicLevel<T>[];
  /** What the count line counts: every team with no pick; under a pick, the teams for that year. */
  places: number;
};

/** Every team row under these age runs. */
const rowsOf = <T>(ages: readonly PublicAgeRun<T>[]) => ages.flatMap(a => a.rows);

export const levelAnchor = (levelId: string | null) => `level-${levelId ?? LEVEL_NONE}`;
export const ageAnchor = (ageId: string) => `age-${ageId}`;

/** Whether a computer table draws its Age group column: once the club has checked its age groups AND some listed team has
 *  one. A checked club whose teams carry no birth years, and the undated teams under a pick, would draw an empty column. */
export function ageColumn<T>(shaped: boolean, levels: readonly PublicLevel<T>[]): boolean {
  return shaped && levels.some(l => l.ages.some(a => a.name != null));
}

// ── The home's Teams section (S4-1) ───────────────────────────────────────────────────────────────────────────────────

/** The home's Teams section words (S4-1; /marketing, plan §10). */
export const HOME_TEAMS_WORDS = {
  allTeams: 'All teams',
  /** Exactly one of the line's age groups has tryouts open. */
  oneOpen: (age: string) => `${age} tryouts open`,
  /** Several open, or a club with no age groups. */
  manyOpen: 'Tryouts open',
} as const;

/** One line of the home's Teams section: a level (or, for a club with no levels, an age group) and the page's anchor. */
export type HomeTeamLine = {
  key: string;
  name: string;
  /** "10 teams · born 2008–2017": its teams, and the youngest to oldest birth year of their live seasons when there are any. */
  sub: string;
  /** "U11 tryouts open" (one age group open), "Tryouts open" (several, or no age groups), or null. */
  chip: string | null;
  /** Where on the Teams page the line opens (`#level-…` / `#age-…`), or null for the page's top. */
  anchor: string | null;
};

/** The youngest to oldest birth year of these teams' live seasons, "born 2008–2017"; null when they carry none, or when
 *  their sports count birthdays from different days (one range could not honestly say both). */
export function bornRangeMeta(born: readonly BornFacts[]): string | null {
  const dated = born.filter(b => b.line != null);
  if (dated.length === 0) return null;
  const cutoff = dated[0].cutoff;
  if (dated.some(b => b.cutoff.m !== cutoff.m || b.cutoff.d !== cutoff.d)) return null;
  // A side a team leaves open ("born 2010 or later") stays open for the range.
  const froms = dated.map(b => b.years.from ?? (b.years.to == null ? null : -Infinity));
  const tos = dated.map(b => b.years.to ?? (b.years.from == null ? null : Infinity));
  const lo = Math.min(...froms.filter((y): y is number => y != null));
  const hi = Math.max(...tos.filter((y): y is number => y != null));
  return bornMeta({ from: Number.isFinite(lo) ? lo : null, to: Number.isFinite(hi) ? hi : null }, cutoff);
}

/**
 * The home's Teams section (S4-1, replacing DC-01's tiles): one line per level in the club's order ("Other teams" for teams
 * with none); a club with no levels that has checked its age groups, one line per age group. Null when the club has
 * neither (a checked club none of whose teams has an age group included): the home keeps its short list of teams. Each line's chip names the age group when exactly one of its age groups
 * has tryouts open; before checking there is no age group to name, so it says "Tryouts open".
 */
export function homeTeamLines<T extends PublicListItem & { tryoutsOpen: boolean }>(list: PublicTeamList<T>): HomeTeamLine[] | null {
  const byLevel = list.levels.some(l => l.heading != null);
  if (!byLevel && !ageColumn(list.shaped, list.levels)) return null;
  const groups = byLevel
    ? list.levels.map(l => ({ key: l.key, name: l.heading ?? OTHER_TEAMS_BAND, anchor: l.anchor, ages: l.ages }))
    : list.levels.flatMap(l => l.ages.map(a => ({ key: a.key, name: a.name ?? OTHER_TEAMS_BAND, anchor: a.anchor, ages: [a] })));
  return groups.map(g => {
    const rows = rowsOf(g.ages);
    const open = g.ages.filter(a => a.rows.some(r => r.item.tryoutsOpen));
    const named = open.length === 1 ? open[0].name : null;
    return {
      key: g.key,
      name: g.name,
      sub: joinSub([pluralize(rows.length, 'team'), bornRangeMeta(rows.filter(r => r.item.live).map(r => r.item.born))]) ?? '',
      chip: open.length === 0 ? null : named ? HOME_TEAMS_WORDS.oneOpen(named) : HOME_TEAMS_WORDS.manyOpen,
      anchor: g.anchor,
    };
  });
}

// ── The Level pill (S4-7) ─────────────────────────────────────────────────────────────────────────────────────────────

/** The Level pill's words on the club's site (S4-7; /marketing, plan §10). "Level" and "All levels" are the club screens'. */
export const PUBLIC_LEVEL_WORDS = {
  level: TEAM_STRUCTURE_WORDS.level,
  allLevels: TEAM_STRUCTURE_WORDS.allLevels,
  showAll: 'Show all levels',
  /** A year and some levels: "1 place in Girls AA for a player born in 2016". Past the names the pill says, the year alone. */
  placesIn(n: number, names: readonly string[], year: number): string {
    if (names.length === 0 || names.length > MAX_NAMES) return bornPlacesSentence(n, year);
    return `${pluralize(n, 'place')} in ${joinWithAnd(names)} for a player born in ${year}`;
  },
  /** The two pills leave nothing (new: Born in alone never empties a page). */
  nothingLeft(names: readonly string[], year: number): string {
    return names.length === 0 || names.length > MAX_NAMES
      ? `No places in these levels for a player born in ${year}.`
      : `No places in ${joinWithAnd(names)} for a player born in ${year}.`;
  },
} as const;

/** The value a house league band and its rows carry beside the levels', so a Level pick hides them (not a level). */
export const HOUSE_LEAGUE_LEVEL = 'house-league';

/** One of the pill's choices: the level's id (or `LEVEL_NONE`), how the address spells it, its name, and its teams. */
export type PublicLevelChoice = { value: string; param: string; name: string; count: number };

/** A level's name as an address spells it, accents folded ("Élite AA" → "elite-aa"). */
const slugOf = (s: string) => slugifyOrgName(s.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''));

/**
 * The Level pill's choices from the teams on THIS page: the club's levels that hold one, in the club's order, then "Other
 * teams" when a team has no level (S4-2); never House league (not a level) or Archived (never public). Empty = no pill
 * (the page holds one level, or none).
 *
 * The address spells a level by its NAME made readable ("girls-aaa"; "other" for Other teams), so a shared link says what it
 * shows; two names that spell the same fall back to the later one's id. A level renamed since a link was shared is dropped
 * from that link, and the rest of it stands (`pickedLevels`).
 */
export function publicLevelChoices<T>(rows: readonly T[], placeOf: (row: T) => TeamPlace): PublicLevelChoice[] {
  const levels = [...new Map(rows.map(r => placeOf(r).level).filter((l): l is PlaceLevel => !!l).map(l => [l.id, l])).values()];
  // "other" is Other teams' own spelling, whether or not the page has such a team today, so a shared link keeps its meaning.
  const used = new Set<string>(['other']);
  return levelChoices(rows, placeOf, () => false, levels).map(c => {
    const name = c.kind === 'level' ? c.level!.name : OTHER_TEAMS_BAND;
    let param = c.kind === 'none' ? 'other' : slugOf(name) || c.value;
    if (c.kind === 'level' && used.has(param)) param = c.value;
    used.add(param);
    return { value: c.value, param, name, count: rowsForLevels(rows, new Set([c.value]), placeOf, () => false).length };
  });
}

/** `?level=girls-aaa,girls-aa`, read against the choices: an unknown spelling is dropped, the rest stand; none = All levels. */
export function pickedLevels(raw: string | string[] | undefined | null, choices: readonly PublicLevelChoice[]): PublicLevelChoice[] {
  const asked = new Set((Array.isArray(raw) ? raw : [raw ?? '']).flatMap(v => v.split(',')).map(v => v.trim().toLowerCase()).filter(Boolean));
  return choices.filter(c => asked.has(c.param.toLowerCase()));
}

/** The address a page's two pills live in, so a shared link opens the same way: `?born=2016&level=girls-aaa,girls-aa`. */
export function listPickHref(path: string, born: number | null, levelParams: readonly string[]): string {
  const q = [born != null ? `born=${born}` : null, levelParams.length > 0 ? `level=${levelParams.join(',')}` : null].filter(Boolean);
  return q.length > 0 ? `${path}?${q.join('&')}` : path;
}

/** The page's two pills as the visitor's address carried them (as typed, unchecked), for a forward to the club's own web
 *  address: "?born=2016&level=girls-aaa,girls-aa", or "". */
export function pickQuery(asked: { born?: string | string[]; level?: string | string[] }): string {
  const one = (v: string | string[] | undefined) => (typeof v === 'string' && v ? encodeURIComponent(v).replace(/%2C/gi, ',') : null);
  const q = [one(asked.born) && `born=${one(asked.born)}`, one(asked.level) && `level=${one(asked.level)}`].filter(Boolean);
  return q.length > 0 ? `?${q.join('&')}` : '';
}

/** What the count line counts, per level: under a year once checked, the teams marked for it; otherwise the rows listed. */
export function levelPlaces<T>(list: PublicTeamList<T>, year: number | null): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of list.levels) {
    if (l.value == null) continue;
    const rows = rowsOf(l.ages);
    out[l.value] = (out[l.value] ?? 0) + (list.shaped && year != null ? rows.filter(r => r.marked).length : rows.length);
  }
  return out;
}

/** A team for the picked year: it says years this season and they take the year. A team that says none never "fits". */
export function fitsBornYear(born: BornFacts, year: number): boolean {
  return born.line != null && keepsBornYear(born, year);
}

/**
 * The page's list. `shaped`: the club has checked its age groups AND the order's read answered (`readTeamPlaces`'s
 * `ordered`); a failed read lists as before checking. `pick`: the Born in year, already honoured against the menu.
 */
export function publicTeamList<T extends PublicListItem>(
  rows: readonly T[],
  placeOf: (row: T) => TeamPlace,
  opts: { shaped: boolean; pick: number | null },
): PublicTeamList<T> {
  const { shaped, pick } = opts;
  // A band per level only when a listed team has one (a club whose levels hold no listed team reads as one list, as before).
  const clubHasLevels = rows.some(r => placeOf(r).level);
  const bands = bandTeams(rows, placeOf, { checked: shaped, clubHasLevels });

  const levelOf = (b: LevelBand<T>, ages: PublicAgeRun<T>[]): PublicLevel<T> => ({
    key: b.key,
    heading: !b.drawn ? null : b.level ? b.level.name : OTHER_TEAMS_BAND,
    anchor: b.drawn ? levelAnchor(b.level?.id ?? null) : null,
    value: b.drawn ? b.level?.id ?? LEVEL_NONE : null,
    ages,
  });
  const runOf = (a: AgeBand<T>, kept: PublicTeamRow<T>[]): PublicAgeRun<T> => {
    // The age group's years are said once, from its teams that play this season; a team between seasons (S4-5) is placed by
    // its latest season, whose years may not be this year's (bandTeams' own `born` would take them).
    const live = new Set(a.rows.filter(r => r.item.live).map(r => placeOf(r.item).age?.born ?? null));
    return {
      key: a.key,
      name: a.age?.name ?? null,
      born: a.age && live.size === 1 ? [...live][0] : null,
      anchor: a.age && !clubHasLevels ? ageAnchor(a.age.id) : null,
      rows: kept,
    };
  };
  // Before checking `bandTeams` gives no age group and calls every row by its full name, so nothing here asks `shaped` again.
  const plain = (r: { item: T; title: string }): PublicTeamRow<T> => ({ item: r.item, title: r.title, marked: false });

  // No pick: every team, in the one order.
  if (pick == null) {
    const levels = bands.map(b => levelOf(b, b.ages.map(a => runOf(a, a.rows.map(plain)))));
    return { shaped, levels, undated: [], places: rows.length };
  }

  // Before checking (rulings r, ah): today's filter — a team with no years always stays, and is counted.
  if (!shaped) {
    const levels = bands
      .map(b => levelOf(b, b.ages
        .map(a => runOf(a, a.rows.filter(r => keepsBornYear(r.item.born, pick)).map(plain)))
        .filter(a => a.rows.length > 0)))
      .filter(l => l.ages.length > 0);
    return { shaped, levels, undated: [], places: levels.reduce((n, l) => n + rowsOf(l.ages).length, 0) };
  }

  // Checked (ruling p): keep an age group with a team for the year, all of it, and mark that team. Teams with no years this
  // season go to their own list after the matches (S4-6); a team with years for other years leaves.
  const levels: PublicLevel<T>[] = [];
  const undated: PublicLevel<T>[] = [];
  let places = 0;
  for (const b of bands) {
    const kept: PublicAgeRun<T>[] = [];
    const later: PublicTeamRow<T>[] = [];
    for (const a of b.ages) {
      const rows = a.rows.map(r => ({ ...plain(r), marked: fitsBornYear(r.item.born, pick) }));
      places += rows.filter(r => r.marked).length;
      if (a.age && rows.some(r => r.marked)) {
        kept.push(runOf(a, rows));
        continue;
      }
      // An age group with no team for the year, or teams whose age can't be read: each row on its own.
      const fit = a.age ? [] : rows.filter(r => r.marked);
      if (fit.length > 0) kept.push(runOf(a, fit));
      // Away from its age group a label says nothing ("Purple"): the row reads its full name.
      later.push(...rows.filter(r => r.item.born.line == null).map(r => ({ ...r, title: placeOf(r.item).name })));
    }
    if (kept.length > 0) levels.push(levelOf(b, kept));
    // The undated teams under their level, as plain rows: no age cell (they say nothing about the year), and no anchor (the
    // level's own band above holds it).
    if (later.length > 0) {
      undated.push({ ...levelOf(b, [{ key: `${b.key}-undated`, name: null, born: null, anchor: null, rows: later }]), anchor: null });
    }
  }
  return { shaped, levels, undated, places };
}
