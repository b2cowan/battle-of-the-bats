/**
 * lib/game-status.ts
 * THE single source of truth for "is this game live?" and "what public state is
 * it in?" on fan-facing tournament surfaces (J6-013). Before this, every surface
 * decided "live" differently — the schedule/dock/game-detail/OG keyed on
 * `status === 'submitted' && date === today` (score-submission state: lit late,
 * never turned off), while the team profile used the OPPOSITE time-window slice,
 * so one game could read LIVE on one screen and a finished tie on another.
 *
 * The model here is time-window driven, not score driven: a game is LIVE when the
 * clock is inside its scheduled window (start … start + duration + grace) and it
 * hasn't been finalized/cancelled — regardless of whether a score has been entered
 * yet. That makes it light on time (even before the first run) and turn OFF when the
 * window passes. Day-boundary math uses the tournament timezone (lib/timezone.ts),
 * not the server's UTC, so it doesn't flip at 8 PM Eastern (J6-056).
 *
 * Public status precedence: cancelled → live → final (completed, or submitted when
 * the org doesn't require finalization) → unofficial (submitted, finalization
 * required, not live) → upcoming.
 */
// Explicit `.ts` extension (repo convention, `allowImportingTsExtensions`) so this module can be
// imported both by the app and directly by a plain Node script under type stripping. That matters
// here more than most: this file is THE definition of "is this game live?", and without it the
// demo's verification scripts had to hand-copy the time window and hope it stayed in step.
import { addCalendarDays, zonedWallClockToUtc } from './timezone.ts';
import { DEFAULT_BOOKING_MINUTES } from './booking-length.ts';
import type { Game, PublicTeam } from './types';

/** Minutes after a game's scheduled end during which it still reads LIVE — covers
 *  extra innings / clock overruns before it settles into its score state. */
export const LIVE_GRACE_MINUTES = 30;

/** Live-window length used when a game carries no per-game duration override — the platform's one
 *  booking length (lib/booking-length.ts), the same number every clash check assumes.
 *  Callers pass `game.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES`. */
export const DEFAULT_GAME_DURATION_MINUTES = DEFAULT_BOOKING_MINUTES;

export type LiveGameInput = {
  status: string;
  date?: string | null;
  time?: string | null;
};

/**
 * Is this game happening right now? Time-window based (tournament-timezone aware),
 * never true for a finalized (`completed`) or `cancelled` game.
 *
 * @param durationMinutes resolved per-game length (caller passes the game's own
 *                        duration, falling back to the tournament default).
 * @param now             injectable for tests; defaults to the current instant.
 * @param timeZone        the club's zone (`orgTimeZone(org)`): a game's naive date + time is the wall clock THERE.
 *                        Omitted = Toronto, as before a club could name its own zone.
 */
export function isGameLive(
  game: LiveGameInput,
  durationMinutes: number,
  now: Date = new Date(),
  timeZone?: string,
): boolean {
  // Finalized, forfeited, or cancelled games are never live — a terminal result
  // beats the time window (forfeit is a terminal app-level status, lib/types.ts).
  if (game.status === 'completed' || game.status === 'forfeit' || game.status === 'cancelled') return false;
  const startMs = gameStartMs(game, timeZone);
  if (startMs == null) return false;
  const endMs = liveEndMs(startMs, durationMinutes);
  const nowMs = now.getTime();
  return nowMs >= startMs && nowMs < endMs;
}

/** When a game that started at `startMs` stops being live by the clock: its length and the grace. Also when it is "over". */
const liveEndMs = (startMs: number, durationMinutes: number) => startMs + (durationMinutes + LIVE_GRACE_MINUTES) * 60_000;

/** The game's scheduled kickoff as epoch milliseconds (tournament-timezone aware),
 *  or null if date/time are missing/malformed. Use for time-aware "next game"
 *  selection so a past-due unscored game stops pinning as NEXT all day (J6-039). */
