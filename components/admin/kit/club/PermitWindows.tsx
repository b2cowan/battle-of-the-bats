'use client';
/**
 * A PERMIT'S WINDOWS (Club Tier Stage 10a — hub K4MPu4ni53Ct7yrDcmWJd9 → Mockups → Stages 10 + 11, specimens 2 and 14
 * step 1; Asks 1, 2, 3, 8a, 21, 26 ratified 2026-10-11).
 *
 *   PermitWindow     — a permit READS FIRST and EDITS WHOLE (the 2026-10-01 record standard): eyebrow "Permit · 2026–27"
 *                      (the fiscal year it starts in, Ask 2), title its name. The permit (Issuer, Reference, For, Dates,
 *                      Document — opened by a signed link); The time (its blocks as rows, "80 h held", its dates off);
 *                      Cost as ONE joined band (Cost · An hour held — or a full and a half field's hour, Ask 21 — · On the
 *                      budget with "Open the line ›", the 3d door rule: the window turns into the line's, × turns it back);
 *                      What each field costs (when a field isn't Full); Use as ONE joined band (Held · Booked · Unused —
 *                      no "Outside it", owner 2026-10-11, see lib/permit-time.ts §3), a row per block, Export the use
 *                      above them. The body ends with Renew for next year and
 *                      Delete this permit (red, asks) — rare doors end the body (2026-10-09). Previous · Next in the foot.
 *                      The head's pencil turns the whole record into its form, autosaved with the floating pill.
 *   AddPermitWindow  — Add permit ASKS (2026-09-24): the same form, Cancel · Add permit; it writes once, then its
 *                      document is uploaded to the new permit.
 *
 * ⚖ A PERMIT'S MONEY READS ONLY TO THOSE WHO HOLD THE CLUB'S ACCOUNTING (owner, 10a build session — plan §6 Ask 1): the
 * route sends no cost, line or prices to anyone else, and these windows draw nothing where it would be (absent, not
 * greyed). Such a saver types the issuer's name (the club's payees are Accounting's).
 * ⚠ DEPARTURES, said at build (plan "10a BUILT"): the money rule above (the drawing showed the cost to every reader);
 * a block's own dates (inside the permit's) are stored but not offered — no drawing shows them.
 * ⚖ "Hand out this time in a schedule ›" (Club Tier 11a part B, specimen 2): under the Use rows, for the people who build
 * schedules (the club's owner or an admin, a plan carrying the scheduler, rep teams to hand time to) — it opens New
 * schedule started from this permit. While a schedule hands the permit's time out, Delete is absent and one quiet line
 * names the schedules (the route refuses the delete anyway — "only when no schedule hands it out").
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronRight, Download, FileText, RotateCw, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import KitDialog, { type KitStep } from './KitDialog';
import { useOrg } from '@/lib/org-context';
import { canOpenClubSchedules } from '@/lib/club-schedule-gate';
import ck from './ClubKit.module.css';
import { LoadFailed, NoticePill, RecordAction, RecordDelete, SavePill, repKit, useDeferredLoad, useLatestRead } from './RepKit';
import { AddDoor, RowRemove } from './FieldRows';
import { FormError, TextField, jsonInit, moneyFetch, refusalText } from './money/MoneyKit';
import MoneySummaryBand, { type MoneyTile } from '@/components/coaches/MoneySummaryBand';
import PayeeCombobox, { type PayeeSelection } from '@/components/accounting/PayeeCombobox';
import PayeesWindow from './money/PayeesWindow';
import VenuePicker from './events/VenuePicker';
import { clubVenueOptions } from '@/lib/where-field';
import { AddVenueWindow } from './VenueLibraryWindows';
import { followPayeeChange, type PayeeChange } from '@/lib/expense-payee';
import { useRecordAutosave } from '@/components/coaches/useRecordAutosave';
import { useDismissable, useFieldMenu } from '@/lib/overlay-hooks';
import { formatEventDateRange, formatStoredDate, isCalendarDate, tournamentToday } from '@/lib/timezone';
import { formatTimeRange, pluralize } from '@/lib/utils';
import { facilityWords } from '@/lib/venue-clash-words';
import { fieldPrices, heldTime, type PermitTime, type VenueFacilities } from '@/lib/permit-time';
import {
  EMPTY_PERMIT_DRAFT, blockFilled, parseCost, permitHeldReason, permitPayload, shareStores, type PermitBlockDraft, type PermitDraft,
} from '@/lib/permit-form';
import {
  HELD_FOR_OPTIONS, PERMIT_WORDS as W, WEEKDAY_OPTIONS, facilityListWords, fieldHourSentence, fieldPricesSentence, fileSizeWords,
  heldForWords, heldUnusedWords, hoursWords, permitMoney, permitNoun, priceGroups, sharePercent, spanWords, takenHeading, usedOfWords, usedPercent, weekdaysShort,
  bookedThatDayWords, type PermitHeldFor, type TakenKind,
} from '@/lib/permit-words';
import { permitUseSheets } from '@/lib/permit-use-workbook';
import { teamPickOptions, type TeamPicks } from '@/lib/team-order';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { TEAM_STRUCTURE_WORDS as TW } from '@/lib/team-structure-words';
import { buildFilename, downloadXLSX } from '@/lib/export';
import { clubWorkbookBrand } from '@/lib/export/club-schedule-export';
import type { PermitView, PermitWindowRead } from '@/lib/permit-server';
import type { DatesOffNotice } from '@/lib/permit-dates-off-view';
import { clockOf } from '@/lib/club-calendar-view';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { PICK_FIND_FROM, PICK_FIND_NONE, PICK_FIND_PLACEHOLDER, findMatches, findWords } from '@/lib/pick-find';
import { firstUncovered, headTick, headedNames, headedRuns, isCovered, tickHeading } from '@/lib/pick-headings';
import { kit } from '@/components/coaches/kit';
import SheetFrame from '@/components/coaches/SheetFrame';
import usePhonePillSheet from '@/components/coaches/usePhonePillSheet';
import type { LibraryVenue } from '@/lib/venue-library';
import own from './Permits.module.css';
import { ClubTimeLine } from '@/components/venue/ClubTimeLine';
import { CLUB_TIME_WORDS } from '@/lib/club-time-words';
import whereStyles from '@/components/venue/WhereField.module.css';

/** The club's first permit's one-time pointer (the add route's answer): whether this reader may change the setting. */
export type ClubTimePointer = { canChange: boolean };
import vl from './VenueLibrary.module.css';
import fy from './money/FiscalYear.module.css';
import LoadingState from '@/components/shared/LoadingState';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endMinFor } from '@/lib/date-field';

let nextKey = 0;
const newKey = (p: string) => `${p}-${++nextKey}`;

/** The club's facilities per venue, in its order — what "every facility" and the summary read. */
export function facilitiesOf(venues: readonly LibraryVenue[]): VenueFacilities {
  return new Map(venues.map(v => [v.id, [...v.facilities].sort((a, b) => a.displayOrder - b.displayOrder).map(f => f.id)]));
}

// ── The multi-pick field: a block's facilities, its days ────────────────────────────────────────────

export function PickField({ id, label, required, options, selected, onChange, everyLabel, everyValue, labelAside, placeholder, disabled, inlineLabel, valueWords }: {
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
  required?: boolean;
  /** `detail`: a second line under the option's name (New schedule's Permits: its issuer and dates). `group`: its heading
   *  (a team's level), which ticks every option under it (the team picker standard, Stage 3b item 4; `lib/pick-headings.ts`);
   *  `headId`: the id that heading's tick stores when the field saves the level itself (New schedule's rules). */
  options: readonly { id: string; label: string; detail?: string; group?: string; headId?: string }[];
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
  const shown = searchable && words ? options.filter(o => findMatches(words, o.label, o.detail)) : options;
  const headed = options.some(o => o.group != null);
  const ticked = new Set(selected);
  const chosen = options.filter(o => ticked.has(o.id));
  // A whole level reads as its name (ask 3): "Select, Milton Bats U9 Rep Purple".
  const value = valueWords && chosen.length ? valueWords(chosen.map(o => o.id))
    : headed && selected.length ? headedNames(options, ticked).names.join(', ')
    : chosen.length ? (everyLabel ? facilityListWords(chosen.map(o => o.label)) : chosen.map(o => o.label).join(', '))
    : everyLabel ? everyValue || everyLabel : '';
  const toggle = (oid: string) => onChange(ticked.has(oid) ? selected.filter(x => x !== oid) : [...selected, oid]);
  const option = (o: (typeof options)[number], inRun: boolean, covered: boolean) => {
    const on = covered || ticked.has(o.id);
    return (
      <button key={o.id} type="button" role="option" aria-selected={on} aria-disabled={covered || undefined}
        className={`${own.pickOption}${o.detail ? ` ${own.pickOptionTwo}` : ''}${inRun ? ` ${own.pickIn}` : ''}${covered ? ` ${own.pickCovered}` : ''}`}
        onClick={covered ? undefined : () => toggle(o.id)}>
        <span className={`${own.pickTick}${on ? ` ${own.pickTickOn}` : ''}`}>{on && <Check size={11} aria-hidden />}</span>
        {o.detail ? <span className={own.pickOptionText}>{o.label}<span className={own.pickOptionDetail}>{o.detail}</span></span> : o.label}
      </button>
    );
  };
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
        if (run.heading == null) return run.choices.map(o => option(o, false, false));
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
                <span className={`${own.pickTick}${tick === 'on' ? ` ${own.pickTickOn}` : tick === 'some' ? ` ${own.pickTickOn} ${own.pickTickSome}` : ''}`}>
                  {tick === 'on' && <Check size={11} aria-hidden />}
                </span>
                <span id={headLabel}>{run.heading}</span>
              </button>
            )}
            {run.choices.map(o => option(o, true, covered))}
          </div>
        );
      })}
    </>
  );
  const labelSpan = <span className={inlineLabel ? `${ck.label} ${own.pickLabelHidden}` : ck.label} id={`${id}-label`}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</span>;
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
          <div className={own.pickMenu} ref={menu} role="listbox" aria-multiselectable="true" aria-labelledby={`${id}-label`}>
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

