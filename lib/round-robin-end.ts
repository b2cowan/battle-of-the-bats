/**
 * THE GAME THAT ENDS A ROUND ROBIN (Tournament follow-up A2, option C, owner ruling 2026-12-01).
 *
 * A pool game is settled when it is final, forfeited or cancelled (`isSettledPoolGame`). So cancelling or deleting the
 * last open pool game of a division ENDS its round robin: the server puts the playoff teams in from the standings
 * (`fillPlayoffTeamsThenAnnounce`) and "Playoffs are set" can go. Cancel stays one press with Undo, so the organizer is
 * told before pressing, on that one game only:
 *
 * - `roundRobinEndedBy`: the divisions whose round robin these games' going would end while a playoff slot still waits
 *   on the standings — the game window's line (one game) and the rain delay's callout (its planned cancels).
 * - `lastPoolGameLine`: the window's line, with its second half as "Who sees it" says it (nobody told in an unpublished
 *   division, on a plan without alerts or once the division was announced; "once the coin toss is recorded" when
 *   cancelling leaves a toss owed).
 * - `playoffTeamsPutIn`: the line under Reinstate game — this division's round robin is over and a playoff game still
 *   to play holds a team on a standings slot. The page asks it only of a game whose own cancel ended the round robin
 *   AND whose cancel reply said no standings slot is left waiting (`standingsSlotWaiting`, read by the server).
 *
 * Pure + dependency-free for `node --test`.
 */
import { hasPoolResult, isSettledPoolGame } from './playoff-feeds.ts';
import { parseStandingsSlot } from './playoff-bracket.ts';
import { pendingCoinTosses, type CoinTossDivision, type CoinTossGame } from './coin-toss.ts';
import type { StandingsTeamInput } from './tie-breakers.ts';
import type { TournamentSettings } from './types';

/** A game as this module reads it. */
export interface RoundRobinGame {
  id: string;
  divisionId: string | null;
  isPlayoff?: boolean | null;
  status?: string | null;
  homeTeamId?: string | null;
  awayTeamId?: string | null;
  homePlaceholder?: string | null;
  awayPlaceholder?: string | null;
}

/** A playoff game still to play with a side that reads the standings: `filled` asks whether that side holds a team. */
function standingsSide(games: readonly RoundRobinGame[], divisionId: string, filled: boolean): boolean {
  return games.some(g => g.isPlayoff && g.divisionId === divisionId && g.status === 'scheduled' &&
    ([[g.homeTeamId, g.homePlaceholder], [g.awayTeamId, g.awayPlaceholder]] as const)
      .some(([team, ph]) => !!parseStandingsSlot(ph) && !!team === filled));
}

const poolOf = (games: readonly RoundRobinGame[], divisionId: string) =>
  games.filter(g => !g.isPlayoff && g.divisionId === divisionId);

/**
 * The divisions whose round robin ends when these games go (cancelled or deleted), while a playoff game still to play
 * waits on the standings with no team. A game already settled ends nothing.
 */
export function roundRobinEndedBy(goingIds: Iterable<string>, games: readonly RoundRobinGame[]): string[] {
  const going = new Set(goingIds);
  const divisions = new Set(
    games
      .filter(g => going.has(g.id) && !g.isPlayoff && !isSettledPoolGame(g.status) && g.divisionId)
      .map(g => g.divisionId as string),
  );
  return [...divisions].filter(d => {
    const pool = poolOf(games, d);
    // A round robin with no result left (every other game cancelled) decided nothing: the fill waits, so nothing ends.
    return pool.every(g => going.has(g.id) || isSettledPoolGame(g.status))
      && pool.some(g => !going.has(g.id) && hasPoolResult(g.status))
      && standingsSide(games, d, false);
  });
}

/** A playoff game still to play waits on the standings with no team: the cancel's reply says whether any is left. */
export function standingsSlotWaiting(games: readonly RoundRobinGame[], divisionId: string): boolean {
  return standingsSide(games, divisionId, false);
}

/** Who the window's line says is told. */
export type LastPoolGameTell = 'none' | 'told' | 'toldAfterToss';

export interface LastPoolGameDivision extends CoinTossDivision {
  scheduleVisibility?: string | null;
  playoffsAnnouncedAt?: string | null;
}

/** The window's line on the game that would end its division's round robin; null on every other game. */
export function lastPoolGameLine(
  game: RoundRobinGame | null | undefined,
  input: {
    games: readonly (RoundRobinGame & CoinTossGame)[];
    divisions: readonly LastPoolGameDivision[];
    teams: readonly StandingsTeamInput[];
    settings?: TournamentSettings | null;
    canAlertFollowers: boolean;
  },
): { divisionId: string; tell: LastPoolGameTell } | null {
  if (!game || game.isPlayoff || game.status !== 'scheduled' || !game.divisionId) return null;
  const divisionId = game.divisionId;
  if (!roundRobinEndedBy([game.id], input.games).includes(divisionId)) return null;
  const division = input.divisions.find(d => d.id === divisionId);
  // "Playoffs are set" goes once per published division, on a plan with alerts (lib/playoffs-set.ts).
  if (!division || division.scheduleVisibility !== 'published' || !input.canAlertFollowers || division.playoffsAnnouncedAt) {
    return { divisionId, tell: 'none' };
  }
  // A tie the cancel leaves for a coin toss: the moment waits for the toss.
  const after = input.games.map(g => (g.id === game.id ? { ...g, status: 'cancelled' } : g));
  const tossOwed = pendingCoinTosses({ divisions: [division], teams: input.teams, games: after, settings: input.settings }).length > 0;
  return { divisionId, tell: tossOwed ? 'toldAfterToss' : 'told' };
}

/** The division's round robin is over and its playoff teams were put in: a game still to play holds a standings team. */
export function playoffTeamsPutIn(divisionId: string | null | undefined, games: readonly RoundRobinGame[]): boolean {
  if (!divisionId) return false;
  const pool = poolOf(games, divisionId);
  return pool.length > 0 && pool.every(g => isSettledPoolGame(g.status)) && standingsSide(games, divisionId, true);
}
