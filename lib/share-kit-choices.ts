/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB'S POSTER CHOICES (Club Website poster choices, session 9E; owner rulings 2026-12-18; drawing
 * CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html tabs 2 and 3). A house league season's poster only: the tryout poster has none.
 *
 *   ticked at first   price, season dates, divisions, the early bird (while one runs), sponsors     (asks 3, 6)
 *   unticked          the season's description
 *   always on it      the headline, the sign-up dates and the code (not choices; build finding 3)
 *   the club's line   up to 90 characters, printed as typed: NEVER checked, filtered or refused (owner 2026-12-18)
 *
 * Kept with the season (`league_seasons.poster_choices`, mig 664; ask 5). A missing or unreadable choice reads as its
 * default, so every season made before mig 664 opens with the defaults. A tick only matters for a fact the season page
 * shows: a fact it doesn't show is never offered (its row is missing, not greyed), whatever is stored (build finding 2).
 *
 * Pure: the window, the route and a test share it.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { joinWithAnd, spelledCount } from './utils';
import type { PosterGave } from './share-kit-plan';

export type { PosterGave } from './share-kit-plan';

export interface PosterChoices {
  price: boolean;
  dates: boolean;
  divisions: boolean;
  description: boolean;
  earlyBird: boolean;
  sponsors: boolean;
  ownLine: string;
}
export const OWN_LINE_MAX = 90;
export const POSTER_CHOICE_DEFAULTS: Readonly<PosterChoices> = Object.freeze({
  price: true, dates: true, divisions: true, description: false, earlyBird: true, sponsors: true, ownLine: '',
});
const TICKS = ['price', 'dates', 'divisions', 'description', 'earlyBird', 'sponsors'] as const;
type Tick = typeof TICKS[number];
/** The stored keys (snake_case, as the table's other jsonb columns). */
const STORED: Record<Tick, string> = {
  price: 'price', dates: 'dates', divisions: 'divisions', description: 'description', earlyBird: 'early_bird', sponsors: 'sponsors',
};

/** One line, at most 90 characters: a line break becomes a space (the poster gives it one line). Nothing else changes. */
export function ownLineOf(v: unknown): string {
  if (typeof v !== 'string') return '';
  // Line breaks become a space (one line on paper); other invisible control characters go, since the database cannot
  // hold some of them. The words themselves are never touched (owner 2026-12-18).
  const line = v.replace(/[\r\n\t]+/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').slice(0, OWN_LINE_MAX);
  // The cap can split an emoji in two: drop the half left at the end.
  return /[\ud800-\udbff]$/.test(line) ? line.slice(0, -1) : line;
}

/** The stored choices (the column's jsonb), each missing or unreadable one read as its default. */
export function posterChoicesOf(stored: unknown): PosterChoices {
  const o = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored as Record<string, unknown> : {};
  const out: PosterChoices = { ...POSTER_CHOICE_DEFAULTS };
  for (const t of TICKS) if (typeof o[STORED[t]] === 'boolean') out[t] = o[STORED[t]] as boolean;
  out.ownLine = ownLineOf(o.own_line);
  return out;
}

/** The choices as the column stores them (every key written, so a later change of default never moves a saved poster). */
export function posterChoicesRow(c: PosterChoices): Record<string, boolean | string> {
  const row: Record<string, boolean | string> = {};
  for (const t of TICKS) row[STORED[t]] = c[t];
  row.own_line = ownLineOf(c.ownLine);
  return row;
}

/** The choices a save sends, or null when the body isn't a whole set of choices. */
export function posterChoicesFromBody(body: unknown): PosterChoices | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const o = body as Record<string, unknown>;
  if (!TICKS.every(t => typeof o[t] === 'boolean')) return null;
  // The line is part of every save: one left out would otherwise erase what the club wrote.
  if (typeof o.ownLine !== 'string') return null;
  const out: PosterChoices = { ...POSTER_CHOICE_DEFAULTS };
  for (const t of TICKS) out[t] = o[t] as boolean;
  out.ownLine = ownLineOf(o.ownLine);
  return out;
}

