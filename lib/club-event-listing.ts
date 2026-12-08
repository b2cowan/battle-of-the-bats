/**
 * WHERE A CLUB EVENT IS LISTED — the pure rules and words (Board Ready Stage 5, Part 2 Session 3; mig 565). PURE and
 * client-safe: the window's "Also on these schedules", its footer line, the event page's "Listed on", the routes and the
 * unit tests read one statement of it.
 *
 * Rulings (plan BOARD_READY_PLAN.md §5 Stage 5; E11 2026-11-25; Part 2 Session 1 ruling 13, A 2026-11-27):
 *   · Two tick rows between Shown to and About it: one per house league season running on the event's day (its pick
 *     "Divisions All ▾"), absent when none runs; and "Rep teams" (its pick "Teams All ▾"). Nothing ticked by default; ticking
 *     a row sets it to All. It decides where the event is LISTED, never who may see it (Shown to does).
 *   · The footer adds one line under the field-time line, never joined to it: "Listed on the schedules of all 6 rep teams".
 *   · "All" is read at the time: every running rep team, or every division of the season, including one added later.
 */

/** The event's listing: `null` rep teams = not listed on them; 'all' = every rep team; ids = those teams. */
export type EventListing = {
  repTeams: 'all' | string[] | null;
  seasons: { seasonId: string; divisionIds: 'all' | string[] }[];
};

export const NO_LISTING: EventListing = { repTeams: null, seasons: [] };

/** What the window may offer: the club's running rep teams, and the house league seasons running on the event's day. */
export type ListingOptions = {
  /** The window's read gives each its level, in the club's one order (the team picker standard); the save path reads none. */
  repTeams: ({ id: string; name: string; levelId?: string | null; level?: string | null } & Partial<PickAge>)[];
  seasons: { id: string; name: string; divisions: { id: string; name: string }[] }[];
};

import type { PickAge } from './team-order.ts';
import { joinWithAnd, pluralize } from './utils';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMIT = 500;

/** A listing from a request body, or null when it isn't one (the route's 400). Ids are kept once each, in order. */
export function readListing(body: unknown): EventListing | null {
  if (body === undefined || body === null) return NO_LISTING;
  if (typeof body !== 'object') return null;
  const b = body as { repTeams?: unknown; seasons?: unknown };
  const ids = (v: unknown): string[] | null => {
    if (!Array.isArray(v) || v.length > LIMIT || !v.every(x => typeof x === 'string' && UUID.test(x))) return null;
    return [...new Set(v as string[])];
  };
  let repTeams: EventListing['repTeams'];
  if (b.repTeams === undefined || b.repTeams === null) repTeams = null;
  else if (b.repTeams === 'all') repTeams = 'all';
  else {
    const list = ids(b.repTeams);
    if (!list) return null;
    repTeams = list.length ? list : 'all';
  }
  if (b.seasons !== undefined && !Array.isArray(b.seasons)) return null;
  const seasons: EventListing['seasons'] = [];
  for (const s of (b.seasons ?? []) as unknown[]) {
    if (!s || typeof s !== 'object') return null;
    const { seasonId, divisionIds } = s as { seasonId?: unknown; divisionIds?: unknown };
    if (typeof seasonId !== 'string' || !UUID.test(seasonId)) return null;
    if (seasons.some(x => x.seasonId === seasonId)) continue;
    if (divisionIds === 'all' || divisionIds === undefined || divisionIds === null) { seasons.push({ seasonId, divisionIds: 'all' }); continue; }
    const list = ids(divisionIds);
    if (!list) return null;
    seasons.push({ seasonId, divisionIds: list.length ? list : 'all' });
  }
  return { repTeams, seasons };
}

/** Is anything listed? */
export const isListed = (l: EventListing): boolean => l.repTeams !== null || l.seasons.length > 0;

/** The listing the window may send: only what these options offer (a team that left, a season no longer offered, drop). */
export function listingWithin(l: EventListing, o: ListingOptions): EventListing {
  const teams = new Set(o.repTeams.map(t => t.id));
  let repTeams = l.repTeams;
  if (Array.isArray(repTeams)) {
    const kept = repTeams.filter(id => teams.has(id));
    repTeams = kept.length ? kept : null;
  }
  const seasons = l.seasons.flatMap(s => {
    const season = o.seasons.find(x => x.id === s.seasonId);
    if (!season) return [];
    if (s.divisionIds === 'all') return [s];
    const ids = new Set(season.divisions.map(d => d.id));
    const kept = s.divisionIds.filter(id => ids.has(id));
    return kept.length ? [{ seasonId: s.seasonId, divisionIds: kept }] : [];
  });
  return { repTeams, seasons };
}

