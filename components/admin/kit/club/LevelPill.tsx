'use client';
/**
 * THE LEVEL PILL (Team Structure Stage 3b; plan §7 rulings aj, ak; gate drawing tab 3 note 5). One control on Rep teams,
 * Accounting › Teams and a schedule: the levels in the club's order with their team counts, "No level" only when a team has
 * none, "Archived" only when a team is archived (still the way back to Bring back), and no pill at all when there is nothing
 * to narrow (`levelChoices`).
 *
 * SEVERAL AT ONCE (owner 2026-12-07: "all or just 1" was too little): the reporting family's tick-box pill
 * (`MultiSelectDropdown`), quiet at rest, Archived below a line, the boxes in the sheet on a phone. What the ticks show,
 * settle to and keep is in `lib/team-order.ts`. REMEMBERED per club, per person and per screen, on this device
 * (localStorage); a browser that can't remember simply doesn't.
 */
import { useCallback, useMemo, useState } from 'react';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import {
  levelChoices, levelsToRemember, nextLevelPick, offeredTicks, rememberedLevels, rowsForLevels,
  type LevelChoice, type PlaceLevel, type TeamPlace,
} from '@/lib/team-order';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { TEAM_LIST_WORDS as TL } from '@/lib/team-list-words';

const keyOf = (screen: string, orgId: string, userId: string) => `fl-level-pill:${screen}:${orgId}:${userId}`;
const NOTHING_TICKED: ReadonlySet<string> = new Set();

/** A choice's name, on the pill's rows and in the count line. */
export const levelChoiceName = (c: LevelChoice) =>
  c.kind === 'level' ? c.level!.name : c.kind === 'none' ? TW.noLevel : TL.archived;

/**
 * The pill's ticks, remembered. `choices` are the pill's current choices (null while the list loads: the remembered levels
 * are held until they arrive, then kept only where the pill still offers them).
 */
export function useLevelPill(screen: string, orgId: string | null | undefined, userId: string | null | undefined, choices: readonly LevelChoice[] | null) {
  /** What the person ticked on this visit; null = nothing yet (the remembered levels, if any, stand). */
  const [picked, setPicked] = useState<ReadonlySet<string> | null>(null);
  const key = orgId && userId ? keyOf(screen, orgId, userId) : null;
  // Read once per key. The choices are null until the list loads in the browser, so the server's render never uses it.
  const stored = useMemo(() => {
    if (!key) return null;
    try { return localStorage.getItem(key); } catch { return null; }
  }, [key]);

  // Derived, never copied into state: before the choices arrive, All; then the ticks or the remembered levels.
  const value = useMemo(
    () => !choices ? NOTHING_TICKED : picked == null ? rememberedLevels(stored, choices) : offeredTicks(picked, choices),
    [choices, picked, stored],
  );

  const change = useCallback((ticked: ReadonlySet<string>) => {
    const next = nextLevelPick(value, ticked);
    setPicked(next);
    if (!key) return;
    try {
      const keep = levelsToRemember(next);
      if (keep) localStorage.setItem(key, keep);
      else localStorage.removeItem(key);
    } catch { /* no storage: nothing is remembered */ }
  }, [key, value]);

  return [value, change] as const;
}

/**
 * Everything a list needs for its Level pill, in one call: the choices from the rows it holds, the remembered ticks, the rows
 * they show, each choice's count and the unarchived total. `ready` false while the list loads (no choices yet, so nothing is
 * restored against an empty list).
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
  const shown = useMemo(() => rowsForLevels(rows, value, placeOf, isArchived), [rows, value, placeOf, isArchived]);
  const counts = useMemo(() => new Map<string, number>(
    choices.map(c => [c.value, rowsForLevels(rows, new Set([c.value]), placeOf, isArchived).length]),
  ), [rows, choices, placeOf, isArchived]);
  const allCount = useMemo(() => rows.filter(r => !isArchived(r)).length, [rows, isArchived]);
  return { choices, value, change, shown, counts, allCount };
}

export default function LevelPill({ choices, value, onChange, counts, allCount }: {
  choices: readonly LevelChoice[];
  value: ReadonlySet<string>;
  onChange: (next: ReadonlySet<string>) => void;
  /** Teams per choice value. */
  counts: ReadonlyMap<string, number>;
  /** The unarchived total, beside All levels. */
  allCount: number;
}) {
  if (choices.length === 0) return null;
  return (
    <MultiSelectDropdown
      label={TW.level}
      allLabel={TW.allLevels}
      allCount={allCount}
      restQuiet
      phoneSheet
      selected={value}
      onChange={onChange}
      options={choices.map(c => ({
        id: c.value, label: levelChoiceName(c), count: counts.get(c.value) ?? 0, apart: c.kind === 'archived',
      }))}
    />
  );
}