export function gameStartMs(game: Pick<LiveGameInput, 'date' | 'time'>, timeZone?: string): number | null {
  const iso = zonedWallClockToUtc(game.date, game.time, timeZone);
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

/** True if the game's scheduled start is still in the future (tournament-timezone
 *  aware). Hides the "now" read inside the helper so it stays pure at React render
 *  call sites — pair with a status check for "next game" selection (J6-039). */
export function isGameUpcoming(game: Pick<LiveGameInput, 'date' | 'time'>, now: Date = new Date(), timeZone?: string): boolean {
  const startMs = gameStartMs(game, timeZone);
  return startMs != null && startMs > now.getTime();
}

export type PublicGameState = 'upcoming' | 'live' | 'unofficial' | 'final' | 'cancelled';

/**
 * The one public state a game should render in, consistently, on every fan surface.
 * Pass the org's `requireScoreFinalization` so a submitted-but-unconfirmed score
 * reads "Unofficial" rather than "Final" only where the organizer asked for that
 * extra step.
 */
export function publicGameStatus(
  game: LiveGameInput,
  durationMinutes: number,
  requireFinalization: boolean,
  now: Date = new Date(),
  timeZone?: string,
): PublicGameState {
  if (game.status === 'cancelled') return 'cancelled';
  if (isGameLive(game, durationMinutes, now, timeZone)) return 'live';
  if (game.status === 'completed' || game.status === 'forfeit') return 'final';
  if (game.status === 'submitted') return requireFinalization ? 'unofficial' : 'final';
  return 'upcoming';
}

/** `publicGameStatus` with the game's own length (or the platform's one booking length) — the call every frame-on
 *  surface makes, so none of them repeats the fallback. */
export function publicGameState(
  game: LiveGameInput & { durationMinutes?: number | null },
  requireFinalization: boolean,
  now: Date = new Date(),
  timeZone?: string,
): PublicGameState {
  return publicGameStatus(game, game.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES, requireFinalization, now, timeZone);
}

/** Fan-language label for a public game state — no organizer workflow vocabulary
 *  ("pending", "awaiting finals", "score review") ever reaches a fan (J6-007). */
export function publicGameStatusLabel(state: PublicGameState): string {
  switch (state) {
    case 'live': return 'Live';
    case 'unofficial': return 'Unofficial';
    case 'final': return 'Final';
    case 'cancelled': return 'Cancelled';
    default: return 'Upcoming';
  }
}

/** What a game says while nobody has entered a score — live (never a lone "–", never an invented 0–0; public tournament
 *  pages D2, 2026-10-27), or over with none entered (the app's own pages; owner 2026-12-24: "No score yet", not a second
 *  wording for the same state). One spelling on every fan surface. */
export const NO_SCORE_YET = 'No score yet';

/** Live by the clock with neither side's score entered. */
export function hasNoScoreYet(game: { homeScore?: number | null; awayScore?: number | null }): boolean {
  return game.homeScore == null && game.awayScore == null;
}

/**
 * OVER, AND NOBODY HAS ENTERED A SCORE: the one rule behind "No score yet" on a game whose time has passed (One app C3,
 * ruling 5). Today, the follow card (Discover, Following), Scores and Schedule all ask it, so they cannot give four answers
 * for one game, as they did ("Nothing on this week", "No games yet", an upcoming game, and no word at all). `endMs` is the
 * end of the game's LIVE window (its length plus the grace), so a game is live or over, never both and never neither.
 */
export function isOverUnscored(g: { calledOff: boolean; scored: boolean; endMs: number | null }, nowMs: number): boolean {
  return !g.calledOff && !g.scored && g.endMs != null && nowMs >= g.endMs;
}

/** `isOverUnscored` for a tournament game. One with no time set is over once its day is. A forfeit has its result. */
export function isGameOverUnscored(
  game: LiveGameInput & { durationMinutes?: number | null; homeScore?: number | null; awayScore?: number | null },
  now: Date = new Date(),
  timeZone?: string,
): boolean {
  const startMs = gameStartMs(game, timeZone);
  const endMs = startMs != null
    ? liveEndMs(startMs, game.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES)
    : game.date ? gameStartMs({ date: addCalendarDays(game.date, 1), time: '00:00' }, timeZone) : null;
  return isOverUnscored({
    calledOff: game.status === 'cancelled' || game.status === 'forfeit', scored: !hasNoScoreYet(game), endMs,
  }, now.getTime());
}

export interface TeamGameSelection {
  live: Game | null;
  next: Game | null;
  /** The latest game, when it is over with no score entered; null once a later one has a result. */
  unscored: Game | null;
  lastResult: Game | null;
}

/**
 * For one team's games in a tournament, pick the single most relevant game per
 * bucket — live now, next scheduled, most recent result — mirroring the "my
 * team" precedence (live > next > final) already used on the Schedule/Standings
 * pages, so a followed team never reads a different state on one surface than
 * another (J6-013 in cross-tournament form). `lastResult` includes forfeited
 * games (any terminal, scored state), not just `completed`/`submitted`.
 */
export function selectTeamGames(
  games: Game[],
  teamId: string,
  today: string,
  now: Date = new Date(),
  timeZone?: string,
): TeamGameSelection {
  const teamGames = games
    .filter(g => g.status !== 'cancelled' && (g.homeTeamId === teamId || g.awayTeamId === teamId))
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.time || '').localeCompare(b.time || '');
    });

  const live = teamGames.find(
    g => isGameLive(g, g.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES, now, timeZone),
  ) ?? null;

  const next = teamGames.find(
    g => g.status === 'scheduled' && (gameStartMs(g, timeZone) == null ? g.date >= today : isGameUpcoming(g, now, timeZone)),
  ) ?? null;

  // teamGames is already sorted ascending — the last match in filtered order
  // is the most recent result, no second (descending) sort needed.
  const lastResult = teamGames
    .filter(g =>
      g.status !== 'scheduled' &&
      g.homeScore != null &&
      g.awayScore != null &&
      !isGameLive(g, g.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES, now, timeZone),
    )
    .at(-1) ?? null;

  const lastOver = teamGames.filter(g => g === lastResult || isGameOverUnscored(g, now, timeZone)).at(-1) ?? null;

  return { live, next, unscored: lastOver === lastResult ? null : lastOver, lastResult };
}

/** The opposing team's display name for a game from `teamId`'s perspective — resolved from
 *  the tournament's public team list, falling back to the placeholder slot (e.g.
 *  "Winner of QF1") or null. Shared by every cross-tournament team feed (Following + Scores). */
export function opponentNameFor(game: Game, teamId: string, teams: PublicTeam[]): string | null {
  const isHome = game.homeTeamId === teamId;
  const oppId = isHome ? game.awayTeamId : game.homeTeamId;
  return teams.find(t => t.id === oppId)?.name
    ?? (isHome ? game.awayPlaceholder : game.homePlaceholder)
    ?? null;
}

/** A game's score from `teamId`'s perspective — `my` is teamId's score, `opp` the other side. */
export function teamScoreFor(game: Game, teamId: string): { my: number | null; opp: number | null } {
  const isHome = game.homeTeamId === teamId;
  return {
    my: (isHome ? game.homeScore : game.awayScore) ?? null,
    opp: (isHome ? game.awayScore : game.homeScore) ?? null,
  };
}
