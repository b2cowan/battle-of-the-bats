'use client';
import { Fragment } from 'react';
import { ChevronDown } from 'lucide-react';
import SheetFrame from './SheetFrame';
import useDetailsOutsideClick from './useDetailsOutsideClick';
import usePhonePillSheet from './usePhonePillSheet';
import { FilterSheetRow, useFilterGroupMember } from './FilterGroup';
import { filterSummary } from '@/lib/filter-summary';
import styles from '../shared/FilterPill.module.css';

/**
 * A checkbox list inside a native `<details>` disclosure — the compact-toolbar counterpart to a
 * row of filter pills, for a control strip that has run out of room for one pill per option
 * (register reading-order ruling, follow-up to P3: seven type-filter pills plus a budget-item
 * dropdown plus a date range no longer fit on one line once the list itself needed to be dense).
 *
 * ⚠ EMPTY SELECTION MEANS "ALL", ALWAYS — there is no separate "All" state to fall out of sync
 * with an empty set. The caller never has to reconcile the two.
 *
 * ⚠ `<details>`, NOT A HAND-ROLLED POPOVER (memory: CollapsibleCard primitive) — free keyboard
 * support, no portal/positioning code, and it closes itself on repeat click. The one thing it
 * doesn't do natively is close on an outside click — `useDetailsOutsideClick`, shared with its
 * single-select sibling `DateRangeDropdown`.
 *
 * ⚖ ON A PHONE THE CHOICES RISE IN THE PORTAL'S SHEET, as `SingleSelectDropdown`'s do (owner 2026-10-18; EVERY tick-box
 * pill since 2026-12-07 — `usePhonePillSheet`). The sheet stays open while boxes are ticked and the list updates behind
 * it. A pill inside a `FilterGroup` is already a row of that sheet, and a greyed pill opens nothing: neither raises one.
 * ⚠ A tick applies while the sheet's Back step still stands, so `onChange` must not navigate: a `router.replace` there
 * can be lost when the sheet closes (`SingleSelectDropdown` holds its pick for that reason).
 */
