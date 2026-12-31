'use client';
/**
 * THE CLUB'S MONEY SCREENS' SHARED PARTS (Club Tier Stage 3a, session 2). Small, and only what RepKit
 * does not already draw: a money figure and a day in the club's words, a window's facts, a coach's quote, the
 * state chip an allocation or a bill carries, the method picker,
 * and the one way a refused money move is read back to the screen.
 *
 * ⚠ NO FIGURE IS COMPUTED HERE. Collected, Outstanding, Overdue, Next due, Sent and a book's Balance come
 * from the server, which takes them from lib/club-money-figures.ts (the "same figure, one definition"
 * guard holds it). A screen formats; it never re-adds.
 */
import { useState, type ReactNode } from 'react';
import { kitCountText } from '@/lib/admin-kit-nav';
import { AlertCircle } from 'lucide-react';
import KitDialog, { DialogReason } from '../KitDialog';
import { fmt } from '@/lib/coach-money-summary';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { formatStoredDate } from '@/lib/timezone';
import { DUES_PAYMENT_METHODS, DUES_PAYMENT_METHOD_LABEL, type DuesPaymentMethod } from '@/lib/types';
import type { ClubBillChip } from '@/lib/club-money-figures';
import { daysLateWords } from '@/lib/club-money-words';
import { RepChip, repKit } from '../RepKit';
import ck from '../ClubKit.module.css';
import DateInput from '@/components/shared/DateInput';
import SublinedChoice, { type SublinedOption } from '@/components/coaches/SublinedChoice';
import shared from '@/app/[orgSlug]/coaches/coaches.module.css';
import frame from '../../AdminKitFrame.module.css';
import styles from './Money.module.css';

export { styles as moneyKit };

/** "$1,350.00" — every money figure carries its dollar sign (standard §3.7). Null → blank. */
export const money = (n: number | null | undefined): string => (n == null ? '' : fmt(n));

/** "−$150.00": a minus sign, never a hyphen (the payout and payment rows). */
export const signed = (n: number): string => (n < 0 ? `−${money(-n)}` : money(n));

/** "Sep 28" — a day this year in the club's words (`formatStoredDate`, never a hand-roll). */
export const day = (d: string | null | undefined): string => formatStoredDate(d, { withYear: false });

/** "One installment" / "three installments" — a count said as a word up to ten, as the drawings say it. */
const NUMBER_WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function installmentsWord(n: number, capital = false): string {
  const w = `${NUMBER_WORD[n] ?? n} ${n === 1 ? 'installment' : 'installments'}`;
  return capital ? `${w.charAt(0).toUpperCase()}${w.slice(1)}` : w;
}

/* A money route's answer read once, a JSON body, a refusal in words — `lib/money-fetch.ts` (the coach's
   Payees page reads its routes the same way, and the admin kit is admin-only). Re-exported for every
   club caller. */
export { jsonInit, moneyFetch, refusalText };

/** A typed amount ("$1,250.00", "1250") in dollars to the cent, or null when it isn't a positive amount up to `max`
 *  (a ledger line's cap by default; the plan's lines allow more). */
export function parseAmount(s: string, max = 999_999.99): number | null {
  const n = Number(s.replace(/[$,\s]/g, ''));
  return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 100) / 100 : null;
}

/** Did the money change under the caller? (409 `money_state_changed` — refresh in place.) */
export const isStale = (status: number, data: unknown): boolean =>
  status === 409 && (data as { code?: string })?.code === 'money_state_changed';

/** What a money move came back as: done (with the page's notice), or refused in words (stale = re-read). */
export type MoveResult = { ok: true; text: string } | { ok: false; error: string; stale: boolean };

/**
 * One money move, read into a `MoveResult`: the server's refusal sentence (a coded one mapped through
 * `codeWords` first — `unlinked`, say), else the fallback. Network failures throw; the window says so.
 */