// ── The form: the whole record, for Add permit and the pencil ─────────────────────────────────────────

interface LineOption { id: string; name: string; word: string | null }

/** The cost lines of the fiscal year a day falls in (money readers only) — refetched when the start moves a year. */
function useBudgetLines(q: string, day: string, money: boolean) {
  const [state, setState] = useState<{ day: string; year: string | null; lines: LineOption[] } | null>(null);
  useEffect(() => {
    if (!money || !isCalendarDate(day)) return;
    let live = true;
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    moneyFetch<{ year: { name: string } | null; lines: LineOption[] }>(`/api/admin/org/permits?${q}&lines=${day}`)
      .then(r => { if (live && r.ok) setState({ day, year: r.data.year?.name ?? null, lines: r.data.lines }); })
      .catch(() => {});
    return () => { live = false; };
  }, [q, day, money]);
  return state && state.day === day ? state : null;
}

/** The club's teams for "Held for", in the one order under their levels (Team Structure Stage 3b, tab 6). */
function useTeams(q: string, wanted: boolean) {
  const [teams, setTeams] = useState<TeamPicks | null>(null);
  useEffect(() => {
    if (!wanted || teams) return;
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    moneyFetch<TeamPicks>(`/api/admin/org/permits?${q}&teams=1`)
      .then(r => { if (r.ok) setTeams(r.data); }).catch(() => {});
  }, [q, wanted, teams]);
  return teams;
}

const SHARE_CHOICES = [{ id: 'full', label: W.priceFull }, { id: 'half', label: W.priceHalf }, { id: 'share', label: W.pricePercent }] as const;

/** "75", "33.3", "75 %" → its share of a full field; nothing typed, or not a plain figure ("1e1", "5 5"), is none —
 *  the pill holds it, so what the box shows is what saves. */
const percentShare = (text: string) => {
  const t = text.replace(/%/g, '').trim();
  return /^(\d+\.?\d*|\.\d+)$/.test(t) && Number(t) > 0 ? Number(t) / 100 : 0;
};

/**
 * The issuer after a change made in the Payees window raised over the form: a rename reads the new name, a merge points
 * at the payee kept (the coach's one rule, `followPayeeChange`), and a payee deleted from under the form stays as the
 * name it was, typed — the permit keeps who issued it rather than saving a payee that is gone.
 */
function followIssuer(d: PermitDraft, change: PayeeChange): PermitDraft {
  if (!d.issuerPayeeId) return d;
  if (change.kind === 'deleted') return change.id === d.issuerPayeeId ? { ...d, issuerPayeeId: null } : d;
  const pick = followPayeeChange({ payeeId: d.issuerPayeeId, payeePayer: null, displayName: d.issuerName }, change);
  return pick && (pick.payeeId !== d.issuerPayeeId || pick.displayName !== d.issuerName)
    ? { ...d, issuerPayeeId: pick.payeeId, issuerName: pick.displayName }
    : d;
}

/**
 * "Booked that day" under a date off, AS IT IS PICKED (Club Tier Stage 13c, drawing the form): the form saves itself, so
 * there is no single save moment to warn at. Counted by the one answer (`lib/permit-dates-off.ts`) from the form's own
 * time, saved or not. Silence is today's failure, so a day with nothing says so. Debounced, and a superseded read is
 * cancelled (the scheduler's preview's lesson). ⚖ Warns, never blocks: the date off saves whatever is booked.
 */
function DayBookedNote({ q, permitId, day, draft, saves }: {
  q: string;
  permitId: string | null;
  day: string;
  draft: PermitDraft;
  /** The form autosaves (a stored permit): a failure says the date off is saved anyway. */
  saves: boolean;
}) {
  // Only what the count reads — the day, the dates and the blocks — as one key, so a note typed beside it never asks again.
  const key = JSON.stringify({
    day, startsOn: draft.startsOn, endsOn: draft.endsOn,
    blocks: draft.blocks.map(b => ({ venueId: b.venueId, facilityIds: b.facilityIds, weekdays: b.weekdays, startTime: b.startTime, endTime: b.endTime })),
  });
  // A past day is never counted (nothing on it can still be moved), nor a form with no hours yet (the route holds no time
  // for a half-filled block, so "nothing booked" would be said of nothing).
  const asks = isCalendarDate(day) && day >= tournamentToday() && draft.blocks.some(b => blockFilled(b) && b.endTime > b.startTime);
  /** The answer for one key: "Checking…" is any key the answer is not for yet. */
  const [answer, setAnswer] = useState<{ key: string; bookings: TakenKind[] | null; failed: boolean } | null>(null);
  useEffect(() => {
    if (!asks) return;
    const ctl = new AbortController();
    const wait = window.setTimeout(async () => {
      const done = (bookings: TakenKind[] | null, failed: boolean) => { if (!ctl.signal.aborted) setAnswer({ key, bookings, failed }); };
      try {
        // org-slug-ok: `q` is the host page's "orgSlug=…" query
        const res = await fetch(`/api/admin/org/permits?${q}`, { ...jsonInit('POST', { action: 'booked-that-day', id: permitId, data: JSON.parse(key) }), signal: ctl.signal });
        const data = await res.json().catch(() => null) as { bookings?: TakenKind[] | null } | null;
        if (!res.ok || !data) done(null, true); else done(data.bookings ?? null, false);
      } catch {
        done(null, true);
      }
    }, 400);
    return () => { ctl.abort(); window.clearTimeout(wait); };
  }, [q, permitId, key, asks]);

  if (!asks) return null;
  if (answer?.key !== key) return <p className={`${own.offNote} ${own.offNoteQuiet}`} role="status">{W.checkingDay}</p>;
  if (answer.failed) return <p className={own.offNote} role="status"><AlertTriangle size={15} aria-hidden /><span>{W.dayCheckFailed(saves)}</span></p>;
  const booked = answer.bookings;
  if (!booked) return null;
  if (!booked.length) return <p className={`${own.offNote} ${own.offNoteQuiet}`} role="status"><Check size={15} aria-hidden /><span>{W.nothingThatDay}</span></p>;
  return (
    <p className={own.offNote} role="status">
      <AlertTriangle size={15} aria-hidden />
      <span><b>{W.bookedThatDayLabel}</b> {bookedThatDayWords(booked)}</span>
    </p>
  );
}