/** The choices on the window's addresses (`show=price,dates…&own=…`): the preview and the download carry the same set
 *  (build finding 1), so a download made before the save lands still prints what the window shows. */
export function posterChoicesQuery(c: PosterChoices): string {
  const q = new URLSearchParams({ show: TICKS.filter(t => c[t]).join(',') });
  if (c.ownLine) q.set('own', c.ownLine);
  return q.toString();
}

/** The choices an address carries, or null when it carries none (then the season's saved choices apply). */
export function posterChoicesFromQuery(q: URLSearchParams): PosterChoices | null {
  const show = q.get('show');
  if (show == null) return null;
  const on = new Set(show.split(','));
  const out: PosterChoices = { ...POSTER_CHOICE_DEFAULTS };
  for (const t of TICKS) out[t] = on.has(t);
  out.ownLine = ownLineOf(q.get('own'));
  return out;
}

/** A division as the season page lists it: its name, and its birth years as the page words them ("Born 2017–2018"). */
export interface PosterDivision { name: string; born: string | null }

/** What the season page shows that the poster can carry, each worded as the poster prints it. A fact the page doesn't show
 *  is null (or no divisions). */
export interface SeasonPosterFacts {
  /** "$165 – $175": only when every division has a price, as the page shows it. The regular price: the early bird is its own
   *  row, with its end date, so the paper stays right after it ends. */
  price: string | null;
  /** "Sat, Jan 9 to Sat, Mar 27": the page's two season dates, in the poster's date style (as its Sign up by). */
  dates: string | null;
  divisions: PosterDivision[];
  /** "Four divisions, born 2011–2018": the divisions' one line when they won't fit (ask 4). */
  divisionsSummary: string;
  description: string | null;
}

/** "Four divisions, born 2011–2018" · "Four divisions" (when the page shows no years to join). `bornSpan` is the page's own
 *  lower-case birth-years phrase for the whole span ("born 2011–2018"), or null. */
export function divisionsSummary(count: number, bornSpan: string | null): string {
  const head = `${spelledCount(count)} division${count === 1 ? '' : 's'}`;
  return bornSpan ? `${head}, ${bornSpan}` : head;
}

/** What the window lists: the choices' rows and their quiet second lines. Only a house league season's answer carries it. */
export interface PosterChoicesOffer {
  price: string | null;
  dates: string | null;
  /** "Four, each with its birth years" · "Four" · null = no divisions. */
  divisions: string | null;
  description: string | null;
  /** The early bird's phrase while one runs, else null (a ghost row). */
  earlyBird: string | null;
  /** The season's sponsors' names (the first three print). */
  sponsors: string[];
  /** The fact that is always on it: "Sign up by" · "Sign up" · null. */
  always: string | null;
}

/** The window's quiet second line for the divisions row. */
export function divisionsRowLine(divisions: readonly PosterDivision[]): string | null {
  if (divisions.length === 0) return null;
  const n = spelledCount(divisions.length);
  return divisions.every(d => d.born) ? `${n}, each with its birth years` : n;
}

const inches = (q: number) => (q === 2.5 ? '2½' : q === 2.75 ? '2¾' : String(q));

/** The one sentence under the preview (the drawing's `fold()`; /marketing may polish), or null when nothing gave way. */
export function posterGaveSentence(g: PosterGave | undefined, summary: string): string | null {
  if (!g) return null;
  const bits: string[] = [];
  if (g.code < 3) bits.push(`the code prints a little smaller (${inches(g.code)} inches)`);
  if (g.tight) bits.push('the gaps are a little tighter');
  if (g.shrank) bits.push('the words print a little smaller');
  if (g.folded) bits.push(`the divisions share one line (“${summary}”)`);
  if (g.descOneLine) bits.push('the description is cut to one line');
  if (g.belowFloor) bits.push('some words are too small to read well from a few metres');
  if (bits.length === 0) return null;
  return `To fit everything, ${joinWithAnd(bits)}. Untick something to give them room back.`;
}