export async function moneyMove(url: string, init: RequestInit, p: {
  fallback: string; done: string; codeWords?: Record<string, string>;
}): Promise<MoveResult> {
  const r = await moneyFetch(url, init);
  if (r.ok) return { ok: true, text: p.done };
  const code = (r.data as { code?: string }).code;
  return {
    ok: false,
    error: (code && p.codeWords?.[code]) || refusalText(r.data, p.fallback),
    stale: isStale(r.status, r.data),
  };
}

/**
 * THE CORRECTION QUESTION — Decline, Undo a payment, Reverse an approval, Void a line, Void a transfer
 * (Ask 3). One shape: what changes (named on both sides), a required reason, Keep it, and the act —
 * NEVER red, because each keeps its lines (marked void) and can be done again. A stale answer is
 * refused in words and the caller re-reads in place (`onDone(null, true)`).
 */
export function ReasonQuestion({
  eyebrow, title, lead, extra, label, placeholder, hint, missing, keepLabel = 'Keep it', confirmLabel, busyLabel, failText,
  ready = true, followKeyboard = false, submit, onClose, onDone,
}: {
  /** Rides above a phone's keyboard (KitDialog's own prop), for a reason box a soft keyboard would cover. */
  followKeyboard?: boolean;
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** A control above the reason (which payment to undo). */
  extra?: ReactNode;
  /** False holds the act (nothing left to act on after a re-read); Keep it still answers. */
  ready?: boolean;
  label?: string;
  placeholder?: string;
  hint?: ReactNode;
  /** Said when the reason is empty ("Say why — the coach reads it."). */
  missing: string;
  keepLabel?: string;
  confirmLabel: string;
  busyLabel: string;
  /** "The line couldn’t be voided." — the start of both failure sentences. */
  failText: string;
  submit: (reason: string) => Promise<MoveResult>;
  onClose: () => void;
  onDone: (text: string | null, keepOpen?: boolean) => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function go() {
    if (busy || !ready) return;
    if (!reason.trim()) { setError(missing); return; }
    setBusy(true); setError('');
    try {
      const r = await submit(reason.trim());
      if (r.ok) { onDone(r.text); return; }
      setError(r.error || `${failText} Please try again.`);
      if (r.stale) onDone(null, true);
    } catch {
      setError(`${failText} Check your connection and try again.`);
    } finally {
      setBusy(false);
    }
  }
  return (
    <KitDialog
      kind="question"
      followKeyboard={followKeyboard}
      eyebrow={eyebrow}
      title={title}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{keepLabel}</button>
          <button type="button" className="btn btn-outline" onClick={() => void go()} disabled={busy || !ready}>{busy ? busyLabel : confirmLabel}</button>
        </>
      }
    >
      {extra}
      {lead != null && <p className={styles.lead1}>{lead}</p>}
      <ReasonField id="reason-why" label={label} value={reason} onChange={setReason} placeholder={placeholder} hint={hint} />
      {/* In place, under the reason: the refusal is about that field, and a question window is short enough to see it. */}
      <FormError inPlace>{error}</FormError>
    </KitDialog>
  );
}

/* ⚰ `FigureCards` (a page's figure cards) and `Tiles` (a window's) STOOD HERE (retired Club Tier Stage 3d, owner
   2026-10-08: "the new standard is that they are connected"). Every club money summary — an allocation's figures, a
   team's bill, a team's account — is the portal's ONE joined band, `MoneySummaryBand` (a figure the club reads but
   doesn't own carries `held`). */

/**
 * A window's facts: a label on the left, its value on the right (the drawing's record box). ⚠ The
 * shared kit's box (Ledger Parity, 2026-10-02) — the coach's read window draws the same one, so the
 * recipe lives once, in `components/coaches/kit/Ledger.module.css`.
 */
export { RecordFacts as Facts } from '@/components/coaches/kit';

/** A coach's own words, quoted. */
export const Quote = ({ children }: { children: ReactNode }) => <p className={styles.quote}>“{children}”</p>;

