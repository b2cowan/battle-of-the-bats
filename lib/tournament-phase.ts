/**
 * Tournament operational phase (derived — NOT a stored status).
 * See design_decisions.md 2026-06-03.
 *
 *  draft     — status 'draft' (setup; site preview-only)
 *  open      — status 'active' AND not game-day (site + registration live, games not started)
 *  gameday   — status 'active' AND game-day (games underway)
 *  completed — status 'completed'
 *  archived  — status 'archived'
 *
 * Game-day boundary = within event dates OR the first game has started — `isGameDay()` below, the
 * one rule. The "first game started" half needs game data: the dashboard's API reads its games, and
 * the admin tournaments list sends `first_game_started`, which the event header, the context strip and
 * the help drawer read from the tournament context.
 */

// Explicit `.ts` extensions (repo convention) so this module — and everything that depends on it,
// notably the public-page visibility rules — stays importable from a plain Node test or script.
import type { TournamentFormat } from './types.ts';
import { tournamentToday } from './timezone.ts';

export type TournamentPhase = 'draft' | 'open' | 'gameday' | 'completed' | 'archived';

/**
 * Every tournament style the product knows, in picker order, with the words a customer reads.
 * ONE list for the setup wizard, the org sign-up wizard, Event settings and its confirm dialog —
 * the two wizards used to carry identical copies of the card list, which is how a third card
 * would have reached one and not the other.
 */
export const TOURNAMENT_FORMAT_OPTIONS: ReadonlyArray<{ value: TournamentFormat; title: string; desc: string }> = [
  { value: 'round_robin_playoffs', title: 'Round robin + playoffs', desc: 'Teams play a round robin, then a bracket seeded from the standings.' },
  { value: 'playoff_only', title: 'Bracket only', desc: 'No round robin — seed teams straight into a playoff bracket.' },
  { value: 'exhibition', title: 'Exhibition', desc: 'Games and standings, no playoff bracket — for a scrimmage day or an exhibition weekend.' },
];

export const TOURNAMENT_FORMAT_VALUES: ReadonlyArray<TournamentFormat> = TOURNAMENT_FORMAT_OPTIONS.map(o => o.value);

export function isTournamentFormat(value: unknown): value is TournamentFormat {
  return typeof value === 'string' && (TOURNAMENT_FORMAT_VALUES as readonly string[]).includes(value);
}

/** The picker title for a format — what the settings summary and the confirm dialog print. */
export function tournamentFormatLabel(format: TournamentFormat): string {
  return TOURNAMENT_FORMAT_OPTIONS.find(o => o.value === format)?.title ?? TOURNAMENT_FORMAT_OPTIONS[0].title;
}

/**
 * The longer, settings-page description of a format — a fuller sentence than the picker card's
 * `desc` (which stays compact for the three-across grid), including settings-specific guidance
 * (Exhibition's mentions the Hide Standings switch). A `Record` over every `TournamentFormat` —
 * not a ternary chain — so a fourth format is a TypeScript error here until it gets a sentence,
 * rather than silently falling through to whichever branch happened to be the `else`.
 */
const TOURNAMENT_FORMAT_SETTINGS_DESCRIPTIONS: Record<TournamentFormat, string> = {
  round_robin_playoffs: 'Teams play a round robin, then the top teams advance to a playoff bracket seeded from the standings.',
  playoff_only: 'No round robin — the event starts straight with a playoff bracket. You seed teams into the first round yourself (manually or randomized) when you build the bracket.',
  exhibition: 'No playoffs — every game is a stand-alone game. Standings still run; hide the Standings page under Public pages if you don’t want a table.',
};

export function tournamentFormatSettingsDescription(format: TournamentFormat): string {
  return TOURNAMENT_FORMAT_SETTINGS_DESCRIPTIONS[format];
}

type HasFormat = { settings?: { format?: TournamentFormat | string | null } | null } | null | undefined;