function PermitFields({ idPrefix, q, permitId = null, draft, onChange, venues, money, moneyLocked = null, document, onManagePayees, onAddVenue }: {
  idPrefix: string;
  /** The stored permit the form edits (it autosaves), or null in Add permit — the dates-off count asks with it. */
  permitId?: string | null;
  /** The permit starts in a CLOSED fiscal year: its cost and budget line read, locked, with the money windows' line. */
  moneyLocked?: string | null;
  q: string;
  draft: PermitDraft;
  onChange: (next: PermitDraft) => void;
  /** The club's venues (the library's), plus any a block still names though it is archived. */
  venues: readonly LibraryVenue[];
  money: boolean;
  /** The document's field: Add permit's file chooser, or the window's Replace. */
  document: ReactNode;
  /** The issuer list's last row, "Manage payees…": the host raises the Payees window BESIDE its own (Stage 3d Ask 7a). */
  onManagePayees: () => void;
  /** "＋ Add a venue" at the foot of a block's Venue field (Add permit, S1·2): the host raises the library's Add venue window
   *  and chooses the new venue in this block. Absent, the field ends with its last venue (the permit's edit form). */
  onAddVenue?: (blockKey: string, fieldId: string) => void;
}) {
  const set = (patch: Partial<PermitDraft>) => onChange({ ...draft, ...patch });
  const setBlock = (key: string, patch: Partial<PermitBlockDraft>) =>
    set({ blocks: draft.blocks.map(b => (b.key === key ? { ...b, ...patch } : b)) });
  const facilities = useMemo(() => facilitiesOf(venues), [venues]);
  const venueOf = (id: string) => venues.find(v => v.id === id);
  const activeVenues = useMemo(() => clubVenueOptions(venues), [venues]);
  const multiVenue = new Set(draft.blocks.map(x => x.venueId)).size > 1;
  const lines = useBudgetLines(q, draft.startsOn, money);
  const teams = useTeams(q, draft.heldFor === 'team');
  // ⚖ Leftover call 1 (owner 2026-11-19): a member limited to some team groups holds a permit only for one of their teams;
  // the club, rep and league choices aren't offered (the server refuses them). A stored value still reads as itself.
  const { limitedToTeamGroups } = useOrg();
  const heldForOptions = limitedToTeamGroups ? HELD_FOR_OPTIONS.filter(o => o.id === 'team' || o.id === draft.heldFor) : HELD_FOR_OPTIONS;

  // What the time comes to: "2 blocks · 8 weeks · 80 h held" — the rule's own count, read as the form changes. And what
  // an hour of each field comes to, from the cost as typed (owner 2026-10-11: "75" beside "A share" read as dollars or a
  // percent until the form said what it buys) — only once every block is whole and every percent stores, so a price
  // shown is the price that saves.
  const { summary, prices } = useMemo(() => {
    const none = { summary: '', prices: null };
    if (!isCalendarDate(draft.startsOn) || !isCalendarDate(draft.endsOn) || draft.endsOn < draft.startsOn) return none;
    const usable = draft.blocks.filter(b => b.venueId && b.weekdays.length && b.startTime && b.endTime && b.endTime > b.startTime);
    if (!usable.length) return none;
    const time: PermitTime = {
      id: 'draft', startsOn: draft.startsOn, endsOn: draft.endsOn, datesOff: draft.datesOff.filter(o => o.day).map(o => ({ day: o.day, note: null })),
      blocks: usable.map(b => ({ id: b.key, venueId: b.venueId, facilityIds: b.facilityIds, weekdays: b.weekdays, startTime: b.startTime, endTime: b.endTime, fromDate: null, untilDate: null })),
    };
    const held = heldTime(time, facilities);
    const cost = money ? parseCost(draft.cost) : null;
    const worked = cost != null && Number.isFinite(cost) && usable.length === draft.blocks.length && Object.values(draft.shares).every(shareStores)
      ? fieldPrices(time, facilities, new Map(Object.entries(draft.shares)), cost)
      : null;
    return {
      summary: [pluralize(usable.length, 'block'), spanWords(draft.startsOn, draft.endsOn, null, 0), `${hoursWords(held.heldMinutes)} held`].join(' · '),
      prices: worked?.fullHour != null ? { cost: cost!, fullHour: worked.fullHour, hourOf: worked.hourOf } : null,
    };
  }, [draft, facilities, money]);
  /** A percent as typed ("7." on its way to "7.5"), kept while it still says the share the draft holds. */
  const [typedPercent, setTypedPercent] = useState<Record<string, string>>({});
  /** The fields set to "A percent" in this edit: typing "50" on the way to "50.5" stays a percent, never flips the
   *  row to Half cost under the cursor (/review). A stored 0.5 still reads as Half cost when the form opens. */
  const [percentRows, setPercentRows] = useState<Record<string, boolean>>({});

  // The places the blocks hold, for their prices (Ask 21): a block's facilities, or every facility at its venue.
  const priced: { id: string; label: string; kind: string }[] = [];
  for (const b of draft.blocks) {
    const v = venueOf(b.venueId);
    if (!v) continue;
    const ids = b.facilityIds.length ? b.facilityIds : [...v.facilities].sort((x, y) => x.displayOrder - y.displayOrder).map(f => f.id);
    for (const fid of ids) {
      if (priced.some(o => o.id === fid)) continue;
      const f = v.facilities.find(x => x.id === fid);
      if (f) priced.push({ id: fid, label: multiVenue ? `${v.name} · ${f.name}` : f.name, kind: f.facilityType });
    }
  }
  // The facility's own word (W13): the kinds of the places the blocks hold — "diamond", "court", "facility" where they mix.
  const noun = permitNoun(priced.map(o => o.kind));

  const issuerValue: PayeeSelection | null = draft.issuerPayeeId || draft.issuerName
    ? { payeeId: draft.issuerPayeeId, payeePayer: draft.issuerPayeeId ? null : draft.issuerName, displayName: draft.issuerName }
    : null;

  return (
    <>
      <TextField id={`${idPrefix}-name`} label="Name" required value={draft.name} maxLength={120} placeholder="For example: Fall diamonds 2026"
        onChange={v => set({ name: v })} />
      <div className={own.pair}>
        {money ? (
          <div className={ck.field}>
            <span className={ck.label}>{W.issuer}</span>
            <PayeeCombobox payeesApiUrl={`/api/admin/accounting/payees?${q}`} value={issuerValue} kitField onManage={onManagePayees}
              onChange={v => set({ issuerPayeeId: v?.payeeId ?? null, issuerName: v?.displayName ?? '' })} />
            <p className={ck.hint}>{W.issuerHint}</p>
          </div>
        ) : (
          <TextField id={`${idPrefix}-issuer`} label={W.issuer} value={draft.issuerName} maxLength={200} hint={W.issuerTypedHint}
            onChange={v => set({ issuerName: v, issuerPayeeId: null })} />
        )}
        <TextField id={`${idPrefix}-ref`} label={W.reference} value={draft.reference} maxLength={80} placeholder="P-2026-1187"
          onChange={v => set({ reference: v })} />
      </div>
      <div className={own.pair}>
        <label className={ck.field} htmlFor={`${idPrefix}-for`}>
          <span className={ck.label}>{W.heldFor}</span>
          <select id={`${idPrefix}-for`} className={ck.select} value={draft.heldFor}
            onChange={e => set({ heldFor: e.target.value as PermitHeldFor, heldForTeamId: e.target.value === 'team' ? draft.heldForTeamId : null })}>
            {heldForOptions.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
          </select>
        </label>
        {draft.heldFor === 'team' ? (
          <div className={ck.field}>
            <span className={ck.label} id={`${idPrefix}-team-label`}>Team<span className={repKit.req} aria-hidden>*</span></span>
            {/* The team picker standard (Stage 3b item 4): our dropdown, the club's order under level headings. */}
            <SingleSelectDropdown face="field" fieldClassName={ck.select} labelledBy={`${idPrefix}-team-label`} findable label="Team"
              placeholder="Choose a team" disabled={!teams}
              options={teams ? teamPickOptions(teams, TW.noLevel) : []} value={draft.heldForTeamId ?? ''}
              onChange={v => set({ heldForTeamId: v || null })} />
          </div>
        ) : <span />}
      </div>
      <div className={own.pair}>
        <label className={ck.field} htmlFor={`${idPrefix}-from`}>
          <span className={ck.label}>From<span className={repKit.req} aria-hidden>*</span></span>
          <DateInput id={`${idPrefix}-from`} className={ck.input} value={draft.startsOn} onChange={v => set({ startsOn: v })} />
        </label>
        <label className={ck.field} htmlFor={`${idPrefix}-to`}>
          <span className={ck.label}>To<span className={repKit.req} aria-hidden>*</span></span>
          <DateInput id={`${idPrefix}-to`} className={ck.input} value={draft.endsOn} min={draft.startsOn || undefined} rangeStart={draft.startsOn || undefined} onChange={v => set({ endsOn: v })} />
        </label>
      </div>

      <h3 className={vl.sectionHead}>{W.sectionTime}</h3>
      {draft.blocks.map((b, i) => {
        const v = venueOf(b.venueId);
        const venueField = `${idPrefix}-b${i}-venue`;
        return (
          <div key={b.key} className={own.block}>
            <div className={own.blockWhere}>
              {/* The library-only Venue box the event window wears (S1·2, owner 2026-11-27): type to find an active venue; a
                  venue archived since that the block still holds shows as chosen. Not a <label> around it: a label
                  would forward a press inside the picker's list to its box. */}
              <div className={ck.field}>
                <label className={ck.label} htmlFor={venueField}>Venue<span className={repKit.req} aria-hidden>*</span></label>
                <VenuePicker id={venueField} venues={activeVenues} value={b.venueId}
                  current={v && !v.isActive ? v : null}
                  onChange={venueId => setBlock(b.key, { venueId, facilityIds: [] })}
                  onAddVenue={onAddVenue ? () => onAddVenue(b.key, venueField) : undefined} />
              </div>
              <PickField id={`${idPrefix}-b${i}-facs`} label="Facilities"
                options={(v?.facilities ?? []).map(f => ({ id: f.id, label: f.name }))}
                selected={b.facilityIds} onChange={ids => setBlock(b.key, { facilityIds: ids })}
                everyLabel={!v ? undefined : v.facilities.length ? W.everyFacility : 'The whole venue'} disabled={!v} placeholder="Choose a venue first" />
            </div>
            <div className={own.blockWhen}>
              <PickField id={`${idPrefix}-b${i}-days`} label="Days" required options={WEEKDAY_OPTIONS}
                selected={b.weekdays.map(String)} onChange={ids => setBlock(b.key, { weekdays: ids.map(Number).sort((x, y) => x - y) })}
                placeholder="Choose the days" />
              <label className={ck.field} htmlFor={`${idPrefix}-b${i}-from`}>
                <span className={ck.label}>From<span className={repKit.req} aria-hidden>*</span></span>
                <TimeInput id={`${idPrefix}-b${i}-from`} step={300} className={ck.input} value={b.startTime} onChange={v => setBlock(b.key, { startTime: v })} />
              </label>
              <label className={ck.field} htmlFor={`${idPrefix}-b${i}-until`}>
                <span className={ck.label}>Until<span className={repKit.req} aria-hidden>*</span></span>
                <TimeInput id={`${idPrefix}-b${i}-until`} step={300} className={ck.input} value={b.endTime} min={endMinFor(b.startTime) || undefined} onChange={v => setBlock(b.key, { endTime: v })} />
              </label>
              {/* A permit holds at least one block (S1·9): the last one has no X. */}
              {draft.blocks.length > 1 && (
                <RowRemove className={own.blockRemove} label={`Remove block ${i + 1}`}
                  onClick={() => set({ blocks: draft.blocks.filter(x => x.key !== b.key) })} />
              )}
            </div>
          </div>
        );
      })}
      {draft.datesOff.map((o, i) => (
        <div key={o.key} className={own.offRow}>
          <label className={ck.field} htmlFor={`${idPrefix}-off${i}`}>
            <span className={ck.label}>Date off</span>
            <DateInput id={`${idPrefix}-off${i}`} className={ck.input} value={o.day} min={draft.startsOn || undefined} max={draft.endsOn || undefined}
              onChange={v => set({ datesOff: draft.datesOff.map(x => (x.key === o.key ? { ...x, day: v } : x)) })} />
          </label>
          <label className={ck.field} htmlFor={`${idPrefix}-offn${i}`}>
            <span className={ck.label}>Why (optional)</span>
            {/* Owner decision 1 (13c, 2026-11-08): a date off is the city's, so the example fits any permit. */}
            <input id={`${idPrefix}-offn${i}`} className={ck.input} value={o.note} maxLength={120} placeholder={W.datesOffWhy}
              onChange={e => set({ datesOff: draft.datesOff.map(x => (x.key === o.key ? { ...x, note: e.target.value } : x)) })} />
          </label>
          <RowRemove className={own.blockRemove} style={{ alignSelf: 'end' }} label={`Remove the date off ${o.day || i + 1}`}
            onClick={() => set({ datesOff: draft.datesOff.filter(x => x.key !== o.key) })} />
          <DayBookedNote q={q} permitId={permitId} day={o.day} draft={draft} saves={permitId != null} />
        </div>
      ))}
      <div className={own.adds}>
        <AddDoor onClick={() => set({ blocks: [...draft.blocks, { key: newKey('blk'), id: null, venueId: draft.blocks[draft.blocks.length - 1]?.venueId ?? '', facilityIds: [], weekdays: [], startTime: '', endTime: '' }] })}>
          {W.addBlock}
        </AddDoor>
        <AddDoor onClick={() => set({ datesOff: [...draft.datesOff, { key: newKey('off'), day: '', note: '' }] })}>
          {W.addDateOff}
        </AddDoor>
      </div>
      {summary && <p className={own.sum}>{summary}</p>}

      {money && (
        <>
          <h3 className={vl.sectionHead}>{W.sectionCost}</h3>
          {moneyLocked ? (
            <>
              <dl className={fy.read}>
                <dt>{W.costLabel}</dt><dd>{draft.cost ? permitMoney(Number(draft.cost)) : W.noCost}</dd>
                <dt>Budget line</dt><dd>{draft.budgetLineId ? (lines?.lines.find(l => l.id === draft.budgetLineId)?.name ?? 'On the budget') : W.noLine}</dd>
              </dl>
              <p className={ck.hint}>{moneyLocked}</p>
            </>
          ) : (
          <div className={own.pair}>
            <TextField id={`${idPrefix}-cost`} label={W.costLabel} value={draft.cost} maxLength={14} placeholder="3,200.00"
              onChange={v => set({ cost: v })} />
            <label className={ck.field} htmlFor={`${idPrefix}-line`}>
              <span className={ck.label}>Budget line</span>
              <select id={`${idPrefix}-line`} className={ck.select} value={draft.budgetLineId ?? ''} onChange={e => set({ budgetLineId: e.target.value || null })}
                disabled={!lines}>
                <option value="">{lines ? W.noLine : draft.startsOn ? 'Loading…' : 'Set the dates first'}</option>
                {(lines?.lines ?? []).map(l => <option key={l.id} value={l.id}>{lines?.year ? `${l.name} · ${lines.year}` : l.name}</option>)}
                {draft.budgetLineId && lines && !lines.lines.some(l => l.id === draft.budgetLineId) && (
                  <option value={draft.budgetLineId}>Another year’s line — pick one of {lines.year ?? 'this year'}</option>
                )}
              </select>
              <p className={ck.hint}>{W.lineHint}</p>
            </label>
          </div>
          )}
          {priced.length > 0 && (
            <>
              <h3 className={vl.sectionHead}>{W.sectionPrices(noun)}</h3>
              {priced.map(p => {
                const share = draft.shares[p.id];
                const choice = share == null ? 'full' : percentRows[p.id] || Math.abs(share - 0.5) >= 0.0001 ? 'share' : 'half';
                const setShare = (next: number | null) => {
                  const shares = { ...draft.shares };
                  if (next == null) delete shares[p.id]; else shares[p.id] = next;
                  set({ shares });
                };
                const typed = typedPercent[p.id];
                const hour = prices?.hourOf(p.id);
                return (
                  <div key={p.id} className={own.priceRow}>
                    <span className={own.priceName}>{p.label}</span>
                    <select className={ck.select} aria-label={`What ${p.label} costs`} value={choice}
                      onChange={e => {
                        const next = e.target.value;
                        setPercentRows(r => ({ ...r, [p.id]: next === 'share' }));
                        setShare(next === 'full' ? null : next === 'half' ? 0.5 : (share != null && share !== 0.5 ? share : 0.75));
                      }}>
                      {SHARE_CHOICES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                    {choice === 'share' ? (
                      <span className={own.pricePercent}>
                        <input className={ck.input} aria-label={W.percentLabel(p.label, noun)} inputMode="decimal"
                          value={typed != null && percentShare(typed) === (share ?? 0) ? typed : share ? String(sharePercent(share)) : ''}
                          onChange={e => { const text = e.target.value; setTypedPercent(t => ({ ...t, [p.id]: text })); setShare(percentShare(text)); }} />
                        <span className={own.priceUnit} aria-hidden>%</span>
                      </span>
                    ) : <span />}
                    <span className={own.priceHour}>{hour != null ? W.anHour(hour) : ''}</span>
                  </div>
                );
              })}
              <p className={own.under}>
                {prices ? fieldPricesSentence(priced.map(p => draft.shares[p.id] ?? 1), prices.cost, prices.fullHour, noun) : W.pricesPending(noun)}
              </p>
            </>
          )}
        </>
      )}
      {document}
      <label className={ck.field} htmlFor={`${idPrefix}-notes`} style={{ marginTop: '0.75rem' }}>
        <span className={ck.label}>{W.notes}</span>
        <textarea id={`${idPrefix}-notes`} className={ck.textarea} rows={2} maxLength={2000} value={draft.notes} onChange={e => set({ notes: e.target.value })} />
      </label>
    </>
  );
}

/** The record as the form holds it, from the window's read. */
export function draftOfView(p: PermitView): PermitDraft {
  return {
    name: p.name,
    issuerPayeeId: p.issuerPayeeId,
    issuerName: p.issuerName ?? '',
    reference: p.reference ?? '',
    heldFor: p.heldFor,
    heldForTeamId: p.heldForTeam?.id ?? null,
    startsOn: p.startsOn,
    endsOn: p.endsOn,
    cost: p.cost == null ? '' : p.cost.toFixed(2),
    budgetLineId: p.budgetLine?.id ?? null,
    notes: p.notes ?? '',
    blocks: p.blocks.map(b => ({ key: b.id, id: b.id, venueId: b.venueId, facilityIds: b.facilityIds ?? [], weekdays: [...b.weekdays], startTime: b.startTime, endTime: b.endTime })),
    shares: Object.fromEntries(p.places.filter(pl => pl.facilityId && pl.share < 1).map(pl => [pl.facilityId!, pl.share])),
    datesOff: p.datesOff.map(o => ({ key: o.day, day: o.day, note: o.note ?? '' })),
  };
}

/** The picker's venue list (active venues with their facilities), read when a host hasn't one. */
function useVenues(q: string, given: readonly LibraryVenue[] | undefined, wanted: boolean) {
  const [venues, setVenues] = useState<LibraryVenue[] | null>(null);
  useEffect(() => {
    if (given || !wanted || venues) return;
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    moneyFetch<LibraryVenue[]>(`/api/admin/org/venues?${q}`).then(r => { if (r.ok) setVenues(r.data); }).catch(() => {});
  }, [q, given, wanted, venues]);
  return given ?? venues;
}

/** Every venue a record's blocks name, the archived ones too (read from the record), beside the library's. */
function withRecordVenues(venues: readonly LibraryVenue[], view: PermitView | null): LibraryVenue[] {
  if (!view) return [...venues];
  const out = [...venues];
  for (const b of view.blocks) {
    if (out.some(v => v.id === b.venueId)) continue;
    out.push({
      id: b.venueId, name: b.venueName, address: null, notes: null, bookingsEmail: null, isActive: false,
      facilities: (b.facilityIds ?? []).map((id, i) => ({ id, name: b.facilityNames?.[i] ?? '', facilityType: 'other', displayOrder: i })),
    });
  }
  return out;
}

// ── The window ───────────────────────────────────────────────────────────────────────────────────────

/** A row of the window's read: a name, a quiet line under it, a figure at the end. */
function ReadRow({ title, sub, figure }: { title: ReactNode; sub?: ReactNode; figure?: ReactNode }) {
  return (
    <div className={own.row}>
      <span className={own.rowMain}>
        <span className={own.rowTitle}>{title}</span>
        {sub && <span className={own.rowSub}>{sub}</span>}
      </span>
      {figure != null && <span className={own.rowFigure}>{figure}</span>}
    </div>
  );
}

/** The words every name starts with ("Milton Bats"), when three or more names share them and each keeps something after. */
function sharedLead(names: readonly string[]): string {
  if (names.length < 3) return '';
  const first = names[0].split(' ');
  let n = first.length - 1;
  for (const name of names) {
    const w = name.split(' ');
    let i = 0;
    while (i < n && i < w.length - 1 && w[i] === first[i]) i++;
    n = i;
  }
  return n > 0 ? first.slice(0, n).join(' ') : '';
}

/** A use row: the place and its figure on one line, then who booked it as tags on a line of their own. The server orders
 *  who booked it — the rep teams in the club's one order, the rest after by name (lib/permit-server.ts `whoInOrder`) — and
 *  names each rep team's level (`whoLevel`, only for a club with levels): the level heads its run of chips (Team
 *  Structure Stage 3b, tab 5). Nothing here reads an age out of a name (AD-3), and nothing is sorted here. */
function UseRow({ title, who, whoLevel, note, figure }: {
  title: ReactNode; who: readonly string[]; whoLevel?: Record<string, string | null>; note?: string; figure: ReactNode;
}) {
  const lead = sharedLead(who);
  const tags = who.map(n => (lead ? n.slice(lead.length + 1) : n));
  /** The level a chip sits under: undefined for a booking that is not a rep team (or a club with no levels). */
  const levelAt = (i: number) => (whoLevel && Object.hasOwn(whoLevel, who[i]) ? whoLevel[who[i]] ?? TW.noLevel : undefined);
  return (
    <div className={`${own.row} ${own.rowStack}`}>
      <div className={own.rowHead}>
        <span className={own.rowTitle}>{title}</span>
        <span className={own.rowFigure}>{figure}</span>
      </div>
      {who.length === 0 ? <span className={own.rowSub}>Nothing booked</span> : (
        <>
          {lead && <span className={own.rowSub}>{lead}</span>}
          <ul className={own.tags}>
            {tags.flatMap((t, i) => {
              const level = levelAt(i);
              const heads = level !== undefined && (i === 0 || levelAt(i - 1) !== level);
              return [
                heads ? <li key={`l-${level}-${i}`} className={own.tagLevel} aria-hidden>{level}</li> : null,
                <li key={who[i]} className={own.tag}>{level !== undefined ? <span className={repKit.srOnly}>{level} </span> : null}{t}</li>,
              ];
            })}
          </ul>
        </>
      )}
      {note && <span className={own.rowSub}>{note}</span>}
    </div>
  );
}

const blockWhere = (b: PermitView['blocks'][number]) =>
  `${b.venueName} · ${b.facilityNames ? facilityListWords(b.facilityNames.map(f => facilityWords(null, f) || f)) : W.everyFacility.toLowerCase()}`;

export function PermitWindow({
  q, orgSlug, orgName, permitId, venues: givenVenues, steps, startEditing = false, said, onSaidDone, clubTimePointer, fromLine = false,
  raised = false, onOpenLine, onChanged, onRenewed, onDeleted, onClose,
}: {
  q: string;
  orgSlug: string;
  orgName: string;
  permitId: string;
  /** The library's venues, when the host has them (the Venue library); otherwise read when the pencil is pressed. */
  venues?: readonly LibraryVenue[];
  /** Previous · Next through the list it was opened from. */
  steps?: { prev: KitStep | null; next: KitStep | null; position: string; noun: string };
  /** Opened straight into its form (Renew's copy). */
  startEditing?: boolean;
  /** A notice said once (Renew's line), in the window's pill. */
  said?: string | null;
  onSaidDone?: () => void;
  /** Opened from a budget line's "Pays for": the line is behind it, so the band names it without a door. */
  fromLine?: boolean;
  /** Opened from INSIDE another window (house league's "See the permit", 9d-2a step 7): it stands one layer above it, and
   *  closing it goes back to that window as it was (KitDialog's `raised`). */
  raised?: boolean;
  /** "Open the line ›" (the 3d door rule): the host turns this window into the line's. */
  onOpenLine?: (lineId: string, yearKey: string) => void;
  /** A save or a document landed: the host re-reads what it lists. */
  onChanged?: () => void;
  onRenewed?: (id: string, name: string) => void;
  onDeleted?: (name: string) => void;
  onClose: () => void;
}) {
  const [read, setRead] = useState<PermitWindowRead | null>(null);
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  const isPhone = useIsPhone();
  // Who builds schedules (Club Tier 11a): the club's owner or an admin, the plan's scheduler, rep teams or house league to
  // hand time to (11b) — `kitSchedulesLink`'s own gate, so the door shows exactly where Schedules does.
  const { currentOrg, userRole, canOpen } = useOrg();
  const canBuild = canOpenClubSchedules({ planId: currentOrg?.planId, role: userRole }) && (canOpen('module_rep_teams') || canOpen('module_house_league'));
  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    const r = await moneyFetch<PermitWindowRead>(`/api/admin/org/permits?${q}&id=${encodeURIComponent(permitId)}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setFailed(false);
    setRead(r.data);
  }, [q, permitId, beginRead]);
  useDeferredLoad(true, load);

  // A read of another permit (the one stepped from) is not this one's: the window waits for its own.
  const view = read?.permit.id === permitId ? read.permit : null;
  const handedOut = view?.handedOutBy ?? [];
  const canSave = !!read?.canSave;
  const money = !!read?.canMoney;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PermitDraft>(EMPTY_PERMIT_DRAFT);
  const [seededFrom, setSeededFrom] = useState<PermitWindowRead | null>(null);
  const [refusedOnce, setRefusedOnce] = useState(false);
  const [asking, setAsking] = useState<'delete' | null>(null);
  /** Payees, raised over the form from the issuer list's "Manage payees…" — the form waits underneath. */
  const [managing, setManaging] = useState(false);
  /** The club's first permit: the one-time line that coaches can still book on it, with its door to the setting. */
  clubTimePointer?: ClubTimePointer | null;
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  /** The permit the window first opened on: only it opens straight into its form (Renew's copy). */
  const [opened, setOpened] = useState<string | null>(null);
  // The form is seeded from each fresh read while the record READS — never under an edit in progress — so ✓'s re-read
  // seeds it with what was saved. (/review 10a: keyed on the id, it re-seeded from the read BEFORE the save, and the next
  // pencil reopened the old values and autosaved them back over the new ones.)
  if (view && read && !editing && seededFrom !== read) {
    setSeededFrom(read);
    setDraft(draftOfView(view));
    setRefusedOnce(false);
    setActionError('');
    if (opened !== view.id) { setOpened(view.id); setEditing(startEditing && canSave); }
  }
  const venues = useVenues(q, givenVenues, editing);
  const formVenues = useMemo(() => withRecordVenues(venues ?? [], view), [venues, view]);
  const facilities = useMemo(() => facilitiesOf(formVenues), [formVenues]);

  const blocked = editing ? permitHeldReason(draft, facilities, money) : null;
  /** A save landed while this window was open: the host re-reads what it lists when the window goes. */
  const saved = useRef(false);
  const write = useCallback(async (signal: AbortSignal) => {
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    const res = await fetch(`/api/admin/org/permits?${q}`, { ...jsonInit('POST', { action: 'update-permit', id: permitId, data: permitPayload(draft) }), signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(refusalText(data, 'Couldn’t save'));
    saved.current = true;
  }, [q, permitId, draft]);
  const { saving, dirty, saveError, touch, settle, handleSave } = useRecordAutosave({
    enabled: canSave && editing, loading: false, sig: JSON.stringify(draft), blocked, write, failText: 'Couldn’t save',
  });
  const change = (next: PermitDraft) => { setDraft(next); touch(); setRefusedOnce(false); };

  // A refused save holds the window ONCE with the reason in its pill; leaving again leaves it unsaved (Payees' rule).
  const flush = async (): Promise<boolean> => {
    if (!editing || !dirty || blocked || refusedOnce) return true;
    if (await handleSave()) return true;
    setRefusedOnce(true);
    return false;
  };
  const leave = async (then: () => void) => {
    if (await flush()) {
      settle();
      setRefusedOnce(false);
      if (saved.current || dirty) onChanged?.();
      then();
    }
  };
  const toggleEdit = async () => {
    if (!editing) { setEditing(true); return; }
    if (blocked) return;
    if (dirty && !(await handleSave())) return;
    setEditing(false);
    await load();
    onChanged?.();
  };

  async function openDocument() {
    setActionError('');
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    const r = await moneyFetch<{ url: string }>(`/api/admin/org/permits/document?${q}&id=${encodeURIComponent(permitId)}`).catch(() => null);
    if (!r?.ok) { setActionError(refusalText(r?.data, 'The document couldn’t be opened just now. Try again.')); return; }
    window.open(r.data.url, '_blank', 'noopener,noreferrer');
  }
  async function upload(file: File) {
    if (uploading) return;
    setUploading(true); setActionError('');
    try {
      const { ok, data } = await postPermitDocument(q, permitId, file);
      if (!ok) { setActionError(refusalText(data, 'The document couldn’t be saved just now. Try again.')); return; }
      setRead(r => r && { ...r, permit: { ...r.permit, document: (data as { document: PermitView['document'] }).document } });
      onChanged?.();
    } catch {
      setActionError('The document couldn’t be saved. Check your connection and try again.');
    } finally {
      setUploading(false);
    }
  }
  async function renew() {
    if (busy) return;
    setBusy(true); setActionError('');
    try {
      // org-slug-ok: `q` is the host page's "orgSlug=…" query
      const r = await moneyFetch<{ id: string; name: string }>(`/api/admin/org/permits?${q}`, jsonInit('POST', { action: 'renew-permit', id: permitId }));
      if (!r.ok) { setActionError(refusalText(r.data, 'The permit couldn’t be renewed. Please try again.')); return; }
      onRenewed?.(r.data.id, r.data.name);
    } catch {
      setActionError('That didn’t go through. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  async function exportUse() {
    if (!view) return;
    try {
      const sheets = permitUseSheets(view, { today: tournamentToday(), sport: null, money });
      const brand = await clubWorkbookBrand(q);
      await downloadXLSX(buildFilename({ org: orgSlug, dataset: 'permit-use', scope: view.name }, 'xlsx'), sheets.headers, sheets.rows, sheets.sheetName, {
        columnNumFmts: sheets.columnNumFmts,
        rowStyles: sheets.rowStyles,
        notes: sheets.notes,
        masthead: {
          title: `${orgName} · ${view.name} · use`,
          subtitle: sheets.subtitle,
          meta: sheets.meta,
          logoDataUrl: brand.logoDataUrl,
        },
        footer: brand.footer,
        extraSheets: sheets.extraSheets,
        print: brand.print,
      });
    } catch {
      setActionError('The file couldn’t be made. Please try again.');
    }
  }

  const stepped = steps && { ...steps, prev: steps.prev && { ...steps.prev, onStep: () => void leave(steps.prev!.onStep) }, next: steps.next && { ...steps.next, onStep: () => void leave(steps.next!.onStep) } };

  if (failed) {
    return (
      <KitDialog kind="form" size="medium" eyebrow="Permit" title="Permit" raised={raised} onClose={onClose}>
        <LoadFailed title="We couldn’t load this permit." onRetry={() => void load()} />
      </KitDialog>
    );
  }
  if (!view) {
    return (
      <KitDialog kind="form" size="medium" eyebrow="Permit" title="Permit" raised={raised} onClose={onClose}>
        <LoadingState inline label="Loading the permit…" />
      </KitDialog>
    );
  }

  const u = view.use;
  const blocksRead = view.blocks;
  const oneWeekday = blocksRead.length && blocksRead.every(b => b.weekdays.length === 1 && b.weekdays[0] === blocksRead[0].weekdays[0]) ? blocksRead[0].weekdays[0] : null;
  const dayCount = oneWeekday ? u.days.length : 0;
  // ⚖ THE COST AS ROWS (owner 2026-10-11, decision sheet VA6EkqanHhEadNuDYeN3x5, Ask 2): the band holds the two figures
  // that describe the whole permit — what it costs and a full field's hour (the base every price is a percent of) — so it
  // can never grow or wrap; every other price is a ROW, one per price; the budget line's NAME is a read line, not a tile.
  const costTiles: MoneyTile[] = money ? [
    { key: 'cost', label: W.costLabel, figure: view.cost != null ? permitMoney(view.cost) : '—', caption: view.cost == null ? W.noCost : undefined },
    {
      key: 'hour', label: view.prices?.allFull ? W.anHourHeld : W.aFullFieldHour(permitNoun(view.kinds)),
      figure: view.prices?.fullHour != null ? permitMoney(view.prices.fullHour) : '—', hidden: view.cost == null,
    },
  ] : [];
  const noun = permitNoun(view.kinds);
  const priceRows = money && view.prices && !view.prices.allFull ? priceGroups(view.places, noun) : [];

  return (
    <>
      <KitDialog
        kind="form"
        size="medium"
        eyebrow={`Permit · ${view.year.name}`}
        title={view.name}
        raised={raised}
        onClose={() => void leave(onClose)}
        edit={canSave ? { editing, onToggle: () => void toggleEdit(), label: `Edit ${view.name}` } : undefined}
        status={said && !(saving || dirty || saveError || blocked)
          // Renew's line (its copy opens in its form) and Add's document line: said until the first edit takes the pill.
          ? <NoticePill inline key={said} message={said} onDone={() => onSaidDone?.()} />
          : editing ? <SavePill inline saving={saving} dirty={dirty} error={saveError || null} held={blocked} onRetry={() => void handleSave()} /> : undefined}
        steps={stepped}
        levelKey={view.id}
        busy={busy}
      >
        {editing ? (
          <PermitFields idPrefix="permit" q={q} permitId={view.id} draft={draft} onChange={change} venues={formVenues} money={money}
            moneyLocked={view.year.locked ? W.moneyLocked(view.year.name) : null} onManagePayees={() => setManaging(true)}
            document={(
              <div className={ck.field}>
                <span className={ck.label}>{W.document}</span>
                <AddDoor as="label" icon={Upload} style={{ cursor: uploading ? 'wait' : 'pointer' }}>
                  {uploading ? 'Uploading…' : view.document ? W.replaceDocument : W.uploadDocument}
                  <input type="file" accept="application/pdf,image/jpeg,image/png,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden disabled={uploading}
                    onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f); }} />
                </AddDoor>
                {view.document && <p className={ck.hint}>{view.document.name ?? W.documentAttached}{view.document.size !== null ? ` · ${fileSizeWords(view.document.size)}` : ''}</p>}
              </div>
            )} />
        ) : (
          <>
            {/* Keyed on the record's last change: a save reads the notice again with the window. */}
            <DatesOffNoticeBlock key={view.updatedAt} q={q} permitId={view.id} onGo={href => void leave(() => router.push(href))} />
            {/* ⚖ Export heads the window (owner 2026-10-11, Ask 1): its workbook summarises the WHOLE permit — reference,
                place, days, hours, dates, cost, prices, use — and an Export sits above what it exports, on the right
                (2026-10-09). On a phone the word hides and the 44px icon stays (the mobile admin rule). */}
            <h3 className={`${vl.sectionHead} ${own.headRow}`}>
              <span>{W.sectionPermit}</span>
              <button type="button" className={`btn btn-outline ${own.headDoor} ${ck.iconOnlyPhone}`} onClick={() => void exportUse()} aria-label="Export">
                <Download size={14} aria-hidden /> <span className={ck.btnWord}>Export</span>
              </button>
            </h3>
            <dl className={fy.read}>
              <dt>{W.issuer}</dt><dd>{view.issuerName ?? <span className={vl.quiet}>Not entered</span>}</dd>
              {view.reference && <><dt>{W.reference}</dt><dd>{view.reference}</dd></>}
              <dt>{W.heldFor}</dt><dd>{heldForWords(view.heldFor, view.heldForTeam?.name)}</dd>
              <dt>{W.dates}</dt>
              <dd>{formatEventDateRange(view.startsOn, view.endsOn, true)} <span className={own.docMeta} style={{ display: 'inline' }}>· {spanWords(view.startsOn, view.endsOn, oneWeekday, dayCount)}</span></dd>
              <dt>{W.document}</dt>
              <dd>
                {view.document ? (
                  // ⚖ Trust close-out 9: a reader who cannot open the file reads "File attached" — the route sends no name or size.
                  !!read?.canOpenFile && view.document.name !== null ? (
                    <>
                      <button type="button" className={own.docDoor} onClick={() => void openDocument()}><FileText size={14} aria-hidden />{view.document.name}</button>
                      <span className={own.docMeta}>{fileSizeWords(view.document.size ?? 0)} · added {formatStoredDate(view.document.addedAt, { withYear: false })}</span>
                    </>
                  ) : <span className={own.docDoor} style={{ cursor: 'default' }}><FileText size={14} aria-hidden />{W.documentAttached}</span>
                ) : <span className={vl.quiet}>{W.noDocument}</span>}
              </dd>
              {view.notes && <><dt>{W.notes}</dt><dd>{view.notes}</dd></>}
            </dl>

            <h3 className={`${vl.sectionHead} ${own.headRow}`}>
              <span>{W.sectionTime}</span>
              <span className={own.headFigure}>{hoursWords(view.blocks.reduce((n, b) => n + b.heldMinutes, 0))} held</span>
            </h3>
            {blocksRead.length ? (
              <div className={own.rows}>
                {blocksRead.map(b => (
                  <ReadRow key={b.id} title={blockWhere(b)} sub={`${weekdaysShort(b.weekdays)} · ${formatTimeRange(b.startTime, b.endTime)}`} figure={hoursWords(b.heldMinutes)} />
                ))}
              </div>
            ) : <p className={vl.quiet}>No time entered yet.</p>}
            <p className={own.under}>
              {view.datesOff.length
            {/* The club's first permit (Scheduling simplicity pass, stage 2): said once, above everything, while this window is open. */}
            {clubTimePointer && (
              <ClubTimeLine
                line={{ tone: 'quiet', text: CLUB_TIME_WORDS.pointer, permitId: null, offer: null }}
                doors={clubTimePointer.canChange
                  ? <a className={whereStyles.lineDoor} href={`/${encodeURIComponent(orgSlug)}/admin/org/settings#booking-on-club-time`}>{CLUB_TIME_WORDS.pointerDoor}</a>
                  : undefined} />
            )}
                ? `Dates off: ${view.datesOff.map(o => `${formatStoredDate(o.day, { withYear: false })}${o.note ? ` (${o.note})` : ''}`).join(', ')}.`
                : W.noDatesOff}
            </p>

            {money && (
              <>
                <h3 className={vl.sectionHead}>{W.sectionCost}</h3>
                <div className={own.windowBand}><MoneySummaryBand ariaLabel="The permit’s cost" tiles={costTiles} /></div>
                {priceRows.length > 0 && (
                  <>
                    <div className={own.rows}>
                      {priceRows.map(g => (
                        <ReadRow key={g.key} title={g.title} sub={g.size} figure={g.hour != null ? W.anHour(g.hour) : undefined} />
                      ))}
                    </div>
                    {view.prices?.fullHour != null && view.cost != null && (
                      <p className={own.under}>{fieldHourSentence(view.cost, view.prices.fullFieldHours, view.prices.fullHour, noun)}</p>
                    )}
                  </>
                )}
                <dl className={`${fy.read} ${own.budgetRead}`}>
                  <dt>{W.onTheBudget}</dt>
                  <dd>
                    {view.budgetLine ? (
                      <>
                        {view.budgetLine.name} <span className={own.docMeta} style={{ display: 'inline' }}>· {view.budgetLine.yearName}</span>
                        {!fromLine && onOpenLine && (
                          <><span className={own.docMeta} style={{ display: 'inline' }}> · </span><button type="button" className={`${own.bandDoor} tap-target`} onClick={() => void leave(() => onOpenLine(view.budgetLine!.id, view.budgetLine!.yearKey))}>{W.openTheLine} ›</button></>
                        )}
                      </>
                    ) : <span className={vl.quiet}>{W.noLine}</span>}
                  </dd>
                </dl>
              </>
            )}

            <h3 className={vl.sectionHead}>{W.sectionUse}</h3>
            {/* The Used line (Session 2D, round 1 Ask 9 A): Used stays booked time; unused time the final schedules hold that
                no team has is the band's ONE note (2D design check F1 + F2, Ask 1 A) — beneath it, its own gap, absent when
                there is none. */}
            <div className={own.windowBand}><MoneySummaryBand ariaLabel="How much of the permit is used" tiles={[
              { key: 'held', label: W.held, figure: hoursWords(u.heldMinutes) },
              { key: 'booked', label: W.booked, figure: hoursWords(u.bookedMinutes), caption: usedPercent(u.bookedMinutes, u.heldMinutes) },
              { key: 'unused', label: W.unused, figure: hoursWords(u.unusedMinutes) },
            ]} note={heldUnusedWords(u.heldUnused, u.unusedMinutes) ?? undefined} /></div>
            <div className={own.rows}>
              {blocksRead.map(b => (
                <UseRow key={b.id} title={blockWhere(b)} who={b.who} whoLevel={u.whoLevel}
                  note={b.unplacedMinutes > 0 ? `${hoursWords(b.unplacedMinutes)} with no facility set` : undefined}
                  figure={`${usedOfWords(b.bookedMinutes, b.heldMinutes)} · ${usedPercent(b.bookedMinutes, b.heldMinutes)}`} />
              ))}
            </div>
          </>
        )}
        {/* The door is New schedule, built on a computer only (W6) and only where something can take the time (W7): in those
            two cases the sentence stands where the door was, never a door that fails. */}
        {!editing && canBuild && (
          isPhone ? <p className={own.under}>{W.handOutPhone}</p>
          : read?.nothingToSchedule ? <p className={own.under}>{canOpen('module_house_league') ? W.nothingToSchedule : W.nothingToScheduleRep}</p>
          : (
            <p className={own.under}>
              <button type="button" className={`${own.bandDoor} tap-target`} onClick={() => void leave(() => router.push(`/${orgSlug}/admin/schedules?new=1&permit=${encodeURIComponent(view.id)}`))}>
                {W.handOut} ›
              </button>
            </p>
          )
        )}
        {/* ⚖ RESTYLED (13c): for the people who build schedules, the schedule's name is a door to it — where the same change
            waits in Needs attention; for everyone else it stays quoted text (a door they cannot open is absent). */}
        {!editing && handedOut.length > 0 && (canBuild ? (
          <p className={own.under}>
            {handedOut.map((h, i) => (
              <span key={h.id}>
                {i > 0 && (i === handedOut.length - 1 ? ' and ' : ', ')}
                <a className={own.handedDoor} href={`/${orgSlug}/admin/schedules/${h.id}`}
                  onClick={e => { e.preventDefault(); void leave(() => router.push(`/${orgSlug}/admin/schedules/${h.id}`)); }}>{h.name} ›</a>
              </span>
            ))}{' '}{W.handedOutDoor(handedOut.length)}
          </p>
        ) : <p className={own.under}>{W.handedOutBy(handedOut.map(h => h.name))}</p>)}
        {canSave && !editing && (
          <div className={vl.recordEnd}>
            <RecordAction icon={<RotateCw size={13} aria-hidden />} onClick={() => void renew()} disabled={busy}>{W.renew}</RecordAction>
            {handedOut.length === 0 && <RecordDelete onClick={() => void leave(() => setAsking('delete'))}>{W.deleteDoor}</RecordDelete>}
          </div>
        )}
        {actionError && <FormError inPlace>{actionError}</FormError>}
      </KitDialog>
      {asking === 'delete' && (
        <PermitDeleteQuestion q={q} id={view.id} name={view.name} onClose={() => setAsking(null)} onDone={() => { setAsking(null); onDeleted?.(view.name); }} />
      )}
      {/* A change to the issuer it names is an edit to the permit: it saves as any other change does. */}
      {managing && editing && (
        <PayeesWindow q={q} raised onClose={() => setManaging(false)}
          onChanged={c => { const next = followIssuer(draft, c); if (next !== draft) change(next); }} />
      )}
    </>
  );
}


