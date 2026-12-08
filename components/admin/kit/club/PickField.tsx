'use client';

/**
 * THE MULTI-PICK FIELD: a box that opens a tick list, with the team picker standard's headings (a level, an age group inside
 * it), Type to find, and the phone sheet. Used by permits, schedules, house league time and Email families.
 * ⚠ Its own file on purpose (2026-12-08): it lived in PermitWindows, so every screen that borrowed it also pulled in the
 * permit window and its downloads. Its styles stay in Permits.module.css.
 */

import { useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import ck from './ClubKit.module.css';
import own from './Permits.module.css';
import { repKit } from './RepKit';
import SheetFrame from '@/components/coaches/SheetFrame';
import PickRowName from '@/components/shared/PickRowName';
import usePhonePillSheet from '@/components/coaches/usePhonePillSheet';
import { useDismissable, useFieldMenu } from '@/lib/overlay-hooks';
import { facilityListWords } from '@/lib/permit-words';
import { PICK_FIND_FROM, PICK_FIND_NONE, PICK_FIND_PLACEHOLDER, findMatches, findWords } from '@/lib/pick-find';
import { firstUncovered, headTick, headedNames, headedRuns, isCovered, subRuns, tickBox, tickHeading, tickOf, type SubHeading } from '@/lib/pick-headings';

export function PickField({ id, label, required, options, selected, onChange, everyLabel, everyValue, labelAside, placeholder, disabled, inlineLabel, hideLabel, valueWords, headCount }: {
  id: string;
  label: string;
  /** Quieter words at the end of the label line, cut short with "…" when long (New schedule's permit row: its venue —
   *  pick-fields drawing, Ask 2 A). Part of the field's name to a screen reader. */
  labelAside?: string;
  /** With `everyLabel`: what the box says when nothing is ticked, in place of `everyLabel` ("Fields 1–6", never "Every
   *  facility on this permit" — the commonest case must not say less than the row used to; drawing tab 3, note 2). */
  everyValue?: string;
  /** The label sits inside the button, before the value ("Applies to  Kinsmen Park ⌄") — for a field in a row of unlabelled
   *  fields (a date off's). The label above stays for a screen reader, hidden. */
  inlineLabel?: boolean;
  /** The label names the field to a screen reader only: what sits above it already says what it is (Email families' teams,
   *  under "Some rep teams"). */
  hideLabel?: boolean;
  required?: boolean;
  /** `detail`: a second line under the option's name (New schedule's Permits: its issuer and dates). `group`: its heading
   *  (a team's level), which ticks every option under it (the team picker standard, Stage 3b item 4; `lib/pick-headings.ts`);
   *  `headId`: the id that heading's tick stores when the field saves the level itself (New schedule's rules). */
  /** `sub`: a second heading inside the first, with its own tick (an age group). `count`: quiet words at the row's end.
   *  `row`: what the row shows in place of `label`, when its headings already say the rest. `find`: more words Type to
   *  find matches. */
  options: readonly {
    id: string; label: string; detail?: string; group?: string; headId?: string;
    sub?: SubHeading; count?: string; row?: ReactNode; find?: string;
  }[];
  /** Quiet words at a heading's end: how many choices are under it ("11 teams"). */
  headCount?: (n: number) => string;
  selected: readonly string[];
  onChange: (next: string[]) => void;
  /** With it, ticking none means every option (a block's facilities); without, none is none (its days). */
  everyLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  /** What the box says for what is ticked, in place of the names listed (New schedule's row with a field in parts: "Field
   *  1 in four quarters, Field 2 in two sides" — Club schedules Stage 2). Absent: the names, as always. */
  valueWords?: (selected: readonly string[]) => string;
}) {
  const [open, setOpen] = useState(false);
  /** What is typed in the list's search row; only a long list has one. */
  const [find, setFind] = useState('');
  const wrap = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); setFind(''); };
  useDismissable(open, wrap, close);
  useFieldMenu(open, wrap, menu, close);
  /* ⚖ ON A PHONE THE CHOICES RISE IN THE PORTAL'S SHEET, over an open window too (the team picker standard, Stage 3b
     item 4; `usePhonePillSheet`, the pills' own). The floating list stays shut there; the sheet holds the same rows. */
  const { asSheet, isPhone, summaryProps, frameProps } = usePhonePillSheet(wrap, !disabled);
  const [sheetWas, setSheetWas] = useState(asSheet);
  if (sheetWas !== asSheet) {
    setSheetWas(asSheet);
    if (!asSheet) setFind('');
  }
  // A list opened at a desk width shuts when the width becomes a phone's: there the sheet is the list.
  if (isPhone && open) close();
  const searchable = options.length > PICK_FIND_FROM;
  const words = findWords(find);
  const shown = searchable && words ? options.filter(o => findMatches(words, o.label, o.detail, o.find)) : options;
  const headed = options.some(o => o.group != null);
  const ticked = new Set(selected);
  const chosen = options.filter(o => ticked.has(o.id));
  // A whole level reads as its name (ask 3): "Select, Milton Bats U9 Rep Purple".
  const value = valueWords && chosen.length ? valueWords(chosen.map(o => o.id))
    : headed && selected.length ? headedNames(options, ticked).names.join(', ')
    : chosen.length ? (everyLabel ? facilityListWords(chosen.map(o => o.label)) : chosen.map(o => o.label).join(', '))
    : everyLabel ? everyValue || everyLabel : '';
  const toggle = (oid: string) => onChange(ticked.has(oid) ? selected.filter(x => x !== oid) : [...selected, oid]);
  const option = (o: (typeof options)[number], depth: number, covered: boolean) => {
    const on = covered || ticked.has(o.id);
    // A short title under its headings is still spoken as the full name; a row the caller drew says its own.
    const name = typeof o.row === 'string' ? <PickRowName label={o.label} row={o.row} /> : o.row ?? o.label;
    return (
      <button key={o.id} type="button" role="option" aria-selected={on} aria-disabled={covered || undefined}
        className={`${own.pickOption}${o.detail ? ` ${own.pickOptionTwo}` : ''}${depth ? ` ${depth > 1 ? own.pickIn2 : own.pickIn}` : ''}${covered ? ` ${own.pickCovered}` : ''}`}
        onClick={covered ? undefined : () => toggle(o.id)}>
        <span className={`${own.pickTick}${on ? ` ${own.pickTickOn}` : ''}`}>{on && <Check size={11} aria-hidden />}</span>
        {o.detail ? <span className={own.pickOptionText}>{name}<span className={own.pickOptionDetail}>{o.detail}</span></span> : name}
        {o.count && <span className={own.pickCount}>{o.count}</span>}
      </button>
    );
  };
  const box = (on: boolean, some: boolean) => (
    <span className={`${own.pickTick}${on ? ` ${own.pickTickOn}` : some ? ` ${own.pickTickOn} ${own.pickTickSome}` : ''}`}>
      {on && <Check size={11} aria-hidden />}
    </span>
  );
  /** A run's rows, each stretch with a second heading under it; `depth` is how far its first heading has stepped them in. */
  const inner = (choices: (typeof options)[number][], depth: number, covered: boolean, at: number) =>
    subRuns(choices).map((part, p) => {
      if (!part.sub) return part.choices.map(o => option(o, depth, covered));
      // By position, never by the heading's words: a space in an id splits aria-labelledby in two.
      const headLabel = `${id}-sub-${at}-${p}`;
      const ids = part.choices.map(o => o.id);
      const { checked, mixed } = tickBox(covered ? 'on' : tickOf(ids, ticked));
      const name = (
        <>
          <span id={headLabel}>{part.sub.label}</span>
          {part.sub.detail && <span className={own.pickSubDetail}>{part.sub.detail}</span>}
        </>
      );
      return (
        <div key={part.sub.key} role="group" aria-labelledby={headLabel}>
          {words ? (
            <div className={`${own.pickSubHead}${depth ? ` ${own.pickIn}` : ''}`}>{name}</div>
          ) : (
            <button type="button" role="option" aria-selected={checked} aria-disabled={covered || undefined}
              className={`${own.pickOption} ${own.pickSubHead}${depth ? ` ${own.pickIn}` : ''}`}
              onClick={covered ? undefined : () => onChange(checked ? selected.filter(x => !ids.includes(x)) : [...new Set([...selected, ...ids])])}>
              {box(checked, mixed)}
              {name}
            </button>
          )}
          {part.choices.map(o => option(o, depth + 1, covered))}
        </div>
      );
    });
  /** The list's rows, in the floating list at a desk and in the sheet on a phone (one shows at a time; built only then). */
  const rows = () => (
    <>
      {searchable && (
        // Ticking stays in the list: the box keeps the keyboard, Enter ticks the first match, ↓ walks into the rows.
        <div className={own.pickSearch}>
          <input type="text" className={own.pickSearchInput} value={find} placeholder={PICK_FIND_PLACEHOLDER} autoComplete="off" autoFocus={!asSheet}
            aria-label={`${label}: ${PICK_FIND_PLACEHOLDER}`}
            onChange={e => setFind(e.target.value)}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === 'Enter') { e.preventDefault(); const first = firstUncovered(shown, options, ticked); if (first) toggle(first.id); }
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.currentTarget.closest('[role="listbox"]')?.querySelector<HTMLButtonElement>('[role="option"]')?.focus();
              }
            }} />
        </div>
      )}
      {everyLabel && !words && (
        <>
          <button type="button" role="option" aria-selected={selected.length === 0} className={own.pickOption} onClick={() => onChange([])}>
            <span className={`${own.pickTick}${selected.length === 0 ? ` ${own.pickTickOn}` : ''}`}>{selected.length === 0 && <Check size={11} aria-hidden />}</span>
            {everyLabel}
          </button>
          <div className={own.pickSep} />
        </>
      )}
      {searchable && words && shown.length === 0 && <p className={own.pickNone} role="status">{PICK_FIND_NONE}</p>}
      {headedRuns(shown).map((run, r) => {
        if (run.heading == null) return inner(run.choices, 0, false, r);
        const tick = headTick(run, ticked);
        const covered = isCovered(run, ticked);
        const headLabel = `${id}-head-${r}`;
        return (
          <div key={run.key} role="group" aria-labelledby={headLabel}>
            {words ? (
              // While someone types, a heading is a label again: its tick would take options the search is hiding.
              <div id={headLabel} className={own.pickHead}>{run.heading}</div>
            ) : (
              <button type="button" role="option" aria-selected={tick === 'on'}
                className={`${own.pickOption} ${own.pickHead}`} onClick={() => onChange([...tickHeading(run, ticked)])}>
                {box(tick === 'on', tick === 'some')}
                <span id={headLabel}>{run.heading}</span>
                {headCount && <span className={own.pickCount}>{headCount(run.choices.length)}</span>}
              </button>
            )}
            {inner(run.choices, 1, covered, r)}
          </div>
        );
      })}
    </>
  );
  const labelSpan = <span className={inlineLabel || hideLabel ? `${ck.label} ${own.pickLabelHidden}` : ck.label} id={`${id}-label`}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</span>;
  return (
    <div className={ck.field}>
      {labelAside && !inlineLabel
        ? <span className={own.pickLabelLine}>{labelSpan}<span className={own.pickAside} id={`${id}-aside`} title={labelAside}>{labelAside}</span></span>
        : labelSpan}
      <div className={own.pick} ref={wrap}>
        {/* The hook's props first (its ref is the sheet's opener); the field's own state after them. */}
        <button {...(summaryProps as unknown as ComponentProps<'button'>)} type="button" id={id} className={own.pickButton}
          aria-haspopup={isPhone ? 'dialog' : 'listbox'} aria-expanded={isPhone ? asSheet : open}
          aria-labelledby={`${id}-label${labelAside && !inlineLabel ? ` ${id}-aside` : ''} ${id}`} disabled={disabled}
          onClick={ev => { summaryProps.onClick(ev); if (!isPhone) { if (open) close(); else setOpen(true); } }}>
          {inlineLabel && <span className={own.pickKey} aria-hidden>{label}</span>}
          <span className={`${own.pickValue}${value ? '' : ` ${own.pickPlaceholder}`}`}>{value || placeholder || 'Choose'}</span>
          <ChevronDown size={15} aria-hidden />
        </button>
        {open && (
          <div className={`${own.pickMenu}${options.some(o => o.sub) ? ` ${own.pickNested}` : ''}`} ref={menu} role="listbox" aria-multiselectable="true" aria-labelledby={`${id}-label`}>
            {rows()}
          </div>
        )}
      </div>
      {/* Beside the field, never inside its wrap: the wrap's outside-tap rule is the floating list's. */}
      {asSheet && (
        <SheetFrame label={label} {...frameProps} role="dialog" aria-label={label}>
          <div className={own.pickSheetList} role="listbox" aria-multiselectable="true" aria-label={label}>{rows()}</div>
        </SheetFrame>
      )}
    </div>
  );
}
