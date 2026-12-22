import { mayWriteSite } from './public-site-rules';
import { compareTeamNames } from './team-order';
import { isCalendarDate } from './timezone';

/**
 * THE TROPHY CASE'S RULES (Club Website Stage 8, Session 8A; plan §7 T2–T4, T13, T16, T20; mig 609). Pure: the club's tab, the
 * server and the tests read the same rules. The words live in lib/club-trophies-words.ts.
 *
 * ⚖ Importance is a finish × an event level (T2). The six levels are fixed, in this order (T3); a club cannot add one. A finish
 * is Champions, Second, Third, or another finish in the club's words (T4).
 * ⚖ A trophy is a SAVED COPY: the team's name, age group and level as they were that year. Nothing here reads a team.
 * ⚖ No field names a player, an MVP, a captain or a roster (/legal MUST 2; a guard test scans this file and the table).
 */

export const TROPHY_LEVELS = ['national', 'regional', 'provincial', 'league', 'tournament', 'house_league'] as const;
export type TrophyLevel = (typeof TROPHY_LEVELS)[number];
export const TROPHY_FINISHES = ['champions', 'second', 'third', 'other'] as const;
export type TrophyFinish = (typeof TROPHY_FINISHES)[number];

/** The database's lengths (mig 609 CHECKs), so the window stops typing where the save would refuse. */
export const TROPHY_MAX = { team: 100, age: 40, level: 60, event: 120, where: 120, finishText: 40, reason: 200 } as const;
/** Add several: one event, at most this many teams in one save. */
export const SEVERAL_MAX = 30;
/** The first year the window takes: the database’s own floor (mig 609 CHECK), so the two never disagree. */
export const TROPHY_FIRST_YEAR = 1900;

/** Who keeps the trophy case: whoever writes the club's public site (an owner, a club admin or — Club seats Stage 3, ruling 4, owner
 *  2026-12-21 — a Website and announcements holder, who opens it; T1), never the News and Photos holder alone. The tab's row and
 *  the page read this; the route's door is the site editor's own (`publicSiteEditor(req, { write: true })`), the same rule. */
export const mayKeepTrophyCase = ({ role, capabilities, limited, opensSite }: {
  role: string | null | undefined;
  capabilities?: Record<string, boolean> | null;
  limited?: boolean;
  opensSite: boolean;
}): boolean => opensSite && mayWriteSite({ role, capabilities, limited });

export const isTrophyLevel = (v: unknown): v is TrophyLevel => typeof v === 'string' && (TROPHY_LEVELS as readonly string[]).includes(v);
export const isTrophyFinish = (v: unknown): v is TrophyFinish => typeof v === 'string' && (TROPHY_FINISHES as readonly string[]).includes(v);

/** The last year a trophy takes: next year, so a season named for the year it ends can be entered the autumn before. */
export const trophyLastYear = (thisYear: number): number => thisYear + 1;

/** The days the date field takes for a typed year (mig 611 CHECK: a calendar year either side), never past today. A year
 *  still being typed bounds nothing but today. */
export function trophyDayBounds(year: string, today: string): { min?: string; max: string } {
  const y = readYear(year, Number(today.slice(0, 4)));
  if (y === null) return { max: today };
  const last = `${y + 1}-12-31`;
  return { min: `${y - 1}-01-01`, max: last < today ? last : today };
}

// ── Reading what the window sent ───────────────────────────────────────────────────────────────────────────────

export type TrophyField = 'year' | 'team' | 'age' | 'teamLevel' | 'event' | 'eventLevel' | 'finish' | 'finishText' | 'where' | 'wonOn' | 'reason' | 'teams';
/** `row` names the team row in Add several the refusal is about (absent for the event's own fields, or a single trophy). */
export type TrophyInputRefusal = { ok: false; code: 'missing' | 'too_long' | 'bad' | 'future' | 'off_year'; field: TrophyField; row?: number };