/**
 * ⚖ WHAT THIS PERMIT'S DATES OFF TOOK (Club Tier Stage 13c, C2 = A — owner 2026-11-08; drawing, the permit window): the
 * notice heading the window while bookings stand on its dates off from today on, and gone when nothing is left on those days
 * or the days have passed. ONLY what this permit's own dates off took — never everything at the park (the "Outside it" the
 * owner removed on Oct 11). The rows are named as the reader's Calendar names them; each door is drawn only where the reader
 * can go (absent, never greyed) — the treasurer reads the list alone. Its own read, so a failure is the notice's alone.
 * Phone: the rows fold under "All 8 bookings ▾" (the schedule's Needs attention folds the same way), the doors stay.
 */
function DatesOffNoticeBlock({ q, permitId, onGo }: {
  q: string;
  permitId: string;
  /** Follow a door — the window settles its form first. */
  onGo: (href: string) => void;
}) {
  const isPhone = useIsPhone();
  const [notice, setNotice] = useState<DatesOffNotice | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    // org-slug-ok: `q` is the host page's "orgSlug=…" query
    const r = await moneyFetch<{ notice: DatesOffNotice | null }>(`/api/admin/org/permits?${q}&taken=${encodeURIComponent(permitId)}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setFailed(false);
    setNotice(r.data.notice);
  }, [q, permitId, beginRead]);
  useDeferredLoad(true, load);

  if (failed) {
    return (
      <div className={own.notice} role="status">
        <div className={own.noticeHead}>
          <AlertTriangle size={17} aria-hidden />
          <div>
            <span className={own.noticeTitle}>{W.takenFailed}</span>
            <button type="button" className={`${own.bandDoor} tap-target`} onClick={() => void load()}>Try again</button>
          </div>
        </div>
      </div>
    );
  }
  if (!notice || !notice.count) return null;
  const go = (href: string) => (e: MouseEvent) => { e.preventDefault(); onGo(href); };
  const rows = (
    notice.groups.map(g => (
      <div key={`${g.day}-${g.heading}`}>
        <span className={own.noticeDay}>{g.heading}</span>
        <div className={own.noticeRows}>
          {g.rows.map(r => {
            const inner = (
              <>
                <span className={own.noticeTime}>{clockOf(r.startMs)}</span>
                <span className={own.noticeWhat}>{r.title}{r.line && <span className={own.noticeLine}>{r.line}</span>}</span>
                <span className={kit.chip}>{r.chip}</span>
                <span className={own.noticeChev} aria-hidden>{r.door && <ChevronRight size={14} />}</span>
              </>
            );
            return r.door
              ? <a key={r.key} className={own.noticeRow} href={r.door.href} onClick={go(r.door.href)} aria-label={`${r.title}, ${clockOf(r.startMs)}: ${r.door.label}`}>{inner}</a>
              : <div key={r.key} className={own.noticeRow}>{inner}</div>;
          })}
        </div>
      </div>
    ))
  );
  return (
    <section className={own.notice} aria-label="Bookings on the dates off">
      <div className={own.noticeHead}>
        <AlertTriangle size={17} aria-hidden />
        <div>
          <span className={own.noticeTitle}>{takenHeading(notice.count, notice.days)}</span>
          <p className={own.noticeSub}>{W.takenSub(notice.count)}</p>
        </div>
      </div>
      {isPhone ? (
        <>
          <button type="button" className={own.noticeFold} aria-expanded={open} onClick={() => setOpen(o => !o)}>
            {W.takenAll(notice.count)}<ChevronDown size={16} aria-hidden />
          </button>
          {open && rows}
        </>
      ) : rows}
      {notice.doors.length > 0 && (
        <div className={own.noticeDoors}>
          {notice.doors.map(d => (
            <a key={d.href} className={own.noticeDoor} href={d.href} onClick={go(d.href)}>{d.label}<ChevronRight size={isPhone ? 16 : 14} aria-hidden /></a>
          ))}
        </div>
      )}
      <p className={own.noticeFine}>{W.takenFine}</p>
    </section>
  );
}

/** Sends the issuer's document for a saved permit (PDF, JPG, PNG or Word; the route holds the rules). */
async function postPermitDocument(q: string, permitId: string, file: File): Promise<{ ok: boolean; data: unknown }> {
  const body = new FormData();
  body.append('file', file);
  // org-slug-ok: `q` is the host page's "orgSlug=…" query
  const res = await fetch(`/api/admin/org/permits/document?${q}&id=${encodeURIComponent(permitId)}`, { method: 'POST', body });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

// ── Add permit (create asks) ─────────────────────────────────────────────────────────────────────────

/** A venue added from "＋ Add a venue" (S1·2), slotted in by name: the library's own order (the server's) is never re-sorted
 *  around it (/review). The window's list and its host's both use it. */
export function withAddedVenue<V extends { id: string; name: string }>(list: readonly V[], added: V): V[] {
  const rest = list.filter(v => v.id !== added.id);
  const at = rest.findIndex(v => v.name.localeCompare(added.name) > 0);
  return at < 0 ? [...rest, added] : [...rest.slice(0, at), added, ...rest.slice(at)];
}

export function AddPermitWindow({ q, venues: givenVenues, money, startVenueId, onVenueAdded, onAdded, onClose }: {
  q: string;
  venues: readonly LibraryVenue[];
  money: boolean;
  /** A first block at this venue (Add permit opened from a venue). */
  startVenueId?: string | null;
  /** A venue added from a block's "＋ Add a venue" (S1·2): the host keeps it in its own list. The form has it either way. */
  onVenueAdded?: (venue: LibraryVenue) => void;
  /** `note`: the permit is added but something with it isn't (its document) — the permit's window says it. `pointer`: the
   *  club's first permit, so its window says, once, that coaches can still book on it (Scheduling simplicity pass, stage 2). */
  onAdded: (id: string, name: string, startsOn: string, note?: string, pointer?: ClubTimePointer | null) => void;
  onClose: () => void;
}) {
  // A member limited to some team groups holds a permit only for one of their teams (leftover call 1): the form starts there.
  const { limitedToTeamGroups } = useOrg();
  const [draft, setDraft] = useState<PermitDraft>(() => ({
    ...EMPTY_PERMIT_DRAFT(),
    ...(limitedToTeamGroups ? { heldFor: 'team' as const } : {}),
    blocks: [{ key: newKey('blk'), id: null, venueId: startVenueId ?? '', facilityIds: [], weekdays: [], startTime: '', endTime: '' }],
  }));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  /** Payees, raised over this form (Stage 3d Ask 7a) — the permit waits underneath, exactly as typed. */
  const [managing, setManaging] = useState(false);
  // "＋ Add a venue" (Scheduling end to end S1·2, owner 2026-11-27): the Venue library's own Add venue window, raised over
  // this form as Payees is. The new venue joins the form's list in the library's name order and comes back chosen in the
  // block it was asked from; Cancel leaves the block as it was. Kept here as well as told to the host, so the form never
  // waits on the host's list.
  const [addingVenue, setAddingVenue] = useState<{ blockKey: string; fieldId: string } | null>(null);
  const [addedVenues, setAddedVenues] = useState<LibraryVenue[]>([]);
  const venues = useMemo(() => addedVenues.reduce<readonly LibraryVenue[]>(withAddedVenue, givenVenues), [givenVenues, addedVenues]);
  const refocusVenue = (fieldId: string) => window.requestAnimationFrame(() => document.getElementById(fieldId)?.focus());
  const facilities = useMemo(() => facilitiesOf(venues), [venues]);
  async function add() {
    if (busy) return;
    const held = permitHeldReason(draft, facilities, money);
    if (held) { setError(held.replace(/ to save it\.$/, '.')); return; }
    setBusy(true); setError('');
    try {
      // org-slug-ok: `q` is the host page's "orgSlug=…" query
      const r = await moneyFetch<{ id: string; clubTimePointer?: ClubTimePointer | null }>(`/api/admin/org/permits?${q}`, jsonInit('POST', { action: 'add-permit', data: permitPayload(draft) }));
      if (!r.ok || !r.data.id) { setError(refusalText(r.data, 'The permit couldn’t be added. Please try again.')); return; }
      if (file) {
        const up = await postPermitDocument(q, r.data.id, file).catch(() => null);
        if (!up?.ok) {
          // The permit is saved; only its document didn't make it — said in the permit's window, never lost silently.
          onAdded(r.data.id, draft.name.trim(), draft.startsOn,
            `The permit is added, but its document wasn’t: ${refusalText(up?.data, 'add it again with the pencil')}`, r.data.clubTimePointer);
          return;
        }
      }
      onAdded(r.data.id, draft.name.trim(), draft.startsOn, undefined, r.data.clubTimePointer);
    } catch {
      setError('The permit couldn’t be added. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
    <KitDialog
      kind="form"
      size="medium"
      eyebrow="Permits"
      title={W.addTitle}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-lime" onClick={() => void add()} disabled={busy}>{busy ? 'Adding…' : W.addButton}</button>
        </>
      )}
    >
      <FormError>{error}</FormError>
      <PermitFields idPrefix="new-permit" q={q} draft={draft} onChange={setDraft} venues={venues} money={money}
        onManagePayees={() => setManaging(true)} onAddVenue={(blockKey, fieldId) => setAddingVenue({ blockKey, fieldId })}
        document={(
          <div className={ck.field}>
            <span className={ck.label}>{W.document}</span>
            <AddDoor as="label" icon={Upload}>
              {file ? file.name : W.uploadDocument}
              <input type="file" accept="application/pdf,image/jpeg,image/png,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden onChange={e => setFile(e.target.files?.[0] ?? null)} />
            </AddDoor>
            <p className={ck.hint}>{file ? fileSizeWords(file.size) : W.documentHint}</p>
          </div>
        )} />
    </KitDialog>
    {managing && (
      <PayeesWindow q={q} raised onChanged={c => setDraft(d => followIssuer(d, c))} onClose={() => setManaging(false)} />
    )}
    {addingVenue && (
      // The library's own add (its route, its save rule — the same one Add permit's route checks).
      <AddVenueWindow q={q} raised
        onClose={() => { setAddingVenue(null); refocusVenue(addingVenue.fieldId); }}
        onAdded={v => {
          setAddedVenues(a => [...a.filter(x => x.id !== v.id), v]);
          onVenueAdded?.(v);
          setDraft(d => ({ ...d, blocks: d.blocks.map(b => (b.key === addingVenue.blockKey ? { ...b, venueId: v.id, facilityIds: [] } : b)) }));
          setAddingVenue(null);
          refocusVenue(addingVenue.fieldId);
        }} />
    )}
    </>
  );
}

// ── Delete (red, asks) ───────────────────────────────────────────────────────────────────────────────

export function PermitDeleteQuestion({ q, id, name, onClose, onDone }: { q: string; id: string; name: string; onClose: () => void; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    if (busy) return;
    setBusy(true); setError('');
    try {
      // org-slug-ok: `q` is the host page's "orgSlug=…" query
      const r = await moneyFetch(`/api/admin/org/permits?${q}`, jsonInit('POST', { action: 'delete-permit', id }));
      if (!r.ok) { setError(refusalText(r.data, 'The permit couldn’t be deleted. Please try again.')); return; }
      onDone();
    } catch {
      setError('That didn’t go through. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <KitDialog kind="question" title={W.deleteTitle(name)} onClose={onClose} busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={() => void go()} disabled={busy}>{busy ? 'Deleting…' : 'Delete'}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      <p className={ck.hint}>{W.deleteBody}</p>
    </KitDialog>
  );
}