/**
 * Structural format of a tournament; defaults to the standard round robin → playoffs flow.
 * Validated, not trusted: an unknown stored value (a typo, a value from a newer build) reads as
 * the default rather than as whichever branch happened to be the `else`.
 */
export function getTournamentFormat(tournament?: HasFormat): TournamentFormat {
  const raw = tournament?.settings?.format;
  return isTournamentFormat(raw) ? raw : 'round_robin_playoffs';
}

/**
 * The two questions every surface actually asks. `isPlayoffOnly()` used to be the only one, and
 * eleven call sites read "not bracket-only" as "has a round robin AND a bracket" — true for one
 * format, false for Exhibition. Ask the question you mean:
 *
 *  - hasRoundRobin — there is a pool-play stage, so standings exist and the Round-Robin
 *    Generator applies. False only for bracket-only.
 *  - hasPlayoffs   — the event ends in a bracket, so the Playoffs stage, the bracket builders and
 *    "the bracket is decided" apply. False only for Exhibition.
 */
export function hasRoundRobin(tournament?: HasFormat): boolean {
  return getTournamentFormat(tournament) !== 'playoff_only';
}

export function hasPlayoffs(tournament?: HasFormat): boolean {
  return getTournamentFormat(tournament) !== 'exhibition';
}

/**
 * The tournament-create flow's settings PATCH body for a non-default style, or `null` when the
 * default (round robin + playoffs) needs no write. Shared by the setup wizard and the org
 * sign-up wizard so the decision of "what counts as non-default, and what to write" lives in
 * exactly one place — the two wizards used to each carry their own copy of this guard, which is
 * exactly how a third style could reach one door's write and not the other's (see
 * TOURNAMENT_FORMAT_OPTIONS above). Each wizard still makes its own request with its own local
 * fetch helper and query-string variable — this only centralizes the decision, not the I/O.
 */
export function tournamentFormatCreatePatch(
  format: TournamentFormat | undefined,
): { settings: { format: TournamentFormat } } | null {
  if (!format || format === 'round_robin_playoffs') return null;
  return { settings: { format } };
}

/**
 * "Ready to finalize" — every non-cancelled game is in a terminal state AND, for a format that
 * ends in a bracket, at least one playoff game exists (so a round robin whose bracket isn't built
 * yet never trips it early — DASHBOARD_COMPLETION_GUIDANCE_PLAN, decision #2). An Exhibition has
 * no bracket to wait for: every game resolved IS finished, on the day. Pure so the rule is pinned
 * by a unit test rather than by the dashboard's render.
 */
export function isReadyToFinalize(opts: {
  isActive: boolean;
  totalGames: number;
  resolvedGames: number;
  playoffGamesTotal: number;
  hasPlayoffs: boolean;
}): boolean {
  const { isActive, totalGames, resolvedGames, playoffGamesTotal, hasPlayoffs: endsInBracket } = opts;
  if (!isActive) return false;
  if (!(totalGames > 0 && resolvedGames >= totalGames)) return false;
  return endsInBracket ? playoffGamesTotal > 0 : true;
}

/** Date-only game-day signal: today falls within the tournament's start–end window. */
export function isWithinEventDates(
  startDate?: string | null,
  endDate?: string | null,
  today?: string,
  /** The club's zone (`orgTimeZone(org)`), for the "today" this works out itself. Omitted = Toronto. */
  timeZone?: string,
): boolean {
  if (!startDate || !endDate) return false;
  const day = today ?? tournamentToday(undefined, timeZone);
  return day >= startDate && day <= endDate;
}

/**
 * A tournament is "in progress": published (`active`) and today, in the tournament's own zone, falls within its event
 * dates. THE gate for live checking on every public score surface, server pages and browser parts alike (moved here from
 * lib/follow.ts in Club Website Stage 6C so the server pages stop restating it). Tournament-local date, not UTC —
 * otherwise this flips false after ~8 PM Eastern on the final evening, killing the dock + live checking during
 * championship play (J6-056).
 */
