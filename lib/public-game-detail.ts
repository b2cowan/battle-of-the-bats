/** Words and data for the preview game page; no browser or database dependencies. */
import type { Division, Game, PublicTeam, Venue } from './types';
import { bracketRoundInfo, fanRoundLabel } from './playoff-bracket';
import { fanPlaceholder, gameSideNames } from './public-game-row';
import { DEFAULT_GAME_DURATION_MINUTES, gameStartMs, hasNoScoreYet, NO_SCORE_YET, publicGameState } from './game-status';
import { directionsHref } from './family-schedule-format';
import { resolveGameFieldLabel, resolveGameVenueLabel } from './venue-label';
import { formatShortWeekdayDate } from './timezone';
import { formatTime } from './utils';
import { publishedGameTeams } from './public-standings';

export function publicGameRound(game: Game): string {
  if (!game.isPlayoff) return 'Pool play';
  const label = game.roundLabel?.trim() || fanRoundLabel(game.bracketCode);
  return label.replace(/^(?:Grand )?Final(?=$| \(Game 2\)$)/i, 'Championship');
}

/** The stakes line under a playoff game. Exact references within one division/bracket, never another tier's SF1 or
 * SF10. (Stage 8 Part 3b deleted the old game page, the last caller of the old wording and loose matching.) */
export function getPlayoffStakes(game: Game, allGames: Game[]): { text: string; gold: boolean } | null {
  if (!game.isPlayoff || !game.bracketCode) return null;
  const code = game.bracketCode.toUpperCase();
  const myKey = bracketRoundInfo(game.bracketCode).key;
  const winnerReference = (value?: string) => /^Winner\s+(?:of\s+)?(.+)$/i.exec(value?.trim() ?? '')?.[1].toUpperCase() === code;
  const next = allGames.find(other =>
    other.isPlayoff && other.id !== game.id && other.bracketCode &&
    other.divisionId === game.divisionId && (other.bracketId ?? null) === (game.bracketId ?? null) &&
    (winnerReference(other.homePlaceholder) || winnerReference(other.awayPlaceholder)) &&
    bracketRoundInfo(other.bracketCode).key !== myKey,
  );
  if (next?.bracketCode) return { text: `Winner advances to the ${publicGameRound(next)}`, gold: false };
  if (code === 'FIN' || code === 'GF' || code === 'GF2') return { text: 'The winner takes the title', gold: true };
  if (code === 'P3' || code === '3RD') return { text: 'Battling for 3rd place', gold: false };
  if (code.startsWith('CON')) return { text: 'Consolation final', gold: false };
  return null;
}

/** Derived state is part of the new page's signature: kickoff/end can change the face with no score edit. */
const faceSignature = (game: Game, state: string) => `${game.homeScore ?? ''}:${game.awayScore ?? ''}:${game.status}:${state}`;
export function publicGameRefreshSignature(game: Game | null, requireFinalization: boolean, now: Date = new Date(), timeZone?: string): string {
  if (!game) return 'missing';
  return faceSignature(game, publicGameState(game, requireFinalization, now, timeZone));
}

/** Which games a page's signature covers: every game (the Overview), or only the playoffs (the Champions recap draws
 *  nothing until the last final, so a pool score must not re-render it). */
export type ScoresScope = 'all' | 'playoffs';

/** Every visible game's face, its pairing and its time, as one string: a page drawn from these games (the Overview's
 *  "Live now / Latest results", the Champions recap) has something new to show exactly when it changes — a score, a
 *  Final, a game turning live, a bracket slot filled, a reschedule, a game added or withheld (Club Website Stage 6C, S10).
 *  Order-free. Takes the games in the public answer's shape (`schedule-preview`); a server page signs its own read
 *  through `serverScoresSignature`, so the two never differ when nothing changed. */
export function publicScoresSignature(games: readonly Game[], requireFinalization: boolean, scope: ScoresScope = 'all', now: Date = new Date(), timeZone?: string): string {
  return games
    .filter(g => scope === 'all' || g.isPlayoff)
    .map(g => `${g.id}=${publicGameRefreshSignature(g, requireFinalization, now, timeZone)}:${g.homeTeamId ?? ''}:${g.awayTeamId ?? ''}:${g.date ?? ''}:${g.time ?? ''}`)
    .sort()
    .join('|');
}

/**
 * `publicScoresSignature` of a server page's own read, put in the public answer's shape first (`schedule-preview`,
 * lib/public-tournament-data.ts): no games while the Schedule page is off; only published divisions' games; a side whose
 * team is not an accepted team of a published division blanked (`publishedGameTeams` — an unfilled slot, a withdrawn
 * team, a held-back crossover). Otherwise the first check after every open would read as a change.
 */
