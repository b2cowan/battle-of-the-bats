import { facilityWordAt } from './sports';
import type { FacilityType } from './types';

/**
 * What one venue's surfaces are called in a sentence, singular: "diamond" · "field" · "court" · "facility" (two kinds or
 * more). Null when nothing says (none recorded, or only Other): the words then use `surfaces`' own fallback
 * (lib/place-closures.ts). Read by the server alone, in a file of its own: the club's public home loads
 * `place-closures`, and must not load the sport tables with it (Club seats Stage 5, name 3).
 */
export function surfaceAt(kinds: readonly (string | null | undefined)[]): string | null {
  const known = kinds.filter((k): k is FacilityType => !!k);
  return known.some(k => k !== 'other') ? facilityWordAt(known, null).toLowerCase() : null;
}