/** A trimmed string, null when empty, 'too_long' past `max`. Anything that is not a string is empty. A control
 *  character (a stray NUL from a paste, which the database refuses outright) reads as a space. */
export function cleanText(v: unknown, max: number): string | null | 'too_long' {
  const s = typeof v === 'string' ? v.replace(/\p{Cc}/gu, ' ').replace(/\s+/g, ' ').trim() : '';
  if (s === '') return null;
  return s.length > max ? 'too_long' : s;
}

export type TeamCopy = { teamName: string; ageGroup: string | null; teamLevel: string | null };
export type EventPart = { year: number; wonOn: string | null; event: string; eventLevel: TrophyLevel; where: string | null };
export type FinishPart = { finish: TrophyFinish; finishText: string | null };

/** The year: a whole number from 1900 to next year. */
export function readYear(v: unknown, thisYear: number): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{4}$/.test(v.trim()) ? Number(v) : NaN;
  return Number.isInteger(n) && n >= TROPHY_FIRST_YEAR && n <= trophyLastYear(thisYear) ? n : null;
}

/** The event once (Add, and the top of Add several): year, the day if the club says it, event, its level, where. `today` is
 *  the club's day (YYYY-MM-DD): a trophy is never dated after it. */
export function readEventPart(raw: Record<string, unknown>, today: string): { ok: true; value: EventPart } | TrophyInputRefusal {
  const year = readYear(raw.year, Number(today.slice(0, 4)));
  if (year === null) return { ok: false, code: raw.year == null || raw.year === '' ? 'missing' : 'bad', field: 'year' };
  let wonOn: string | null = null;
  if (raw.wonOn != null && raw.wonOn !== '') {
    if (typeof raw.wonOn !== 'string' || !isCalendarDate(raw.wonOn)) return { ok: false, code: 'bad', field: 'wonOn' };
    if (raw.wonOn > today) return { ok: false, code: 'future', field: 'wonOn' };
    if (Math.abs(Number(raw.wonOn.slice(0, 4)) - year) > 1) return { ok: false, code: 'off_year', field: 'wonOn' };
    wonOn = raw.wonOn;
  }
  const event = cleanText(raw.event, TROPHY_MAX.event);
  if (event === null) return { ok: false, code: 'missing', field: 'event' };
  if (event === 'too_long') return { ok: false, code: 'too_long', field: 'event' };
  if (!isTrophyLevel(raw.eventLevel)) return { ok: false, code: raw.eventLevel ? 'bad' : 'missing', field: 'eventLevel' };
  const where = cleanText(raw.where, TROPHY_MAX.where);
  if (where === 'too_long') return { ok: false, code: 'too_long', field: 'where' };
  return { ok: true, value: { year, wonOn, event, eventLevel: raw.eventLevel, where } };
}

/** A finish: one of the four; another finish needs the club's words, and only it keeps them (T4). */
export function readFinishPart(raw: Record<string, unknown>): { ok: true; value: FinishPart } | TrophyInputRefusal {
  if (!isTrophyFinish(raw.finish)) return { ok: false, code: raw.finish ? 'bad' : 'missing', field: 'finish' };
  if (raw.finish !== 'other') return { ok: true, value: { finish: raw.finish, finishText: null } };
  const text = cleanText(raw.finishText, TROPHY_MAX.finishText);
  if (text === null) return { ok: false, code: 'missing', field: 'finishText' };
  if (text === 'too_long') return { ok: false, code: 'too_long', field: 'finishText' };
  return { ok: true, value: { finish: 'other', finishText: text } };
}

