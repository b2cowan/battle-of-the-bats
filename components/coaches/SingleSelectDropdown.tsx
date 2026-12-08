'use client';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { FilterSheetRow, useFilterGroupMember } from './FilterGroup';
import SheetFrame from './SheetFrame';
import useDetailsOutsideClick from './useDetailsOutsideClick';
import usePhonePillSheet from './usePhonePillSheet';
import { claimEscape } from './escapeOwnership';
import { PICK_FIND_FROM, PICK_FIND_NONE, PICK_FIND_PLACEHOLDER, findMatches, findWords } from '@/lib/pick-find';
import type { SubHeading } from '@/lib/pick-headings';
import PickRowName from '../shared/PickRowName';
import styles from '../shared/FilterPill.module.css';

/**
 * PICK ONE — the single-select member of the reporting control family, beside
 * `MultiSelectDropdown` (checkboxes, empty = all) and `DateRangeDropdown` (a window).
 *
 * ⚠⚠ ONE CONTROL SHAPE ACROSS THE REPORTS (owner instruction 2026-08-19, reaffirmed and REWORDED
 * 2026-08-20). Payables' `Group by` and Budget vs. Actual's `View` / `Showing` do the same job —
 * choose how one set of records is laid out — and until now they wore two different looks in one
 * product: a labelled pill on Transactions, a bank of segmented buttons on the report.
 *
 * ⚠ THE REWORDING MATTERS, because the rule it replaces was never the owner's. A plan document had
 * written "two or three fixed, permanent options → pills stay; a dropdown for two things is a click
 * tax" underneath the owner's actual instruction, and it was quoted back at them as their own words
 * (caught 2026-08-20). The standing rule is now: **one shape, and short lists judged case by case,
 * with clutter counted as a real cost** — five pill groups of two options each put ten things on
 * screen where five dropdowns put five. `Group by` has exactly two options and is a dropdown for
 * that reason, not in spite of it.
 *
 * ⚠ `<details>`, NOT A HAND-ROLLED POPOVER (memory: CollapsibleCard primitive) — free keyboard
 * support, no portal or positioning code, and it closes itself on a repeat click. The one thing it
 * does not do natively is close on an outside click: `useDetailsOutsideClick`, shared with both
 * siblings.
 *
 * ⚖ ON A PHONE THE PICKS RISE IN THE PORTAL'S SHEET (owner 2026-10-18: "we have a standard convention"). The
 * floating panel was the pill's only form at every width, so on a phone the Families Show pill, the club's Year,
 * Team, Book and View pills and the coach's report pills opened a 190px box over the search and the first rows.
 * At ≤640 (`useIsPhone`, the Filter and Tools sheets' band) a tap on the pill opens `SheetFrame` in the MENU
 * layer instead — a pick applies at once and loses nothing, so the bar stays live (Sheet Frame D1) — headed by
 * the pill's own label in small capitals (D2), with the same rows, counts and foot as the panel. The `<details>`
 * stays the pill on a phone and simply never opens: its summary's click is taken before it toggles. A pill
 * drawn as a row of a `FilterGroup` sheet is already in a sheet, and a pill in that group's desk box is hidden
 * on a phone, so neither asks.
 *
 * ⚖ A FIELD IN A FORM WEARS IT TOO (`face="field"`, the team picker standard — Team Structure Stage 3b item 4, ruled
 * 2026-12-07: "Pick one team, field or filter: our dropdown, never a browser `<select>`"). The closed field is the
 * portal's own select (`fieldClassName`), so a form looks as it did; opened, it is THIS list — the headings, the one
 * order, the dot on the chosen row — and on a phone this sheet, over an open window too. Because it stops being a
 * `<select>`, it keeps a select's keyboard: ↓/↑ open it and walk the rows, Enter picks, a letter jumps to the next row
 * that starts with it, and Escape closes the list and never the window under it (`claimEscape`). Every face gets the
 * same keys.
 * ⚖ TYPE TO FIND (ask 1, ruled A): `findable` puts a search row on top once the list passes `PICK_FIND_FROM` choices
 * (the permit and schedule tick lists' threshold, `lib/pick-find.ts`). Matches stay under their headings; a heading
 * with nothing under it goes. ⚖ A HEADING STAYS AT THE TOP WHILE ITS ROWS SCROLL (ask 2, ruled A), under the search row.
 */
