import { decidedFinalFor, isTournamentPlayoffsComplete, type ChampionGameInput } from './champions';
import type { Division, Game } from './types';

/**
 * THE PRODUCT'S OWN RESULTS — the pure rules (Club Website Stage 8, Session 8B; T12, T14; findings 3, 4). The server
 * (lib/club-trophy-offers.ts) reads the facts; these decide what they say, so the tests can hold them.
 *
 * Which divisions the public sees is NOT decided here: the server asks the one publish gate (lib/public-games.ts
 * publishedDivisionIds) and hands its answer in as `published`, so this file never grows a second copy of the gate (and never
 * pulls the database module into a test).
 */

/** How far back a product result is offered (a year: a season or a tournament the club has just finished). */
export const OFFER_WINDOW_DAYS = 365;

/** What a product result says for one team now (mig 612's fact_seen.standing). */
export type TournamentStanding = 'champions' | 'second' | 'none';
export type LeagueStanding = 'first' | 'first_shared' | 'second' | 'third' | 'none';

/** A tournament's playoff picture: its games, its divisions, the ones the public sees, and whether a champion is shown at all. */
export type Picture = { games: Game[]; divisions: Division[]; published: ReadonlySet<string>; crowned: boolean };

/**
 * A champion is shown only once every playoff game is terminal and NO division is held back (the public champions page's gate,
 * finding 2 / /legal MUST 16; stricter where the two could differ: a held-back division with no playoff games still holds them all).
 */
export function isCrowned(games: ChampionGameInput[], divisions: Array<Pick<Division, 'id'>>, published: ReadonlySet<string>): boolean {
  return divisions.every(d => published.has(d.id)) && games.every(g => g.divisionId != null && published.has(g.divisionId))
    && isTournamentPlayoffsComplete(games, divisions);
}

/** What the top tier's final says about one team in one division now (finding 3: derived; a tied final crowns no one). */
export function tournamentStanding(p: Picture, divisionId: string, teamId: string): TournamentStanding {
  if (!p.crowned || !p.published.has(divisionId)) return 'none';
  const fin = decidedFinalFor(p.games, divisionId);
  if (!fin) return 'none';
  const homeWon = (fin.homeScore ?? 0) > (fin.awayScore ?? 0);
  const winner = homeWon ? fin.homeTeamId : fin.awayTeamId;
  const loser = homeWon ? fin.awayTeamId : fin.homeTeamId;
  return winner === teamId ? 'champions' : loser === teamId ? 'second' : 'none';
}

/** Where one league team stands now, by the standings' own places (finding 4: a shared first is "first_shared"). */
export function leagueStandingOf(rows: ReadonlyArray<{ team: { id: string }; place: number | null; tied: boolean }>, teamId: string): LeagueStanding {
  const r = rows.find(x => x.team.id === teamId);
  if (!r || r.place === null) return 'none';
  if (r.place === 1) return r.tied ? 'first_shared' : 'first';
  return r.place === 2 ? 'second' : r.place === 3 ? 'third' : 'none';
}

/** The house league teams offered from one division's standings: every team at first (a tie offers each; the club decides). */
export function firstPlaces<T extends { team: { id: string }; place: number | null }>(rows: readonly T[]): { rows: T[]; shared: boolean } {
  const first = rows.filter(r => r.place === 1);
  return { rows: first, shared: first.length > 1 };
}

/** What Update makes of a standing: the finish the case should show, or null when there is none to show (Update is not offered). */
export function finishFor(now: TournamentStanding | LeagueStanding): 'champions' | 'second' | 'third' | null {
  if (now === 'champions' || now === 'first' || now === 'first_shared') return 'champions';
  if (now === 'second') return 'second';
  if (now === 'third') return 'third';
  return null;
}
