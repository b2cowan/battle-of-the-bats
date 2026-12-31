/** Words and data for the preview game page; no browser or database dependencies. */
import type { Division, Game, PublicTeam, Venue } from './types';
import { bracketRoundInfo, fanRoundLabel } from './playoff-bracket';
import { fanPlaceholder, gameSideNames } from './public-game-row';
import { gameStartMs, hasNoScoreYet, NO_SCORE_YET, publicGameState } from './game-status';
import { gameLengthMinutes } from './booking-length';
import { directionsHref } from './family-schedule-format';
import { feedSidesOf } from './playoff-feeds';
import { resolveGameFieldLabel, resolveGameVenueLabel } from './venue-label';
import { formatShortWeekdayDate, formatWeekdayDate, tournamentToday } from './timezone';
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

/** The games this game's winner goes on to, in another round of the same bracket (`feedSidesOf`, the advancer's own
 *  reading). The same-round one is left out: a Championship's "Game 2" is played only if it is needed. */
function winnerFeeds(game: Game, games: readonly Game[]): Game[] {
  if (!game.isPlayoff || !game.bracketCode) return [];
  const own = bracketRoundInfo(game.bracketCode).key;
  const ids = new Set(feedSidesOf(game, games).filter(f => f.kind === 'winner').map(f => f.game.id));
  return games.filter(g => ids.has(g.id) && bracketRoundInfo(g.bracketCode ?? '').key !== own);
}

/** THE game a playoff winner plays next (One app C4: the game page, and the bracket's round cards). Null when there is
 *  none, or when it was called off. */
export function winnerNextGame(game: Game, games: readonly Game[]): Game | null {
  return winnerFeeds(game, games).find(g => g.status !== 'cancelled') ?? null;
}

/**
 * What a playoff game decides, on a phone's game page (One app C4-A, ruled 2026-12-30): "The winner plays in the
 * Championship, 7:46 p.m." The day is said only when it is not this game's own; a time not set yet is left out. A next
 * game that was called off says nothing (there is nothing true to promise); anything else is the shared stakes line.
 */
export function winnerNextLine(game: Game, games: Game[]): { text: string; gold: boolean } | null {
  if (winnerFeeds(game, games).length === 0) return getPlayoffStakes(game, games);
  const next = winnerNextGame(game, games);
  if (!next) return null;
  const day = next.date && next.date !== game.date ? ` on ${formatShortWeekdayDate(next.date)}` : '';
  const time = next.time ? `, ${formatTime(next.time)}` : '';
  return { text: `The winner plays in the ${publicGameRound(next)}${day}${time}`, gold: false };
}

/** Derived state is part of the new page's signature: kickoff/end can change the face with no score edit. */
export function publicGameRefreshSignature(game: Game | null, requireFinalization: boolean, now: Date = new Date(), timeZone?: string): string {
  if (!game) return 'missing';
  return `${game.homeScore ?? ''}:${game.awayScore ?? ''}:${game.status}:${publicGameState(game, requireFinalization, now, timeZone)}`;
}

/**
 * What moves on a game's own page while it is open: its face, its day, time, place and teams, whether
 * its day is today, and the game its winner plays next (One app C4-A: that line would otherwise go stale on an open
 * page). `games` is every game of the public answer (`schedule-preview`), which the server page reads too.
 */
