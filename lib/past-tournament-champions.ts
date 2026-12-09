import { NAMED_CHAMPIONS } from './champions';
import { pluralize } from './utils';

/**
 * THE PAST TOURNAMENTS LIST'S CHAMPION CELLS — the pure rule (Club Website Stage 8 follow-ups A, ruling A1, owner
 * 2026-12-08). One champion reads as today; two or three are named, one line each, beside their divisions; four or
 * more are counted ("5 divisions" · "8 champions") and the row opens the page that names them all. The champions
 * themselves come from lib/champions.ts (live) or a sealed record's `champions` (mig 618); this only says them.
 */

/** Up to this many champions, the row names each; past it, the row counts them (the Champions crowned notice's own line). */
export const NAMED_PAST_CHAMPIONS = NAMED_CHAMPIONS;

export interface PastChampion {
  division: string;
  tierLabel: string | null;
  champion: string;
}

export type ChampionCells =
  | { kind: 'named'; lines: Array<{ label: string; champion: string }> }
  | { kind: 'counted'; count: number; divisions: string; champions: string }
  | { kind: 'none' };

/** "U13 Tier 1" (one name, no dot: owner 2026-12-08), or "U11" for a division with one bracket. */
export const championLabel = (c: Pick<PastChampion, 'division' | 'tierLabel'>): string =>
  (c.tierLabel ? `${c.division} ${c.tierLabel}` : c.division);

export function championCells(champions: readonly PastChampion[]): ChampionCells {
  if (champions.length === 0) return { kind: 'none' };
  if (champions.length <= NAMED_PAST_CHAMPIONS) {
    return { kind: 'named', lines: champions.map(c => ({ label: championLabel(c), champion: c.champion })) };
  }
  // The divisions the champions came from (a division with a tied final is not one of them, and the line stays true).
  return {
    kind: 'counted',
    count: champions.length,
    divisions: pluralize(new Set(champions.map(c => c.division)).size, 'division'),
    champions: pluralize(champions.length, 'champion'),
  };
}
