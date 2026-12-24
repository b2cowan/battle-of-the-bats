/**
 * lib/club-game-live.ts — THE live rule for a club's own games (rep and house league), Club Website Stage 1 G7 (owner
 * 2026-11-25, A: "one live rule for all three, the tournament's").
 *
 * The window is the tournament's (`lib/game-status.ts` isGameLive): from the scheduled start to the scheduled end plus
 * `LIVE_GRACE_MINUTES`, ended early by the final. A game with no end time runs the platform's one booking length. The two
 * numbers are imported, never restated, so "live" cannot mean two different spans on two programs.
 *
 * A REP game's final is the coach's End game: it writes `result`. A quiet score save in Game-Day Mode writes only the
 * scores (`lib/coach-game-day.ts` QUIET_ALLOWED_FIELDS), so "a score, no result" is a running score, never a finished tie.
 * Reading it as finished was the "T 4–2" defect on the public team page and the family schedule.
 *
 * Pure and dependency-light (no server-only import): a client component renders what it decides.
 */
import { DEFAULT_GAME_DURATION_MINUTES, LIVE_GRACE_MINUTES } from './game-status.ts';
import { orgDayKey } from './timezone.ts';
import { checkWindowOf, type CheckSpan } from './public-score-check.ts';

/** The one spelling of the live word on every club surface (the tournament row's word, `PublicGameRow` STATUS_WORD). */
export const LIVE_NOW = 'Live now';

/** The live window of a club game as instants (and its scheduled end, without the grace), or null when its start cannot
 *  be read. */
export function clubGameWindow(g: { startsAt: string; endsAt?: string | null }): { startMs: number; endMs: number; scheduledEndMs: number } | null {
  const startMs = Date.parse(g.startsAt);
  if (Number.isNaN(startMs)) return null;
  const endParsed = g.endsAt ? Date.parse(g.endsAt) : NaN;
  const scheduledEnd = Number.isNaN(endParsed) || endParsed < startMs
    ? startMs + DEFAULT_GAME_DURATION_MINUTES * 60_000
    : endParsed;
  return { startMs, endMs: scheduledEnd + LIVE_GRACE_MINUTES * 60_000, scheduledEndMs: scheduledEnd };
}

/** Inside the live window right now (the clock alone; the caller says whether the game is over or cancelled). */
export function isInClubGameWindow(g: { startsAt: string; endsAt?: string | null }, now: number = Date.now()): boolean {
  const w = clubGameWindow(g);
  return !!w && now >= w.startMs && now < w.endMs;
}

/**
 * Where a rep game stands, from what the coach has saved and the clock:
 *  · `cancelled` — the coach cancelled it;
 *  · `final`     — End game was pressed (a result is saved), whatever the clock says;
 *  · `live`      — inside its window and not ended: the running score, if any, shows as live;
 *  · `unended`   — past its window with a score but no result (the coach never pressed End game): it is over and reads
 *                  as its score alone, never a result letter nobody saved;
 *  · `coming`    — not started, or past its window with nothing saved (we never invent a 0–0 or call it played).
 */
export type RepGamePhase = 'cancelled' | 'final' | 'live' | 'unended' | 'coming';

export interface RepGameFacts {
  startsAt: string;
  endsAt: string | null;
  status: string;
  result: 'win' | 'loss' | 'tie' | null;
  teamScore: number | null;
  opponentScore: number | null;
}

export function repGamePhase(g: RepGameFacts, now: number = Date.now()): RepGamePhase {
  if (g.status === 'cancelled') return 'cancelled';
  if (g.result !== null) return 'final';
  const w = clubGameWindow(g);
  // Before the start a saved score is not a game under way (Game-Day Mode opens two hours early), nor a finished one.
  if (!w || now < w.startMs) return 'coming';
  if (now < w.endMs) return 'live';
  if (g.teamScore !== null || g.opponentScore !== null) return 'unended';
  return 'coming';
}

/**
 * A newer render that already shows "Final" ignores an older check still saying "Live now": the edge holds a check for up
 * to 5 seconds, so a page rendered fresh can be newer than the check it fetches next. Compares the reads' `asOf`.
 */
export function isNewerGamesRead(incoming: { asOf: string }, shown: { asOf: string }): boolean {
  return Date.parse(incoming.asOf) > Date.parse(shown.asOf);
}

/**
 * WHEN A PAGE CHECKS FOR SCORES (G6, owner 2026-11-25; S7, owner 2026-12-05): from half an hour before the day's first
 * game to the end of the last game's live window — the home's games part and the house league schedule, standings and
 * season page alike — and past that close while a game is still `owed` its result, to two hours after the last scheduled
 * end (`checkWindowOf`, lib/public-score-check.ts). Null on a day with no timed game: nothing checks. (Paused while the
 * tab is hidden is the page's part.)
 */
export function gameDayCheckWindow(games: readonly ClubGameTimes[]): { fromMs: number; toMs: number } | null {
  return checkWindowOf(games.flatMap(clubGameSpan));
}

type ClubGameTimes = { startsAt: string | null; endsAt?: string | null; owed?: boolean };

/** A club game as the check window reads it (lib/public-score-check.ts): none when its start cannot be read. */
export function clubGameSpan(g: ClubGameTimes): CheckSpan[] {
  const w = g.startsAt ? clubGameWindow({ startsAt: g.startsAt, endsAt: g.endsAt }) : null;
  return w ? [{ startMs: w.startMs, scheduledEndMs: w.scheduledEndMs, owed: g.owed === true }] : [];
}

