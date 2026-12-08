/**
 * THE TROPHY CASE PAGE'S RULES (Club Website Stage 8, Session 8C-1; plan §7 T1, T5–T7, T20; the drawing's tabs 2–4). Pure: the
 * public page, its server read and the tests share them. The order and the search are the club tab's own
 * (lib/club-trophies-rules.ts), so the two lists never disagree. The words live in lib/club-trophies-words.ts.
 *
 * ⚖ The page shows only what the club put on its site (state `on_site`): never a hidden row, never an offer or a coach's answer.
 * ⚖ T7: club-level pictures only. A team's own count shows only inside "By team", and NOTHING here orders teams by a count:
 *   teams are listed in name order inside their age group (a guard test reads this file for a sort by count).
 * ⚖ "All time" is never said: the earliest year in the case is ("Every season since 2017").
 * ⚖ "By team" (owner 2026-12-07, 8C settle-before-code): one team is one SAVED name inside its saved age group. A team whose
 *   name stays the same keeps every year together; a renamed team's years stand under the name each trophy was saved with.
 *   Nothing here reads a team record (finding 1).
 */
import { compareTeamNames } from './team-order';
import { compareInSeason, compareTrophies, searchMatcher, type TrophyFinish, type TrophyLevel } from './club-trophies-rules';

/** What the public read hands the page, and nothing more (no staff, no hidden reason, no source id, no fact seen). */
export type PublicTrophy = {
  id: string;
  year: number;
  /** The day it was won (mig 611), or null when the club gave only the year. */
  wonOn: string | null;
  teamName: string;
  ageGroup: string | null;
  teamLevel: string | null;
  event: string;
  eventLevel: TrophyLevel;
  where: string | null;
  finish: TrophyFinish;
  finishText: string | null;
  /** One of the product's own results the club approved (T12: "From our results"); never who added it. */
  fromResults: boolean;
  /** 8C-2 (T10): the address of its News post's page, only while that post is on the site right now; else null. The link's words
   *  are fixed ("Story"), never the post's title, excerpt or photo. */
  story: string | null;
};

// ── Bands (tab 4) ───────────────────────────────────────────────────────────────────────────────────────────────

/** The list's four bands: national, regional and provincial share the top one. */
export const TROPHY_BANDS = ['top', 'league', 'tournament', 'house_league'] as const;
export type TrophyBand = (typeof TROPHY_BANDS)[number];

export const trophyBand = (level: TrophyLevel): TrophyBand =>
  (level === 'national' || level === 'regional' || level === 'provincial' ? 'top' : level);

/** A headline title (T5): Champions at provincial and up. */
export const isHeadline = (t: Pick<PublicTrophy, 'finish' | 'eventLevel'>): boolean =>
  t.finish === 'champions' && trophyBand(t.eventLevel) === 'top';

/** The tournament band folds after this many rows: twelve at a desk, six on a phone (the drawing's tabs 2 and 3). */
export const TOURNAMENT_FOLD = { desk: 12, phone: 6 } as const;
/** The headline band shows the newest six, then "All N headline titles" (T5). */
export const HEADLINE_SHOWN = 6;

/**
 * Inside one team ("By team", owner 2026-12-07 after 8A): each season in the order it happened, earliest first; inside a year
 * the dated trophies by their day, then the undated ones (no month is made up for them), each in the season's own order.
 */
export function compareInTeam(a: PublicTrophy, b: PublicTrophy): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.wonOn && b.wonOn && a.wonOn !== b.wonOn) return a.wonOn < b.wonOn ? -1 : 1;
  if (!!a.wonOn !== !!b.wonOn) return a.wonOn ? -1 : 1;
  return compareInSeason(a, b);
}

/** Every headline title in the page's one order: newest first, then the level, the age group and the team. */
export const headlineTitles = (rows: readonly PublicTrophy[]): PublicTrophy[] => rows.filter(isHeadline).sort(compareTrophies);

// ── The filters (T6) ────────────────────────────────────────────────────────────────────────────────────────────

/** The event filter: every event, or one band (the drawing's "Provincial and up", League, Tournament, House league). */
export type PublicFilter = { season: number | 'all'; band: TrophyBand | 'all'; age: string | 'all'; q: string };

/** The rows a filter keeps, in the page's one order (newest season first, then the season's own order). */
export function filterPublic(rows: readonly PublicTrophy[], f: PublicFilter): PublicTrophy[] {
  const matches = searchMatcher(f.q);
  return rows.filter(r => (f.season === 'all' || r.year === f.season)
    && (f.band === 'all' || trophyBand(r.eventLevel) === f.band)
    && (f.age === 'all' || r.ageGroup === f.age)
    && matches(r)).sort(compareTrophies);
}

/** The age chips: every age group the case holds, in the club's one team order ("U9" before "U13"). */
export function ageGroupsIn(rows: readonly PublicTrophy[]): string[] {
  return [...new Set(rows.map(r => r.ageGroup).filter((a): a is string => !!a))].sort(compareTeamNames);
}

/** The seasons the picker offers, newest first: every year the case holds. */
export const seasonsIn = (rows: readonly Pick<PublicTrophy, 'year'>[]): number[] =>
  [...new Set(rows.map(r => r.year))].sort((a, b) => b - a);

