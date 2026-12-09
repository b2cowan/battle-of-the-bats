'use client';
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import SheetFrame from './SheetFrame';
import useDetailsOutsideClick from './useDetailsOutsideClick';
import usePhonePillSheet, { afterSheetBack } from './usePhonePillSheet';
import { FilterSheetRow, useFilterGroupMember } from './FilterGroup';
import { filterSummary } from '@/lib/filter-summary';
import { PICK_FIND_FROM, PICK_FIND_NONE, PICK_FIND_PLACEHOLDER, findMatches, findWords } from '@/lib/pick-find';
import { firstUncovered, headTick, headedRuns, headedSummary, isCovered, subRuns, tickBox, tickHeading, tickOf, type SubHeading } from '@/lib/pick-headings';
import PickRowName from '../shared/PickRowName';
import { claimEscape } from './escapeOwnership';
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
 * can be lost when the sheet closes (`SingleSelectDropdown` holds its pick for that reason). A caller whose choice lives
 * in the address writes it in `onClosed`, which waits for that Back step (Team Structure Stage 4, the public Level pill).
 *
 * ⚖ HEADINGS THAT TICK (the team picker standard — Team Structure Stage 3b item 4, ruled A 2026-12-07): options with a
 * `group` sit under its heading, and the heading carries a tick that takes every choice under it (a dash when only some
 * are; `lib/pick-headings.ts`, shared with the permit and schedule tick list). A whole level reads as its name on the
 * pill. With `headId` the heading's tick stores the level itself and its choices show as covered (New schedule's rules).
 * Options with no `group` render as before. ⚖ TYPE TO FIND past `PICK_FIND_FROM` choices (`findable`); headings lose
 * their tick while someone is typing, and the All row steps aside.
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
  findable = false,
  headCount,
  onClosed,
  face = 'pill',
  fieldClassName,
  labelledBy,
  describedBy,
}: {
  /**
   * `field`: a field in a form, as `SingleSelectDropdown`'s is — the closed box is the portal's own select class
   * (`fieldClassName`), says its value even at rest ("Everyone"), and is read as the label `labelledBy` names, then the
   * value. The list, the phone's sheet and the rows are the pill's own.
   */
  face?: 'pill' | 'field';
  fieldClassName?: string;
  labelledBy?: string;
  describedBy?: string;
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
    /** Its heading's words (a team's level); consecutive options share one heading, which ticks them all. */
    group?: string;
    /** The id a heading's tick stores when the list saves the level itself (every option under it carries the same one). */
    headId?: string;
    /** A second heading inside `group`, with its own tick (a team's age group — owner 2026-12-08). `row`: what the row
     *  shows in place of `label`, when its headings say the rest. `find`: more words Type to find matches. */
    sub?: SubHeading; row?: string; find?: string;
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
  /** A search row on top once the list passes `PICK_FIND_FROM` choices (every team list — the team picker standard). */
  findable?: boolean;
  /** Quiet words at a heading's end: how many choices are under it ("11 teams"). */
  headCount?: (n: number) => string;
  /**
   * The list has closed: the computer's panel at once, the phone's sheet once its Back step has landed (`afterSheetBack`).
   * Where a choice that lives in the address is written (the club site's Level pill, Team Structure Stage 4): never in
   * `onChange`, which lands while the sheet still stands. Never called for a pill that is a row of a `FilterGroup` sheet.
   * `viaSheet`: it was the phone's sheet, whose Back step has just been walked back, so the caller must not ADD a history
   * entry (replace, never push): Chrome skips one added that way, and Back would jump past the whole site.
   */
  onClosed?: (viaSheet: boolean) => void;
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
  const headId = useId();
  const summaryId = useId();

  /* Type to find. What is typed lasts while the list is open; closing it starts the next opening clean. */
  const [find, setFind] = useState('');
  const [sheetWas, setSheetWas] = useState(asSheet);
  if (sheetWas !== asSheet) {
    setSheetWas(asSheet);
    if (!asSheet) setFind('');
  }
  // The latest `onClosed`, for the wait below (it may outlive the render that started it).
  const onClosedRef = useRef(onClosed);
  useEffect(() => { onClosedRef.current = onClosed; });
  const sheetSeen = useRef(false);
  useEffect(() => {
    if (asSheet) { sheetSeen.current = true; return; }
    if (!sheetSeen.current) return;
    sheetSeen.current = false;
    return afterSheetBack(() => onClosedRef.current?.(true));
  }, [asSheet]);

  const searchable = findable && options.length > PICK_FIND_FROM;
  const words = searchable ? findWords(find) : '';
  const listed = words ? options.filter(o => findMatches(words, o.label, o.find)) : options;
  const headed = options.some(o => o.group != null);

  /* One wording for the pill and the phone sheet's row: the choices by name, up to three (Filter Counts D2/D3); a whole
     level by its name (the team picker standard, ask 3). */
  const summary = headed ? headedSummary(options, selected, allLabel) : filterSummary(options, selected, allLabel);

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id); else next.add(id);
    onChange(next);
  }

  const row = (o: (typeof options)[number], i: number, opts: { depth: number; covered: boolean }) => (
    <Fragment key={o.id}>
      {o.apart && i > 0 && <div className={styles.multiSelectDivider} />}
      <label className={`${styles.multiSelectOption}${opts.depth ? ` ${opts.depth > 1 ? styles.multiSelectIn2 : styles.multiSelectIn}` : ''}${opts.covered ? ` ${styles.multiSelectCovered}` : ''}`}>
        <input type="checkbox" checked={opts.covered || selected.has(o.id)} disabled={opts.covered} onChange={() => toggle(o.id)} />
        {o.swatch && (
          <span
            className={`${styles.tagComboDot} ${o.swatch === 'org' ? styles.tagComboDotOrg : styles.tagComboDotOwn}`}
            aria-hidden
          />
        )}
        <PickRowName label={o.label} row={o.row} />
        {o.count != null && <span className={styles.multiSelectCount}>{o.count}</span>}
      </label>
    </Fragment>
  );

  /** A run's rows, each stretch that shares an age group under its heading, whose tick takes just those (as the permit and
   *  schedule tick list does). `depth` is how far the level heading has stepped them in; `at` is the run's place. */
  const inner = (choices: (typeof options)[number][], opts: { depth: number; covered: boolean; at: number; key: string }) =>
    subRuns(choices).map((part, p) => {
      if (!part.sub) return part.choices.map((o, i) => row(o, opts.at + i, opts));
      const id = `${headId}-${opts.key}-${p}`;
      const ids = part.choices.map(o => o.id);
      const { checked, mixed } = tickBox(opts.covered ? 'on' : tickOf(ids, selected));
      const name = (
        <>
          <span id={id}>{part.sub.label}</span>
          {part.sub.detail && <span className={styles.multiSelectSubDetail}>{part.sub.detail}</span>}
        </>
      );
      const indent = opts.depth ? ` ${styles.multiSelectIn}` : '';
      return (
        <div key={part.sub.key} role="group" aria-labelledby={id}>
          {words ? <div className={`${styles.multiSelectSubHead}${indent}`}>{name}</div> : (
            <label className={`${styles.multiSelectOption} ${styles.multiSelectSubTick}${indent}`}>
              <input type="checkbox" checked={checked} disabled={opts.covered}
                ref={el => { if (el) el.indeterminate = mixed; }}
                onChange={() => {
                  const next = new Set(selected);
                  for (const x of ids) { if (checked) next.delete(x); else next.add(x); }
                  onChange(next);
                }} />
              {name}
            </label>
          )}
          {part.choices.map((o, i) => row(o, i, { depth: opts.depth + 1, covered: opts.covered }))}
        </div>
      );
    });

  /* The sheet draws its own copy of the rows while the closed panel keeps its own, so a heading's id is spelt per copy. */
  const rowsFor = (copy: 'p' | 's' | 'r') => headedRuns(listed).map((run, r) => {
    // The apart line counts the whole list: a plain run after a headed one still draws it.
    if (run.heading == null) return inner(run.choices, { depth: 0, covered: false, at: r, key: `${copy}${r}` });
    const id = `${headId}-${copy}${r}`;
    const tick = headTick(run, selected);
    const covered = isCovered(run, selected);
    return (
      <div key={run.key} role="group" aria-labelledby={id}>
        {words ? (
          // While someone types, a heading is a label again: its tick would take choices the search is hiding.
          <div id={id} className={styles.multiSelectGroupHead}>{run.heading}</div>
        ) : (
          <label className={`${styles.multiSelectOption} ${styles.multiSelectGroupHead} ${styles.multiSelectGroupTick}`}>
            <input type="checkbox" checked={tick === 'on'} ref={el => { if (el) el.indeterminate = tick === 'some'; }}
              onChange={() => onChange(tickHeading(run, selected))} />
            <span id={id}>{run.heading}</span>
            {headCount && <span className={styles.multiSelectCount}>{headCount(run.choices.length)}</span>}
          </label>
        )}
        {inner(run.choices, { depth: 1, covered, at: 0, key: `${copy}${r}` })}
      </div>
    );
  });

  /* The search row: Enter ticks the first match, ↓ walks into the rows. */
  const findRow = searchable && (
    <div className={styles.multiSelectFind}>
      <input
        type="text"
        className={styles.multiSelectFindInput}
        value={find}
        placeholder={PICK_FIND_PLACEHOLDER}
        autoComplete="off"
        aria-label={`${label}: ${PICK_FIND_PLACEHOLDER}`}
        onChange={e => setFind(e.target.value)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'Enter') {
            e.preventDefault();
            const first = firstUncovered(listed, options, selected);
            if (first) toggle(first.id);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.currentTarget.closest('[data-pill="panel"], [role="dialog"]')?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
          }
        }}
      />
    </div>
  );

  const choicesFor = (copy: 'p' | 's' | 'r') => (
    <>
      {copy !== 'r' && findRow}
      {words && listed.length === 0 && <p className={styles.multiSelectFindNone} role="status">{PICK_FIND_NONE}</p>}
      {!words && (
        <>
          <label className={styles.multiSelectOption}>
            <input type="checkbox" checked={selected.size === 0} onChange={() => onChange(new Set())} />
            {allLabel}
            {allCount != null && <span className={styles.multiSelectCount}>{allCount}</span>}
          </label>
          <div className={styles.multiSelectDivider} />
        </>
      )}
      {rowsFor(copy)}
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
    return <FilterSheetRow name={label} value={summary} lit={narrowed}>{choicesFor('r')}</FilterSheetRow>;
  }

  return (
    <>
      <details ref={ref} className={`${styles.multiSelect}${face === 'field' ? ` ${styles.multiSelectField}` : ''}`} onToggle={ev => { if (!ev.currentTarget.open) { setFind(''); onClosed?.(false); } }}
        onKeyDown={e => {
          // Escape closes the open list, never the window under it (the dropdowns' contract, escapeOwnership.ts).
          const d = e.currentTarget;
          if (e.key !== 'Escape' || !d.open) return;
          e.preventDefault();
          claimEscape(e);
          d.open = false;
          d.querySelector<HTMLElement>('summary')?.focus();
        }}>
        <summary
          {...summaryProps}
          data-pill="summary"
          id={summaryId}
          className={face === 'field' ? `${fieldClassName ?? ''} ${styles.multiSelectFieldFace}`
            : `${styles.multiSelectSummary} ${restQuiet && !atRest ? styles.multiSelectActive : ''}`}
          aria-labelledby={face === 'field' && labelledBy ? `${labelledBy} ${summaryId}` : undefined}
          aria-describedby={face === 'field' ? describedBy : undefined}
        >
          {face === 'field' ? (
            <>
              <span className={styles.multiSelectFieldValue}>{summary}</span>
              <ChevronDown size={15} aria-hidden />
            </>
          ) : (
            <>
              <span className={styles.multiSelectLabel}>{label}</span>
              {!(restQuiet && atRest) && <span className={styles.multiSelectValue}>{summary}</span>}
              <ChevronDown size={14} aria-hidden />
            </>
          )}
        </summary>
        <div data-pill="panel" className={`${styles.multiSelectPanel}${searchable ? ` ${styles.multiSelectFindable}` : ''}`} role="group" aria-label={label}>
          {choicesFor('p')}
        </div>
      </details>
      {/* Beside the `<details>`, never inside it: on a phone it stays closed, and a closed one hides all but its summary. */}
      {asSheet && (
        <SheetFrame label={label} {...frameProps} role="dialog" aria-label={label}>
          <div className={`${styles.multiSelectSheetList}${searchable ? ` ${styles.multiSelectFindable}` : ''}`}>{choicesFor('s')}</div>
        </SheetFrame>
      )}
    </>
  );
}