/**
 * A house league page's check window (G6): its season's games on the club's day `now` falls on, a game postponed or
 * cancelled keeping none, and a game still without its score holding the close open (S7). As instants, for the page's
 * refresher; null — the page never checks today.
 */
export function leagueCheckWindow(
  games: readonly { scheduledAt: string | null; endsAt: string | null; status: string; homeScore: number | null; awayScore: number | null }[],
  now: number = Date.now(),
  timeZone?: string,
): { from: string; to: string } | null {
  const today = orgDayKey(new Date(now).toISOString(), timeZone);
  return isoWindow(gameDayCheckWindow(games
    .filter(g => g.scheduledAt && orgDayKey(g.scheduledAt, timeZone) === today && g.status !== 'cancelled' && g.status !== 'postponed')
    .map(g => ({ startsAt: g.scheduledAt, endsAt: g.endsAt, owed: leagueGamePhase(g, now) !== 'final' }))));
}

/** A check window as the instants a page and a check carry. */
export function isoWindow(w: { fromMs: number; toMs: number } | null): { from: string; to: string } | null {
  return w ? { from: new Date(w.fromMs).toISOString(), to: new Date(w.toMs).toISOString() } : null;
}

/** The games read's row facts a house league page's check reads. */
type SeasonRow = { seasonSlug: string | null; day: string; key: string; state: string; startsAt: string | null; endsAt: string | null;
  score: { home: number; away: number } | null };

/** The same window from a check's rows (the refresher's): the season's games today that are still played, a row not yet
 *  Final holding the close open (S7). */
export function seasonCheckWindow(rows: readonly SeasonRow[], seasonSlug: string, today: string): { from: string; to: string } | null {
  return isoWindow(gameDayCheckWindow(rows.filter(r => r.seasonSlug === seasonSlug && r.day === today
    && r.state !== 'cancelled' && r.state !== 'postponed' && r.state !== 'moved')
    .map(r => ({ startsAt: r.startsAt, endsAt: r.endsAt, owed: r.state !== 'final' }))));
}

/**
 * What a house league page shows of its season's games in the check's window, as one string: a check whose string
 * differs from the last one means the page has something new to show (a score, a Final, a game turning live), so it
 * asks the server for a fresh render — and only then (tab 7: a whole-page refresh repeats every one of its reads).
 */
export function seasonGamesFingerprint(rows: readonly SeasonRow[], seasonSlug: string): string {
  return rows
    .filter(r => r.seasonSlug === seasonSlug)
    .map(r => `${r.key}=${r.state}:${r.score ? `${r.score.home}-${r.score.away}` : ''}`)
    .sort()
    .join('\n');
}

/** Is the check on right now? */
export function isGameDayCheckOn(window: { fromMs: number; toMs: number } | null, now: number = Date.now()): boolean {
  return !!window && now >= window.fromMs && now < window.toMs;
}

/**
 * Where a HOUSE-LEAGUE game stands (G7). House league has no running score: its score arrives as a final, so inside the
 * window the row says "Score after the game" (`live`), and once the window has passed with no score it is a result still
 * owed (`noScore`, "No score yet" under Latest results). Final is the shipped schedule's own test (`resultWords`,
 * lib/league-season-calendar.ts): completed with both scores.
 */
export type LeagueGamePhase = 'cancelled' | 'postponed' | 'final' | 'live' | 'noScore' | 'coming';

export function leagueGamePhase(g: {
  scheduledAt: string | null; endsAt: string | null; status: string; homeScore: number | null; awayScore: number | null;
}, now: number = Date.now()): LeagueGamePhase {
  if (g.status === 'cancelled') return 'cancelled';
  if (g.status === 'postponed') return 'postponed';
  if (g.status === 'completed' && g.homeScore !== null && g.awayScore !== null) return 'final';
  const w = g.scheduledAt ? clubGameWindow({ startsAt: g.scheduledAt, endsAt: g.endsAt }) : null;
  if (!w || now < w.startMs) return 'coming';
  return now < w.endMs ? 'live' : 'noScore';
}

/**
 * The two facts a rep schedule row carries (`lib/family-view.ts` FamilyScheduleEntry): is it OVER, and is it LIVE. Only the
 * team's OWN game (`ownGame`: a game the coach keeps, not one copied from a tournament) is ever live by this rule; any other
 * entry is over once something was saved against it, as before, and never live:
 *  · a practice or a multi-day tournament entry;
 *  · a game COPIED from a tournament (`source_tournament_game_id`): the tournament's own rule is its truth, and the copy
 *    carries neither the tournament's game length nor its status, and is refreshed only when a coach opens the schedule —
 *    so the club's window would call a game live that the tournament has finished. (The home drops copies outright, tab 7.)
 *    Its result is set only when the organizer finalizes, so an unconfirmed score reads as the score alone.
 * A cancelled game keeps that rule too: it is struck through, never live.
 */
export function repEntryState(g: RepGameFacts & { ownGame: boolean }, now: number = Date.now()): { completed: boolean; live: boolean } {
  const saved = g.result !== null || g.teamScore !== null || g.opponentScore !== null;
  if (!g.ownGame || g.status === 'cancelled') return { completed: saved, live: false };
  const phase = repGamePhase(g, now);
  return { completed: phase === 'final' || phase === 'unended', live: phase === 'live' };
}