export function publicGamePageSignature(games: readonly Game[], gameId: string, requireFinalization: boolean, now: Date = new Date(), timeZone?: string): string {
  const game = games.find(g => g.id === gameId) ?? null;
  const face = publicGameRefreshSignature(game, requireFinalization, now, timeZone);
  if (!game) return face;
  const next = winnerNextGame(game, games);
  return [face, game.date, game.time, game.date === tournamentToday(now, timeZone) ? 'today' : '', game.awayTeamId, game.homeTeamId,
    game.venueId, game.venueFacilityId, game.location, next?.id, next?.date, next?.time].map(v => v ?? '').join('|');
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

/** What a phone's game page leads with (One app C4, ruled 2026-12-30 "by moment"): the time and place until there is a
 *  score, then the score; a cancelled game says so first. */
export type GameLead = 'time' | 'score' | 'cancelled';

export function publicGameDetailView(game: Game, { games, teams, divisions, venues, requireFinalization, tournament, now = new Date(), timeZone }: {
  games: Game[]; teams: PublicTeam[]; divisions: Division[]; venues: Venue[]; requireFinalization: boolean; now?: Date;
  /** The event, for its own game length (`gameLengthMinutes`, the one chain the calendar files read too). */
  tournament?: { settings?: { game_duration_minutes?: number | null } | null } | null;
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
  const gameDivision = divisions.find(d => d.id === game.divisionId);
  const division = gameDivision?.name ?? 'Division TBD';
  const minutes = gameLengthMinutes(game.durationMinutes, gameDivision?.settings?.game_duration_minutes, tournament?.settings?.game_duration_minutes);
  const scores = { away: hasScore ? game.awayScore ?? 0 : null, home: hasScore ? game.homeScore ?? 0 : null };
  const directions = cancelled ? null : gameDirections(game, venues);
  const time = game.time ? formatTime(game.time) : 'Time TBD';

  // ── A phone's page, by moment (One app C4-A) ──
  const today = tournamentToday(now, timeZone);
  const isToday = game.date === today;
  // Begun by the clock; a game with no time set has begun once its day is behind us.
  const started = start != null ? start <= now.getTime() : Boolean(game.date) && game.date < today;
  const day = game.date ? formatWeekdayDate(game.date) : 'Date TBD';
  const dateLine = isToday ? `Today, ${day}` : day;
  const over = hasScore && !live;
  const next = cancelled || over ? null : winnerNextLine(game, games);
  const foot = cancelled ? 'This game will not be played.' : state === 'unofficial' ? 'Not yet confirmed by the organizer' : state === 'final' ? null : stakes?.text ?? null;
  const moment = {
    lead: (cancelled ? 'cancelled' : hasScore ? 'score' : 'time') as GameLead,
    dateLine, longDate: day,
    // Under the score: a game being played keeps its time first; a finished one is read by its day.
    when: over
      ? { main: dateLine, sub: [game.time && time, field].filter(Boolean).join(', ') || null }
      : { main: `${time}, ${isToday ? 'today' : day}`, sub: `${minutes}-minute game` },
    /** The field and address row, with Directions: gone once the game is over (its field is in the line above). */
    showPlace: !over,
    noScore: started && !cancelled && !hasScore ? NO_SCORE_YET : null,
    note: state === 'unofficial' ? foot : next?.text ?? null,
    noteGold: Boolean(next?.gold),
    /** Add to calendar: only while there is a day to keep free. */
    calendar: !cancelled && !hasScore && !started && Boolean(game.date),
  };
  return {
    state, cancelled, live, hasScore, round, division, minutes, moment,
    stateLabel: live ? 'Live now' : state === 'final' ? 'Final' : state === 'unofficial' ? 'Unofficial' : null,
    time,
    date: game.date ? formatShortWeekdayDate(game.date) : 'Date TBD',
    field: field || 'Location TBD',
    address: venue?.address?.trim() || (location && location !== field ? location : null),
    directions,
    /** Where it is, in one line for a calendar entry or a message; null when no place is set. */
    place: [...new Set([location || field, venue?.address?.trim()].filter(Boolean))].join(', ') || null,
    countdown: state === 'upcoming' && start != null && start > now.getTime() ? new Date(start).toISOString() : null,
    noScore: !cancelled && !hasScore ? NO_SCORE_YET : null,
    foot,
    gold: !cancelled && state !== 'unofficial' && Boolean(stakes?.gold),
    sides: (['away', 'home'] as const).map(side => ({
      name: names[side], score: scores[side],
      teamId: knownTeam(side),
      trailing: hasScore && (scores[side] ?? 0) < (scores[side === 'away' ? 'home' : 'away'] ?? 0),
    })),
    // Division and round are said once, on the score card's top line; the game length joins the when-and-where card
    // (Public page layout standard A12 — the side facts list that repeated them went).
    length: `Game length ${minutes} min`,
  };
}