export default function MultiSelectDropdown({
  label,
  options,
  selected,
  onChange,
  allLabel = 'All',
  restQuiet = false,
  restSelection,
  disabled = false,
  allCount,
}: {
  /** Sits to the left of the summary value — "Show", "Item". */
  label: string;
  /**
   * `swatch` is optional and draws the tag dot before an option's name: `'org'` for a label the
   * organization shares, `'own'` for one the team made.
   *
   * ⚠⚠ A NAMED ROLE, NOT A COLOUR, and that is the point. The first build of this took a raw CSS
   * colour string and the money-tag caller passed fresh `rgba()` literals in — which gave the
   * org-vs-team distinction a SECOND encoding, drifting from the one `TagSearchCombobox` and the
   * row chips already use, and left "only pass this for tags" enforceable by a comment rather than
   * by the compiler (`/simplify`, reuse + altitude lenses, 2026-08-25). The two values map to the
   * same `.tagComboDot*` rules the tag picker draws, so there is one place to change the meaning
   * of blue.
   *
   * ⚠ Do not widen this to brighten up a filter: an option list where colour means nothing is a
   * legend the reader has to invent.
   */
  options: readonly {
    id: string; label: string; swatch?: 'org' | 'own';
    /**
     * How many rows ticking this option would show — quiet, at the row's end. ⚖ THE ONE PLACE A COUNT GOES (Filter
     * Counts D1, owner 2026-10-05): never written into `label`, because everything that repeats the name (the pill,
     * the phone sheet's row) would repeat the count with it. The Awards filter drew it this way first.
     */
    count?: number;
    /** A line above this row: a different kind of choice from the ones before it (the Level pill's Archived). */
    apart?: boolean;
  }[];
  /** Empty = every option, i.e. "All". */
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  allLabel?: string;
  /**
   * QUIET AT REST (owner-ruled 2026-09-02, the Ledger toolbar's Option A fold-in): when the
   * selection IS the control's resting state, the value text hides — "Item ▾", never
   * "Item Every budget item ▾" — because a filter at rest is saying nothing. The moment it
   * narrows it gains its value back AND the olive active tint, so a working filter is MORE
   * visible than before, not less. `restSelection` names what rest means for a control seeded
   * non-empty (the Status pills open on a deliberate subset); omitted, rest = empty ( = all).
   */
  restQuiet?: boolean;
  restSelection?: ReadonlySet<string>;
  /**
   * GREYED (Board Ready Stage 5 Part 2 ruling 13, 2026-11-27: the event window's "Also on these schedules" — a pick is greyed
   * until its row is ticked). The face reads as it would, dimmed, and opens nothing; it is not a tab stop.
   */
  disabled?: boolean;
  /** How many rows the all word shows, at its row's end like any other count. */
  allCount?: number;
}) {
  /* Off its rest: the pill's tint below, and — inside a `FilterGroup` (the Ledgers' phone Filter sheet) — a
     count on the Filter button, with Reset putting it back to rest: a seeded subset where there is one,
     never "All" (Ledger Phone Filter D3, D6). */
  const narrowed = restSelection
    ? !(selected.size === restSelection.size && [...selected].every(id => restSelection.has(id)))
    : selected.size > 0;
  const atRest = restQuiet && !narrowed;
  const group = useFilterGroupMember(label, narrowed, () => onChange(new Set(restSelection ?? [])));
  // ⚠ A greyed pill draws no `<details>`, so the hook waits for it: enabled once at mount, it found nothing to attach to,
  // and a pick that started greyed never closed on an outside click or moved to fit (the event window, 2026-11-29).
  const ref = useDetailsOutsideClick(group?.mode !== 'row' && !disabled);
  const { asSheet, summaryProps, frameProps } = usePhonePillSheet(ref, group == null && !disabled);

  /* One wording for the pill and the phone sheet's row: the choices by name, up to three (Filter Counts D2/D3). */
  const summary = filterSummary(options, selected, allLabel);

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    onChange(next);
  }

  const choices = (
    <>
      <label className={styles.multiSelectOption}>
        <input type="checkbox" checked={selected.size === 0} onChange={() => onChange(new Set())} />
        {allLabel}
        {allCount != null && <span className={styles.multiSelectCount}>{allCount}</span>}
      </label>
      <div className={styles.multiSelectDivider} />
      {options.map((o, i) => (
        <Fragment key={o.id}>
          {o.apart && i > 0 && <div className={styles.multiSelectDivider} />}
          <label className={styles.multiSelectOption}>
            <input type="checkbox" checked={selected.has(o.id)} onChange={() => toggle(o.id)} />
            {o.swatch && (
              <span
                className={`${styles.tagComboDot} ${o.swatch === 'org' ? styles.tagComboDotOrg : styles.tagComboDotOwn}`}
                aria-hidden
              />
            )}
            {o.label}
            {o.count != null && <span className={styles.multiSelectCount}>{o.count}</span>}
          </label>
        </Fragment>
      ))}
    </>
  );

  if (disabled) {
    return (
      <div className={styles.multiSelect} aria-disabled="true">
        <span className={`${styles.multiSelectSummary} ${styles.multiSelectDisabled}`}>
          <span className={styles.multiSelectLabel}>{label}</span>
          <span className={styles.multiSelectValue}>{summary}</span>
          <ChevronDown size={14} aria-hidden />
        </span>
      </div>
    );
  }

  if (group?.mode === 'row') {
    // A row always says what it is set to — the sheet is where a coach reads the whole state at once (Ledger Phone
    // Filter D2) — in the pill's own words.
    return <FilterSheetRow name={label} value={summary} lit={narrowed}>{choices}</FilterSheetRow>;
  }

  return (
    <>
      <details ref={ref} className={styles.multiSelect}>
        <summary
          {...summaryProps}
          data-pill="summary"
          className={`${styles.multiSelectSummary} ${restQuiet && !atRest ? styles.multiSelectActive : ''}`}
        >
          <span className={styles.multiSelectLabel}>{label}</span>
          {!(restQuiet && atRest) && <span className={styles.multiSelectValue}>{summary}</span>}
          <ChevronDown size={14} aria-hidden />
        </summary>
        <div data-pill="panel" className={styles.multiSelectPanel} role="group" aria-label={label}>
          {choices}
        </div>
      </details>
      {/* Beside the `<details>`, never inside it: on a phone it stays closed, and a closed one hides all but its summary. */}
      {asSheet && (
        <SheetFrame label={label} {...frameProps} role="dialog" aria-label={label}>
          <div className={styles.multiSelectSheetList}>{choices}</div>
        </SheetFrame>
      )}
    </>
  );
}
