'use client';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';

/**
 * THE PUBLIC PAGES' DIVISION AND POOL PICKERS — the house pick-one pill, so a phone raises the drawer (owner 2026-12-08,
 * option A; standard R8, PUBLIC_PAGE_LAYOUT_STANDARD.md). One home for Schedule, Standings, Playoffs, Teams, News and
 * Rules; the pill reads the club's colours from the frame's token block, as Born in does.
 *
 * R8's two faces: with `all` ("All divisions", "All pools") the pill NARROWS — square and quiet until used ("Division",
 * then "Division: U11"). Without it the pill picks WHICH list is read (Standings, Playoffs) — rounded, value showing.
 *
 * Draws nothing when there is nothing to pick (owner 2026-12-19).
 */
export default function DivisionPill({ options, value, onChange, all, label = 'Division' }: {
  options: readonly { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
  all?: string;
  label?: string;
}) {
  if (!options.length) return null;
  // A browser dropdown never reported a re-pick of the value it already showed; the pill does. Callers reset the search,
  // the movement arrows or the remembered division on a change, so only a change reaches them.
  const change = (id: string) => { if (id !== value) onChange(id); };
  const rows = options.map(o => ({ id: o.id, label: o.name }));
  return all
    ? <SingleSelectDropdown label={label} labelSuffix=":" restQuiet restValue="" shrink
        options={[{ id: '', label: all }, ...rows]} value={value} onChange={change} />
    : <SingleSelectDropdown label={label} labelSuffix=":" lead shrink options={rows} value={value} onChange={change} />;
}