/** "9U A, 11U AA and 13U AAA" — up to three by name, else null (the caller says a count). */
const fewNames = (names: readonly string[]): string | null => (names.length && names.length <= 3 ? joinWithAnd(names) : null);

export const LISTING_WORDS = {
  /** The window's section (drawing tab 5). */
  head: 'Also on these schedules',
  hint: 'Where it’s listed. Who can see it is set by Shown to.',
  repTeams: 'Rep teams',
  teams: 'Teams',
  divisions: 'Divisions',
  all: 'All',
  /** (not drawn) No running rep team and no season on the day: the section says so instead of two empty rows. */
  nothing: 'Nowhere to list it yet. No house league season runs on its first day, and no rep team has a season under way.',
  /** (not drawn) A refused save. */
  failed: 'That didn’t save. Try again.',
  loadFailed: 'The schedules didn’t load. Close the window and open it again.',
  /** The event page's fact (drawing tab 5: "Listed on · 2027 House League, all divisions"). */
  factHead: 'Listed on',
} as const;

/** The parts of a listing, in the window's order, named from the options (an id the options don't hold is left out). */
function parts(l: EventListing, o: ListingOptions) {
  const teamName = new Map(o.repTeams.map(t => [t.id, t.name]));
  const rep = l.repTeams === null ? null
    : l.repTeams === 'all' ? { all: true as const, count: o.repTeams.length, names: [] as string[] }
    : { all: false as const, count: l.repTeams.filter(id => teamName.has(id)).length, names: l.repTeams.flatMap(id => teamName.get(id) ?? []) };
  const seasons = l.seasons.flatMap(s => {
    const season = o.seasons.find(x => x.id === s.seasonId);
    if (!season) return [];
    if (s.divisionIds === 'all') return [{ name: season.name, all: true, names: [] as string[] }];
    const divName = new Map(season.divisions.map(d => [d.id, d.name]));
    const names = s.divisionIds.flatMap(id => divName.get(id) ?? []);
    return names.length ? [{ name: season.name, all: false, names }] : [];
  });
  return { rep: rep && (rep.all || rep.count > 0) ? rep : null, seasons };
}

/**
 * The footer's line (ruling 13; drawing tab 5), or null with nothing listed ("the calendar is where every event shows"):
 *   rep teams alone   "Listed on the schedules of all 6 rep teams" · "Listed on the schedules of 3 rep teams" · "Listed on the schedule of 1 rep team"
 *   one season alone  "Listed on all divisions of 2027 House League" · "Listed on 2 divisions of 2027 House League"
 *   more than one     "Listed on 3 rep teams and 2027 House League"
 */
export function listingFootLine(l: EventListing, o: ListingOptions): string | null {
  const p = parts(l, o);
  // /marketing 2026-11-28: one team is "the schedule of" it, and All of one team is "your 1 rep team", never "all 1".
  const repWords = !p.rep ? null
    : p.rep.all ? (p.rep.count === 1 ? 'your 1 rep team' : `all ${p.rep.count} rep teams`)
    : pluralize(p.rep.count, 'rep team');
  const total = (repWords ? 1 : 0) + p.seasons.length;
  if (total === 0) return null;
  if (total === 1 && repWords) return `Listed on the ${p.rep!.count === 1 ? 'schedule' : 'schedules'} of ${repWords}`;
  if (total === 1) {
    const s = p.seasons[0];
    return `Listed on ${s.all ? 'all divisions' : pluralize(s.names.length, 'division')} of ${s.name}`;
  }
  return `Listed on ${joinWithAnd([...(repWords ? [repWords] : []), ...p.seasons.map(s => s.name)])}`;
}

/**
 * The event page's "Listed on" fact: one line per part (never dot-joined), or [] with nothing listed.
 *   "All rep teams" · "Rep teams: 9U A, 11U AA and 13U AAA" · "4 rep teams" · "2027 House League, all divisions" ·
 *   "2027 House League: U7 Rally Cap and U9 Mosquito" · "2027 House League: 4 divisions"
 */
export function listingFactLines(l: EventListing, o: ListingOptions): string[] {
  const p = parts(l, o);
  const out: string[] = [];
  // /marketing 2026-11-28: named teams lead with "Rep teams:", so beside a season's line they never read as its divisions.
  if (p.rep) {
    const few = p.rep.all ? null : fewNames(p.rep.names);
    out.push(p.rep.all ? 'All rep teams' : few ? `Rep teams: ${few}` : pluralize(p.rep.count, 'rep team'));
  }
  for (const s of p.seasons) {
    out.push(s.all ? `${s.name}, all divisions` : `${s.name}: ${fewNames(s.names) ?? pluralize(s.names.length, 'division')}`);
  }
  return out;
}