/**
 * The ONE chip an allocation or a team's bill carries (specimen 2), in words and colour: Overdue with
 * its count (red — only the club can chase it), Sent · confirm (blue — waiting on the club), Due and the
 * date (amber), First due (quiet), Paid in full (olive). The chip key is the server's (`clubBillChip`).
 */
/** "1 day late" / "15 days late" — the wording lives with the club's other words (a team's bill's Outstanding line says it too). */
export { daysLateWords };

/** A waiting count: the rail's amber pill — the number, never words (owner ruling 2026-10-01). The Overview's still-open
 *  rows, the Teams table, the Team pill's list and a team's Needs you all draw this one. */
/** `label`: the count's spoken name where "waiting" is not the word (a season's registrations to review). */
export function WaitingCount({ n, label }: { n: number; label?: string }) {
  return <span className={frame.count} style={{ marginLeft: 0 }} aria-label={label ?? `${n} waiting`}>{kitCountText(n)}</span>;
}

/** A plain number in a list that also holds a `WaitingCount`: the same box without the amber (owner 2026-12-21). Always
 *  the exact number — a total is not a "99+" signal. */
export function QuietCount({ n, label }: { n: number; label?: string }) {
  return <span className={`${frame.count} ${frame.countQuiet}`} style={{ marginLeft: 0 }} aria-label={label}>{n}</span>;
}

/** The red chip that says it: an allocation's team row, Coming due's overdue row, a team's bill. */
export function LateChip({ days }: { days: number }) {
  return <RepChip tone="bad">{daysLateWords(days)}</RepChip>;
}

export function BillChip({ chip, overdueCount, sentCount, nextDue, daysLate, firstDue }: {
  chip: ClubBillChip;
  overdueCount: number;
  sentCount?: number;
  nextDue: string | null;
  /** A team's bill reads "15 days late" where the list reads "2 overdue". */
  daysLate?: number | null;
  firstDue?: string | null;
}) {
  switch (chip) {
    case 'overdue':
      return <RepChip tone="bad">{daysLate != null && daysLate > 0 ? daysLateWords(daysLate) : `${overdueCount} overdue`}</RepChip>;
    case 'sent':
      return <RepChip tone="info">{sentCount && sentCount > 1 ? `${sentCount} sent · confirm` : 'Sent · confirm'}</RepChip>;
    case 'due_soon':
      return <RepChip tone="warn">{nextDue ? `Due ${day(nextDue)}` : 'Due soon'}</RepChip>;
    case 'paid_in_full':
      return <RepChip tone="good">Paid in full</RepChip>;
    default:
      return <RepChip>{firstDue ?? nextDue ? `${firstDue ? 'First due' : 'Next due'} ${day(firstDue ?? nextDue)}` : 'Not due yet'}</RepChip>;
  }
}

/**
 * A pick-one field whose answers carry a second line: the portal's two-line dropdown (the Role picker's shape), never a
 * native `<select>` running a name and its detail together with a dash (owner 2026-10-22; these five, 2026-12-31).
 * ⚠ RE-PICKING THE ANSWER ALREADY CHOSEN DOES NOTHING, as in a native select: a caller's change may clear what depends
 * on the answer (Add an entry's budget word, a bill's typed amount). A `<div>`, not a wrapping `<label>`: a label would
 * hand every press inside the open list back to the button.
 */
export function ChoiceField<T extends string>({ id, label, value, onChange, options, required = false, placeholder, hint }: {
  id: string; label: string; value: T | null; onChange: (v: T) => void; options: ReadonlyArray<SublinedOption<T>>;
  required?: boolean; placeholder?: string;
  /** A sentence under the field, read with it. */
  hint?: string;
}) {
  return (
    <div className={ck.field}>
      <label className={ck.label} htmlFor={id}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</label>
      <SublinedChoice id={id} label={label} variant="toolbar" triggerClassName={`${ck.select} ${shared.convChoiceToolbarField}`}
        placeholder={placeholder} options={options} value={value} onChange={v => { if (v !== value) onChange(v); }}
        describedBy={hint ? `${id}-hint` : undefined} />
      {hint && <span id={`${id}-hint`} className={ck.hint}>{hint}</span>}
    </div>
  );
}

