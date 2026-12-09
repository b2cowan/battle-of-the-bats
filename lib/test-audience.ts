/**
 * "Who is it for?" — which players a test or skill counts for (owner, 2026-12-08: catching tests
 * were listed as "not yet recorded" on players who do not catch).
 *
 * ⚠ It decides what counts as MISSING and who a team count is out of — nothing else. Recording stays
 * open for every player, and a record always shows, whoever it belongs to.
 *
 * A player plays a position when it is one of their **Best** positions (any rank; Never and blank do
 * not count), and pitches when their pitching is switched on. Empty list = everyone, the default.
 * Positions only, never named players: the definition carries into next season and the roster is new
 * each year. Pure module — the sheet, the routes and the reports read the same rule here.
 */
import type { RepRosterPlayer } from './types';
import { playerPositionPrefs } from './lineup-profile';
import { getSportPack, positionLabel } from './sports';
import { pluralize } from './utils';

export interface AudienceOption { code: string; label: string }

export const EVERYONE_LABEL = 'Everyone';

/** The positions this sport can limit to, in field order. Empty = the field is not offered. */
const optionsBySport = new Map<string, AudienceOption[]>();
export function audienceOptions(sport: string | null | undefined): AudienceOption[] {
  const pack = getSportPack(sport);
  let options = optionsBySport.get(pack.id);
  if (!options) {
    options = pack.fieldPositions.map(code => {
      const words = positionLabel(pack, code);
      return { code, label: words.charAt(0).toUpperCase() + words.slice(1) };
    });
    optionsBySport.set(pack.id, options);
  }
  return options;
}

/** The positions one player counts for. */
export function playerAudienceCodes(
  player: Pick<RepRosterPlayer, 'primaryPosition' | 'secondaryPosition' | 'lineupProfile'>,
  sport: string | null | undefined,
): string[] {
  const mound = getSportPack(sport).pitcherPosition;
  const best = playerPositionPrefs(player, mound).preferred;
  return mound && player.lineupProfile?.pitcher ? [mound, ...best] : best;
}

/** What a stored list means for this sport: known codes only, in field order. */
export function effectiveAudience(forPositions: readonly string[] | null | undefined, options: AudienceOption[]): string[] {
  const chosen = new Set(forPositions ?? []);
  return options.filter(o => chosen.has(o.code)).map(o => o.code);
}

/** A stored list read for this team's sport — the one place a route turns it into what the screens use. */
export function audienceForSport(forPositions: readonly string[] | null | undefined, sport: string | null | undefined): string[] {
  return effectiveAudience(forPositions, audienceOptions(sport));
}

/** The same, for a list of definitions read out of the database. */
export function typesForSport<T extends { forPositions: string[] }>(types: readonly T[], sport: string | null | undefined): T[] {
  return types.map(t => ({ ...t, forPositions: audienceForSport(t.forPositions, sport) }));
}

export function isForPlayer(forPositions: readonly string[] | null | undefined, playerCodes: readonly string[]): boolean {
  return !forPositions?.length || forPositions.some(code => playerCodes.includes(code));
}

/** "Everyone" · "Catcher" · up to three names · "4 positions". */
export function audienceLabel(forPositions: readonly string[] | null | undefined, options: AudienceOption[]): string {
  const names = options.filter(o => forPositions?.includes(o.code)).map(o => o.label);
  if (names.length === 0) return EVERYONE_LABEL;
  return names.length > 3 ? pluralize(names.length, 'position') : names.join(', ');
}

/** The positions with a plain, neutral noun; the rest are "players it is for". */
const NOUNS: Readonly<Record<string, string>> = { Pitcher: 'pitcher', Catcher: 'catcher', Shortstop: 'shortstop' };

/**
 * How a count names its denominator: "players" for everyone, "catchers" for one position with a
 * noun, "players it is for" otherwise. `total` picks the singular.
 */
export function audienceWords(forPositions: readonly string[] | null | undefined, options: AudienceOption[], total: number): string {
  const s = total === 1 ? '' : 's';
  if (!forPositions?.length) return `player${s}`;
  const one = forPositions.length === 1 ? options.find(o => o.code === forPositions[0]) : undefined;
  const noun = one && NOUNS[one.label];
  return noun ? `${noun}${s}` : `player${s} it is for`;
}