/**
 * The season the page opens on (T6: "this season"): this year when the case holds anything from it, else its newest season, so
 * a club in January (or one whose last trophy was two years ago) never opens on an empty list.
 */
export function openingSeason(rows: readonly Pick<PublicTrophy, 'year'>[], thisYear: number): number | 'all' {
  const seasons = seasonsIn(rows);
  if (seasons.length === 0) return 'all';
  return seasons.includes(thisYear) ? thisYear : seasons[0];
}

/** The earliest year in the case: what "since" names (never "all time"). Null for an empty case. */
export const sinceYear = (rows: readonly Pick<PublicTrophy, 'year'>[]): number | null =>
  rows.length ? rows.reduce((m, r) => Math.min(m, r.year), Infinity) : null;

/** By season: each season, newest first, and inside it the bands in T3's order, empty ones left out. One pass over rows
 *  already in the page's order (`filterPublic`). */
export type SeasonGroup = { year: number; bands: { band: TrophyBand; rows: PublicTrophy[] }[] };
export function bySeason(sorted: readonly PublicTrophy[]): SeasonGroup[] {
  const years = new Map<number, Map<TrophyBand, PublicTrophy[]>>();
  for (const r of sorted) {
    const bands = years.get(r.year) ?? new Map<TrophyBand, PublicTrophy[]>();
    years.set(r.year, bands);
    const band = trophyBand(r.eventLevel);
    const list = bands.get(band);
    if (list) list.push(r); else bands.set(band, [r]);
  }
  return [...years].map(([year, bands]) => ({
    year, bands: TROPHY_BANDS.filter(b => bands.has(b)).map(band => ({ band, rows: bands.get(band)! })),
  }));
}

// ── The club's record (T7) ──────────────────────────────────────────────────────────────────────────────────────

export type MedalCount = { champions: number; second: number; third: number; other: number };

export function medalCount(rows: readonly Pick<PublicTrophy, 'finish'>[]): MedalCount {
  const c: MedalCount = { champions: 0, second: 0, third: 0, other: 0 };
  for (const r of rows) c[r.finish] += 1;
  return c;
}

/** One season's bar: its titles (Champions), split into headline titles and the rest. */
/** A season’s bar: its titles (headline or other) and how many placings it holds at all (0 = a year the case skips). */
export type SeasonBar = { year: number; headline: number; other: number; placings: number };

/** Every season from the earliest in the case to the newest, oldest first, empty years included (a bar of 0), so the strip
 *  reads as time. Titles only: a second or a third is in the medal count, not the strip (the drawing). */
export function seasonBars(rows: readonly PublicTrophy[]): SeasonBar[] {
  if (rows.length === 0) return [];
  const years = rows.map(r => r.year);
  const first = Math.min(...years);
  const last = Math.max(...years);
  const bars = new Map<number, SeasonBar>();
  for (let y = first; y <= last; y++) bars.set(y, { year: y, headline: 0, other: 0, placings: 0 });
  for (const r of rows) {
    const bar = bars.get(r.year)!;
    bar.placings += 1;
    if (r.finish !== 'champions') continue;
    if (isHeadline(r)) bar.headline += 1; else bar.other += 1;
  }
  return [...bars.values()];
}

// ── By team ─────────────────────────────────────────────────────────────────────────────────────────────────────

export type TeamGroup = { key: string; teamName: string; rows: PublicTrophy[]; count: MedalCount };
export type AgeBand = { ageGroup: string | null; teams: TeamGroup[] };

/**
 * "By team": the age groups in the club's one order (a team saved with no age group last), and inside each the teams by their
 * saved name, A to Z. Never by a count. Only teams with a trophy in the rows given (the filters already applied).
 */
export function byTeam(rows: readonly PublicTrophy[]): AgeBand[] {
  const bands = new Map<string, Map<string, PublicTrophy[]>>();
  for (const r of rows) {
    const ageKey = r.ageGroup ?? '';
    const teams = bands.get(ageKey) ?? new Map<string, PublicTrophy[]>();
    bands.set(ageKey, teams);
    const mine = teams.get(r.teamName);
    if (mine) mine.push(r); else teams.set(r.teamName, [r]);
  }
  const ages = [...bands.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : compareTeamNames(a, b)));
  return ages.map(age => ({
    ageGroup: age || null,
    teams: [...bands.get(age)!]
      .map(([teamName, mine]) => ({ key: `${age}\u0000${teamName}`, teamName, rows: mine.sort(compareInTeam), count: medalCount(mine) }))
      .sort((a, b) => compareTeamNames(a.teamName, b.teamName)),
  }));
}

// ── The About row (T1, T20) ─────────────────────────────────────────────────────────────────────────────────────

/** What About's row needs: how many rows, how many titles, and the earliest year. */
export type TrophyDoor = { placings: number; titles: number; since: number };

/** The door, or null: an empty case shows nothing on About (T1). */
export const trophyDoorShows = (d: TrophyDoor | null | undefined): d is TrophyDoor => !!d && d.placings > 0;