/** How the money came: the product's one method list (one spelling — "E-transfer"), as a dropdown. */
export function MethodField({ id, label, value, onChange, required = true, emptyLabel = 'Choose…', methods = DUES_PAYMENT_METHODS }: {
  id: string; label: string; value: DuesPaymentMethod | ''; onChange: (v: DuesPaymentMethod | '') => void; required?: boolean;
  /** The empty choice's words: "Choose…" where a method is required, "Not recorded" where it is not (house-league fees). */
  emptyLabel?: string;
  /** The ways it may have come (a team's event bill: never by card, which is Stripe's). Every way by default. */
  methods?: readonly DuesPaymentMethod[];
}) {
  return (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</span>
      <select id={id} className={ck.select} value={value} onChange={e => onChange(e.target.value as DuesPaymentMethod | '')}>
        <option value="">{emptyLabel}</option>
        {methods.map(m => <option key={m} value={m}>{DUES_PAYMENT_METHOD_LABEL[m]}</option>)}
      </select>
    </label>
  );
}

/** A required day field (the club's day by default — never UTC). */
export function DayField({ id, label, value, onChange, max, describedBy }: {
  id: string; label: string; value: string; onChange: (v: string) => void; max?: string;
  /** A line elsewhere on the card that says what this date is for (the bank check after a start). */
  describedBy?: string;
}) {
  return (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}<span className={repKit.req} aria-hidden>*</span></span>
      <DateInput id={id} className={ck.input} value={value} max={max} onChange={v => onChange(v)} aria-describedby={describedBy} />
    </label>
  );
}

/** A plain text field with an optional hint. */
export function TextField({ id, label, value, onChange, placeholder, hint, required = false, maxLength = 100 }: {
  id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  hint?: ReactNode; required?: boolean; maxLength?: number;
}) {
  return (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}{required && <span className={repKit.req} aria-hidden>*</span>}</span>
      <input id={id} className={ck.input} value={value} placeholder={placeholder} maxLength={maxLength} onChange={e => onChange(e.target.value)} />
      {hint != null && <p className={ck.hint}>{hint}</p>}
    </label>
  );
}

/** The required reason a correction asks for (Undo, Reverse, Void, Decline). */
export function ReasonField({ id, label = 'Why?', value, onChange, placeholder, hint }: {
  id: string; label?: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: ReactNode;
}) {
  return (
    <label className={ck.field} htmlFor={id}>
      <span className={ck.label}>{label}<span className={repKit.req} aria-hidden>*</span></span>
      <textarea id={id} className={ck.textarea} value={value} maxLength={500} placeholder={placeholder}
        onChange={e => onChange(e.target.value)} rows={2} data-autofocus="" />
      {hint != null && <p className={ck.hint}>{hint}</p>}
    </label>
  );
}

/**
 * A refusal line inside a window (standard §3.7's error row). In a window with a foot it sits BESIDE THE BUTTON
 * (Ask 11, owner 2026-10-08 — the reason was printed at the top, out of view once the window was scrolled): it is
 * written into the window's reason slot (`KitReasonSlot`), seen at any scroll. A reason that belongs to ONE field —
 * a month that can't change, a cheque that can't clear, a switch that didn't save — passes `inPlace` and stays
 * under that field (the held-reason rule). A new reason speaks even when a change in the body had quieted the old.
 * The window's one refusal line (`DialogReason`) in the money kit's type, with its mark in the foot.
 */
export function FormError({ children, inPlace = false }: { children: ReactNode; inPlace?: boolean }) {
  return (
    <DialogReason className={repKit.formError} inPlace={inPlace} icon={<AlertCircle size={15} aria-hidden className={styles.reasonIcon} />}>
      {children}
    </DialogReason>
  );
}