/** A team typed in the club's words (or an edit of the saved copy): a name, and its age group and level if the club gives them. */
export function readTypedTeam(raw: Record<string, unknown>): { ok: true; value: TeamCopy } | TrophyInputRefusal {
  const teamName = cleanText(raw.teamName, TROPHY_MAX.team);
  if (teamName === null) return { ok: false, code: 'missing', field: 'team' };
  if (teamName === 'too_long') return { ok: false, code: 'too_long', field: 'team' };
  const ageGroup = cleanText(raw.ageGroup, TROPHY_MAX.age);
  if (ageGroup === 'too_long') return { ok: false, code: 'too_long', field: 'age' };
  const teamLevel = cleanText(raw.teamLevel, TROPHY_MAX.level);
  if (teamLevel === 'too_long') return { ok: false, code: 'too_long', field: 'teamLevel' };
  return { ok: true, value: { teamName, ageGroup, teamLevel } };
}

// ── The list ───────────────────────────────────────────────────────────────────────────────────────────────────

/** What the club's list needs of a row (the server's TrophyDeskRow carries more). */
export type TrophyListRow = {
  id: string; year: number; wonOn: string | null; teamName: string; ageGroup: string | null; teamLevel: string | null;
  event: string; eventLevel: TrophyLevel; finish: TrophyFinish; finishText: string | null; where: string | null;
};

const levelRank = (l: TrophyLevel) => TROPHY_LEVELS.indexOf(l);
const finishRank = (f: TrophyFinish) => TROPHY_FINISHES.indexOf(f);

/**
 * The one order (drawing tab 4): newest season first; inside a season, the event level in T3's order; inside a level, Champions,
 * Second, Third, then another finish; then by age group ("U9" before "U13"), then the team's name, then the event. Never by a
 * count across teams (T7: no team is ranked against another).
 */
export function compareTrophies(a: TrophyListRow, b: TrophyListRow): number {
  return (b.year - a.year) || compareInSeason(a, b);
}

/** Inside one season: the event level, the finish, the age group, the team's name, the event (the public page's bands and
 *  its By team list use it too). */
export function compareInSeason(a: TrophyListRow, b: TrophyListRow): number {
  return (levelRank(a.eventLevel) - levelRank(b.eventLevel))
    || (finishRank(a.finish) - finishRank(b.finish))
    || compareTeamNames(a.ageGroup ?? '', b.ageGroup ?? '')
    || compareTeamNames(a.teamName, b.teamName)
    || compareTeamNames(a.event, b.event);
}

export type TrophyFilter = { season: number | 'all'; level: TrophyLevel | 'all'; finish: TrophyFinish | 'all'; q: string };

/** Search: every word typed must be in the team's name, age group, level, the event or where (case and accents aside). */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}+/gu, '').toLowerCase();
const searchWords = (q: string): string[] => fold(q).split(/\s+/).filter(Boolean);
const matchesWords = (r: TrophyListRow, words: readonly string[]): boolean => {
  if (words.length === 0) return true;
  const hay = fold([r.teamName, r.ageGroup, r.teamLevel, r.event, r.where, r.finishText].filter(Boolean).join(' '));
  return words.every(w => hay.includes(w));
};
export const matchesSearch = (r: TrophyListRow, q: string): boolean => matchesWords(r, searchWords(q));
/** A search read once, for a whole list: every word typed must be in the row (the club's tab and the public page). */
export function searchMatcher(q: string): (r: TrophyListRow) => boolean {
  const words = searchWords(q);
  return r => matchesWords(r, words);
}

/** The rows a filter keeps, in the one order. The search's words are read once, not once per row. */
export function filterTrophies<R extends TrophyListRow>(rows: readonly R[], f: TrophyFilter): R[] {
  const matches = searchMatcher(f.q);
  return rows
    .filter(r => (f.season === 'all' || r.year === f.season)
      && (f.level === 'all' || r.eventLevel === f.level)
      && (f.finish === 'all' || r.finish === f.finish)
      && matches(r))
    .sort(compareTrophies);
}

/** The seasons the picker offers: this year, and every year the case holds, newest first. */
export function trophySeasons(rows: readonly Pick<TrophyListRow, 'year'>[], thisYear: number): number[] {
  return [...new Set([thisYear, ...rows.map(r => r.year)])].sort((a, b) => b - a);
}
