import type { BracketVerdict } from './champions';

/** The seal window's list: division, tier, and who will be recorded or why nobody will (Stage 8 follow-ups A, ruling A2).
 *  Pure, so the window (a client component) and the seal route share the row's shape. */
export interface SealPreviewRow {
  division: string;
  tierLabel: string | null;
  champion: string | null;
  gap: BracketVerdict['gap'];
}

export function sealPreview(verdicts: readonly BracketVerdict[]): SealPreviewRow[] {
  return verdicts.map(v => ({ division: v.division, tierLabel: v.tierLabel, champion: v.champion?.champion ?? null, gap: v.gap }));
}