export function isTournamentInProgress(
  tournament: { startDate?: string | null; endDate?: string | null; status?: string | null } | null | undefined,
  timeZone?: string,
): boolean {
  return !!tournament && tournament.status === 'active' && isWithinEventDates(tournament.startDate, tournament.endDate, undefined, timeZone);
}

/** The one fact about a game the game-day rule reads — each caller maps its own rows onto it. */
export type GameStartFact = { status: string | null; date: string | null; time: string | null };

/**
 * The "first game has started" half of the game-day rule: a game that is not cancelled has a score
 * submitted or final, or its scheduled start (in the tournament's zone) has passed.
 */
export function hasFirstGameStarted(
  games: Iterable<GameStartFact>,
  now: { date: string; time: string },
): boolean {
  for (const g of games) {
    if (g.status === 'cancelled') continue;
    if (g.status === 'submitted' || g.status === 'completed') return true;
    if (g.date != null && (g.date < now.date || (g.date === now.date && g.time != null && g.time <= now.time))) return true;
  }
  return false;
}

/**
 * THE game-day rule (Tournament admin redesign G1, 2026-09-29): an event is on game day while today
 * falls within its dates OR its first game has started — so it stays there after the last date, while
 * scores are finalized, until it is marked complete. The dashboard's API and the admin tournaments list
 * (which feeds the event header's chip) both ask this function, so the header and the board can no
 * longer disagree; before, the header used the dates alone and said "Open" after the last day.
 */
export function isGameDay(opts: {
  startDate?: string | null;
  endDate?: string | null;
  firstGameStarted: boolean;
  today?: string;
  timeZone?: string;
}): boolean {
  // A single-day event may store no end date: it ends on its start date (the coach chip and the
  // dates-passed rule below read it the same way), so the day itself is game day.
  return isWithinEventDates(opts.startDate, opts.endDate ?? opts.startDate, opts.today, opts.timeZone) || opts.firstGameStarted;
}

export function resolvePhase(opts: { status?: string | null; isGameDay: boolean }): TournamentPhase {
  const { status, isGameDay } = opts;
  if (status === 'archived') return 'archived';
  if (status === 'completed') return 'completed';
  if (status === 'draft') return 'draft';
  // active (or anything else) → split by game-day
  return isGameDay ? 'gameday' : 'open';
}

/**
 * THE phase an organizer-facing chrome (header chip, context strip, phone bar) shows. `resolvePhase`
 * over the game-day rule, plus one more fact: an ACTIVE event whose dates have passed is still on
 * game day — it was never "Open" again. Only the organizer marking it complete ends it (owner ruling
 * 2026-10-21: the organizer's status is the single source of truth, read by the coach portal's chips
 * too). Before, an event whose dates had passed with no game ever started fell through to "Open", while
 * the coach site said "Complete". `isGameDay` itself is untouched — the dashboard's board still tells
 * "dates passed, scores to finalize" apart from a live day.
 */
export function resolveEventPhase(opts: {
  status?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  firstGameStarted: boolean;
  today?: string;
  timeZone?: string;
}): TournamentPhase {
  const today = opts.today ?? tournamentToday(undefined, opts.timeZone);
  const end = opts.endDate ?? opts.startDate;
  const datesPassed = Boolean(end) && today > (end as string);
  return resolvePhase({ status: opts.status, isGameDay: isGameDay(opts) || datesPassed });
}

export const PHASE_LABEL: Record<TournamentPhase, string> = {
  draft: 'Draft',
  open: 'Open',
  // "Game day", not "Live" (/marketing, Tournament admin redesign G1): the phase now runs past the last
  // date while scores are finalized, when nothing is literally live. "Live" means one game, right now.
  gameday: 'Game day',
  completed: 'Completed',
  archived: 'Archived',
};