export function serverScoresSignature(
  read: { games: readonly Game[]; acceptedTeams: readonly { id: string; divisionId: string }[]; divisions: readonly Division[]; scheduleShown: boolean },
  requireFinalization: boolean,
  scope: ScoresScope = 'all',
  timeZone?: string,
): string {
  if (!read.scheduleShown) return publicScoresSignature([], requireFinalization, scope, undefined, timeZone);
  const published = new Set(read.divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  const teamIds = new Set(read.acceptedTeams.filter(t => published.has(t.divisionId)).map(t => t.id));
  return publicScoresSignature(read.games.filter(g => published.has(g.divisionId)).map(g => publishedGameTeams(g, teamIds)),
    requireFinalization, scope, undefined, timeZone);
}

/** Where "Directions" opens: the venue's address, else its name; null when the game has no location at all. */
export function gameDirections(game: Game, venues: Venue[]): string | null {
  const address = venues.find(v => v.id === game.venueId)?.address?.trim();
  return directionsHref(address || resolveGameVenueLabel(game, venues).trim() || null);
}

export function publicGameDetailView(game: Game, { games, teams, divisions, venues, requireFinalization, now = new Date(), timeZone }: {
  games: Game[]; teams: PublicTeam[]; divisions: Division[]; venues: Venue[]; requireFinalization: boolean; now?: Date;
  /** The club's zone (`orgTimeZone(org)`); omitted = Toronto. */
  timeZone?: string;
}) {
  const state = publicGameState(game, requireFinalization, now, timeZone);
  const cancelled = state === 'cancelled';
  const live = state === 'live';
  const hasScore = !cancelled && (live ? !hasNoScoreYet(game) : (state === 'final' || state === 'unofficial') && game.homeScore != null && game.awayScore != null);
  const published = new Set(divisions.filter(d => d.scheduleVisibility === 'published').map(d => d.id));
  const teamNames = new Map(teams.filter(t => t.status === 'accepted' && published.has(t.divisionId)).map(t => [t.id, t.name]));
  const teamIds = { away: game.awayTeamId, home: game.homeTeamId };
  // A side whose team is not public (withheld or removed) reads as its placeholder, and is not a link.
  const knownTeam = (side: 'away' | 'home') => teamNames.has(teamIds[side]) ? teamIds[side] : null;
  const names = gameSideNames({ ...game, homeTeamId: knownTeam('home') ?? '', awayTeamId: knownTeam('away') ?? '' }, id => teamNames.get(id) ?? 'TBD', fanPlaceholder);
  const venue = venues.find(v => v.id === game.venueId);
  const location = resolveGameVenueLabel(game, venues).trim();
  const field = resolveGameFieldLabel(game, venues).trim();
  const stakes = getPlayoffStakes(game, games);
  const start = gameStartMs(game, timeZone);
  const round = publicGameRound(game);
  const division = divisions.find(d => d.id === game.divisionId)?.name ?? 'Division TBD';
  const scores = { away: hasScore ? game.awayScore ?? 0 : null, home: hasScore ? game.homeScore ?? 0 : null };
  return {
    state, cancelled, live, hasScore, round, division,
    stateLabel: live ? 'Live now' : state === 'final' ? 'Final' : state === 'unofficial' ? 'Unofficial' : null,
    time: game.time ? formatTime(game.time) : 'Time TBD',
    date: game.date ? formatShortWeekdayDate(game.date) : 'Date TBD',
    field: field || 'Location TBD',
    address: venue?.address?.trim() || (location && location !== field ? location : null),
    directions: cancelled ? null : gameDirections(game, venues),
    countdown: state === 'upcoming' && start != null && start > now.getTime() ? new Date(start).toISOString() : null,
    noScore: !cancelled && !hasScore ? NO_SCORE_YET : null,
    foot: cancelled ? 'This game will not be played.' : state === 'unofficial' ? 'Not yet confirmed by the organizer' : state === 'final' ? null : stakes?.text ?? null,
    gold: !cancelled && state !== 'unofficial' && Boolean(stakes?.gold),
    sides: (['away', 'home'] as const).map(side => ({
      name: names[side], score: scores[side],
      teamId: knownTeam(side),
      trailing: hasScore && (scores[side] ?? 0) < (scores[side === 'away' ? 'home' : 'away'] ?? 0),
    })),
    // Division and round are said once, on the score card's top line; the game length joins the when-and-where card
    // (Public page layout standard A12 — the side facts list that repeated them went).
    length: `Game length ${game.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES} min`,
    refreshSignature: faceSignature(game, state),
  };
}
