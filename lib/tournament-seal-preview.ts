import type { BracketVerdict } from './champions';
import { standingsSwitchedOff } from './sealed-record-public.ts';

/** The seal window's list: division, tier, and who will be recorded or why nobody will (Stage 8 follow-ups A, ruling A2).
 *  Pure, so the window (a client component) and the seal route share the row's shape. */
export interface SealPreviewRow {
  division: string;
  tierLabel: string | null;
  champion: string | null;
  gap: BracketVerdict['gap'];
}

/** What the public record would hold back if sealed now: the window says it while the club can still act. */
export interface SealHeldBack {
  /** Divisions whose schedule isn't published, by name. A completed tournament's publish state is locked. */
  divisions: string[];
  standingsOff: boolean;
  /** An archived tournament has no screen until it is brought back, so the way to act on either is longer. */
  archived: boolean;
}

export function sealHeldBack(
  tournament: { status: unknown; hiddenPages: unknown },
  divisions: ReadonlyArray<{ id: string; name: string }>,
  published: ReadonlySet<string>,
): SealHeldBack {
  return {
    divisions: divisions.filter(d => !published.has(d.id)).map(d => d.name),
    standingsOff: standingsSwitchedOff(tournament.hiddenPages),
    archived: tournament.status === 'archived',
  };
}

export function sealPreview(verdicts: readonly BracketVerdict[]): SealPreviewRow[] {
  return verdicts.map(v => ({ division: v.division, tierLabel: v.tierLabel, champion: v.champion?.champion ?? null, gap: v.gap }));
}
