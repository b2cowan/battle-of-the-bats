'use client';
/**
 * THE LEVEL PILL (Team Structure Stage 3b; plan §7 rulings aj, ak; gate drawing tab 3 note 5). One control on Rep teams,
 * Accounting › Teams and a schedule: the levels in the club's order with their team counts, "No level" only when a team has
 * none, "Archived" only when a team is archived (still the way back to Bring back), and no pill at all when there is nothing
 * to narrow (`levelChoices`). It is the reporting family's pick-one pill (`SingleSelectDropdown`), quiet at rest.
 *
 * REMEMBERED per club, per person and per screen, on this device (localStorage): a remembered level that has gone reads as
 * All levels without a word; No level and Archived are never remembered. A browser that can't remember simply doesn't.
 */
import { useCallback, useMemo, useState } from 'react';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import {
  LEVEL_ALL, LEVEL_ARCHIVED, LEVEL_NONE, levelChoices, rememberedLevel, rowsForLevel,
  type LevelChoice, type PlaceLevel, type TeamPlace,
} from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { TEAM_LIST_WORDS as TL } from '@/lib/team-list-words';

const keyOf = (screen: string, orgId: string, userId: string) => `fl-level-pill:${screen}:${orgId}:${userId}`;

/**
 * The pill's value, remembered. `choices` are the pill's current choices (empty while the list loads: the remembered value
 * is held until they arrive, then kept only if it is still a level the pill offers).
 */
export function useLevelPill(screen: string, orgId: string | null | undefined, userId: string | null | undefined, choices: readonly LevelChoice[] | null) {
  /** What the person picked on this visit; null = nothing yet (the remembered level, if any, stands). */
  const [picked, setPicked] = useState<string | null>(null);
  const key = orgId && userId ? keyOf(screen, orgId, userId) : null;
  // Read once per key. The choices are null until the list loads in the browser, so the server's render never uses it.
  const stored = useMemo(() => {
    if (!key) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  }, [key]);

  // Derived, never copied into state: before the choices arrive, All; then the pick or the remembered level, and a level
  // that has gone (deleted, its last team moved) reads as All levels without a word.
  const value = !choices ? LEVEL_ALL
    : picked == null ? rememberedLevel(stored, choices)
    : picked === LEVEL_ALL || choices.some(c => c.value === picked) ? picked : LEVEL_ALL;

  const change = useCallback((next: string) => {
    setPicked(next);
    if (!key) return;
    try {
      // Only a level is remembered; All levels, No level and Archived clear it.
      if (next && next !== LEVEL_NONE && next !== LEVEL_ARCHIVED) localStorage.setItem(key, next);
      else localStorage.removeItem(key);
    } catch { /* no storage: nothing is remembered */ }
  }, [key]);

  return [value, change] as const;
}

/**
 * Everything a list needs for its Level pill, in one call: the choices from the rows it holds, the remembered value, the rows
 * the value shows, and each choice's count (All = every unarchived row). `ready` false while the list loads (no choices yet,
 * so nothing is restored against an empty list).
 */
export function useLevelFilter<T>(
  screen: string, orgId: string | null | undefined, userId: string | null | undefined,
  { rows, placeOf, isArchived, levels, ready }: {
    rows: readonly T[]; placeOf: (row: T) => TeamPlace; isArchived: (row: T) => boolean;
    levels: readonly PlaceLevel[]; ready: boolean;
  },
) {
  // Pass module-level placeOf/isArchived (stable), so only the rows and levels recompute these.
  const choices = useMemo(() => levelChoices(rows, placeOf, isArchived, levels), [rows, placeOf, isArchived, levels]);
  const [value, change] = useLevelPill(screen, orgId, userId, ready ? choices : null);
  const shown = useMemo(() => rowsForLevel(rows, value, placeOf, isArchived), [rows, value, placeOf, isArchived]);
  const counts = useMemo(() => new Map<string, number>([
    [LEVEL_ALL, rows.filter(r => !isArchived(r)).length],
    ...choices.map(c => [c.value, rowsForLevel(rows, c.value, placeOf, isArchived).length] as const),
  ]), [rows, choices, placeOf, isArchived]);
  return { choices, value, change, shown, counts };
}

export default function LevelPill({ choices, value, onChange, counts }: {
  choices: readonly LevelChoice[];
  value: string;
  onChange: (next: string) => void;
  /** Teams per choice value, and the unarchived total under `LEVEL_ALL`. */
  counts: ReadonlyMap<string, number>;
}) {
  if (choices.length === 0) return null;
  const n = (v: string) => counts.get(v) ?? 0;
  return (
    <SingleSelectDropdown
      label={TW.level}
      restQuiet
      restValue={LEVEL_ALL}
      value={value}
      onChange={onChange}
      options={[
        { id: LEVEL_ALL, label: TW.allLevels, detail: n(LEVEL_ALL) },
        ...choices.map(c => ({
          id: c.value,
          label: c.kind === 'level' ? c.level!.name : c.kind === 'none' ? TW.noLevel : TL.archived,
          detail: n(c.value),
        })),
      ]}
    />
  );
}