export default function SingleSelectDropdown({
  label,
  options,
  value,
  onChange,
  lead = false,
  shrink = false,
  fill = false,
  foot,
  restQuiet = false,
  restValue,
  labelSuffix,
  face = 'pill',
  roomy = false,
  fieldClassName,
  labelledBy,
  describedBy,
  placeholder,
  disabled = false,
  findable = false,
}: {
  /** `face="field"`: the portal's own select class (the club kit's `ck.select`, the coach portal's `styles.select`), so the
   *  closed field looks exactly like the select it replaces. */
  fieldClassName?: string;
  /** `face="field"`: the id of the field's visible label. The field reads as that label, then its value. */
  labelledBy?: string;
  /** `face="field"`: the id of a hint under the field, read after its value (a select's `aria-describedby`). */
  describedBy?: string;
  /** `face="field"`: what the closed field says while no option is chosen ("Choose a team"). */
  placeholder?: string;
  /** `face="field"`: greyed, opening nothing (a form while it saves). */
  disabled?: boolean;
  /** A search row on top once the list passes `PICK_FIND_FROM` choices (every team list — the team picker standard). */
  findable?: boolean;
  /**
   * A LIST OF TWO-LINE ROWS (the house-league season switcher, owner 2026-11-11, drawings KsSaWfU1y5xySHdffLTycW):
   * a sub-line row is ~57px, so the shipped 320px ceiling would scroll seven seasons. `roomy` lifts the panel's ceiling
   * to 440px, caps its width at 360px (a name is cut with "…", an option's `trail` never is), and opens the panel with
   * the chosen row in view. The phone's sheet draws the same rows with the same cut. Opt-in; every other caller is unchanged.
   */
  roomy?: boolean;
  /**
   * What the closed control LOOKS like. `pill` (every caller but one) is the reporting family's pill. `chevron` is the
   * chevron alone, a 44px square spoken by `label`, set beside a title it switches: a house-league season's name (Club
   * Tier Stage 13i, owner 2026-11-06 — the drawing's title chevron, opening this same menu, so no second pick-one control
   * exists). The panel, the phone's sheet and the rows are the pill's own, unchanged.
   */
  face?: 'pill' | 'chevron' | 'field';
  /** Sits to the left of the chosen value — "Group by", "View", "Showing". */
  label: string;
  /** `detail` is a quiet figure at the option's end (a book's balance — the club's Book pill, Stage 3a). `mark` is a
   *  GLYPH after the label with its own spoken name (the club's Year pill: a lock on a closed year — Stage 3c), drawn
   *  beside the chosen value in the pill too. `pillMark` is drawn ONLY beside the chosen value, never in the row: the
   *  Year pill's dot on the year today falls in, which in the row sat beside the picked row's own dot and read as
   *  two of one thing (owner, §283 walk, 2026-10-08). `rowMark` is the reverse — ONLY in the row, never in the pill:
   *  the club's Team pill's amber waiting count beside each team in its list, where the team on screen already says
   *  its own (Needs you), as the Teams division picker's closed box leaves out the current division's count (the
   *  waiting-count ruling, 2026-10-01). `faceLabel` is the words the PILL's face shows for the chosen option when they differ from the row's (the club's Born in
   *  pill: the row reads "Any year", the face "Born in: any year"). `group` puts the option under a heading in the panel
   *  (below). `sub` is a SENTENCE under the option's name, in the Record money picker's form (bold name, a quiet line
   *  beneath, a hairline between rows) — the club Bank's Account pill, each account's latest check (owner 2026-11-07).
   *  A sub-line is words, `detail` a figure: a sentence squeezed to the row's end read as a stray column. `trail` is a
   *  CHIP at the row's end, on the NAME's line (only on a `sub` row; the season switcher's state pill, never cut when
   *  the name is). `note` is a SECOND sub-line in the olive ink, under `sub` (only on a `sub` row): the club Bank's Account
   *  pill, "Your check of Oct 31 is saved for later" (bank check S7, drawing tab 4). `apart` draws a line above an option
   *  with no heading: a different kind of choice from the ones before it (`MultiSelectDropdown`'s own word) — the team
   *  picker standard's "Type a name", last below a line (Stage 3b item 4). All opt-in; no portal strip passes one. */
  options: readonly { id: string; label: string; detail?: ReactNode; sub?: string; note?: string; trail?: ReactNode; mark?: ReactNode; pillMark?: ReactNode; rowMark?: ReactNode; faceLabel?: string; group?: string; apart?: boolean;
    /** A second heading inside `group`, quieter and never a choice (a team's age group — owner 2026-12-08); consecutive
     *  options with one `key` share it. `row`: what the row shows in place of `label`, when its headings say the rest (the
     *  closed control still says `label`). `find`: more words Type to find matches. */
    subHead?: SubHeading; row?: string; find?: string }[];
  value: string;
  onChange: (next: string) => void;
  /**
   * Does this pill choose WHAT IS READ rather than narrow it — the scope (the club's Year, the Ledger's
   * Book) or the arrangement (View)? It leads the strip and takes the accent, so it never reads as
   * another narrowing (plan §7). At most one scope and one arrangement, in that order (the club's Budget
   * and Budget vs. Actual lead Year · View, ruled with the Stage 3b drawings 2026-10-06; /design §271,
   * 2026-10-07). A narrowing is never `lead` — it takes `restQuiet`.
   */
  lead?: boolean;
  /**
   * May the pill give way in a tight row — its chosen value ellipsised rather than the row wrapping? The
   * club Ledger's Book pill, whose book names run long, beside three 44px icons on a phone (Ledger
   * Parity, 2026-10-02). Opt-in: a View or Group by value is always short.
   */
  shrink?: boolean;
  /**
   * Does the pill TAKE its row on a phone — grow to the row's width, its chevron at the far end? The club's Team pill,
   * whose row holds only Export (Club Accounting · Teams' phone drawing: "the Team pill takes the toolbar"). Opt-in; a
   * desk keeps the pill's own width, and every other caller is unchanged.
   */
  fill?: boolean;
  /**
   * The panel's foot, after a divider: doors that act on the LIST rather than pick from it — the club
   * Ledger's Book pill ends with "Add ledger" (Transfer and Payees moved into its Tools, 2026-10-02). Opt-in; no
   * portal strip passes one.
   */
  foot?: ReactNode;
  /**
   * A NARROWING, not an arrangement: quiet at rest (only the label shows while the value is `restValue`), the
   * olive tint and its value once it moves off — `MultiSelectDropdown`'s own rule. Inside a `FilterGroup` it
   * then counts on the phone's Filter button, draws itself as a row of the Filter sheet, and Reset puts it back
   * to `restValue` (Ledger Phone Filter D3/D6). First caller: Coming due's Due window (S3W3, 2026-10-05).
   * ⚠ Never on a `lead` pill: the arrangement stays in the top line and out of the sheet (FilterGroup's rule).
   */
  restQuiet?: boolean;
  restValue?: string;
  /**
   * Does the pill's face READ AS A SENTENCE — "Born in: any year"? `labelSuffix` (":") ends the label beside a chosen value
   * — and only then: a quiet `restQuiet` face at rest shows the label alone, never a dangling "Born in:". The value's
   * words come from the option's own `faceLabel`. Opt-in; first caller is the club's Born in pill (Stage 4c-2, D15/D16).
   * Every other caller renders exactly as before.
   */
  labelSuffix?: string;
}) {
  /* ⚖ OPTION GROUPS (Club Accounting · Teams, Ask 2, owner 2026-10-16): consecutive options sharing a `group` sit under
     one heading in the panel — the club Team pill's teams under their group, in the Teams table's band words and order
     ("No group" last). Options with no `group` render as before, so every other caller's list is unchanged. A heading
     is the table's band type; each group is its own labelled group for a screen reader. */
  const groupId = useId();
  const narrowed = restValue != null && value !== restValue;
  const group = useFilterGroupMember(label, narrowed, () => { if (restValue != null) onChange(restValue); });
  const ref = useDetailsOutsideClick(group?.mode !== 'row' && !disabled);
  const sheetRef = useRef<HTMLDivElement>(null);
  const summaryId = useId();
  const { asSheet, close: closeSheet, summaryProps, frameProps } = usePhonePillSheet(ref, group == null && !disabled);

  /* Type to find. What is typed lasts while the list is open; closing it (a pick, Escape, a click away, the sheet going)
     starts the next opening clean. */
  const [find, setFind] = useState('');
  const [sheetWas, setSheetWas] = useState(asSheet);
  if (sheetWas !== asSheet) {
    setSheetWas(asSheet);
    if (!asSheet) setFind('');
  }
  const searchable = findable && options.length > PICK_FIND_FROM;
  const words = searchable ? findWords(find) : '';
  const listed = words ? options.filter(o => findMatches(words, o.label, o.sub, o.find)) : options;
  /** Set by a key that opened the list: which row takes focus once it is open (a letter's match, else the chosen). */
  const focusOnOpen = useRef<string | null>(null);
  // Focus opens on the pick in force, as a native select does (the Tools menu's rule for a menu of choices).
  useEffect(() => {
    if (!asSheet) return;
    const picks = sheetRef.current?.querySelectorAll<HTMLButtonElement>('button[aria-pressed]');
    const on = [...(picks ?? [])].find(b => b.getAttribute('aria-pressed') === 'true');
    (on ?? picks?.[0])?.focus({ preventScroll: true });
  }, [asSheet]);

  /* ⚠⚠ A PICK FROM THE SHEET WAITS FOR THE SHEET'S BACK STEP (/review 2026-10-18, High). The frame stands one history
     entry while the sheet is open, and closing it consumes that entry with `history.back()` once the press settles
     (`useBackStep`). Many callers' `onChange` is a `router.replace` — Families' Show, the club's Team, Book and
     Allocations' View — and a replace still fetching when that Back lands is dropped by the router's traversal: the
     pick does nothing, or leaves a stray entry. So the sheet closes first and the pick is applied once the Back has
     landed (its popstate), or after a short wait when there was no entry to consume. A pill that unmounts in the wait
     applies nothing. */
  const pendingPick = useRef<(() => void) | null>(null);
  useEffect(() => () => pendingPick.current?.(), []);
  const pickFromSheet = (id: string) => {
    pendingPick.current?.();
    closeSheet();
    let timer = 0;
    const cancel = () => {
      window.removeEventListener('popstate', settle);
      window.clearTimeout(timer);
      pendingPick.current = null;
    };
    // A task after the popstate, so the router has finished answering the traversal before the replace is asked.
    function settle() {
      cancel();
      window.setTimeout(() => onChange(id), 0);
    }
    window.addEventListener('popstate', settle);
    timer = window.setTimeout(settle, 800);
    pendingPick.current = cancel;
  };

  /** The rows the keyboard walks, in the open panel (never the sheet's copy). */
  const panelRows = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>(':scope > [data-pill="panel"] button[aria-pressed]') ?? [])];
  const summaryEl = () => ref.current?.querySelector<HTMLElement>(':scope > summary') ?? null;
  /** Close the panel and hand the keyboard back to the field, as a select does. */
  const closeHere = () => {
    const d = ref.current;
    if (!d) return;
    d.open = false;
    summaryEl()?.focus({ preventScroll: true });
  };
  const pickHere = (id: string) => {
    onChange(id);
    closeHere();
  };
  /** The next row after `from` whose words start with `letter`, wrapping — a select's type-ahead. */
  const rowStarting = (rows: HTMLButtonElement[], letter: string, from: number) => {
    const l = letter.toLowerCase();
    for (let k = 1; k <= rows.length; k++) {
      const r = rows[(from + k) % rows.length];
      if ((r.textContent ?? '').trim().toLowerCase().startsWith(l)) return r;
    }
    return null;
  };
  /** The search row takes the keyboard with the caret after what is already typed. */
  const focusFind = (d: HTMLDetailsElement) => {
    const input = d.querySelector<HTMLInputElement>(':scope > [data-pill="panel"] input');
    if (!input) return;
    input.focus({ preventScroll: true });
    requestAnimationFrame(() => input.setSelectionRange(input.value.length, input.value.length));
  };
  const typed = (e: KeyboardEvent) => e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey;
  const onKeys = (e: KeyboardEvent<HTMLDetailsElement>) => {
    const d = ref.current;
    if (!d || e.nativeEvent.isComposing) return;
    // On a phone the panel never opens; the summary raises the sheet, which takes its own keys.
    if (summaryProps['aria-haspopup'] === 'dialog') return;
    if (!d.open) {
      // Closed: ↓/↑ or a letter opens the list (a letter on a field only — a pill's face is not a value you type into).
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || (face === 'field' && typed(e))) {
        e.preventDefault();
        focusOnOpen.current = typed(e) ? e.key : '';
        if (searchable && typed(e)) setFind(e.key);
        d.open = true;
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      claimEscape(e);
      closeHere();
      return;
    }
    const inFind = (e.target as HTMLElement).tagName === 'INPUT';
    if (inFind) return; // the search row answers its own keys
    const rows = panelRows();
    const at = rows.indexOf(document.activeElement as HTMLButtonElement);
    const go = (r: HTMLElement | null | undefined) => { if (r) { e.preventDefault(); r.focus(); } };
    if (e.key === 'ArrowDown') go(rows[Math.min(at + 1, rows.length - 1)]);
    else if (e.key === 'ArrowUp') go(at <= 0 && searchable ? d.querySelector<HTMLInputElement>(':scope > [data-pill="panel"] input') : rows[Math.max(at - 1, 0)]);
    else if (e.key === 'Home') go(rows[0]);
    else if (e.key === 'End') go(rows[rows.length - 1]);
    else if (typed(e)) {
      if (searchable) {
        e.preventDefault();
        setFind(f => f + e.key);
        focusFind(d);
      } else go(rowStarting(rows, e.key, at));
    }
  };
  /* On opening: the search row takes the keyboard when there is one; otherwise a key that opened the list lands on the
     row it asked for. A long list opens with the chosen row in view (the season you are on is never below the fold). */
  const onOpened = (d: HTMLDetailsElement) => {
    if (!d.open) {
      setFind('');
      return;
    }
    const panel = d.querySelector<HTMLElement>(':scope > [data-pill="panel"]');
    const on = panel?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if ((roomy || face === 'field' || searchable) && panel && on) panel.scrollTop = Math.max(0, on.offsetTop - 60);
    const asked = focusOnOpen.current;
    focusOnOpen.current = null;
    if (searchable) focusFind(d);
    else if (asked != null) {
      const rows = panelRows();
      const row = (asked ? rowStarting(rows, asked, rows.indexOf(on as HTMLButtonElement)) : null) ?? on ?? rows[0];
      row?.focus({ preventScroll: true });
    }
  };

  const chosen = options.find(o => o.id === value);
  const shown = chosen ?? (face === 'field' ? undefined : options[0]);
  /** The words the pill's face shows for the chosen option: its `faceLabel` when it has one, else its label. */
  const chosenLabel = shown?.faceLabel ?? shown?.label ?? '';
  const atRest = restQuiet && !narrowed;

  const choice = (o: (typeof options)[number], inSheet: boolean) => (
    /* A button, not a radio: picking applies instantly and closes the panel, which is what
       `DateRangeDropdown`'s presets already do. A radio list would need a second click to
       dismiss, on a control whose whole job is one decision. In the phone's Filter sheet there is no
       panel to close: the list updates behind the sheet (D7). */
    <button
      key={o.id}
      type="button"
      className={`${styles.multiSelectOption} ${styles.multiSelectPick} ${o.id === value ? styles.multiSelectPickOn : ''}${o.sub != null ? ` ${styles.multiSelectPickSubbed}` : ''}${o.subHead ? ` ${styles.multiSelectUnderSub}` : ''}`}
      aria-pressed={o.id === value}
      onClick={inSheet ? () => pickFromSheet(o.id) : () => pickHere(o.id)}
    >
      {o.sub != null ? (
        <>
          <span className={styles.multiSelectPickText}>
            <span className={styles.multiSelectPickName}>{o.label}{o.mark}{o.rowMark}</span>
            <span className={styles.multiSelectPickSub}>{o.sub}</span>
            {o.note != null && <span className={`${styles.multiSelectPickSub} ${styles.multiSelectPickNote}`}>{o.note}</span>}
          </span>
          {o.trail != null && <span className={styles.multiSelectPickTrail}>{o.trail}</span>}
        </>
      ) : <><PickRowName label={o.label} row={o.row} />{o.mark}{o.rowMark}</>}
      {o.detail != null && <span className={styles.multiSelectCount}>{o.detail}</span>}
    </button>
  );
  const sections: { group: string | undefined; items: (typeof options)[number][] }[] = [];
  for (const o of listed) {
    const last = sections[sections.length - 1];
    if (last && last.group === o.group) last.items.push(o);
    else sections.push({ group: o.group, items: [o] });
  }
  /** A run's rows, each stretch that shares an age group under its quiet heading. */
  const underSubs = (items: (typeof options)[number][], inSheet: boolean, key: string) => {
    const parts: { sub: SubHeading | undefined; items: (typeof options)[number][] }[] = [];
    for (const o of items) {
      const last = parts[parts.length - 1];
      if (last && last.sub?.key === o.subHead?.key) last.items.push(o);
      else parts.push({ sub: o.subHead, items: [o] });
    }
    return parts.flatMap(({ sub, items: rows }, p) => {
      if (!sub) return rows.flatMap(o => (o.apart ? [<div key={`apart-${o.id}`} className={styles.multiSelectDivider} />, choice(o, inSheet)] : [choice(o, inSheet)]));
      const id = `${groupId}-${inSheet ? 's' : 'p'}${key}-${p}`;
      return [(
        <div key={sub.key} role="group" aria-labelledby={id}>
          <div id={id} className={styles.multiSelectSubHead}>
            <span>{sub.label}</span>
            {sub.detail && <span className={styles.multiSelectSubDetail}>{sub.detail}</span>}
          </div>
          {rows.map(o => choice(o, inSheet))}
        </div>
      )];
    });
  };
  // The sheet draws its own copy of the rows while the closed panel keeps its own, so a heading's id is spelt per
  // copy — one id, two elements, and the sheet's group would be named by the hidden panel's heading.
  // A club with no levels still heads its teams by age group (a list with no age headings renders as before).
  const agesAlone = (sec: (typeof sections)[number]) => sec.group == null && sec.items.some(o => o.subHead);
  const choicesFor = (inSheet: boolean) => sections.flatMap((sec, i) => (agesAlone(sec) ? underSubs(sec.items, inSheet, String(i)) : sec.group == null
    ? sec.items.flatMap((o, j) => (o.apart && (i > 0 || j > 0) ? [<div key={`apart-${o.id}`} className={styles.multiSelectDivider} />, choice(o, inSheet)] : [choice(o, inSheet)]))
    : [(
      <div key={`group-${i}`} role="group" aria-labelledby={`${groupId}-${inSheet ? 's' : 'p'}${i}`}>
        <div id={`${groupId}-${inSheet ? 's' : 'p'}${i}`} className={styles.multiSelectGroupHead}>{sec.group}</div>
        {underSubs(sec.items, inSheet, String(i))}
      </div>
    )]));
  const choices = choicesFor(false);
  /* The search row. Enter picks the first match; ↓ walks into the rows. In the sheet it is never focused for you — a
     phone's keyboard would cover the list before the coach asked for it. */
  const findRow = (inSheet: boolean) => searchable && (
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
            if (listed[0]) (inSheet ? pickFromSheet : pickHere)(listed[0].id);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.currentTarget.closest('[data-pill="panel"], [role="dialog"]')?.querySelector<HTMLButtonElement>('button[aria-pressed]')?.focus();
          }
        }}
      />
    </div>
  );
  const noneRow = words && listed.length === 0 && <p className={styles.multiSelectFindNone} role="status">{PICK_FIND_NONE}</p>;

  if (group?.mode === 'row') {
    return <FilterSheetRow name={label} value={chosenLabel} lit={narrowed}>{choices}</FilterSheetRow>;
  }

  const footBlock = foot != null && (
    <>
      <div className={styles.multiSelectDivider} />
      {foot}
    </>
  );

  const fieldWords = (
    <>
      <span className={`${styles.multiSelectFieldValue}${shown ? '' : ` ${styles.multiSelectFieldPlaceholder}`}`}>
        {shown ? <>{chosenLabel}{chosen?.mark}{chosen?.pillMark}</> : placeholder}
      </span>
      <ChevronDown size={15} aria-hidden />
    </>
  );
  // A greyed field draws no `<details>` at all, so nothing can open it (the hooks above were told: `!disabled`).
  if (face === 'field' && disabled) {
    return (
      <div className={`${fieldClassName ?? ''} ${styles.multiSelectFieldFace} ${styles.multiSelectFieldDisabled}`}
        id={summaryId} role="button" aria-disabled="true" aria-labelledby={labelledBy ? `${labelledBy} ${summaryId}` : undefined}
        aria-describedby={describedBy}>
        {fieldWords}
      </div>
    );
  }

  return (
    <>
      <details
        ref={ref}
        className={`${styles.multiSelect} ${lead ? styles.multiSelectLead : ''}${shrink ? ` ${styles.multiSelectShrink}` : ''}${fill ? ` ${styles.multiSelectFill}` : ''}${face === 'field' ? ` ${styles.multiSelectField}` : ''}`}
        onToggle={ev => onOpened(ev.currentTarget)}
        onKeyDown={onKeys}
        // Tabbing out of an open list closes it (a click away already does). A press on a heading moves focus nowhere.
        onBlur={ev => {
          const d = ev.currentTarget;
          if (d.open && ev.relatedTarget && !d.contains(ev.relatedTarget as Node)) d.open = false;
        }}
      >
        <summary
          {...summaryProps}
          id={summaryId}
          data-pill="summary"
          className={face === 'chevron' ? styles.multiSelectChevronFace
            : face === 'field' ? `${fieldClassName ?? ''} ${styles.multiSelectFieldFace}`
            : `${styles.multiSelectSummary}${restQuiet && !atRest ? ` ${styles.multiSelectActive}` : ''}`}
          aria-label={face === 'chevron' ? label : undefined}
          aria-labelledby={face === 'field' && labelledBy ? `${labelledBy} ${summaryId}` : undefined}
          aria-describedby={face === 'field' ? describedBy : undefined}
        >
          {face === 'chevron' ? <ChevronDown size={18} aria-hidden /> : face === 'field' ? fieldWords : (
            <>
              <span className={styles.multiSelectLabel}>{atRest ? label : `${label}${labelSuffix ?? ''}`}</span>
              {!atRest && <span className={styles.multiSelectValue}>{chosenLabel}{chosen?.mark}{chosen?.pillMark}</span>}
              <ChevronDown size={14} aria-hidden />
            </>
          )}
        </summary>
        <div data-pill="panel" className={`${styles.multiSelectPanel}${roomy ? ` ${styles.multiSelectRoomy}` : ''}${searchable ? ` ${styles.multiSelectFindable}` : ''}`} role="group" aria-label={label}>
          {findRow(false)}
          {noneRow}
          {choices}
          {footBlock}
        </div>
      </details>
      {/* Rendered beside the `<details>`, never inside it: a closed `<details>` hides everything but its summary,
          and on a phone it stays closed. A dialog, not a menu — its rows are pressed buttons, as in the Filter
          sheet. Any button or link inside closes it: a pick (applied once its Back step lands, above), and a foot
          door such as the Ledger's "Add ledger", which opens a window that takes the sheet's entry over in the same
          commit (`useBackStep`'s hand-off). */}
      {asSheet && (
        <SheetFrame
          ref={sheetRef}
          label={label}
          {...frameProps}
          role="dialog"
          aria-label={label}
          onClick={ev => { if ((ev.target as HTMLElement).closest('button, a[href]')) closeSheet(); }}
        >
          <div className={`${styles.multiSelectSheetList}${roomy ? ` ${styles.multiSelectRoomy}` : ''}${searchable ? ` ${styles.multiSelectFindable}` : ''}`}>
            {findRow(true)}
            {noneRow}
            {choicesFor(true)}
            {footBlock}
          </div>
        </SheetFrame>
      )}
    </>
  );
}
