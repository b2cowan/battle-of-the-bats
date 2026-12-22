'use client';
import { Fragment, useState, useEffect, useCallback, useMemo, useRef, use, type ReactNode } from 'react';
import { newMoneyInWordNote } from '@/lib/coach-budget-totals';
import {
  Building2, ArrowUpRight, ArrowDownLeft, Plus, Trash2, Clock,
  ChevronRight, AlertTriangle, CheckCircle2,
} from 'lucide-react';
import { useCoaches } from '@/lib/coaches-context';
import { EARLIER_SEASON_WORDS, coachWhatTheClubReads, stillOwedFromSeasonWord } from '@/lib/club-money-words';
import { useOrg } from '@/lib/org-context';
import CoachNotOnTeam from '@/components/coaches/CoachNotOnTeam';
import CoachEmptyState from '@/components/coaches/CoachEmptyState';
import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import RoomShell, { type RoomTile } from '@/components/coaches/RoomShell';
import { useRoomAddress } from '@/components/coaches/useRoomAddress';
import { roomNeighbours } from '@/lib/room-neighbours';
import MoneyExportButton from '@/components/coaches/MoneyExportButton';
import BudgetItemPicker, { type BudgetItemSelection } from '@/components/accounting/BudgetItemPicker';
import MoneySummaryBand from '@/components/coaches/MoneySummaryBand';
import SublinedChoice from '@/components/coaches/SublinedChoice';
import { useSharedMoneyRead, useBumpMoneyRevision, useOnMoneyRevisionBump } from '@/lib/coach-money-refresh';
import {
  CLUB_MONEY_ITEM_DIRECTION, CLUB_MONEY_IN_ASK, CLUB_REQUEST_METHOD_WORDS as RMW, clubMoneyInWord, clubRequestItemDirection,
  clubRequestMethods, requestMethodAsFiled, requestMethodLabel, requestPaidFacts, requestPaidOn,
  type ClubMoneyInMeaning, type ClubRequest, type ClubRequestType,
} from '@/lib/coach-club-money';
import { tournamentToday, formatStoredDate, formatShortWeekdayDate, orgDayKey } from '@/lib/timezone';
import { canViewSchedule, hasRecordAccess } from '@/lib/coach-capabilities';
import TeamListWindow from '@/components/coaches/TeamListWindow';
import { clubBillFigures, clubInstallmentDue, clubInstallmentLeftTeamOn, clubInstallmentReceivedOn, clubInstallmentState, requestIsSettled, requestWaitsOnClub } from '@/lib/club-money-figures';
import { HAND_BACK_WORDS as HB, waitingOnClubCaption } from '@/lib/club-hand-back-words';
import { coachSentLine, howItCame, methodWord } from '@/lib/club-money-words';
import refusal from '@/components/coaches/CoachSeasonRefusalNotice.module.css';
import { DUES_PAYMENT_METHODS, DUES_PAYMENT_METHOD_LABEL, type RepAllocationInstallment, type BudgetCategoryWithItems } from '@/lib/types';
import { CLUB_MONEY_COLUMNS, clubMoneyRows } from '@/lib/coach-money-exports';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { movedEnds } from '@/lib/club-event-move';
import { PAY_METHODS } from '@/lib/club-event-paid-words';
import { ratePct } from '@/lib/club-event-price';
import { cancelStanding, type TeamBill } from '@/lib/club-event-team-bill';
import { teamBillHistory } from '@/lib/club-event-team-bill-history';
import CoachCollapseSection from '@/components/coaches/CoachCollapseSection';
import CoachLoadError from '@/components/coaches/CoachLoadError';
import LoadingState from '@/components/shared/LoadingState';
import DateInput from '@/components/shared/DateInput';
import styles from '../../../../coaches.module.css';
import ebStyles from './eventBill.module.css';
import EventBillHistory from './EventBillHistory';
import { CoachListToolbar } from '@/components/coaches/kit';
import ViewPills from '@/components/shared/ViewPills';
import { joinWithAnd } from '@/lib/utils';

/**
 * ═══ THE CLUB TAB — one relationship, one screen (money redesign P4, owner-ruled 2026-08-17) ═══
 *
 * Two tabs became one. *Allocations* (what the club bills the team) and *Payments* (what the team
 * asks of the club) were two halves of one relationship, and a coach had to hold both in their head
 * to answer the only question either of them exists for: **where do we stand with the club?**
 *
 * ⚠ THIS IS NOT A SECOND DATED BOOK. A flat, dated list of club money already exists — the register
 * filtered to Club (§4.2/§4.3 of the redesign plan) — and building another here would be two books
 * telling one story. This screen is the WORKSPACE: the standing band on top, then the two workflows
 * in the order money flows. An obligation with due dates first, the conversation second.
 *
 * ⚠⚠ WHAT THE MERGE DELIBERATELY DID NOT TOUCH. Everything §35 established carries in whole: the
 * record window, editing while pending, pencil-vs-eye on the row, the withdraw confirmation naming
 * the request, the busy-window lock, the read-only assistant. Moving a door is not re-opening a
 * decision — every one of those rules is reproduced below with its reasoning, not re-derived.
 *
 * ⚠ SEASON-SCOPED, BOTH HALVES (owner ruling 2026-08-17). The two APIs behind this screen were the
 * last team-LIFETIME readers of club money in the product; Cash on hand, the register and the
 * season close-out pot had all been season-scoped by P3, so on any team past its first year this
 * screen's own figures disagreed with the Money overview. Nothing showed the two side by side —
 * which is exactly what a merged tab does.
 *
 * ⚠ IT RENDERS BETWEEN SEASONS, READ-ONLY. Both old tabs vanished the moment a season finished, so
 * a coach could see the club's money on the register but could not open the workspace to read what
 * those instalments were or how a request was decided. These are RECORDS — nothing here recomputes
 * — so they render in place with every write control withdrawn. `isReadOnly` comes from the server,
 * not from the client's own guess about the season.
 *
 * ⚖⚖ LIST · ROOM · QUESTION (owner-ruled 2026-09-02, superseding the 2026-09-01 fold). The table is
 * a LIST again — fixed rows that never grow a form. A club BILL opens its ROOM (`RoomShell`: tiles,
 * the fieldless one-tap installments, the live filing control at a control's width, a named
 * Prev/Next across the bills as the list shows them), addressed by `?clubBill=`. A club REQUEST is a
 * QUESTION: the form it was made in is its one editor — "Edit" while the club has not answered,
 * "Details" once it has — with the team's own filing live inside it either way, because the ask
 * locks and the filing never does (D3). What the in-row fold did for month-end (several bills open
 * at once) is answered by a declined request's reason previewed on its row, and by named Prev/Next
 * inside the room — walk the bills without returning to the list. The fold, its multi-open map and
 * its live controls in table rows are gone.
 *
 * ⚖ EVERY ROW OF THIS TABLE ENDS IN THE SAME GLYPH, AND ONLY THAT (owner, §134 walk, 2026-09-03).
 * Two exceptions were removed on the same pass: the requests band's "Edit"/"Details" button, and
 * the bills band's one-tap "Record as paid · $x" pill (D5, reversed). Each was defensible alone and
 * together they made one five-row table end in three different shapes — while the pill, which
 * applies to a minority of bills, sized the action column for ALL of them. Recording a payment
 * lives on the installment inside the room, which is where Player dues has always put it.
 */

interface AllocationSplit {
  id: string;
  allocationId: string;
  allocationDescription: string;
  amount: number;
  notes: string | null;
  budgetCategoryId: string | null;
  budgetItemId: string | null;
  budgetCategoryName: string | null;
  budgetItemName: string | null;
  installments: RepAllocationInstallment[];
  /** The credits against this bill (Club Tier Stage 11d): each with the part each payment took (stored at the credit). */
  credits?: { id: string; on: string; reason: string; source: 'hand_back' | 'changes' | 'trade'; parts: { installmentId: string; amount: number }[] }[];
  /** A team's BILL FOR EVENT TICKETS (Board Ready Stage 5 Part 5, part 2b; ruling 55), not an allocation: one bill of one payment
   *  (its `installments` hold that one). Its room shows the event's lines, We've sent it, File it and See the bill; never Change our
   *  list (part 3). Its writes go to its own door (`event-bills/{id}`), its filing through this tab's one filing door. */
  eventBill?: TeamBill;
}

/** A request as this tab reads it: the shared shape, plus the hand-back ask it carries (Stage 11d). */
type PanelRequest = ClubRequest & {
  handBack?: {
    id: string; state: string; scheduleName: string; count: number; first: string | null; last: string | null;
    weekday: number | null; closedAt: string | null; creditedCents?: number | null; toPayCents?: number | null;
    /** Stage 11d part C: asked after the hand-back — its practices are already handed back. */
    late?: boolean;
  } | null;
};

/* ⚰ `PAYMENT_METHODS` (the display words, saved as typed) STOOD HERE. The answer is the product's method code now, by
   direction (`clubRequestMethods`, Stage 13d-9), so the treasurer's Approve pre-fills from it. */

/** A bill's figures before its installments have been walked — one pass fills all three. */
const EMPTY_FIGURES = {
  paid: 0,
  outstanding: 0,
  overdue: 0,
  /** What credits took off the bill (Stage 11d) — its fifth figure, only when there is one. */
  credited: 0,
};

function fmt(n: number) {
  return `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** A team's bill for event tickets, the team's words (part 2b). */
const EBW = TEAM_BILL_WORDS.coach;
/** Part 3: the bill room's next step, what happened, the open request's card and Change our list. */
const EBC = TEAM_BILL_WORDS;
/** "May 17" and "Mon, May 17": a history row's day, and the day a request was asked. */
const fmtDayShort = (s: string) => formatStoredDate(s, { withYear: false });
const fmtDayLong = (s: string) => formatShortWeekdayDate(s.length > 10 ? orgDayKey(s) : s);

/** The bill's name on the Club tab: the event's for a team's bill (Dec 9 drawing), the allocation's otherwise. */
const billName = (s: AllocationSplit): string => s.eventBill?.eventName ?? s.allocationDescription;

/* ⚠ `formatStoredDate`, never a hand-rolled `new Date(s)` — this screen mixes bare `date` columns
   (an instalment's due date) with timestamps held at org noon (a review stamp), and both hand-rolls
   have already printed the wrong day on three screens in this portal. */
function fmtDate(s: string | null | undefined) {
  return formatStoredDate(s);
}

/**
 * A bill installment's Note column: what explains its status, or null (owner, S3W3 2026-10-05).
 * The status is ONE chip in its own column; this sat under it and ran the width of the cell, so the
 * chip and its sentence never lined up. A paid row says how the money came and that the club has it
 * (Ask 1's "Paid"); an unpaid one the club took back carries the club's reason (Ask 3). A sent row has
 * no note — its chip already says when it left and who it is waiting on.
 */
function installmentNote(inst: RepAllocationInstallment, credits: AllocationSplit['credits'] = []): string | null {
  // Stage 11d (specimen 5): "Credit Oct 14: 4 Sundays handed back" — the credit that lowered this payment.
  const credit = (credits ?? []).find(c => c.parts.some(x => x.installmentId === inst.id));
  if (credit && !inst.paidAt) return HB.creditNote(credit.on, credit.reason);
  if (inst.paidAt) {
    const how = howItCame(inst.paidMethod, inst.paidReference);
    return `${how ? `${how} · ` : ''}the club has it`;
  }
  if (clubInstallmentLeftTeamOn(inst)) return null;
  if (inst.undoneReason) {
    return `The club undid a payment${inst.undoneAt ? ` on ${fmtDate(inst.undoneAt)}` : ''}: “${inst.undoneReason}”`;
  }
  return null;
}

/**
 * ⚠⚠ THE WORD IS "CLUB", EVERYWHERE, INCLUDING ON THE BADGES (owner ruling 2026-08-17).
 *
 * These said **Pay Org** / **From Org** until P4, which left a tab called Club whose every row said
 * Org. Argued from the code rather than from taste: coach-facing prose in this portal already ran
 * 57 uses of *club* to 38 of *org*, the empty states and the help guide say *club*, and the
 * register's own chip and filter on these exact rows have read `Club` / `from Club` since P3.
 *
 * ⚠ THE DIRECTION IS STATED FROM THE TEAM'S SIDE, which is the whole reason the original one-line
 * version failed: "Pay Org" and "Request from Org" name the BUTTON, not the outcome, and a coach
 * reading them cold cannot tell which way the money goes.
 */
function DirectionBadge({ type }: { type: ClubRequestType }) {
  const isPay = type === 'payment_to_org';
  return (
    <span className={`${styles.badge} ${styles.badgeDirection} ${isPay ? styles.badgeToOrg : styles.badgeFromOrg}`}>
      {isPay
        ? <><ArrowUpRight size={11} aria-hidden /> To club</>
        : <><ArrowDownLeft size={11} aria-hidden /> From club</>}
    </span>
  );
}

/**
 * ⚠⚠ A PENDING REQUEST SAYS WHO IS HOLDING IT, not merely that it is pending.
 *
 * "Pending" is a status word that answers nothing — a coach reading it cannot tell whether they owe
 * an action or the club does. **Awaiting the club** says whose move it is, which is the one fact
 * this row exists to communicate, and it matches the chip the register now carries on the same
 * money in its forward view.
 */
const STATUS_CHIP: Record<string, { cls: string; label: string }> = {
  pending:  { cls: 'badgePending',  label: 'Awaiting the club' },
  approved: { cls: 'badgeApproved', label: 'Approved' },
  denied:   { cls: 'badgeDenied',   label: 'Declined' },
  // The club took back an approval (Club Tier Stage 3a, Ask 3) — a correction, so not red.
  reversed: { cls: 'badgeDraft',    label: 'Reversed' },
  // Stage 11d: a hand-back the club accepted and still has to pay (waiting on the club — the built amber), and one settled
  // whole by a credit (olive, beside Approved: no money moved, so never "Approved").
  accepted: { cls: 'badgePending',  label: HB.statusAccepted },
  credited: { cls: 'badgeApproved', label: HB.credited },
};

/**
 * ONE RECORD'S FILING, AS A LIVE CONTROL — the money-in question where the record carries one, the
 * item picker, the sentence that says what it means for the report, and its own saving/error
 * state. Rendered inside the bill's ROOM, or inside a decided request's window.
 *
 * ⚠⚠ MODULE SCOPE, NOT DECLARED INSIDE THE PANEL. A component declared inside `ClubPanel` is a new
 * type on every render of the panel, so React unmounts and remounts this one whenever anything else
 * on the screen changes — closing the picker's open menu and losing a half-typed new budget word.
 * The first build dodged that by making it a plain function returning JSX; hoisting it is the same
 * cure with the dependencies stated, and it is the shape `DriveBand` already uses one tab over.
 *
 * ⚠ IT OWNS THE WRITE, which is what deleted the panel's three per-row `Record<string, …>` maps.
 * They tracked busy, error and an in-flight draft for a concurrency the screen cannot produce: only
 * one record is ever open, so only one of these is ever mounted, and a coach answers one control
 * at a time.
 *
 * ⚠ `pending` IS AN OBJECT OR NULL, NEVER A BARE SELECTION — and that is load-bearing. The chosen
 * word is legitimately `null` when a coach clears the filing, so "nothing in flight" and "null in
 * flight" have to be different states or a clear would flash the old word back while it saved.
 */
function ClubFilingControl({
  stored, ask, selectId, categories, direction, orgSlug, teamId, save, consequence, onFailure, onBusyChange,
}: {
  /** What the row carries today — the picker falls back to this whenever nothing is in flight. */
  stored: BudgetItemSelection | null;
  /** Money coming IN carries the one question only the coach can answer; a cost never does. */
  ask?: { value: ClubMoneyInMeaning | null; id: string };
  selectId: string;
  categories: BudgetCategoryWithItems[];
  direction: (meaning: ClubMoneyInMeaning | null) => 'in' | 'out';
  orgSlug: string;
  teamId: string;
  /** Throws on failure; the message it throws is what the coach reads under the control. */
  save: (sel: BudgetItemSelection | null, meaning: ClubMoneyInMeaning | null) => Promise<void>;
  consequence: (value: BudgetItemSelection | null) => ReactNode;
  /** Raises a real failure to the panel's banner, so it outlives this control being collapsed. */
  onFailure?: (message: string) => void;
  /** Tells the surface holding this control that a write is in flight, so its busy gate can refuse
   *  a dismissal that would tear the control down under its own request (`/review`, 2026-09-02). */
  onBusyChange?: (busy: boolean) => void;
}) {
  const [pending, setPending] = useState<{ sel: BudgetItemSelection | null; meaning: ClubMoneyInMeaning | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  /**
   * ⚠⚠ PENDING STOPS APPLYING BY VALUE, AND IT IS DERIVED RATHER THAN CLEARED (`/review`,
   * 2026-09-02, two lenses independently, then tightened once more).
   *
   * It used to be dropped in `commit`'s `finally` — when the write's OWN reload resolved — and that
   * is the wrong event to listen to. `refreshAfterWrite` bumps the shared money revision BEFORE it
   * reloads, and the bump re-fires this panel's own subscription (`useOnMoneyRevisionBump` does NOT
   * skip the panel that bumped — verified, not assumed). So every write starts TWO loads. The write
   * awaits the FIRST; the SECOND takes a higher sequence number, so the first is DISCARDED by the
   * staleness guard without setting any state. Clearing on it dropped the coach's answer back to the
   * pre-write value for a beat — and PERMANENTLY when the second load failed, because a quiet load
   * swallows its error by design. The screen then insisted nothing was filed while the server had
   * already filed it, with no error anywhere: the worst shape a money screen can take.
   *
   * ⚖ Comparing VALUES rather than latching on an event is the same cure `useOnMoneyRevisionBump`
   * documents for its own version of this bug — an event can be the wrong event, a value cannot.
   * ⚠ And it is computed DURING RENDER, not written back in an effect. The effect version worked but
   * set state from inside an effect to undo state, which is a cascading render and a lint warning
   * standing where a plain derivation belongs. `pending` is simply ignored once the row agrees with
   * it; the next write replaces it and a failure clears it.
   */
  const settled = !!pending
    && (stored?.itemId ?? null) === (pending.sel?.itemId ?? null)
    && (!ask || (ask.value ?? null) === pending.meaning);
  const applied = settled ? null : pending;

  const value = applied ? applied.sel : stored;
  const meaning = applied ? applied.meaning : ask?.value ?? null;
  /* ⚠ THE ASK GATES THE PICKER, and this is where the dialog's disabled Save went. A legacy row
     (raised before mig 271) carries NO answer, and filing it while the answer is still empty would
     write the same NULL back — which the report reads as "a repayment" — while the coach believed
     they had just classified it. Refusing at the control refuses BEFORE the tap, not after it.
     ⚠ It reads the LIVE answer, so answering unlocks the picker immediately rather than after the
     reload lands. The server enforces this independently; this only spares a certain refusal. */
  const askUnanswered = !!ask && !meaning;

  async function commit(sel: BudgetItemSelection | null, nextMeaning: ClubMoneyInMeaning | null) {
    setPending({ sel, meaning: nextMeaning });
    setBusy(true);
    onBusyChange?.(true);
    setError('');
    try {
      await save(sel, nextMeaning);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to file this.');
      /* ⚠ AND ONCE MORE WHERE IT SURVIVES THIS COMPONENT. A coach can collapse the row while the
         write is in flight; this control then unmounts and its error has nowhere to render, so a
         failed filing would pass in complete silence. The banner is deliberately a SECOND home
         for the same sentence rather than a replacement — the fold is where the coach is looking
         while it is open, and the banner is what is left when it is not. */
      onFailure?.(e?.message ?? 'Failed to file this.');
      /* The write did NOT land, so the screen goes back to what is actually stored. On the success
         path the effect above drops this instead, once the row itself carries the answer. */
      setPending(null);
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <>
      {ask && (
        <div className={`${styles.field} ${styles.clubLiveField}`}>
          <label className={styles.label} htmlFor={ask.id}>{CLUB_MONEY_IN_ASK.label}</label>
          <SublinedChoice
            id={ask.id}
            label={CLUB_MONEY_IN_ASK.label}
            options={CLUB_MONEY_IN_ASK.options}
            value={meaning}
            /* ⚠⚠ CHANGING THE ANSWER CLEARS THE WORD, AND SAVES THAT — the honest outcome, not a
               shortcut. The two answers read from OPPOSITE SIDES of the item library (income words
               for new money, spending words for a repayment), so a word chosen under one answer
               would file real money on the wrong side of the report if it survived the other. */
            onChange={next => { void commit(null, next); }}
            disabled={busy}
          />
          <p className={styles.formHint}>
            Changing this answer clears the word below — the two answers read from opposite sides of
            your item list, so a word chosen under one would file this money on the wrong side of
            the report.
          </p>
        </div>
      )}
      <div className={`${styles.field} ${styles.clubLiveField}`}>
        <label className={styles.label} htmlFor={selectId}>Files under</label>
        <BudgetItemPicker
          categories={categories}
          value={value}
          onChange={sel => { void commit(sel, meaning); }}
          direction={direction(meaning)}
          createItemEndpoint={`/api/coaches/${orgSlug}/budget-items`}
          createItemMode="coach"
          teamId={teamId}
          allowCreateCategory
          /* Where a word invented here will report, when the coach has pointed this picker at the
             money-in side. The money module owns the sentence. */
          newItemNote={newMoneyInWordNote}
          selectId={selectId}
          disabled={busy || askUnanswered}
        />
        <p className={styles.formHint}>
          {busy
            ? 'Saving…'
            : askUnanswered
              ? <>Answer the question above first — it decides which side of your item list this can be filed under.</>
              : consequence(value)}
        </p>
        {error && <p className={styles.errorText}>{error}</p>}
      </div>
    </>
  );
}

function StatusBadge({ status, on, paid = false }: { status: string; on?: string | null; paid?: boolean }) {
  const chip = STATUS_CHIP[status] ?? { cls: 'badgeDraft', label: status };
  // "Credited Oct 14" — a credit's day is its whole answer (specimen 5). "Paid" — an approval the club recorded paying (13d-10).
  const label = status === 'credited' && on ? HB.statusCredited(orgDayKey(on)) : paid ? 'Paid' : chip.label;
  return (
    <span className={`${styles.badge} ${styles[chip.cls]}`}>
      {requestWaitsOnClub(status) && <Clock size={11} aria-hidden />} {label}
    </span>
  );
}

/** Part 4 (S3P4 drawing tab 5): where a bill the club's cancel ended stands for the team — the club still owes it money back, gave
 *  it all back, or there was nothing to give back. Null on a bill that stands. */
type CancelledState = { word: 'owedBack' | 'givenBack' | 'cancelled'; cents: number } | null;
function cancelledState(b: TeamBill | undefined): CancelledState {
  if (!b?.cancelledOn) return null;
  // The shared rule (lib/club-event-team-bill.ts): money waiting for the club's confirm reads Cancelled with its amount, not $0.00.
  const s = cancelStanding(b);
  return { word: s.kind === 'owed' ? 'owedBack' : s.kind === 'given' ? 'givenBack' : 'cancelled', cents: s.cents };
}

/** A bill's state chip — the same on its row and in its room's header, so the two can never disagree. */
function BillStatusBadge({ overdue, outstanding, cancelled = null }: { overdue: number; outstanding: number; cancelled?: CancelledState }) {
  if (cancelled) {
    const S = TEAM_BILL_WORDS.cancelled.status;
    if (cancelled.word === 'givenBack') return <span className={`${styles.badge} ${styles.badgeApproved}`}><CheckCircle2 size={11} aria-hidden /> {S.givenBack}</span>;
    // §673 call 5: money the club owes the TEAM is not overdue, so it never wears the overdue red (that marks bills and installments).
    return <span className={`${styles.badge} ${cancelled.word === 'owedBack' ? styles.badgeOwedToTeam : styles.badgeDraft}`}>{S[cancelled.word]}</span>;
  }
  if (overdue > 0) {
    return (
      <span className={`${styles.badge} ${styles.badgeOverdue}`}>
        <AlertTriangle size={11} aria-hidden /> {overdue} overdue
      </span>
    );
  }
  if (outstanding > 0.005) return <span className={`${styles.badge} ${styles.badgeDraft}`}>On track</span>;
  return (
    <span className={`${styles.badge} ${styles.badgeApproved}`}>
      <CheckCircle2 size={11} aria-hidden /> Paid
    </span>
  );
}

/** The first line of a club's written reason, for the row — the whole text lives in Details. */
function preview(text: string, max = 110) {
  const t = text.trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).trimEnd()}…`;
}

/**
 * A stored filing → the picker's selection shape, or null when nothing is filed.
 *
 * ⚠ ONE BUILDER, TWO OPENERS. The bill's filing modal and the request record window each rebuilt
 * this five-field object with the same null-guard off a different source row (`/simplify`, 2026-08-17).
 * Both levels must be present or neither: a selection carrying an item with no category would hand
 * the picker a half-resolved value and let a save write one level of the pair.
 */
function toSelection(
  r: { budgetCategoryId: string | null; budgetItemId: string | null; budgetCategoryName: string | null; budgetItemName: string | null },
): BudgetItemSelection | null {
  if (!r.budgetItemId || !r.budgetCategoryId) return null;
  return {
    categoryId: r.budgetCategoryId,
    categoryName: r.budgetCategoryName ?? '',
    itemId: r.budgetItemId,
    itemName: r.budgetItemName ?? '',
    suggestedAmount: null,
  };
}

/**
 * Answering the meaning CLEARS the word already picked — one rule, both places that ask it.
 *
 * ⚠⚠ NOT TIDINESS. The two answers read from OPPOSITE SIDES of the item library (income words for
 * new money, spending words for a repayment), and `BudgetItemPicker` deliberately keeps a saved
 * record's own word offered whichever way it points — so a word chosen under one answer SURVIVES
 * the switch to the other and files real money on the wrong side of the report. Nothing would
 * fail; the figure would simply be in the wrong band.
 *
 * ⚠ It exists as one function because it shipped as two copies, in the record window and the
 * filing dialog (`/simplify`, 2026-08-30). Two hand-kept copies of a rule this quiet is how one of
 * them gets a fix and the other does not.
 */
function onMeaningAnswered(
  current: ClubMoneyInMeaning | null,
  setMeaning: (v: ClubMoneyInMeaning) => void,
  clearItem: (v: null) => void,
) {
  return (next: ClubMoneyInMeaning) => {
    if (next === current) return;
    setMeaning(next);
    clearItem(null);
  };
}

/**
 * THE FILTER ROW'S FOUR ANSWERS — every one a STATE, never a kind.
 *
 * ⚠⚠ "Bills" and "Requests" are deliberately absent. The group bands inside the table already
 * answer *which kind*, and a row that mixes a noun ("Bills") with adjectives ("Not filed") makes a
 * coach guess whether they combine. One row, one question: which of these do I want to see?
 *
 * ⚠ WHY THESE FOUR. **Needs attention** is the only one that cuts ACROSS the two kinds — an overdue
 * instalment and an undecided request are the same problem to a coach, and no arrangement by kind
 * can put them together. **Not filed** is the work that makes club money report under the team's own
 * words instead of "Not itemized". **Settled** is what a coach wants out of the way by October.
 * **All** is the default and is never not offered.
 *
 * ⚠ ONE ROW REACHES NONE OF THEM, ON PURPOSE: a DECLINED request is not attention, not settled and
 * not money. It lives in All and nowhere else, because it is a closed conversation rather than work.
 */
const CLUB_FILTERS = [
  { id: 'all',       label: 'All' },
  { id: 'attention', label: 'Needs attention' },
  { id: 'unfiled',   label: 'Not filed' },
  { id: 'settled',   label: 'Settled' },
] as const;
type ClubFilter = (typeof CLUB_FILTERS)[number]['id'];

/** How many records a team needs before the state pills are worth their place (they were a row of their own). */
const CLUB_FILTER_FLOOR = 12;

/** `Category · Item`, or the honest gap. One renderer, three tables. */
function Filing({ category, item }: { category: string | null; item: string | null }) {
  if (!item && !category) return <span className={styles.mutedInline}>Not filed</span>;
  return (
    <span className={styles.clubFiling}>
      {category && <span className={styles.clubFilingCat}>{category} · </span>}
      {item ?? ''}
    </span>
  );
}

/**
 * What the two halves of this relationship ARE — the teaching pair under the empty state.
 *
 * ⚠⚠ ONE EMPTY STATE WITH ONE ACTION, AND THE MERGE FORCED THE QUESTION. The two old screens
 * disagreed on purpose: Allocations had NO call to action at all (a coach genuinely cannot create
 * one, which is why it used the QUIET empty-state variant), while Payments offered *Make a request*.
 * Merged, one block holds both halves — so it takes the standard variant with the single action a
 * coach can actually perform, and the cards carry the reason the other half has no button. Dropping
 * either would lose something: no action at all strands the one thing they CAN do, and an
 * unexplained missing button reads as a bug.
 *
 * ⚠ THIS IS THE ONLY PLACE A COACH EVER LEARNS ANY OF IT. Merged, the screen has no other teaching
 * surface — the band and both toolbars go quiet when there is nothing to describe.
 */
/**
 * "WE'VE SENT IT" — the window (Club Tier Stage 3a, specimen 7; Ask 1). Saying a payment is sent is a
 * FORM, so it opens full-screen on a phone (a form covers the nav) and asks: the day, how (a dropdown —
 * the product's one method list) and the reference the club needs to match it. It writes nothing into
 * the club's books — the club confirms it when it arrives — so until then it is not Paid, and the coach
 * can take it back. Stacks over the bill's room (the floor's top-window rule: Escape and Back close it
 * alone).
 * ⚖ THE ONE WINDOW (One Window 2d, call B3): it never asked, and a stray tap dropped what was typed. Now a tap outside
 * does nothing, and with the day, how or the reference changed from what it opened with, every way out asks in its foot.
 */
/** The methods a team's bill for event tickets takes when the team says it sent it (no card: mig 633's CHECK). */
/** A team bill's How: the club window's four (no card; mig 629's CHECK). */
const TEAM_BILL_SENT_METHODS = PAY_METHODS;

function SentWindow({ installmentNumber, amount, clubName, busy, onCancel, onSend, title, methods = DUES_PAYMENT_METHODS, maxReference = 100, referenceHint = 'The e-transfer reference or cheque number, so the club can match it.' }: {
  installmentNumber: number;
  /** The window's title when it isn't an installment (a team's bill for event tickets, part 2b). */
  title?: string;
  /** The How choices (a team's bill takes no card). */
  methods?: readonly (typeof DUES_PAYMENT_METHODS)[number][];
  /** A team bill keeps 60 characters (its CHECK); a club bill's installment 100. */
  maxReference?: number;
  /** A team bill's hint adds "Don't type a person's name" (its reference is kept for the life of the club). */
  referenceHint?: string;
  amount: number;
  /** The club, by name, in the window's one consequence line (specimen 7). */
  clubName: string | null;
  busy: boolean;
  onCancel: () => void;
  onSend: (form: { sentOn: string; method: string; reference: string }) => Promise<void>;
}) {
  const today = tournamentToday();
  const [sentOn, setSentOn] = useState(today);
  const [method, setMethod] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');
  // `busy` arrives a render late; a second tap inside that render would tell the club twice, and the
  // loser would read "someone on your team already told the club" about its own tap.
  const firing = useRef(false);
  const dirty = sentOn !== today || method !== '' || reference !== '';

  const send = async () => {
    if (busy || firing.current) return;
    if (!sentOn) { setError('Give the day it went.'); return; }
    if (sentOn > today) { setError('The day it went can’t be in the future.'); return; }
    /* ⚖ HOW IS OPTIONAL (owner, S3W3 2026-10-05: "it seems like the only place on the app where this is
       a required field"). The coach is TELLING the club, not writing its book: the club picks the method
       when it confirms (its window opens with the coach's choice, or blank). The server always took
       none, and blank reads "not recorded", as on a sponsor's arrival — never a guess. */
    setError('');
    firing.current = true;
    try { await onSend({ sentOn, method, reference }); } finally { firing.current = false; }
  };

  return (
    <QuestionShell open onClose={onCancel} dirty={dirty} busy={busy}
      ariaLabel={title ?? `Tell the club you’ve sent installment ${installmentNumber}`}
      title={title ?? `Tell the club you’ve sent installment ${installmentNumber}`} subtitle={fmt(amount)}
      footer={<>
        <QuestionCancel className={styles.btnGhost} />
        <button type="button" className={styles.btnPrimary} onClick={() => void send()} disabled={busy}>{busy ? 'Telling the club…' : 'Tell the club'}</button>
      </>}>
        <div className={styles.formGrid}>
          <label className={styles.field} htmlFor="sent-on">
            <span className={styles.label}>Sent on<span aria-hidden> *</span></span>
            <DateInput id="sent-on" className={styles.input} value={sentOn} max={today} onChange={v => setSentOn(v)} />
          </label>
          <label className={styles.field} htmlFor="sent-how">
            <span className={styles.label}>How</span>
            <select id="sent-how" className={styles.select} value={method} onChange={e => setMethod(e.target.value)}>
              <option value="">— not recorded —</option>
              {methods.map(m => <option key={m} value={m}>{DUES_PAYMENT_METHOD_LABEL[m]}</option>)}
            </select>
          </label>
          <label className={`${styles.field} ${styles.formGridFull}`} htmlFor="sent-ref">
            <span className={styles.label}>Reference</span>
            <input id="sent-ref" className={styles.input} value={reference} maxLength={maxReference} onChange={e => setReference(e.target.value)} />
            <span className={styles.formHint}>{referenceHint}</span>
          </label>
          {/* The portal's consequence hint (what the form is about to do), naming the club as drawn —
              /design 2026-10-01: both lines had been body-size paragraphs. */}
          <p className={`${styles.formGridFull} ${styles.formHint} ${styles.formHintConsequence}`}>
            <strong>{clubName ?? 'The club'} confirms it when it arrives.</strong> Until then it isn’t counted as paid, and you can take it back.
          </p>
        </div>
        {/* Why Tell the club was refused, beside the button (One Window 2b). */}
        <QuestionReason className={styles.errorText}>{error}</QuestionReason>
    </QuestionShell>
  );
}

function ClubExplainer() {
  return (
    <>
      <div className={styles.moneyKindCompare}>
        <div className={`${styles.moneyKindCard} ${styles.moneyKindCardPay}`}>
          <h4><ArrowUpRight size={13} aria-hidden /> What they bill you</h4>
          <p>
            Your club&apos;s <strong>owner, treasurer or an admin who handles its money</strong> splits a
            shared cost across its teams. Your share arrives here already divided into installments with
            due dates — file it under one of your own budget words, and tap <strong>We’ve sent it</strong> as
            you pay each one. The club confirms it when the money arrives.
          </p>
          <p className={styles.moneyKindEgs}>Field and diamond fees · league insurance · association dues</p>
        </div>
        <div className={`${styles.moneyKindCard} ${styles.moneyKindCardClaim}`}>
          <h4><ArrowDownLeft size={13} aria-hidden /> What you ask of them</h4>
          <p>
            You ask the club to <strong>cover or pay back</strong> a cost — or you send money back to
            them. Every request waits as undecided until someone at the club answers, and a decline
            always comes back with a written reason.
          </p>
          <p className={styles.moneyKindEgs}>
            A permit you paid out of pocket · an entry fee the club agreed to fund
          </p>
        </div>
      </div>
      <p className={`${styles.moneyKindTest} ${styles.moneyKindTestStart}`}>
        <strong>There&apos;s no button for the first one, and that isn&apos;t an oversight</strong> — only
        your club can bill your team. And neither is the same as an expense: anything you owe a supplier
        outside the club is a <strong>bill</strong> on the Ledger.
      </p>
    </>
  );
}

export function ClubPanel({
  params: paramsPromise,
  tabActive = true,
}: {
  params: Promise<{ orgSlug: string; teamId: string }>;
  /** Is this panel the tab currently on screen? See UnsavedChangesGuard's `interceptClicks`. */
  tabActive?: boolean;
}) {
  const params = use(paramsPromise);
  const { orgSlug, teamId } = params;
  const { assignments, closedAssignments, loading: ctxLoading } = useCoaches();
  // The club, by name, for the "We've sent it" window's consequence line. The Club tab only exists for a
  // team in a club (the money summary's `orgLinked`), so the URL's org IS the club.
  const { currentOrg } = useOrg();

  const sharedRead = useSharedMoneyRead();
  const bumpMoneyRevision = useBumpMoneyRevision();

  const [splits, setSplits] = useState<AllocationSplit[]>([]);
  /* ⚖ AN UNPAID BILL FROM AN EARLIER SEASON STAYS (Club Tier Stage 3c, Ask 8b — owner 2026-10-07; S3C-05). A bill made
     on a season that then rolled over used to leave this tab while it was still owed. The read's `earlierSplits` are
     the team's bills on an EARLIER season with an installment the team hasn't paid; they sit ABOVE this season's
     bills, under one band per season naming it, until paid. Still to pay the club counts them and says where they are
     from; Settled this season stays this season's. Paid, an old bill leaves the tab and lives with its season. No
     year or season is asked for — the read is "still owed" (`coach-history-endpoint-guard` stays green). The club's
     fiscal year is never named here. */
  const [earlier, setEarlier] = useState<(AllocationSplit & { season: { id: string; name: string } })[]>([]);
  /** Every bill on the tab — an earlier season's still owed, then this season's — built once for the reads below. */
  const allBills = useMemo(() => [...earlier, ...splits], [earlier, splits]);
  const [requests, setRequests] = useState<PanelRequest[]>([]);
  const [categories, setCategories] = useState<BudgetCategoryWithItems[]>([]);
  const [seasonName, setSeasonName] = useState('');
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  /* Which bill's ROOM is open rides the URL (`?clubBill=`), so a link can open straight to one and
     the layout sweep can reach the room. ⚠ The key is listed in the hub's ONE_SHOT_KEYS; the guard
     test fails the build if a room key ever is not. */
  const [openBillId, setOpenBillId] = useRoomAddress('clubBill');
  /* ⚠ A MARK IS VALUE-SETTLED, NEVER EVENT-CLEARED (`/review`, 2026-09-02). Every write here starts
     TWO reloads (the revision bump re-fires this panel's own subscription) and the write awaits the
     FIRST, which the sequence guard DISCARDS — so clearing a mark when the write "finished" re-enabled
     "Record as paid" while the row still read Unpaid, and a second tap earned a 409 beside a screen
     that then agreed the payment had gone through. A mark now stays until the installment READS paid
     (`isMarking` below) and is only cleared by hand on failure. Same cure as `ClubFilingControl`. */
  const [marking, setMarking] = useState<Record<string, boolean>>({});
  /* A "Take it back" in flight, by installment — its OWN flag, never `marking` (owner, S3W3 2026-10-05:
     the button read "↶ …" and did nothing). A send's mark outlives the send by design and the take-back
     button read it raw, so every installment the coach had just sent showed Take it back busy and
     disabled until the page reloaded. */
  const [takingBack, setTakingBack] = useState<Record<string, boolean>>({});
  /** Part 3: Change our list opens the team's list window from the bill room; Take the request back is one tap. */
  const [listFor, setListFor] = useState<string | null>(null);
  const [requestBusy, setRequestBusy] = useState(false);
  /** The installment the "We've sent it" window is open on (Club Tier Stage 3a, specimen 7). */
  const [sending, setSending] = useState<{ split: AllocationSplit; inst: RepAllocationInstallment } | null>(null);
  /** The room's filing control is mid-write — part of the room's busy gate, not the control's alone. */
  const [filingBusy, setFilingBusy] = useState(false);
  /* ⚠ COMPONENT STATE, NEVER PERSISTED — and that is the rule, not an omission. A filter a coach
     does not remember setting is money that has gone missing, found weeks later. It resets on every
     visit to this tab. */
  const [filter, setFilter] = useState<ClubFilter>('all');

  // ── The request record window ────────────────────────────────────────────
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PanelRequest | null>(null);
  const [formType, setFormType] = useState<ClubRequestType>('payment_to_org');
  const [formAmount, setFormAmount] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formMethod, setFormMethod] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formItem, setFormItem] = useState<BudgetItemSelection | null>(null);
  /* The ask (mig 271). Null is "not answered yet", which the field says rather than defaulting —
     the standing rule is never to guess a reversal, and a default IS a guess. */
  const [formMeaning, setFormMeaning] = useState<ClubMoneyInMeaning | null>(null);
  /**
   * The description WE last wrote into the box, so a stale pre-fill can be told from a coach's own
   * sentence.
   *
   * ⚠⚠ IT CANNOT BE DERIVED FROM `formItem`, and that was the bug (owner-found 2026-09-01). The
   * first version compared the description against the currently-chosen item's name — which works
   * until something CLEARS the item. Answering "new money" after "money back" clears it (the two
   * read from opposite sides of the library), and from then on the box still said "Grant" with no
   * item to recognise it by: picking a different word left "Grant" sitting there, and the coach had
   * to delete it by hand. Remembering what we typed survives the item being cleared.
   */
  const [prefilledDesc, setPrefilledDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  /* ── Filing, IN THE RECORD'S OWN SURFACE ──────────────────────────────────
     ⚖ D3 STILL HOLDS: THE RECORD LOCKS, THE TEAM'S LABEL DOES NOT (owner, 2026-08-30). An answered
     request reads read-only — it records what the club acted on — but what the team FILES it under,
     and what the team reads the arrival as, are the team's own layer on top. Re-filing moves no
     money.

     ⚠ WHERE IT LIVES (List · Room · Question, 2026-09-02): a bill's filing is a live control inside
     the bill's ROOM; a request's is inside the request's one window — a field of the form while the
     club has not answered, and the ONE live control in that window once it has. The 2026-09-01
     fold put both in the table row, and a pending request's ask ended up with TWO editors (the
     fold's control and the window's field) — the exact "a record has ONE editor" defect the
     2026-08-26 ruling names. One window per request closes it; nothing on this screen edits a
     record in two places any more.

     ⚠ NO DISCARD GUARD ON THE LIVE CONTROL, deliberately — it writes on the answer, so there is
     nothing unsaved to lose except the picker's own inline "add a word" text, which a deliberate
     Close (never a stray backdrop tap: the room's shell refuses those while a write is in flight)
     throws away, and one press reopens the room. ⚠ WHAT WOULD CHANGE THIS: if the inline create
     ever grows past a single field, revisit it.

     ⚠ THE PANEL HOLDS NO PER-ROW WRITE STATE (`/simplify`, 2026-09-02): `ClubFilingControl` owns
     busy, error and its in-flight draft as ordinary local state, and only one is ever mounted. */

  const assignment = assignments.find(a => a.teamId === teamId);
  const closed = closedAssignments.find(a => a.teamId === teamId);
  const base = `/${orgSlug}/coaches/teams/${teamId}`;
  const today = tournamentToday();

  /* ⚰ `useOverlayOpen(showForm || sending != null)` STOOD HERE. The request window and the "We've sent it" window are
     the one window now (One Window 2d), which registers each with the portal's counter itself (a form covers the nav). */

  /* Money is three-state (off|read|write), and a finished season withdraws every write regardless.
     Read off `assignments`/`closedAssignments` directly because this is needed ABOVE the
     not-on-team guard — the record window's locked state depends on it. */
  const capabilities = assignment?.capabilities ?? closed?.capabilities;
  const canWriteMoney = capabilities?.money === 'write' && !isReadOnly;
  /* Part 3: any staff who builds the list changes it (the send is a head coach's, the window says so); only a head coach takes
     a request back (ruling 79; the route refuses anyone else). */
  const canChangeList = !isReadOnly && !!capabilities && canViewSchedule(capabilities) && hasRecordAccess(capabilities);
  const canTakeBackRequest = !isReadOnly && !!capabilities?.isHeadCoach;

  /* Once the club has approved or declined a request the window opens read-only — the record answers
     what the club acted on, and rewriting it would make that answer a lie. The server refuses the
     same edit; this only decides what a coach is OFFERED.

     ⚠ A READ-ONLY MONEY ASSISTANT GETS THE SAME LOCKED WINDOW ON A PENDING REQUEST. They can open
     any row (the list is theirs to read), but without this they would be handed live inputs and no
     Save button — the broken affordance the write gate on the toolbar exists to prevent. */
  // Stage 11d: a hand-back's request is worked out from its practices — read-only, Withdraw (the ask with it) its one door.
  const readOnly = !!editing && (editing.status !== 'pending' || !canWriteMoney || !!editing.handBack);
  const canEditRecord = !editing || (editing.status === 'pending' && !editing.handBack);
  const canWithdrawAsk = !!editing?.handBack && editing.status === 'pending' && canWriteMoney;
  /* The window's THIRD mode, named once: a WRITER reading a decided request. Every field is a fact,
     and the one thing still live is the team's own filing (with the money-in answer) — D3. */
  const filingIsLive = readOnly && canWriteMoney;
  /* A hand-back's request, or a schedule send's or coach trade's, is money back for the bill: set by the step that raised
     it and refused any other answer (the filing route and the database). So the money-in answer reads as a fact, and only
     the word it files under stays live. */
  const meaningFixed = !!(editing?.clubHandBackId || editing?.clubScheduleSendId);

  /* ⚠⚠ WHILE A SAVE OR A WITHDRAW IS IN FLIGHT THE WINDOW CANNOT BE DISMISSED — not by the X, not by
     the overlay, not by Cancel (review 2026-08-16, carried in whole).

     Without this the request outlives the window that started it, and its success handler then closes
     whatever window is open BY THEN: withdraw request A on a slow connection, tap Cancel while it is
     still in flight, open request B, start typing — A's delete comes back and slams B shut, discarding
     typed work with no prompt, straight past the discard guard this file goes out of its way to
     implement. Closing the exit is the fix rather than teaching the handlers what they are closing. */
  const busy = saving || withdrawing;

  /* ⚠ DIRTINESS IS MEASURED AGAINST WHAT THE FORM OPENED WITH, not against "is anything typed here".
     The old test (any field non-empty) was right for a blank create form and completely wrong the
     moment the same form could open an existing record, where it prompted "discard?" on the way out
     of a request the coach had only looked at. Amount is compared in its DISPLAY form so a stored
     180.5 and the "180.50" in the box are not read as an edit. */
  const original = editing
    ? {
        type:   editing.requestType as string,
        amount: editing.amount.toFixed(2),
        desc:   editing.description,
        method: editing.paymentMethod ?? '',
        notes:  editing.notes ?? '',
        itemId: editing.budgetItemId ?? '',
        meaning: editing.moneyInMeaning,
      }
    : { type: 'payment_to_org', amount: '', desc: '', method: '', notes: '', itemId: '', meaning: null as ClubMoneyInMeaning | null };

  const formDirty = !readOnly && (
    formType !== original.type ||
    formAmount !== original.amount ||
    formDesc !== original.desc ||
    formMethod !== original.method ||
    formNotes !== original.notes ||
    formMeaning !== original.meaning ||
    (formItem?.itemId ?? '') !== original.itemId
  );

  const closeForm = () => { setShowForm(false); setConfirmWithdraw(false); };
  /* ⚰ `useDiscardGuard` (the second window, "Discard this club request?" · Keep editing) and `useDialogFloor` STOOD
     HERE. The request window is the one window (One Window 2d, call B1): with something typed, ×, ←, Cancel, Escape
     and the phone's Back ask in its own foot; Tab stays inside, focus returns to the row. ⚠ Open only while its tab
     is on screen (`/review`, 2026-09-02): the hub keeps this panel mounted, hidden, when a coach leaves the tab with
     the window open, and a floor left armed on a hidden panel answered a bare Escape on whatever tab they were on —
     closing an invisible window, or asking over an unrelated screen. The window's filing write counts as busy too. */


  /* ⚠⚠ EVERY LOAD CARRIES A SEQUENCE AND DISCARDS STALE RESPONSES (the P3 review finding, inherited
     rather than re-learned). Every write here reloads twice — once explicitly, once because the
     revision bump re-fires the effect — and nothing decided which won. A slower earlier response
     landing last is how a payment a coach just made reverts on screen.
     ⚠ A ref, not state: bumping a counter must never itself cause a render. */
  const loadSeq = useRef(0);

  /* `quiet` joins the stamp-and-drop this panel already had — the shared Money-panel loading
     convention, written once above `useMoneyRevision` in lib/coach-money-refresh.tsx. Club was
     the last tab still blanking itself whenever money was recorded anywhere else in the hub. */
  const load = useCallback(async (quiet = false) => {
    const seq = ++loadSeq.current;
    if (!quiet) { setLoading(true); setError(''); }
    try {
      /* ⚠ The taxonomy goes through `sharedRead` because the money form one tab over reads the same
         URL; the two club reads are this panel's alone and stay on a plain fetch, the same split the
         Transactions panel makes and for the same reason. */
      const [allocRes, reqRes, catRes] = await Promise.all([
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/allocations`),
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/payment-requests`),
        sharedRead(`/api/coaches/${orgSlug}/budget-items?teamId=${teamId}`),
      ]);
      /* ⚠ EVERY BODY IS READ BEFORE ANYTHING IS WRITTEN, so the staleness guard below has exactly one
         place to sit. Reading a body is another await, and a guard with awaits after it guards only
         the statements it happens to precede. */
      const allocData = await allocRes.json().catch(() => ({}));
      const reqData = await reqRes.json().catch(() => ({}));

      if (seq !== loadSeq.current) return;

      if (!allocRes.ok) throw new Error(allocData?.error ?? 'Failed to load what the club has billed this team.');
      if (!reqRes.ok) throw new Error(reqData?.error ?? 'Failed to load this team\'s club requests.');

      setError(''); // a winning load that succeeded means there is no error any more — see the convention
      const fetchedSplits: AllocationSplit[] = allocData.splits ?? [];
      const fetchedEarlier: (AllocationSplit & { season: { id: string; name: string } })[] = allocData.earlierSplits ?? [];
      setSplits(fetchedSplits);
      setEarlier(fetchedEarlier);
      /* A send's mark SETTLES HERE, by value: the first winning read with the installment out of the
         team's hands drops it. Left standing, it came back to life the moment the row went the other
         way (taken back, or undone by the club) and held "We've sent it" at "…". */
      const left = new Set([...fetchedSplits, ...fetchedEarlier].flatMap(s => s.installments.filter(i => clubInstallmentLeftTeamOn(i)).map(i => i.id)));
      setMarking(prev => (Object.keys(prev).some(id => left.has(id))
        ? Object.fromEntries(Object.entries(prev).filter(([id]) => !left.has(id)))
        : prev));
      setRequests(reqData.requests ?? []);
      setIsReadOnly(!!allocData.isReadOnly);
      setSeasonName(allocData.programYearName ?? '');
      /* ⚰ THE FIRST BILL USED TO AUTO-OPEN HERE, and it is deliberately gone (owner, 2026-09-01).
         It opened a filing row and a four-row instalment table on load, which is what pushed the
         requests band a screen and a half down — *"if I didn't already know of its presence I would
         have no idea the section even exists"*. Nothing opens itself now: a bill is a closed row
         carrying its own paid/due figures and its overdue mark, and the coach opens the one they
         came for. */
      /* Best-effort: the taxonomy decorates this screen and drives one picker. A failure there must
         not blank the club money a coach came here to read. */
      if (catRes.ok) setCategories((catRes.data.categories as BudgetCategoryWithItems[]) ?? []);
    } catch (e: any) {
      if (quiet || seq !== loadSeq.current) return;
      setError(e.message ?? 'Failed to load your club money.');
    } finally {
      if (seq === loadSeq.current) setLoading(false);
    }
  }, [orgSlug, teamId, sharedRead]);

  useEffect(() => { load(); }, [load]);
  const quietReload = useCallback(() => { void load(true); }, [load]);
  useOnMoneyRevisionBump(quietReload);

  /**
   * WHAT EVERY WRITE ON THIS SCREEN DOES AFTERWARDS. One function, four callers.
   *
   * ⚠⚠ THE ORDER IS THE WHOLE REASON IT EXISTS (money redesign P3, carried here). The shared read is
   * cached per revision, so a `load()` run BEFORE the invalidation replays the answers the save has
   * just made wrong — the screen settles back to exactly what it looked like before the coach
   * pressed Save. The bump clears the cache, so it has to come first.
   */
  const refreshAfterWrite = useCallback(async (quiet = false) => {
    bumpMoneyRevision();
    await load(quiet);
  }, [bumpMoneyRevision, load]);

  // ── The standing band ────────────────────────────────────────────────────
  const standing = useMemo(() => {
    /* ⚖ THE CLUB'S ONE DEFINITION (Club Tier Stage 3a): Paid and Left mean "the club has it", and a
       payment the team has SENT is never overdue — the same figures the club reads. */
    const all = clubBillFigures(splits.flatMap(s => s.installments), today);
    const old = clubBillFigures(earlier.flatMap(s => s.installments), today);
    // Still to pay the club: this season's AND an earlier season's still owed (Ask 8b) — one figure, two parts said.
    const thisOwed = all.outstanding;
    const thisOwedCount = all.installmentCount - all.receivedCount;
    const earlierOwedCount = old.installmentCount - old.receivedCount;
    const owed = Math.round((thisOwed + old.outstanding) * 100) / 100;
    const owedCount = thisOwedCount + earlierOwedCount;
    const overdueCount = all.overdue.count + old.overdue.count;
    const allocationsPaid = all.collected;

    // Waiting on the club: unanswered, or accepted and not yet paid (Stage 11d — `requestWaitsOnClub`).
    const pending = requests.filter(r => requestWaitsOnClub(r.status));
    const approved = requests.filter(r => r.status === 'approved');
    /* ⚠ `charge_to_org` is money the club sends the TEAM; `payment_to_org` is money the team sends
       the club. Read off the stored type, never off a display label. */
    const settledIn = approved.filter(r => r.requestType === 'charge_to_org').reduce((s, r) => s + r.amount, 0);
    const settledOut = allocationsPaid
      + approved.filter(r => r.requestType === 'payment_to_org').reduce((s, r) => s + r.amount, 0);

    return {
      owed, owedCount, overdueCount, thisOwed, earlierOwedCount,
      earlierSeason: earlier.length > 0 && new Set(earlier.map(e => e.season.id)).size === 1 ? earlier[0].season.name : null,
      waiting: pending.reduce((s, r) => s + r.amount, 0),
      waitingCount: pending.length,
      /** What no one has decided yet: the requests' group line (an accepted one waits only to be paid). */
      undecided: pending.filter(r => r.status !== 'accepted').reduce((s, r) => s + r.amount, 0),
      // Stage 5 (drawing tab 3, note 2): an ACCEPTED request is decided — it waits only to be paid.
      waitingCaption: waitingOnClubCaption({
        undecided: pending.filter(r => r.status !== 'accepted').length,
        toYou: pending.filter(r => r.status === 'accepted' && r.requestType === 'charge_to_org').length,
        accepted: pending.filter(r => r.status === 'accepted' && r.requestType !== 'charge_to_org').length,
      }),
      settledIn, settledOut, settledNet: settledOut - settledIn,
    };
  }, [splits, earlier, requests, today]);

  /* ⚠ PENDING FIRST, ALWAYS, THEN NEWEST. A request awaiting an answer is the only row on this table
     a coach may still act on, and the server already returns the list newest-first — so this is a
     STABLE partition of that order, never a re-sort. */
  const orderedRequests = useMemo(() => [
    ...requests.filter(r => requestWaitsOnClub(r.status)),
    ...requests.filter(r => !requestWaitsOnClub(r.status)),
  ], [requests]);

  /**
   * ⚠⚠ MEMOISED BECAUSE THE MERGE PUT A FORM IN THIS COMPONENT (`/simplify`, efficiency lens,
   * 2026-08-17). The old Allocations panel computed these three figures inline per bill and could
   * afford to: it had no form of its own, so nothing re-rendered it rapidly. This panel holds the
   * request record window AND the filing modal, both rendered as OVERLAYS — the bill list beneath
   * is never unmounted — so every character typed into either form re-ran a filter+reduce over
   * every instalment of every club bill.
   *
   * This is the identical trap `expenses/panel.tsx` and `budget/panel.tsx` each carry a warning
   * about; the merge quietly recreated the conditions for it, which is exactly the kind of thing
   * moving code between components does.
   */
  const splitFigures = useMemo(() => {
    const byId = new Map<string, typeof EMPTY_FIGURES>();
    for (const s of allBills) {
      // The club's one definition, per bill (Club Tier Stage 3a) — one pass, to the cent.
      const f = clubBillFigures(s.installments, today);
      // A team's bill for event tickets: Credited is its credit notes alone. Its lines carry money given back as their credit
      // (so each line's due is what it still holds), which is not a credit (part 3 /review).
      byId.set(s.id, { paid: f.collected, outstanding: f.outstanding, overdue: f.overdue.count, credited: s.eventBill ? s.eventBill.creditedCents / 100 : f.credited });
    }
    return byId;
  }, [allBills, today]);

  /** A write on this installment is in flight AND the list has not yet read it back as sent. Since
   *  Club Tier Stage 3a the coach's tap records SENT; the club confirms. */
  const isMarking = useCallback(
    (inst: RepAllocationInstallment) => !!marking[inst.id] && !clubInstallmentLeftTeamOn(inst),
    [marking],
  );

  /**
   * WHICH STATES EACH ROW IS IN — one pass, shared by the chip counts and the filtered lists.
   *
   * ⚠⚠ THE STATES ARE NOT MUTUALLY EXCLUSIVE and must not be modelled as if they were. A bill can be
   * overdue AND unfiled; a request can be settled AND unfiled. The chips pick one lens at a time;
   * a row can answer to several. Modelling this as a single `state` field per row is the mistake
   * waiting to be made here — it would force a precedence order nobody has ruled on.
   *
   * ⚠ A DECLINED request is in NONE of them, deliberately: not attention (nothing to do), not
   * settled (no money moved), not money. It appears only under All.
   */
  const rowStates = useMemo(() => {
    const billIs = new Map<string, { attention: boolean; unfiled: boolean; settled: boolean; amount: number }>();
    for (const s of allBills) {
      const f = splitFigures.get(s.id) ?? { paid: 0, outstanding: 0, overdue: 0 };
      billIs.set(s.id, {
        attention: f.overdue > 0,
        unfiled: !s.budgetItemId,
        // A bill is settled when nothing is left to pay on it — not when it has been touched.
        settled: f.outstanding <= 0.005,
        // The row's own displayed figure, which is what the "hidden" total must add up.
        amount: f.outstanding,
      });
    }
    const reqIs = new Map<string, { attention: boolean; unfiled: boolean; settled: boolean; amount: number }>();
    for (const r of requests) {
      reqIs.set(r.id, {
        attention: r.status === 'pending',
        unfiled: !r.budgetItemId,
        settled: requestIsSettled(r.status),
        amount: r.amount,
      });
    }
    return { billIs, reqIs };
  }, [allBills, requests, splitFigures]);

  /** Does this row survive the chip that is on? `all` never hides anything. */
  const passes = useCallback(
    (st: { attention: boolean; unfiled: boolean; settled: boolean } | undefined) =>
      filter === 'all' || !!st?.[filter],
    [filter],
  );

  const shownSplits = useMemo(
    () => splits.filter(s => passes(rowStates.billIs.get(s.id))),
    [splits, rowStates, passes]);
  const shownEarlierBills = useMemo(
    () => earlier.filter(s => passes(rowStates.billIs.get(s.id))),
    [earlier, rowStates, passes]);
  /** An earlier season's still-owed bills, one band per season (oldest first, as the read sends them). */
  const earlierBands = useMemo(() => {
    const bands: { season: { id: string; name: string }; splits: (AllocationSplit & { season: { id: string; name: string } })[] }[] = [];
    for (const e of earlier) {
      const b = bands.find(x => x.season.id === e.season.id);
      if (b) b.splits.push(e); else bands.push({ season: e.season, splits: [e] });
    }
    return bands;
  }, [earlier]);
  const shownRequests = useMemo(
    () => orderedRequests.filter(r => passes(rowStates.reqIs.get(r.id))),
    [orderedRequests, rowStates, passes]);

  /**
   * The chip counts, in ROWS — never dollars.
   *
   * ⚠⚠ THIS IS WHY THE SUMMARY BAND IS NOT THE FILTER, and it is worth stating where the two meet.
   * The band counts INSTALMENTS and money ("6 instalments · 1 overdue"); this table lists BILLS. A
   * band cell used as a filter would be labelled 6 and produce 3 rows — and a part-paid bill would
   * belong to "Still to pay" and "Settled" at the same time, which is coherent as a dollar figure
   * and incoherent as a row filter. The band reports; the chips filter.
   */
  const filterCounts = useMemo(() => {
    const count = (key: 'attention' | 'unfiled' | 'settled') =>
      [...rowStates.billIs.values()].filter(v => v[key]).length
      + [...rowStates.reqIs.values()].filter(v => v[key]).length;
    return {
      all: earlier.length + splits.length + requests.length,
      attention: count('attention'),
      unfiled: count('unfiled'),
      settled: count('settled'),
    } as Record<ClubFilter, number>;
  }, [rowStates, earlier.length, splits.length, requests.length]);

  const recordCount = earlier.length + splits.length + requests.length;
  const shownCount = shownEarlierBills.length + shownSplits.length + shownRequests.length;
  const showFilters = recordCount >= CLUB_FILTER_FLOOR;

  /**
   * What the filter is keeping off the screen, in dollars.
   *
   * ⚠ A money screen states this. "2 of 7" is not enough for a coach reconciling against a bank
   * statement — they need to know the screen is not the whole story and by how much.
   */
  const hiddenTotal = useMemo(() => {
    if (filter === 'all') return 0;
    const hidden = (
      allBills.filter(s => !passes(rowStates.billIs.get(s.id))).map(s => rowStates.billIs.get(s.id)?.amount ?? 0)
    ).concat(
      requests.filter(r => !passes(rowStates.reqIs.get(r.id))).map(r => rowStates.reqIs.get(r.id)?.amount ?? 0),
    );
    return Math.round(hidden.reduce((a, b) => a + b, 0) * 100) / 100;
  }, [filter, allBills, requests, rowStates, passes]);

  /* ⚠ A FILTER MUST NOT SURVIVE THE LIST SHRINKING BELOW ITS OWN DOOR. If records are withdrawn or a
     season changes and the chip row stops rendering, a filter left on would hide rows with nothing
     on screen to explain why — the "money missing" failure this whole row is designed against. */
  useEffect(() => {
    if (!showFilters && filter !== 'all') setFilter('all');
  }, [showFilters, filter]);

  const hasAnything = earlier.length > 0 || splits.length > 0 || requests.length > 0;

  /** The bill whose room is open, from the loaded list — the address alone opens nothing. */
  const openSplit = useMemo(() => allBills.find(s => s.id === openBillId) ?? null, [allBills, openBillId]);
  /* A stale address — a bill from another season, one the club withdrew — must not leave a room
     "open" on nothing. Once the list has loaded without it, the key is dropped, quietly. */
  useEffect(() => {
    if (openBillId && !loading && !error && !openSplit) setOpenBillId(null);
  }, [openBillId, loading, error, openSplit, setOpenBillId]);
  /* The request the window shows, kept LIVE: the window's filing control writes and reloads the
     list, and `editing` is the snapshot the window opened with — reading the row back from the list
     is what lets the control settle on the value the server now holds. */
  const liveEditing = useMemo(
    () => (editing ? requests.find(r => r.id === editing.id) ?? editing : null),
    [editing, requests],
  );
  /** The open bill's room — its figures, tiles and walk — derived when the bill or the list it
   *  walks changes, never per keystroke of the request form this panel also holds. */
  const billRoom = useMemo(() => {
    if (!openSplit) return null;
    const figures = splitFigures.get(openSplit.id) ?? EMPTY_FIGURES;
    const nextDue = [...openSplit.installments]
      // A sent one is no longer the team's to pay; one a credit covers whole has nothing to pay (Stage 11d).
      .filter(i => !clubInstallmentLeftTeamOn(i) && clubInstallmentDue(i) > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0] ?? null;
    // One credit the club's own changes wrote reads "Moved by the club" — its payment's note names the days (§308 W5).
    const onlyCredit = openSplit.credits?.length === 1 ? openSplit.credits[0] : null;
    const tiles: RoomTile[] = [
      { label: 'Billed', value: fmt(openSplit.amount) },
      // D3 (Stage 11d): Credited joins as a FIFTH figure in the same band, only on a bill that has a credit; Billed · Paid ·
      // Left · Next due stay as built.
      ...(figures.credited > 0.005 ? [{ label: HB.credited, value: fmt(figures.credited), sub: (openSplit.credits?.length ?? 0) > 1 ? HB.creditsCount(openSplit.credits!.length) : onlyCredit?.source === 'changes' ? HB.creditedByClub : onlyCredit?.reason }] : []),
      { label: 'Paid', value: fmt(figures.paid), tone: figures.paid > 0.005 ? 'good' : undefined },
      {
        label: 'Left',
        value: fmt(figures.outstanding),
        tone: figures.overdue > 0 ? 'danger' : figures.outstanding > 0.005 ? 'warn' : undefined,
      },
      /* ⚖ NOTHING LEFT TO SEND IS NOT "PAID OFF" WHILE THE CLUB HAS NOT CONFIRMED (owner, walk §662 call 1, 2026-12-12):
         "Paid off" beside "Left $280.00" contradicted itself on a bill the team had sent. One room serves both kinds (a club
         bill and a team's bill for event tickets), so the one word reaches both. */
      {
        label: 'Next due',
        value: nextDue ? fmt(clubInstallmentDue(nextDue))
          // Part 4 (S3P4 drawing tab 5): a bill the club's cancel ended has nothing due, whatever waits on the club.
          : openSplit.eventBill?.cancelledOn ? EBC.cancelled.nothingDue
          // dot-join-ok: the owner's ruled wording for one state (walk §662 call 1), not a run of facts
          : openSplit.installments.some(i => i.sentAt && !i.paidAt) ? 'Sent · waiting for the club'
          : 'Paid off',
        sub: nextDue ? fmtDate(nextDue.dueDate) : undefined,
      },
    ];
    /* The walk is the list as the coach sees it — unless an action taken IN the room (paying the
       last overdue piece under "Needs attention", filing under "Not filed") has just moved this
       bill out of the active filter. Then the walk falls back to every bill, so Prev/Next keep
       working instead of collapsing to "0 of N" on the very record on screen (`/review`). */
    // An earlier season's bill walks with the earlier ones (its band), a this-season bill with this season's.
    const walkList = shownEarlierBills.some(e => e.id === openSplit.id) ? shownEarlierBills
      : earlier.some(e => e.id === openSplit.id) ? earlier
      : shownSplits.some(s => s.id === openSplit.id) ? shownSplits : splits;
    const walk = roomNeighbours(walkList, openSplit.id, s => s.id, billName);
    /* The Note column shows only on a bill with something to say — a new bill's three unpaid
       installments would otherwise sit beside an empty heading. */
    const hasNotes = openSplit.installments.some(i => installmentNote(i, openSplit.credits) != null);
    return { figures, tiles, walk, hasNotes };
  }, [openSplit, splitFigures, shownSplits, splits, shownEarlierBills, earlier]);

  /** A bill's row on the table — this season's, or an earlier season's still owed (one row, two bands). */
  const billRow = (split: AllocationSplit) => {
    const { paid, outstanding, overdue: splitOverdue } =
      splitFigures.get(split.id) ?? EMPTY_FIGURES;
    const cancelled = cancelledState(split.eventBill);
    return (
      <tr
        key={split.id}
        className={`${styles.tr} ${styles.rowTappable}`}
        onClick={() => { if (window.getSelection()?.toString()) return; setOpenBillId(split.id); }}
      >
        {/* ⚠ NO `data-label` — DELIBERATE, AND THE RULE IS GENERAL (owner + /design,
            §134 walk): the lead cell of a card is the card's TITLE, and a title
            takes no caption. "What" earns its place as a column header, where it
            tells you what a column of names is; printed above a single name on a
            phone it is a whole line of chrome saying nothing the name doesn't.
            The other three labels stay, because "$450.00", "Not filed" and a bare
            badge genuinely cannot say what they are. The test is that sentence. */}
        <td className={`${styles.td} ${styles.cardStackCell}`}>
          {/* A team's bill for event tickets (part 2b): the event's name, "Bill for event tickets" under it (Dec 9 drawing, tab 4). */}
          {billName(split)}
          {/* dot-join-ok: a quiet caption, two items at most (what was paid, and a credit when there is one); unchanged by part 3 */}
          <span className={styles.listRowSub}>{split.eventBill?.cancelledOn ? EBC.cancelled.rowCaption(fmtDayShort(split.eventBill.cancelledOn)) : split.eventBill ? (split.eventBill.request?.state === 'open' ? EBC.room.rowAsked(split.eventBill.request.adults + split.eventBill.request.children) : EBW.kind) : <>{fmt(paid)} paid of {fmt(split.amount)}{(splitFigures.get(split.id)?.credited ?? 0) > 0.005 ? ` · ${fmt(splitFigures.get(split.id)!.credited)} ${HB.credited.toLowerCase()}` : ''}</>}</span>
        </td>
        {/* ⚠ THE CELL READS, IT DOES NOT ACT. The picker that changes this lives in
            the bill's room, one tap away — see the filing note at the top of this
            component. */}
        <td className={styles.td} data-label="Files under">
          <Filing category={split.budgetCategoryName} item={split.budgetItemName} />
        </td>
        <td className={`${styles.td} ${styles.tdNum}`} data-label="Amount" style={{ fontWeight: 700 }}>
          {/* Part 4: a cancelled bill's amount is what comes back (Owed back, Given back), else $0.00. */}
          {cancelled ? (cancelled.word === 'owedBack'
            // §673 call 5: the amount says whose money it is, so it never reads as money the team must pay. Its own line under the
            // figure, so the figures stay lined up on the right (/design).
            ? <span className={styles.amountWithCaption}>{fmt(cancelled.cents / 100)}<span className={styles.amountCaption}>{TEAM_BILL_WORDS.cancelled.status.toYou}</span></span>
            : fmt(cancelled.cents / 100))
            : outstanding > 0.005 ? fmt(outstanding) : <span className={styles.mutedInline}>—</span>}
        </td>
        <td className={`${styles.td} ${styles.clubStatusCell}`} data-label="Status">
          <BillStatusBadge overdue={splitOverdue} outstanding={outstanding} cancelled={cancelled} />
        </td>
        <td className={`${styles.td} ${styles.cardActionCell} ${styles.cardActionCorner}`}>
          <span className={styles.listRowActions}>
            {/* ⚰ THE ONE-TAP "RECORD AS PAID · $x" PILL STOOD HERE AND IS DELETED
                (owner, §134 walk — reversing D5 of the 2026-09-02 ruling).
                It fired on a bill with exactly one unpaid installment, which is a
                MINORITY of rows, and the cost was paid by all of them: the widest
                cell sizes the column, so one exceptional row was holding ~260px of
                table width hostage from "What", "Files under" and "Status" — every
                row, every render. Against that it saved one tap, on a journey a
                coach already knows (open the bill, record the piece), and it made
                the action column say two different things on adjacent rows.
                ⚠ RECORDING A PAYMENT DID NOT MOVE — it is where it always was, on
                the installment itself inside the bill's room, and every installment
                offers it rather than only the last one. That also puts this screen
                in step with Player dues, where the one-tap has always lived on the
                installment and never on the family's list row.
                ⚠ Do not reintroduce a conditional control in this cell. If a bill
                ever needs a second action, it belongs in the room beside the first.

                ⚠⚠ A REAL BUTTON — the row's accessible door to its room. A bare
                clickable <tr> is mouse-only (the 2026-09-02 lesson), and now the
                room holds the filing control, the door has to be reachable. One
                glyph on every bill: they all open the same thing. */}
            <button
              type="button"
              className={`${styles.linkBtn} ${styles.listRowToggle}`}
              onClick={e => { e.stopPropagation(); setOpenBillId(split.id); }}
              aria-label={`Open ${billName(split)}`}
            >
              <ChevronRight size={16} className={styles.listRowChevron} aria-hidden />
            </button>
          </span>
        </td>
      </tr>
    );
  };

  // ── Writes ───────────────────────────────────────────────────────────────
  /** The door a payment's We've sent it and Take it back go to: an installment's, or a team's bill for event tickets' own (part
   *  2b: one payment, the bill's id). Same verbs, same refusal shape. */
  const installmentUrl = (split: AllocationSplit, inst: RepAllocationInstallment) => split.eventBill
    ? `/api/coaches/${orgSlug}/teams/${teamId}/event-bills/${split.id}`
    : `/api/coaches/${orgSlug}/teams/${teamId}/allocations/${split.id}/installments/${inst.id}`;

  /** Part 3: a head coach takes back the team's open take-off request (one tap: the names never left the list or the bill). */
  async function takeBackRequest(eventId: string) {
    setRequestBusy(true); setActionError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/club-event-lists/${eventId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ act: 'take_back_request' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setActionError(data?.error ?? TEAM_BILL_WORDS.answer.gone);
      await refreshAfterWrite(true);
    } finally {
      setRequestBusy(false);
    }
  }

  /** A 409 on an installment write: the server's sentence, the mark released, the bill re-read quietly. */
  async function refusedAsStale(data: { error?: string } | null, release: () => void) {
    setActionError(data?.error ?? 'This installment changed a moment ago.');
    release();
    await refreshAfterWrite(true);
  }

  /**
   * "WE'VE SENT IT" (Club Tier Stage 3a, specimen 7 — Ask 1): the team tells the club it SENT the
   * money, with the day, how and the reference the club needs to match it. It writes nothing to the
   * club's books; the club confirms it RECEIVED, and only then is it Paid. Returns whether it landed,
   * so the window closes only on success.
   */
  async function markSent(
    split: AllocationSplit,
    inst: RepAllocationInstallment,
    form: { sentOn: string; method: string; reference: string },
  ): Promise<boolean> {
    // Marks that have read back as sent are dropped by the load that reads them (`load`).
    setMarking(prev => ({ ...prev, [inst.id]: true }));
    setActionError('');
    const release = () => setMarking(prev => ({ ...prev, [inst.id]: false }));
    try {
      const res = await fetch(
        installmentUrl(split, inst),
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          // Part 3: a team's bill says the amount the window showed, so a version 2 or another money person's press that crossed
          // it writes nothing (ask 76).
          body: JSON.stringify({ sentOn: form.sentOn, method: form.method || null, reference: form.reference.trim() || null,
            ...(split.eventBill ? { expectCents: split.eventBill.uncoveredCents } : {}) }),
        },
      );
      const data = await res.json().catch(() => ({}));
      /* ⚖ A STALE TAP IS REFUSED IN WORDS, AND THE CARD REFRESHES IN PLACE (specimen 7's rule): the
         club confirmed it, or another coach on the team said it first. The sentence is the server's
         (lib/club-money-words.ts), and the bill re-reads quietly under it. */
      // A 404 is the same stale tap seen from the other side: the bill changed or went (part 2b review).
      if (res.status === 409 || res.status === 404) { await refusedAsStale(data, release); return true; }
      if (!res.ok) throw new Error(data?.error ?? 'We couldn’t tell the club. Please try again.');
      /* ⚠⚠ QUIET FOR THE SAME REASON `writeFiling` IS (`/review`, 2026-09-02, two lenses). This
         button lives INSIDE a bill's room, beside the filing control (or on the row as the one-tap
         pill) — a loud reload sets `loading`, the whole table goes behind that flag, and recording
         a payment tore down the open record and the picker next to it, half-typed new budget word
         and all. Fixing the flash for one control and not the other beside it was the wrong half
         of a fix.
         ⚠ NOT changed: the request form's own submit and withdraw. Those close a modal — a context
         switch the coach asked for — and a visible reload behind it is not the same defect. */
      /* ⚠ The mark is NOT released on success — the reload this awaits is the one the sequence
         guard discards, so "finished" here is not "read back". The mark settles by value when the
         list reads the installment as sent (`isMarking`). */
      await refreshAfterWrite(true);
      // A team's bill: the line it pressed is gone once sent (its id is the bill's, and a version 2 brings it back), so the
      // mark can't settle by value — release it.
      if (split.eventBill) release();
      return true;
    } catch (e: any) {
      setActionError(e.message ?? 'We couldn’t tell the club. Please try again.');
      release();
      return false;
    }
  }

  /**
   * TAKE IT BACK — the mirror of `markSent` (owner, §134 walk 2026-09-03; since Club Tier Stage 3a it
   * takes back only the team's OWN "sent" the club has not confirmed — a payment the club recorded is
   * the club's to undo, S3A-01).
   *
   * ⚖ ONE TAP, NO CONFIRM, and that is deliberate: the act it reverses costs one tap, so guarding
   * the reversal harder than the act would be backwards — and this is the tap a coach reaches for
   * precisely when they have just made a mistake. It is reversible in its own right (recording it
   * paid again is one tap), so it is not the one-way door a delete is and does not wear one's
   * clothes.
   *
   * ⚠ THE SERVER OWNS THE REFUSALS — a payment recorded before the books could be reversed
   * together, a race with another coach, a read-only money coach. Everything here is
   * the sentence the coach reads.
   *
   * ⚠ QUIET RELOAD, same as `markPaid` and `writeFiling`: this button lives INSIDE the bill's
   * room beside the filing control, and a loud reload sets `loading`, taking the open room and a
   * half-typed budget word down with it.
   */
  async function undoPaid(split: AllocationSplit, inst: RepAllocationInstallment) {
    setTakingBack(prev => ({ ...prev, [inst.id]: true }));
    setActionError('');
    const release = () => setTakingBack(prev => ({ ...prev, [inst.id]: false }));
    try {
      // Part 3: a team's bill names the amount it takes back (a bill may be sent in two).
      const res = await fetch(installmentUrl(split, inst) + (split.eventBill ? `?pay=${inst.id}` : ''), { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      // A stale tap (the club confirmed it a minute ago): refused in words, the card refreshes in place.
      if (res.status === 409 || res.status === 404) { await refusedAsStale(data, release); return; }
      if (!res.ok) throw new Error(data?.error ?? 'Failed to take this payment back.');
      await refreshAfterWrite(true);
      /* ⚠ RELEASED HERE, unlike `markSent`. That one settles BY VALUE — the mark clears itself when
         the list reads the installment as paid. This write moves the row the other way, so there is
         no incoming truth to settle against and holding the flag would leave the row busy forever. */
      release();
    } catch (e: any) {
      setActionError(e.message ?? 'Failed to take this payment back.');
      release();
    }
  }

  /**
   * One filing write, wherever it came from.
   *
   * ⚠ TWO OBJECTS, TWO ROUTES, AND THE CALLER PICKS — a bill files through the allocations door, a
   * request through its own filing-only door, which is deliberately NOT the correction PATCH: that
   * one refuses anything the club has answered, and the whole point of D3 is that this does not.
   */
  async function writeFiling(target: { url: string; body: unknown; failure: string }) {
    const res = await fetch(target.url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(target.body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error ?? target.failure);
    /* ⚠⚠ QUIET, AND THAT IS NOT A TIDY-UP (`/simplify`, 2026-09-02). A loud reload sets `loading`,
       and the whole table is behind that flag — so every category a coach picked blanked the
       screen to the loading skeleton and rebuilt it, taking the open fold and its picker down with
       it. The dialog got away with it because it was closing anyway; a LIVE control cannot. The
       row's own control already says it is saving, which is the affordance the skeleton was
       standing in for. ⚠ The bump stays LOUDLY first — the shared read is cached per revision, so
       a load before the invalidation replays answers the save has just made wrong. */
    await refreshAfterWrite(true);
  }

  function openForm() {
    setEditing(null);
    setFormType('payment_to_org');
    setFormAmount('');
    setFormDesc('');
    setFormMethod('');
    setFormNotes('');
    setFormItem(null);
    setFormMeaning(null);
    setPrefilledDesc('');
    setFormError('');
    setConfirmWithdraw(false);
    setShowForm(true);
  }

  /**
   * The direction the item picker offers, on the record window and in the filing dialog.
   *
   * ⚠⚠ CHANGING THE ANSWER CLEARS THE CHOSEN WORD, and that is deliberate rather than tidy. The two
   * answers read from OPPOSITE SIDES of the item library — income words for new money, spending
   * words for a repayment — and the picker always keeps a saved record's own word offered, so a
   * word chosen under one answer would survive under the other and file real money on the wrong
   * side of the report. Losing one tap is the cheap half of that trade.
   */
  /**
   * Choosing a budget word NAMES the record — the description arrives pre-filled with it.
   *
   * ⚠⚠ THIS IS THE BEHAVIOUR THE FIELD ORDER EXISTS FOR (owner ruling 2026-08-15). The Record form
   * has done it since that ruling; this form could not, because it asked for the word LAST — so
   * moving the field up is what made this possible, and the two changes are one change.
   *
   * ⚠ IT NEVER OVERWRITES WHAT A COACH TYPED. The pre-fill lands only on an EMPTY description, or
   * on one still holding the previous word untouched — so changing your mind about the word
   * re-names the row, while a sentence a coach wrote survives being re-filed. Anything else turns a
   * convenience into a hazard on a form that records money.
   */
  function chooseFormItem(next: BudgetItemSelection | null) {
    setFormItem(next);
    const typed = formDesc.trim();
    /* The box is OURS to rewrite while it is empty or still holds the word we put there. The moment
       a coach types their own sentence it is theirs, and re-filing never touches it again. */
    if (next?.itemName && (typed === '' || typed === prefilledDesc)) {
      setFormDesc(next.itemName);
      setPrefilledDesc(next.itemName);
    }
  }

  /** The word was cleared — take our pre-fill with it, but never a coach's own words. */
  function clearFormItem() {
    setFormItem(null);
    if (prefilledDesc && formDesc.trim() === prefilledDesc) {
      setFormDesc('');
      setPrefilledDesc('');
    }
  }

  const answerMeaning = onMeaningAnswered(formMeaning, setFormMeaning, clearFormItem);

  /**
   * Open a request's window — "Edit" on a pending one the coach can write, "Details" otherwise.
   *
   * ⚠ ONE WINDOW, TWO MODES (D3). `readOnly` below decides which: a request the club has answered,
   * or any request for a coach without money-write, opens as facts with the decline reason first —
   * and, for a writer, the team's own filing still live inside it.
   */
  function openRecord(r: PanelRequest) {
    setEditing(r);
    setFormMeaning(r.moneyInMeaning);
    setFormType(r.requestType);
    setFormAmount(r.amount.toFixed(2));
    setFormDesc(r.description);
    setFormMethod(r.paymentMethod ?? '');
    setFormNotes(r.notes ?? '');
    setFormItem(toSelection(r));
    /* ⚠ A SAVED RECORD'S DESCRIPTION IS THE COACH'S, whatever it happens to say — even if it matches
       its item's name exactly. Opening one never marks it as ours to overwrite. */
    setPrefilledDesc('');
    setFormError('');
    setConfirmWithdraw(false);
    setShowForm(true);
  }

  async function handleSubmit() {
    setFormError('');
    const amount = parseFloat(formAmount);
    if (isNaN(amount) || amount <= 0) { setFormError('Enter an amount greater than 0.'); return; }
    if (!formDesc.trim()) { setFormError('Say what this request is for.'); return; }
    /* ⚠ THE SERVER ENFORCES THIS TOO (mig 271) — this is the sentence a coach reads, not the rule.
       The rule is that a new arrival never gets a guessed meaning. */
    if (formType === 'charge_to_org' && !formMeaning) {
      setFormError('Say whether this is new money or the club paying you back.');
      return;
    }

    setSaving(true);
    try {
      // One door, two verbs — the create form and the correction form are the same fields, so they
      // are the same submit with a different target.
      const res = await fetch(
        editing
          ? `/api/coaches/${orgSlug}/teams/${teamId}/payment-requests/${editing.id}`
          : `/api/coaches/${orgSlug}/teams/${teamId}/payment-requests`,
        {
          method: editing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestType:   formType,
            moneyInMeaning: formType === 'charge_to_org' ? formMeaning : null,
            amount,
            description:   formDesc.trim(),
            paymentMethod: formMethod || null,
            notes:         formNotes.trim() || null,
            budgetItemId:  formItem?.itemId ?? null,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? 'Failed to save this request.');
      setShowForm(false);
      await refreshAfterWrite();
    } catch (e: any) {
      setFormError(e.message ?? 'Failed to save this request.');
      /* ⚠⚠ A FAILED SAVE STILL REFRESHES THE LIST, and the 409 is exactly why (`/review`, 2026-08-17).
         The server refuses this edit when the club has approved the request in the meantime — which
         means the row behind this window is now STALE, still chipped *Awaiting the club* for
         something already decided. Leaving it that way told a coach the opposite of what the refusal
         had just said, until some unrelated write happened to bump the revision.
         ⚠ The window stays OPEN with the coach's typing intact — nothing was written, so there is
         nothing to discard; only the list underneath is brought up to date. */
      await refreshAfterWrite();
    } finally {
      setSaving(false);
    }
  }

  /* ⚠ REACHED ONLY THROUGH THE CONFIRMATION IN THE WINDOW. This used to be a bare "Cancel" on every
     pending row that deleted the request on one tap, with nothing asked and no way back — the most
     destructive control on the screen was also its smallest and most ambiguously worded ("Cancel"
     means "dismiss" in every other form in the portal). */
  async function handleWithdraw() {
    if (!editing) return;
    setWithdrawing(true);
    setFormError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/payment-requests/${editing.id}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? 'Failed to withdraw this request.');
      setShowForm(false);
      setConfirmWithdraw(false);
      await refreshAfterWrite();
    } catch (e: any) {
      setFormError(e.message ?? 'Failed to withdraw this request.');
    } finally {
      setWithdrawing(false);
    }
  }

  if (ctxLoading) return <LoadingState label="Loading the club's money…" />;
  if (!assignment && !closed) {
    return <CoachNotOnTeam />;
  }

  const teamName = assignment?.teamName ?? (closed?.seasonTeamName || closed?.teamName) ?? '';

  /**
   * WHAT SAVING THIS REQUEST WILL DO, in dollars — the consequence line every money form in this
   * hub now carries (redesign §2).
   *
   * ⚠ IT COVERS EVERY STATE, including the one where nothing has been typed yet, because a line that
   * appears only once the form is valid is a line a coach never learns to read.
   */
  function consequenceLine() {
    const amount = parseFloat(formAmount);
    const money = isNaN(amount) || amount <= 0 ? null : fmt(amount);
    const filed = formItem?.itemId
      ? <> against <strong>{formItem.categoryName} · {formItem.itemName}</strong></>
      : <> with <strong>nothing to file it under</strong>, so it won&apos;t reach Budget vs. Actual</>;
    if (!money) {
      return <>Enter an amount and the club will see a request for it{formItem?.itemId ? <>{filed}</> : null}. Nothing moves until they approve it.</>;
    }
    if (formType === 'payment_to_org') {
      return <>The club sees a request to send them <strong>{money}</strong>{filed}. Nothing leaves your books until they approve it{editing ? ', and you can change or withdraw it until then' : ''}.</>;
    }
    /* ⚠ THE LINE SAYS WHAT THE ANSWER DOES TO THE REPORT, because that is the only difference
       between the two answers a coach can see anywhere. Both are cash the moment the club approves;
       one becomes a revenue row and the other shrinks a cost. */
    const lands = formMeaning === 'funding'
      ? <> and report as <strong>new money</strong> on Budget vs. Actual</>
      : formMeaning === 'reimbursement'
        ? <> and <strong>net into the cost it repaid</strong> on Budget vs. Actual</>
        : null;
    return <>The club sees a request for <strong>{money}</strong>{filed}{lands}. Nothing arrives on your books until they approve it{editing ? ', and you can change or withdraw it until then' : ''}.</>;
  }

  return (
    <div className={`${styles.page} ${styles.pageWide}`}>
      {/* ⚰ The "Back to Money" row that stood here is GONE (back-in-header ruling, 2026-08-26).
          It rendered only on the legacy standalone route, and every legacy money route is a
          permanent redirect into the hub — so no coach has seen it since that sweep. Deleted as
          dead code rather than migrated to the header arrow, which is for live drill-ins. */}
      {/* ⚰ And so is this panel's own CoachPageHeader (cleanup tranche 6, 2026-09-01). Its title,
          icon and help topic only ever rendered on the standalone route; inside the hub the header
          collapsed to an actions row this panel had none of, so it rendered nothing at all. The
          live "?" for this tab is the hub's own, which is tab-aware. Reasoning at the hub's mount
          in accounting/page.tsx. */}
      {loading ? (
        <LoadingState label="Loading the club's money…" />
      ) : error ? (
        <CoachLoadError message={error} onRetry={() => { void load(); }} />
      ) : !hasAnything ? (
        <>
          <CoachEmptyState
            icon={<Building2 size={22} aria-hidden />}
            headline="Nothing has moved between this team and the club yet"
            description="This is the whole story of your team's money with your club — what they bill you, what you ask of them, and what has settled."
            primaryAction={canWriteMoney ? {
              label: 'Make a request',
              icon: <Plus size={15} aria-hidden />,
              onClick: openForm,
            } : undefined}
          />
          <ClubExplainer />
        </>
      ) : (
        <>
          {/* ── The standing band: where we stand, in one read ──────────────
              ⚠⚠ THREE FIGURES WHERE THE TWO OLD TABS CARRIED SEVEN between them (Total allocated,
              Paid, Outstanding, Overdue · Pending, Approved, Denied). Those counted each LIST; these
              describe the RELATIONSHIP, which is the only reason the two lists now share a screen.
              The old per-list counts survive where they belong — beside their own rows. */}
          {/* ⚠ THE SHARED BAND (owner D1, 2026-09-03). This tab's own three-cell band WAS the
              reference the standard was written from — its geometry, its all-or-nothing stack at
              760 and its note-line-beneath are what `MoneySummaryBand` now gives every money tab.
              What changed here is only what the standard settles: the trailing direction word
              leaves the figure (the caption already says "out · in"), and the label step aligns.

              ⚠ THE COLOURS SURVIVE BECAUSE THEY ARE VERDICTS, not decoration — money owed reads
              danger, a request nobody has answered reads warning. A plain total would not. */}
          <MoneySummaryBand
            ariaLabel="Club money summary"
            tiles={[
              {
                key: 'owed',
                label: 'Still to pay the club',
                figure: fmt(standing.owed),
                tone: 'danger',
                caption: (
                  <>
                    {standing.owedCount === 0
                      ? 'nothing outstanding'
                      : standing.earlierOwedCount === 0
                        ? `${standing.owedCount} installment${standing.owedCount === 1 ? '' : 's'}`
                        : standing.earlierOwedCount === standing.owedCount
                          ? EARLIER_SEASON_WORDS.caption(standing.earlierOwedCount, standing.earlierSeason)
                          : `${standing.owedCount} installments · ${EARLIER_SEASON_WORDS.withThisSeason(standing.earlierOwedCount, standing.earlierSeason)}`}
                    {standing.overdueCount > 0 && (
                      <> · <span className={styles.clubBandOverdue}>
                        <AlertTriangle size={11} aria-hidden /> {standing.overdueCount} overdue
                      </span></>
                    )}
                  </>
                ),
              },
              {
                key: 'waiting',
                label: 'Waiting on the club',
                figure: fmt(standing.waiting),
                tone: 'warn',
                caption: standing.waitingCaption,
              },
              {
                key: 'settled',
                label: 'Settled this season',
                /* ⚠ THE DIRECTION IS IN THE CAPTION, NOT STAPLED TO THE FIGURE (standard, 2026-09-03).
                   `settledNet` is signed and the caption states both sides, so the absolute figure
                   is not hiding anything a reader cannot see one line down. */
                figure: fmt(Math.abs(standing.settledNet)),
                caption: `${fmt(standing.settledOut)} out · ${fmt(standing.settledIn)} in`,
              },
            ]}
          />
          {/* ⚠⚠ THE ONE SENTENCE THIS SCREEN CANNOT DO WITHOUT. A pending request sits inches from
              money that has genuinely moved, and the two are not the same kind of thing. It is out
              of Cash on hand and out of the Budget Plan — but it DOES appear in the register's
              forward view (owner ruling 2026-08-17), so "it appears nowhere" would be a lie. The
              line says what it is not, and where it is.

              ⚠⚠ IT NAMED A TAB THAT NO LONGER EXISTS (owner-found 2026-09-01). It read "It shows in
              **Transactions** under *include what's scheduled*" — but Transactions became the
              **Ledger** in the One-Ledger fold (§119), and that control is a **Scheduled** option in
              the Ledger's Status filter. A standing note pointing at a tab a coach cannot find is
              worse than no note: it teaches them the product is describing a different version of
              itself.

              ⚠ AND IT ONLY RENDERS WHEN SOMETHING IS ACTUALLY WAITING. A permanent warning about a
              state the team is not in is noise on the screen a treasurer reads most carefully — the
              band's own cell already says "nothing awaiting a decision" when that is the case. */}
          {/* ⚠ TRIMMED AGAIN (owner, 2026-09-01): "it's out of your cash on hand and out of your
              plan" went. It explained the mechanics of a figure the coach can simply read above,
              and the note only has to do two things — say the money is not theirs yet, and say
              where to find it. */}
          {standing.waiting > 0.005 && (
            <p className={styles.moneyBandNote}>
              <strong>Waiting on the club isn&apos;t yours yet.</strong> You&apos;ll find it on the
              {' '}<strong>Ledger</strong> under <strong>Scheduled</strong>.
            </p>
          )}

          {actionError && <p className={styles.errorText} style={{ marginBottom: '1rem' }}>{actionError}</p>}

          {/* ══ CLUB MONEY — ONE TABLE, TWO GROUP BANDS (owner-approved 2026-09-01, mockup
              `claude.ai/code/artifact/8948648d-958d-44b4-8502-7abe9d82dd9f` §06 B) ══════════════

              ⚠⚠ WHY THIS IS ONE TABLE AND NOT TWO SECTIONS. It was two: a list of bill CARDS with
              the first one auto-opened, then a table of requests. The owner could not find the
              second one — *"if I didn't already know of its presence I would have no idea the
              section even exists"* — because one opened card and three collapsed ones pushed it a
              screen and a half down. Collapsing the cards fixes three bills and hides the problem
              again at nine.

              The rule that came out of it, and it is the owner's: **a whole section must never be
              invisible below another whole section.** A group band INSIDE one table is not a second
              section — it is a heading three rows down — so the rule holds at every width, phone
              included, which is the one thing a two-column layout cannot do.

              ⚠ IT ONLY WORKS BECAUSE THE TWO KINDS SHARE A SHAPE once you stop describing each in
              its own jargon: a name, what it is filed under, an amount, and a state. A bill's
              amount is what is still to pay; a request's is what was asked. ⚠⚠ THIS DOES NOT
              TRANSFER TO FUNDRAISING — a drive has Amount/Team keeps/Credits and a sponsor has
              Pledged/In/To come/Credits, so one table there would blank half its columns on every
              row. That tab keeps two tables. **Consistency between the two screens is the
              vocabulary and the components, never the arrangement.**

              ⚠⚠ THE GROUP BANDS ARE LOAD-BEARING AND NEVER COLLAPSE. One table implies one kind of
              thing, and a bill is not a request: one is an obligation with due dates, the other a
              conversation that can be declined. The bands are the only thing carrying that
              distinction now, which is why each states its own count and its own money.

              ⚠ EACH GROUP'S ACTIONS SIT IN ITS OWN BAND ROW, not in the toolbar — the Fundraising
              bands' rule, and here it is forced: `CoachExportButton` always renders the word
              "Export", so two of them in one toolbar would be the exact defect its own header
              records an owner ruling against ("two buttons both labelled Export producing different
              files"). ══════════════════════════════════════════════════════════════════════════ */}
          <section className={styles.clubBlock}>
            {/* ⚠⚠ ONE EXPORT AND ONE CREATE, ABOVE THE TABLE (owner, 2026-09-01). They briefly sat
                on the group bands — the Fundraising bands' rule, and forced at the time because two
                Export triggers in one toolbar would both read "Export" and produce different files.
                The tab is ONE table, so the answer was not to move the buttons but to make the
                export match the screen: `clubMoneyRows` exports the whole table, both bands, and
                there is nothing left to disambiguate.
                ⚠ The per-instalment reading is not lost with it — the Ledger carries every club
                instalment as a dated row and its export ships them. See `CLUB_MONEY_COLUMNS`. */}
            {/* ⚰ A "Club money · 7 records" HEADING STOOD HERE and is deleted (owner, 2026-09-01).
                It restated its own container three ways: the tab bar above already reads **Club**,
                the hub header above that reads **Money**, and the record count was the sum of two
                figures printed on the group bands six inches below ("3 bills" + "4 requests"). The
                standing rule from the dues walk applies — a heading has to earn its line by saying
                what the frame around it does not — and Fundraising's toolbar, the sibling with the
                same two-band shape, carries no title either.
                ⚠ THE COUNT IS NOT LOST WHERE IT MATTERS: the state pills print "All 7" when they
                render, and the hidden-by-filter note prints "Showing 2 of 7" whenever a state is on
                — which is the only moment a coach needs the total to check nothing has gone astray.
                ⚠ THE TABLE KEEPS THE NAME FOR SCREEN READERS (aria-label below) — dropping a visible
                heading must not leave the table anonymous to someone who cannot see the tab bar. */}
            <CoachListToolbar
              actions={(<>
                <MoneyExportButton
                  label="Club money"
                  formats={['xlsx', 'csv']}
                  build={() => ({
                    dataset: 'club-money',
                    title: 'Club Money',
                    columns: CLUB_MONEY_COLUMNS,
                    rows: clubMoneyRows(splits, requests, today),
                    scopeLabel: seasonName,
                    teamName,
                    emptyMessage: 'Nothing has moved between this team and the club this season.',
                  })}
                  // The file is this season’s club money; an earlier season’s bill lives with its season (Ask 8b).
                  disabled={splits.length + requests.length === 0}
                />
                {/* ⚠ RENDERS AT EVERY STATE INCLUDING THE EMPTY ONE: a team with no requests must
                    still have a way to make a first one. */}
                {canWriteMoney && (
                  <button type="button" className={`${styles.btnPrimary} ${styles.clubToolbarAction}`} onClick={openForm}>
                    <Plus size={15} aria-hidden /> Make a request
                  </button>
                )}
              </>)}
            >
              {/* ⚠⚠ THE STATE PILLS EARN THEIR SPACE OR THEY ARE NOT THERE (owner-approved). Seven records
                  need no filter — the pills would be chrome taller than the thing they organise — so
                  they appear only once the list is long enough to hunt in, which a club-run team
                  billing monthly reaches by mid-season.
                  ⚠ EVERY PILL IS A **STATE**, never a kind. "Bills" and "Requests" pills are
                  deliberately absent: the group bands already answer that, and mixing a noun with
                  adjectives in one row makes a coach guess whether they combine.
                  ⚠ THE COUNTS ARE ROWS, not dollars — "Needs attention 2" leaves two rows. The band
                  above counts instalments and money, which is why the band is NOT the filter: it would
                  say 6 and show 3.
                  ⚖ THE ONE VIEW PILL, in the toolbar's left (Toolbar Rules census C5, owner 2026-10-17): each
                  state picks which list a coach reads, as Results' Needs you · All games does — so the
                  rounded view pill, its count lighter until chosen. It was a row of chips of its own under
                  the toolbar, with the toolbar's left standing empty. */}
              {showFilters && (
                <ViewPills
                  label="Which club money"
                  views={CLUB_FILTERS.map(f => ({ id: f.id, label: f.label, count: filterCounts[f.id] }))}
                  value={filter}
                  onChange={setFilter}
                />
              )}
            </CoachListToolbar>

            {/* ⚠⚠ A FILTER ON A MONEY SCREEN SAYS WHAT IT IS HIDING, IN DOLLARS. "2 of 7" is not
                enough for a coach reconciling against a bank statement — they need to know the
                screen is not the whole story and by how much. ⚠ The filter also RESETS every visit
                (it is component state, never persisted): a remembered filter is money that goes
                missing and turns up weeks later. */}
            {filter !== 'all' && (
              <p className={styles.clubHiddenNote}>
                <AlertTriangle size={13} aria-hidden />
                <span>
                  Showing <strong>{shownCount} of {recordCount}</strong>
                  {hiddenTotal > 0.005 && <> — <strong>{fmt(hiddenTotal)}</strong> of club money is hidden by this filter</>}.
                  {' '}
                  <button type="button" className={styles.clubShowAll} onClick={() => setFilter('all')}>Show all</button>
                </span>
              </p>
            )}

            {recordCount === 0 ? (
              /* ⚠ THE QUIET VARIANT while there is nothing at all — a coach cannot create a bill,
                 and the one thing they CAN do is offered on the requests band below. */
              <CoachEmptyState
                icon={<Building2 size={22} aria-hidden />}
                headline="Nothing has moved between this team and the club yet"
                description="This is the whole story of your team's money with your club — what they bill you, what you ask of them, and what has settled."
                primaryAction={canWriteMoney ? {
                  label: 'Make a request',
                  icon: <Plus size={15} aria-hidden />,
                  onClick: openForm,
                } : undefined}
              />
            ) : (
              <div className={`${styles.tableWrap} ${styles.tableAsCards}`}>
                <table className={styles.table} aria-label="Club money">
                  <thead>
                    <tr>
                      <th className={`${styles.th} ${styles.clubTableWhat}`}>What</th>
                      <th className={`${styles.th} ${styles.clubTableFiling}`}>Files under</th>
                      <th className={`${styles.th} ${styles.thNum} ${styles.clubTableAmount}`}>Amount</th>
                      <th className={`${styles.th} ${styles.clubTableStatus}`}>Status</th>
                      <th className={`${styles.th} ${styles.clubTableAction}`} aria-label="Row actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {/* ── AN EARLIER SEASON'S BILLS STILL OWED (Ask 8b): above this season's, one band per season ── */}
                    {earlierBands.map(b => {
                      const shown = b.splits.filter(x => passes(rowStates.billIs.get(x.id)));
                      const owedHere = Math.round(b.splits.reduce((sum, x) => sum + (splitFigures.get(x.id)?.outstanding ?? 0), 0) * 100) / 100;
                      return (
                        <Fragment key={b.season.id}>
                          <tr className={styles.clubGroupRow}>
                            <td className={styles.clubGroupCell} colSpan={5}>
                              <div className={styles.clubGroupInner}>
                                <span className={styles.clubGroupName}>{stillOwedFromSeasonWord(b.season.name)}</span>
                                <span className={styles.clubGroupMeta}>
                                  {b.splits.length} {b.splits.length === 1 ? 'bill' : 'bills'} · {fmt(owedHere)} still to pay
                                  {filter !== 'all' && <> · {shown.length} of {b.splits.length} shown</>}
                                </span>
                              </div>
                            </td>
                          </tr>
                          {shown.map(billRow)}
                        </Fragment>
                      );
                    })}

                    {/* ── BAND ONE: what the club has billed us ─────────────────────────────── */}
                    <tr className={styles.clubGroupRow}>
                      <td className={styles.clubGroupCell} colSpan={5}>
                        <div className={styles.clubGroupInner}>
                        <span className={styles.clubGroupName}>What the club has billed us</span>
                        <span className={styles.clubGroupMeta}>
                          {/* ⚠ THE BAND'S OWN TOTALS ARE THE REAL ONES, never the filtered sum — a
                              group heading reporting a filtered figure would be a wrong number on a
                              money screen. When a filter is on it says how many of how many. */}
                          {splits.length} {splits.length === 1 ? 'bill' : 'bills'}
                          {standing.thisOwed > 0.005 && <> · {fmt(standing.thisOwed)} still to pay</>}
                          {filter !== 'all' && <> · {shownSplits.length} of {splits.length} shown</>}
                        </span>
                        </div>
                      </td>
                    </tr>

                    {splits.length === 0 ? (
                      <tr className={styles.tr}>
                        <td className={styles.td} colSpan={5}>
                          <span className={styles.mutedInline}>
                            Your club hasn&apos;t billed this team this season. When it splits a shared
                            cost across its teams, this team&apos;s share appears here with its own
                            payment schedule.
                          </span>
                        </td>
                      </tr>
                    ) : shownSplits.length === 0 ? (
                      <tr className={styles.tr}>
                        <td className={styles.td} colSpan={5}>
                          <span className={styles.mutedInline}>No bills match this filter.</span>
                        </td>
                      </tr>
                    ) : shownSplits.map(billRow)}

                    {/* ── BAND TWO: what we've asked the club ───────────────────────────────── */}
                    <tr className={styles.clubGroupRow}>
                      <td className={styles.clubGroupCell} colSpan={5}>
                        <div className={styles.clubGroupInner}>
                        <span className={styles.clubGroupName}>What we&apos;ve asked the club</span>
                        <span className={styles.clubGroupMeta}>
                          {requests.length} {requests.length === 1 ? 'request' : 'requests'}
                          {standing.undecided > 0.005 && <> · {fmt(standing.undecided)} waiting on a decision</>}
                          {filter !== 'all' && <> · {shownRequests.length} of {requests.length} shown</>}
                        </span>
                        </div>
                      </td>
                    </tr>

                    {requests.length === 0 ? (
                      <tr className={styles.tr}>
                        <td className={styles.td} colSpan={5}>
                          <span className={styles.mutedInline}>
                            You haven&apos;t asked the club for anything this season. Ask them to cover
                            or pay back a cost, or send money back to them — every request goes to the
                            club office for a decision.
                          </span>
                        </td>
                      </tr>
                    ) : shownRequests.length === 0 ? (
                      <tr className={styles.tr}>
                        <td className={styles.td} colSpan={5}>
                          <span className={styles.mutedInline}>No requests match this filter.</span>
                        </td>
                      </tr>
                    ) : shownRequests.map(r => {
                      const pending = r.status === 'pending';
                      const canEdit = pending && canWriteMoney;
                      const paidOn = requestPaidOn(r);
                      const statusOn = paidOn ?? (r.status !== 'credited' ? r.reviewedAt : null);
                      return (
                        <tr
                          key={r.id}
                          className={`${styles.tr} ${styles.rowTappable} ${pending ? styles.clubRowPending : ''}`}
                          onClick={() => { if (window.getSelection()?.toString()) return; openRecord(r); }}
                        >
                          {/* ⚠ THE DIRECTION SITS BESIDE THE NAME, NOT UNDER IT. On its own line it
                              cost every request row a second line for one badge, so requests stood
                              taller than bills for no information — and a bill's sub-line is doing
                              real work (its total and what has been paid). Inline, the two kinds of
                              row are the same height and the column reads down cleanly. */}
                          {/* No `data-label` — the card's title takes no caption; see the bills row. */}
                          <td className={`${styles.td} ${styles.cardStackCell}`}>
                            <span className={styles.listRowName}>
                              {r.description}
                              <DirectionBadge type={r.requestType} />
                            </span>
                            {/* ⚠ A DECLINED REQUEST'S REASON IS READ ON THE ROW (D3): skimming five
                                of them needs no opens. The whole text stands at the top of Details. */}
                            {/* Stage 11d: a hand-back's request names its schedule and when it was asked (specimen 2). */}
                            {r.handBack && (
                              <span className={styles.listRowSub}>
                                {HB.rowSub(r.handBack.scheduleName, orgDayKey(r.createdAt), null)}
                                {r.status === 'accepted' && r.handBack.creditedCents ? ` · ${HB.creditedPart(r.handBack.creditedCents)}` : ''}
                              </span>
                            )}
                            {r.status === 'denied' && r.denialReason && (
                              <span className={styles.listRowSub}>&ldquo;{preview(r.denialReason)}&rdquo;</span>
                            )}
                            {/* A reversal's reason reads the same way (Club Tier Stage 3a, Ask 3). */}
                            {r.status === 'reversed' && r.reversedReason && (
                              <span className={styles.listRowSub}>&ldquo;{preview(r.reversedReason)}&rdquo;</span>
                            )}
                          </td>
                          {/* ⚠ THE CELL READS, IT DOES NOT ACT — both controls that change this are
                              live inside the request's window. */}
                          <td className={styles.td} data-label="Files under">
                            <span className={styles.clubFilingStack}>
                              {/* ⚠ WHAT A LEGACY ROW READS AS IS DECIDED IN `coach-club-money`, not
                                  here — the same rule the report applies, so the label and the figure
                                  can never disagree about one record. */}
                              {clubMoneyInWord(r) && (
                                <span className={styles.clubMeaningWord}>{clubMoneyInWord(r)}</span>
                              )}
                              <Filing category={r.budgetCategoryName} item={r.budgetItemName} />
                            </span>
                          </td>
                          <td className={`${styles.td} ${styles.tdNum}`} data-label="Amount" style={{ fontWeight: 700 }}>{fmt(r.amount)}</td>
                          <td className={`${styles.td} ${styles.clubStatusCell}`} data-label="Status">
                            {/* "Paid Oct 19" once the club recorded paying it (13d-10): the day the money moved, not the
                                day it was approved. An approval before the club recorded days keeps "Approved". */}
                            <StatusBadge status={r.status} on={r.reviewedAt} paid={!!paidOn} />
                            {statusOn && <span className={styles.clubReviewedOn}> {fmtDate(statusOn)}</span>}
                          </td>
                          <td className={`${styles.td} ${styles.cardActionCell} ${styles.cardActionCorner}`}>
                            {/* ⚠⚠ ONE DOOR GLYPH ON EVERY ROW OF THIS SCREEN (owner, §134 walk). This
                                cell held a `btnSecondary` reading "Edit" or "Details", and the band
                                above it held a chevron — so one table ended in two different shapes
                                and the Fundraising lists (chevron on every row) disagreed with both.
                                The note that stood here argued a chevron "would promise a room a
                                request does not have"; that distinction is REAL in the grammar
                                (rooms vs Questions) and INVISIBLE to a coach, who reads the glyph as
                                "this opens" and is right — it opens the same window the row's own tap
                                opens. The plan's list anatomy says so outright: name · status chip ·
                                one figure · chevron.
                                ⚠ What the words were carrying is not lost: a pending request already
                                declares itself three times over — the amber left edge
                                (`clubRowPending`), the "Awaiting the club" badge, and the absence of
                                a decision date. And the accessible name below KEEPS the honest verb,
                                so a screen-reader coach is not traded down for a tidier column. */}
                            <span className={styles.listRowActions}>
                              <button
                                type="button"
                                className={`${styles.linkBtn} ${styles.listRowToggle}`}
                                onClick={e => { e.stopPropagation(); openRecord(r); }}
                                aria-label={`${canEdit ? 'Edit' : 'Open'} ${r.description}`}
                              >
                                <ChevronRight size={16} className={styles.listRowChevron} aria-hidden />
                              </button>
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* ── WHAT THE CLUB READS (Club Tier Stage 3b, specimen 6 — Ask 4c) ──────────────────────────
          One quiet line CLOSES the tab: what the club can read of this team's money, and what it never
          reads — the coach's side of the club's "What the club sees" panel, now that 3b shows the club
          this team's cash on hand. A standing line, not a notice (it is a fact of the relationship, not
          news), so it never fades or dismisses; last, because a coach comes here to pay the club and the
          bills lead; a plain line, not a card, because a card above the work is text read past every
          visit. A team in a club only — and this tab exists only for one (`ORG_ONLY_SECTIONS`). The
          building is the icon this tab's own empty state already wears for the club. */}
      {!loading && !error && (
        <p className={styles.clubReadsLine}>
          <Building2 size={14} aria-hidden />
          <span>{coachWhatTheClubReads(currentOrg?.name ?? 'Your club')}</span>
        </p>
      )}

      {/* ══ THE BILL'S ROOM (List · Room · Question, 2026-09-02) ═══════════════════════════════
          Tiles, then the fieldless one-tap installments (ruling R-D unchanged), then the live filing
          control at a control's width, then the club's own note read-only — and a named walk across
          the bills as the list shows them. Nothing to delete: a club bill is the club's record. */}
      {openSplit && billRoom && tabActive && (
          <RoomShell
            open
            onClose={() => setOpenBillId(null)}
            ariaLabel={`${billName(openSplit)} — ${openSplit.eventBill ? EBW.kind.toLowerCase() : 'club bill'}`}
            title={billName(openSplit)}
            // dot-join-ok: a window subtitle, two items (what it is and its reference)
            subtitle={openSplit.eventBill ? `${EBW.kind} · ${openSplit.eventBill.ref}` : undefined}
            status={<BillStatusBadge overdue={billRoom.figures.overdue} outstanding={billRoom.figures.outstanding} cancelled={cancelledState(openSplit.eventBill)} />}
            tiles={billRoom.tiles}
            busy={filingBusy || openSplit.installments.some(isMarking)}
            recordKey={openSplit.id}
            sentinel="club-bill"
            nav={{ ...billRoom.walk, noun: 'bills', onSelect: setOpenBillId }}
          >
            {/* ⚠ The panel's banner sits BEHIND this overlay (`/review`, 2026-09-02) — a refused tap
                has to be read in the room too.
                ⚖ A STALE TAP READS AS STAGE 2'S REFUSED-SAVE NOTE (specimen 7): a white card with the
                live-red edge, the server's sentence (what changed, and who can fix it), and the cards
                below already refreshed. The same recipe as `CoachSeasonRefusalNotice`, not a copy. */}
            {actionError && (
              <div className={refusal.notice} role="alert">
                <AlertTriangle size={16} aria-hidden className={refusal.icon} />
                <div className={refusal.body}><p className={refusal.text}>{actionError}</p></div>
              </div>
            )}
            {/* ⚠ TWO COLUMNS FOR A TEAM'S EVENT BILL, NOT A NARROWER WINDOW (owner, 2026-12-12): the room's Prev / Next walks
                bills of BOTH kinds, and a window that changed width mid-walk is worse than the empty half it cured. The bill's
                own words and buttons sit left, "Files under" right; a phone stacks them. Every other bill keeps the plain
                wrapper (`display: contents`), so its table and filing control lay out exactly as before. */}
            <div className={openSplit.eventBill ? ebStyles.split : ebStyles.plain}>
            {openSplit.eventBill ? (() => {
              /* ⚖ A TEAM'S BILL FOR EVENT TICKETS (parts 2b and 3; Dec 9 drawing tab 4, the S3P2 drawing tab 5, the S3P3 drawing
                 tab 3) READS IN THE ORDER A COACH ASKS (owner, 2026-12-13, drawing "Club bill window drawings", five asks as
                 recommended): WHAT TO DO NEXT (one sentence of status, how the club asks to be paid, a take-off request still open
                 with the club, and the presses: We've sent it for what is LEFT to send (ask 76), Take back the $X for each amount
                 the club hasn't confirmed), WHAT HAPPENED (dated rows, newest first: the bill as issued, each add, each credit note,
                 a club's no, what the team sent and the club confirmed), then WHAT'S ON THE BILL (a closed fold: the lines and the
                 tax inside) with Change our list (part 3: until sign-ups close) and the bill document under it. The version line
                 and the club's yes / no cards are gone: an answered question is a settled row, never a card on top of the window.
                 ⚠ No installments table — a team's bill has none. Lime is the one press of the next step; nothing else is lime. */
              const eb = openSplit.eventBill;
              const club = currentOrg?.name ?? 'The club';
              const R = EBC.room;
              const rest = openSplit.installments.find(i => i.id === openSplit.id && eb.uncoveredCents > 0) ?? null;
              const waiting = eb.pays.filter(p => p.sent && !p.received);
              const waitingCents = waiting.reduce((n, p) => n + p.amountCents, 0);
              const q = eb.request;
              const names = q ? joinWithAnd(q.names) : '';
              // The one sentence of status: what is owed and by when, what is waiting on the club, or that there is nothing to do.
              // A coach who cannot tell the club it was sent (read-only money) reads what is owed, not an instruction to pay.
              const late = eb.dueOn < today;
              const leadWords = canWriteMoney ? (late ? R.next.payLate : R.next.pay) : (late ? R.next.owedLate : R.next.owed);
              const lead = rest
                ? leadWords(fmt(eb.uncoveredCents / 100), club, fmtDate(eb.dueOn))
                : waiting.length ? R.next.waiting(fmt(waitingCents / 100), club) : R.next.nothing;
              // Part 4: the cancel's callout — owed back, waiting for the club to confirm, given back, or nothing owed.
              // A Move press after the list was sent, and the take-off window still open (until the event's day). What moved, from
              // where the team sent its list to where the event is now: the day, else the start (§673 call 4), else the venue.
              const moved = !eb.cancelledOn && !!eb.moved && today <= eb.eventDay;
              const ends = moved && eb.moved ? movedEnds(eb.moved.moves, fmtDayShort) : null;
              // Mig 648: the club takes them off only when a move promised it; after an unticked move it decides.
              const promised = !!eb.moved?.promised;
              const cancelled = (() => {
                if (!eb.cancelledOn) return null;
                const X = EBC.cancelled;
                const on = fmtDayShort(eb.cancelledOn);
                const note = eb.notes.find(n => n.cancel)?.number ?? null;
                const s = cancelStanding(eb);
                const amount = fmt(s.cents / 100);
                if (s.kind === 'owed') return { title: X.roomOwesTitle(club, amount), body: X.roomOwes(club, on, amount) };
                if (s.kind === 'waiting') return { title: X.roomTitle(club), body: X.roomWaiting(on, note, amount, club) };
                if (s.kind === 'given' && eb.backGivenOn) return { title: X.roomTitle(club), body: X.roomGiven(club, amount, fmtDayShort(eb.backGivenOn)) };
                return { title: X.roomTitle(club), body: X.roomUnpaid(on, note) };
              })();
              const history = teamBillHistory(eb, {
                club,
                money: cents => fmt(cents / 100),
                day: fmtDayShort,
                dayKey: s => (s.length > 10 ? orgDayKey(s) : s),
              });
              const tax = eb.taxCents > 0 && eb.taxName && eb.taxRateBp
                ? EBW.includes(fmt(eb.taxCents / 100), eb.taxName, ratePct(eb.taxRateBp)) : null;
              const lineWords = joinWithAnd(eb.lines.map(l => `${l.count} ${EBW.noun[l.kind][l.count === 1 ? 0 : 1]}`));
              return (
                /* keyed by the bill: Previous / Next starts every bill with the lines closed and the latest three rows */
                <div className={ebStyles.body} key={openSplit.id}>
                  <section className={ebStyles.sec}>
                    <h3 className={ebStyles.secTitle}>{R.next.heading}</h3>
                    {/* Part 4 (S3P4 drawing tab 5): a bill the club's cancel ended says what the team is owed, or that nothing is. */}
                    {cancelled ? (
                      <div className={ebStyles.callout}>
                        <p className={ebStyles.calloutTitle}>{cancelled.title}</p>
                        <p className={ebStyles.state}>{cancelled.body}</p>
                      </div>
                    ) : <p className={ebStyles.lead}>{lead}</p>}
                    {/* Part 4 (S3P4 drawing tab 3): the club moved the event after the list was sent; take-offs stay open until the new day. */}
                    {ends && (
                      <div className={ebStyles.callout}>
                        <p className={ebStyles.calloutTitle}>{EBC.moved.roomTitle(ends.to)}</p>
                        <p className={ebStyles.state}>{(promised ? EBC.moved.roomBody : EBC.moved.roomBodyPolicy)(club, ends.from, fmtDayShort(eb.eventDay))}</p>
                      </div>
                    )}
                    {eb.received && !rest && !waiting.length && !cancelled ? (
                      <p className={ebStyles.state}>{EBW.paidLine(fmtDate(eb.received.on), eb.received.how, club)}</p>
                    ) : null}
                    {waiting.map(p => (
                      <p key={p.id} className={ebStyles.state}>{EBW.sentLine(fmtDate(p.sent!.on), p.sent!.how, club)}</p>
                    ))}
                    {rest && !waiting.length && eb.howToPay ? <p className={ebStyles.state}>{EBW.howToPay(club, eb.howToPay)}</p> : null}
                    {q?.state === 'open' && (
                      <div className={ebStyles.callout}>
                        <p className={ebStyles.calloutTitle}>{R.asked.title(club, q.adults + q.children)}</p>
                        <dl className={ebStyles.calloutFacts}>
                          {/* Part 4: after a move that promised it there is no yes or no to wait for (ES074): the last row says what the club does. */}
                          {(moved && promised ? EBC.moved.roomAsked(q.askedBy, fmtDayLong(q.askedAt), names, club, fmt(q.loweredCents / 100))
                            : R.asked.body(q.askedBy, fmtDayLong(q.askedAt), names, fmt(q.loweredCents / 100))).map(([label, value]) => (
                            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                          ))}
                        </dl>
                        {eb.eventId && canTakeBackRequest && (
                          <button type="button" className={styles.btnSecondary} disabled={requestBusy}
                            onClick={() => void takeBackRequest(eb.eventId!)}>{requestBusy ? '…' : R.asked.takeBack}</button>
                        )}
                      </div>
                    )}
                    {canWriteMoney && (waiting.length > 0 || rest) ? (
                      <div className={ebStyles.actions}>
                        {waiting.map(p => (
                          <button key={p.id} type="button" className={styles.btnSecondary} disabled={!!takingBack[p.id]}
                            onClick={() => undoPaid(openSplit, { ...openSplit.installments[0], id: p.id })}>
                            {takingBack[p.id] ? '…' : waiting.length > 1 || rest ? R.takeBackAmount(fmt(p.amountCents / 100)) : 'Take it back'}
                          </button>
                        ))}
                        {rest && (
                          <button type="button" className={styles.btnPrimary} disabled={isMarking(rest)}
                            onClick={() => { setActionError(''); setSending({ split: openSplit, inst: rest }); }}>
                            {isMarking(rest) ? '…' : 'We’ve sent it'}
                          </button>
                        )}
                      </div>
                    ) : null}
                  </section>
                  <section className={ebStyles.sec}>
                    <h3 className={ebStyles.secTitle}>{R.history.heading}</h3>
                    <EventBillHistory rows={history} />
                  </section>
                  <div className={ebStyles.sec}>
                    <CoachCollapseSection sectionId={`bill-lines-${openSplit.id}`} title={R.lines.heading}
                      meta={R.lines.summary(lineWords, fmt(eb.totalCents / 100))} defaultOpen={false}>
                      <table className={styles.table}>
                        <tbody>
                          {eb.lines.map(l => (
                            <tr key={l.kind} className={styles.tr}>
                              <td className={styles.td}>{l.count} {EBW.noun[l.kind][l.count === 1 ? 0 : 1]}</td>
                              <td className={`${styles.td} ${styles.tdNum}`}>× {fmt(l.eachCents / 100)}</td>
                              <td className={`${styles.td} ${styles.tdNum}`}>{fmt(l.amountCents / 100)}</td>
                            </tr>
                          ))}
                          <tr className={`${styles.tr} ${ebStyles.lineTotal}`}>
                            <td className={styles.td}>{R.lines.total}</td>
                            <td className={styles.td} />
                            <td className={`${styles.td} ${styles.tdNum}`}>{fmt(eb.totalCents / 100)}</td>
                          </tr>
                        </tbody>
                      </table>
                      {tax && <p className={ebStyles.state}>{tax}</p>}
                    </CoachCollapseSection>
                    <div className={ebStyles.actions}>
                      {eb.eventId && canChangeList && !eb.cancelledOn && (
                        <button type="button" className={styles.btnSecondary} onClick={() => setListFor(eb.eventId!)}>{R.changeList}</button>
                      )}
                      <a className={`${styles.linkBtn} ${ebStyles.doc}`} target="_blank" rel="noopener noreferrer"
                        href={`/api/coaches/${orgSlug}/teams/${teamId}/event-bills/${openSplit.id}?doc=1`}>
                        {eb.paidOff ? EBW.seeReceipt : EBW.seeBill}
                      </a>
                    </div>
                  </div>
                </div>
              );
            })() : (
            <div className={`${styles.tableWrap} ${styles.tableAsCards}`}>
              <table className={styles.table} aria-label="Installments">
                <thead>
                  <tr>
                    <th className={styles.th}>#</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Amount</th>
                    <th className={styles.th}>Due date</th>
                    <th className={styles.th}>Status</th>
                    {billRoom.hasNotes && <th className={styles.th}>Note</th>}
                    <th className={styles.th} aria-label="Row actions" />
                  </tr>
                </thead>
                <tbody>
                  {openSplit.installments.map(inst => {
                    const state = clubInstallmentState(inst, today);
                    const overdue = state === 'overdue';
                    const sentOn = inst.paidAt ? null : clubInstallmentLeftTeamOn(inst);
                    const paidOn = clubInstallmentReceivedOn(inst);
                    const note = installmentNote(inst, openSplit.credits);
                    // Stage 11d (specimen 5): a payment a credit lowered reads its new amount, the old one under it.
                    const due = clubInstallmentDue(inst);
                    const creditedWhole = state === 'credited';
                    return (
                      <tr key={inst.id} className={styles.tr}>
                        <td className={styles.td} data-label="Installment" style={{ color: 'var(--home-dim, rgba(255,255,255,0.4))' }}>{inst.installmentNumber}</td>
                        <td className={`${styles.td} ${styles.tdNum}`} data-label="Amount">
                          {inst.credited > 0 ? (
                            <span className={styles.clubLessCredit}>
                              <b>{fmt(due)}</b>
                              <small>{HB.lessCredit(Math.round(inst.amount * 100), Math.round(inst.credited * 100))}</small>
                            </span>
                          ) : fmt(inst.amount)}
                        </td>
                        {/* ⚖ A STATUS ONCE (owner, S3W3 2026-10-05): the date is plain ink on every row. It
                            was red with a warning mark when overdue, which said "overdue" twice more beside
                            the chip. The Dues ledger keeps its red date because it has no chip. */}
                        <td className={`${styles.td} ${styles.tdDate}`} data-label="Due date" style={{ color: 'var(--home-ink-soft, rgba(255,255,255,0.65))' }}>
                          {fmtDate(inst.dueDate)}
                        </td>
                        <td className={styles.td} data-label="Status">
                          {inst.paidAt ? (
                            /* ⚖ "Paid" means ONE thing since Club Tier Stage 3a: the club has it — with how it
                               came in the Note beside it (specimen 7). The coach keeps the word Paid;
                               "Received" would read here as money the TEAM received. */
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', color: 'var(--success-light)', whiteSpace: 'nowrap' }}>
                              <CheckCircle2 size={13} /> Paid {fmtDate(paidOn ?? inst.paidAt)}
                            </span>
                          ) : sentOn ? (
                            /* Club Tier Stage 3a (specimen 7's words): the team sent it; the club has not
                               confirmed. Paid stays "the club has it". */
                            <span className={`${styles.badge} ${styles.badgePending}`}>{coachSentLine(sentOn)}</span>
                          ) : creditedWhole ? (
                            /* Stage 11d: a credit covers the whole payment — nothing left to pay, never overdue. */
                            <span className={`${styles.badge} ${styles.badgeApproved}`}>{HB.credited}</span>
                          ) : (
                            /* ⚠ `badgeOverdue`, NOT `badgeCompleted` — this row said "Overdue" in the
                               AMBER of a completed season while every other overdue mark in the
                               portal says it in red. */
                            <span className={`${styles.badge} ${overdue ? styles.badgeOverdue : styles.badgeDraft}`}>
                              {overdue ? 'Overdue' : 'Unpaid'}
                            </span>
                          )}
                        </td>
                        {/* `cardStackCell`: on a phone a sentence reads under its label, not squeezed beside it. */}
                        {billRoom.hasNotes && (
                          <td className={`${styles.td} ${styles.cardStackCell}`} data-label="Note">
                            {note && <span className={styles.mutedInline}>{note}</span>}
                          </td>
                        )}
                        <td className={`${styles.td} ${styles.tdShrink} ${styles.cardActionCell}`}>
                          {/* ⚖ A PAYMENT CAN BE TAKEN BACK (owner, §134 walk). This was the only
                              money a coach records with no way home — a dues payment, a payout and
                              a credit all have a remove — and it is also the fastest write in the
                              portal, so the wrong row was one tap away and permanent.
                              ⚠ IT IS THE ROW'S WHITE SECONDARY BUTTON, NOT A DANGER ONE — the same
                              shape as "We've sent it" in this column (owner, S3W3 2026-10-05: a
                              grey support-size link with an icon read as two stray glyphs, "↶ …",
                              while it was busy). Undoing is a correction, not a destruction: it voids the transfer on BOTH ledgers
                              and leaves it visible in the audit trail, and recording it paid again
                              is one tap. Dressing it in red would tell a coach they were about to
                              do something they cannot take back, which is the opposite of true.
                              ⚖ SINCE CLUB TIER STAGE 3a (S3A-01) it takes back only the team's OWN
                              "sent" the club has not confirmed: a payment the club recorded is the
                              club's to undo, so a received row offers nothing here. */}
                          {sentOn && canWriteMoney && (
                            <button
                              type="button"
                              className={`${styles.btnSecondary} ${styles.compactAction}`}
                              disabled={!!takingBack[inst.id]}
                              onClick={() => undoPaid(openSplit, inst)}
                              aria-label={`Take back the ${fmt(due)} payment on installment ${inst.installmentNumber}`}
                            >
                              {takingBack[inst.id] ? '…' : 'Take it back'}
                            </button>
                          )}
                          {!inst.paidAt && !sentOn && !creditedWhole && canWriteMoney && (
                            <button
                              type="button"
                              className={`${styles.btnSecondary} ${styles.compactAction}`}
                              disabled={isMarking(inst)}
                              onClick={() => { setActionError(''); setSending({ split: openSplit, inst }); }}
                            >
                              {/* ⚖ "We've sent it" (Club Tier Stage 3a, specimen 7): the team says it SENT
                                  the money; the club confirms it received. It opens a window that asks
                                  the day, how and the reference (`SentWindow`). */}
                              {isMarking(inst) ? '…' : 'We’ve sent it'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}
            {/* ⚠ A BILL IS ALWAYS THE MONEY-OUT SIDE — there is no direction question on one. A
                club cannot grant a team money by billing it. */}
            {canWriteMoney ? (
              /* ⚠ KEYED BY THE BILL (`/review`, 2026-09-02): the room's Prev/Next swaps the record
                 while this stays mounted, and an unkeyed control carried its last pick — its
                 `pending` — onto the next bill and showed it as that bill's filing. */
              <ClubFilingControl
                key={`filing-${openSplit.id}`}
                stored={toSelection(openSplit)}
                selectId={`club-bill-item-${openSplit.id}`}
                onBusyChange={setFilingBusy}
                categories={categories}
                direction={() => CLUB_MONEY_ITEM_DIRECTION}
                orgSlug={orgSlug}
                teamId={teamId}
                save={sel => writeFiling({
                  url: `/api/coaches/${orgSlug}/teams/${teamId}/allocations`,
                  // A team's bill for event tickets files through this same door, by its own id (part 2b, ask 70).
                  body: openSplit.eventBill
                    ? { eventBillId: openSplit.id, budgetItemId: sel?.itemId ?? null }
                    : { splitId: openSplit.id, budgetItemId: sel?.itemId ?? null },
                  failure: 'Failed to file this bill.',
                })}
                onFailure={setActionError}
                consequence={val => val?.itemId
                  // dot-join-ok: one budget word written as its path (heading · word), as Budget vs. Actual names it
                  ? <>{openSplit.eventBill ? EBW.filedWord : 'Every installment of this bill reports under'} <strong>{val.categoryName} · {val.itemName}</strong> on Budget vs. Actual. Filing it moves no money.</>
                  /* ⚠ THIS SENTENCE USED TO BE FALSE, and it was found by the planning session that
                     led here: it read "it won't appear on Budget vs. Actual at all", while the report
                     deliberately counts unfiled club money under "Not itemized" and its own route
                     says so in a comment. */
                  : <>Until this bill is filed, it reports under <strong>Not itemized</strong> on Budget vs. Actual — it still counts, it just has no name.</>}
              />
            ) : !openSplit.budgetItemId && (
              <p className={styles.clubFilingHint}>
                Until it&apos;s filed, this bill reports under <strong>Not itemized</strong>.
              </p>
            )}
            </div>
            {openSplit.notes && <p className={styles.clubRecordNote}>{openSplit.notes}</p>}
          </RoomShell>
      )}
      {listFor && tabActive && (
        <TeamListWindow orgSlug={orgSlug} teamId={teamId} eventId={listFor}
          onClose={() => setListFor(null)} onChanged={() => void refreshAfterWrite(true)} />
      )}
      {sending && tabActive && (
        <SentWindow
          key={sending.inst.id}
          installmentNumber={sending.inst.installmentNumber}
          // A team's bill for event tickets is one payment, and its How offers no card (mig 633's CHECK).
          {...(sending.split.eventBill ? { title: EBW.sendTitle, methods: TEAM_BILL_SENT_METHODS, maxReference: 60, referenceHint: EBW.referenceHint } : {})}
          amount={clubInstallmentDue(sending.inst)}
          clubName={currentOrg?.name ?? null}
          busy={isMarking(sending.inst)}
          onCancel={() => setSending(null)}
          onSend={async form => { if (await markSent(sending.split, sending.inst, form)) setSending(null); }}
        />
      )}

      {/* ── The request window: ONE window, two modes (List · Room · Question D3, 2026-09-02) ──
          Opened blank by "Make a request", by "Edit" on a pending request the coach can write, or by
          "Details" on any other. It is a form — several fields and a submit — so it is a Question,
          never a room. In read-only mode the fields are facts and the decline reason comes first;
          what stays live for a writer is the part that was always the team's own: the money-in
          answer and what it files under, through the same live control the bill's room uses. The
          2026-09-01 fold had made this window unreachable for a decided request and given a pending
          one two editors of the same field; both are closed here. `readOnly` is a BELT as well as a
          mode — money access is refreshed state, so it can fall away between the render that drew
          the door and the tap that opens it. */}
      {showForm && (
        <QuestionShell
          open={tabActive}
          onClose={closeForm}
          dirty={formDirty}
          busy={busy || filingBusy}
          /* Walking away (a link, a reload) — armed while the form is dirty even with its tab hidden (the shell keeps
             the guard while closed); links are intercepted only while the tab is on screen. */
          leaveGuard={{
            message: editing
              ? "You've changed this club request but haven't saved it. Leave without saving?"
              : "You haven't submitted this club request. Leave without saving it?",
            tabActive,
          }}
          ariaLabel={editing ? (readOnly ? 'Club request details' : 'Edit club request') : 'New club request'}
          title={editing ? 'Club request' : 'New club request'}
          subtitle={editing
            ? `Raised ${fmtDate(editing.createdAt)}${
                editing.reviewedAt
                  ? ` · ${editing.status === 'denied' ? 'declined' : editing.status} ${fmtDate(editing.reviewedAt)}`
                  : ' · not yet answered'}`
            : seasonName}
          /* ⚠⚠ THE CONFIRMATION IS THE FOOT'S OTHER STATE — it stood in the scrolling body
              above the buttons and the owner could not find it (§134 walk): on a long request the
              block appeared BELOW THE FOLD, so pressing Withdraw looked like it did nothing while
              the only control still on screen (Cancel) had gone dead to stop a coach saving the
              edit they were abandoning. A dead button and an invisible explanation is how someone
              gets stranded in a modal.
              Now the question REPLACES the buttons it suspends, in the one band that is always
              visible: whole at the foot's left, across its row, with the window's buttons gone while it
              shows (One Window 2d; RoomShell's doors slot makes the same promise). Nothing is disabled
              because nothing competing is rendered, and there are three ways out: Keep it, the head's
              ×, and Escape.
              ⚠ IT NAMES THE REQUEST AND SAYS WHAT SURVIVES, never a bare "Are you sure?".
              Withdrawing removes the request outright — the club never sees it and there is
              nothing to restore — so that has to be said before a coach can agree to it. */
          footerStart={confirmWithdraw && editing ? (
            <div className={styles.dangerConfirm} role="alertdialog" aria-label="Confirm withdraw">
              <p className={styles.dangerConfirmTitle}>{editing.handBack ? HB.withdrawQuestion : <>Withdraw “{editing.description}”?</>}</p>
              <p className={styles.dangerConfirmBody}>
                {editing.handBack ? HB.withdrawWhat(editing.handBack.count, !!editing.handBack.late) : <>This takes the request off the club&apos;s list for good — there&apos;s no record
                kept and no way to bring it back. You can always make a new one.</>}
              </p>
              <div className={styles.dangerConfirmActions}>
                <button type="button" className={styles.btnGhost} disabled={withdrawing} onClick={() => setConfirmWithdraw(false)}>Keep it</button>
                <button type="button" className={styles.btnDanger} disabled={withdrawing} onClick={handleWithdraw}>
                  {withdrawing ? 'Withdrawing…' : 'Withdraw request'}
                </button>
              </div>
            </div>
          /* Withdraw sits in the FORM's foot, never on the row — the rule Budget Plan set and
             the money screens follow, and the reason a row needs only one control. */
          ) : editing && canWriteMoney && (!readOnly || canWithdrawAsk) ? (
            <button type="button" className={styles.deleteRecordBtn} onClick={() => setConfirmWithdraw(true)} disabled={busy}>
              <Trash2 size={13} aria-hidden /> {editing.handBack ? HB.withdrawDoor : 'Withdraw request'}
            </button>
          ) : undefined}
          /* ⚠ THE LONE ACTION IS NEVER THE BORDERLESS ONE. On a locked record "Close" is not the
             quiet alternative to Save — it is the only thing in the foot, and a ghost control
             with no edge reads as unfinished text floating in the band. It takes a shape when it
             stands alone and steps back to the ghost beside Save.
             ⚰ `disabled={… || confirmWithdraw}` STOOD ON THIS BUTTON AND ON SAVE, and is gone
             (§134 walk): the confirmation REPLACES this whole row, so there is nothing to disable. */
          footer={confirmWithdraw && editing ? undefined : (
            <>
              <QuestionCancel className={readOnly ? styles.btnSecondary : styles.btnGhost}>{readOnly ? 'Close' : 'Cancel'}</QuestionCancel>
              {canEditRecord && canWriteMoney && (
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={handleSubmit}
                  /* ⚠⚠ EVERY REQUIRED FIELD GATES THIS BUTTON THE SAME WAY (owner-found
                     2026-09-01). The ask was checked inside the submit handler instead, so a missing
                     amount left the button visibly disabled while a missing ANSWER left it looking
                     live and doing nothing — two behaviours for one situation, and the dead one
                     teaches a coach the product is broken. The house rule is the foreseeable-refusal
                     ruling (§118): a control that cannot work says so before it is pressed. The
                     server still enforces the answer; this is what a coach is offered. */
                  disabled={busy || !formAmount || !formDesc.trim()
                    || (formType === 'charge_to_org' && !formMeaning)}
                >
                  {saving ? 'Saving…' : (editing ? 'Save changes' : 'Submit request')}
                </button>
              )}
            </>
          )}
        >

            <div className={styles.formGrid}>
              {/* The club's answer comes FIRST on a declined request — it is the only thing the coach
                  opened this window to read, and burying it under fields they already know would make
                  them hunt for it. */}
              {/* Stage 11d: a hand-back's request lists the practices it asks about (its figure is theirs). */}
              {editing?.handBack && (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <span className={styles.label}>{HB.factSundays(editing.handBack.weekday)}</span>
                  <div>{editing.handBack.first ? `${fmtDate(editing.handBack.first)}${editing.handBack.last && editing.handBack.last !== editing.handBack.first ? ` – ${fmtDate(editing.handBack.last)}` : ''} · ` : ''}{editing.handBack.scheduleName}</div>
                </div>
              )}
              {readOnly && editing?.status === 'denied' && editing.denialReason && (
                <div className={`${styles.formGridFull} ${styles.clubDeclineReason}`}>
                  <p className={styles.clubDeclineTitle}>Why this was declined</p>
                  <p className={styles.clubDeclineBody}>{editing.denialReason}</p>
                </div>
              )}

              {/* Direction — a picker while it can still change, the badge it will read as once it can't. */}
              {readOnly ? (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <span className={styles.label}>Direction</span>
                  <div><DirectionBadge type={formType} /></div>
                </div>
              ) : (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  {/* ⚠⚠ A DROPDOWN, NOT TWO CARDS (owner ruling 2026-09-04). This was a pair of
                      radio-cards on a form that ALREADY used SublinedChoice a few rows down, so one
                      screen was showing both patterns at once — and the direction stays correctable
                      (a request can be turned round), so it never met the exemption the 2026-08-22
                      ruling reserves for a choice that cannot be changed afterwards.
                      ⚠ THE TWO DIRECTION ARROWS WENT WITH THE CARDS, and that was the owner's call
                      made on the mockup rather than discovered afterwards: SublinedChoice has no
                      icon slot, and growing it one to serve a single caller is exactly what its own
                      design note warns against. The words carry the direction twice — "From the
                      club" / "To the club", then the sub-line — which is what makes the loss
                      affordable. Do not re-add an icon prop here without re-opening that call. */}
                  {/* ⚠ The visible label is the caller's — `label` below is the accessible name
                      only and renders nothing. */}
                  <label className={styles.label} htmlFor="club-money-direction">Which way is the money going? *</label>
                  <SublinedChoice
                    id="club-money-direction"
                    label="Which way is the money going? *"
                    options={[
                      { value: 'charge_to_org' as const, name: 'From the club', sub: 'They cover or pay back a cost' },
                      { value: 'payment_to_org' as const, name: 'To the club', sub: 'We send them money' },
                    ]}
                    value={formType === 'charge_to_org' || formType === 'payment_to_org' ? formType : null}
                    /* ⚠ TURNING THE REQUEST ROUND DROPS THE ANSWER. Money the team SENDS the club
                       is a cost, which has no second reading — the server refuses a meaning on
                       this direction and the column's own CHECK agrees, so a stale answer left
                       in state would be a 400 the coach cannot see the cause of. The clear is
                       ASYMMETRIC on purpose; do not "tidy" it into one shared handler. */
                    onChange={side => {
                      setFormType(side);
                      if (side === 'payment_to_org') setFormMeaning(null);
                      // Card is only for paying the club (13d-9): turned round, an answer this side doesn't offer clears.
                      // An old request's own words stay until the coach picks another.
                      if (formMethod && !requestMethodAsFiled(formMethod)
                        && !(clubRequestMethods(side) as readonly string[]).includes(formMethod)) setFormMethod('');
                      clearFormItem();
                    }}
                  />
                </div>
              )}

              {/* ⚠⚠ THE ASK — the one decision about club money that belongs to the coach (mig 271,
                  owner ruling 2026-08-15, ratified D1 2026-08-30). A grant and a repayment arrive as
                  the SAME transaction: same direction, same amount, same club, same approval. The
                  product read every one of them as a repayment, so a genuine grant vanished into a
                  cost line it was never about and the club's contribution appeared nowhere.
                  ⚠ ONLY ON THE INCOMING BRANCH. Money the team SENDS the club is a cost; there is
                  no second reading of it, and asking would be a question with one answer.
                  ⚠ IT SITS ABOVE THE PICKER because the answer decides which SIDE of the item
                  library the picker offers — asking it after would show a list built on a guess. */}
              {/* ⚠ For a WRITER reading a decided request the ask is not a fact here — it is the
                  live half of the filing control below, where answering it can still re-file the
                  money. A read-only coach sees the value. */}
              {formType === 'charge_to_org' && (!filingIsLive || meaningFixed) && (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <label className={styles.label} htmlFor="club-meaning">
                    {CLUB_MONEY_IN_ASK.label} {!readOnly && '*'}
                  </label>
                  {readOnly ? (
                    <p className={styles.recordValue}>
                      {formMeaning
                        ? CLUB_MONEY_IN_ASK.options.find(o => o.value === formMeaning)?.name
                        /* ⚠ A LEGACY ROW SAYS WHAT IT REPORTS AS, not "—". These were approved
                           before the question existed and they report as repayments; a dash would
                           read as "nobody knows", which is worse than the truth and unactionable.
                           The row's own "Change" is where a coach fixes one. */
                        : 'Paying us back for a cost'}
                    </p>
                  ) : (
                    <SublinedChoice
                      id="club-meaning"
                      label={CLUB_MONEY_IN_ASK.label}
                      options={CLUB_MONEY_IN_ASK.options}
                      value={formMeaning}
                      onChange={answerMeaning}
                      disabled={saving}
                    />
                  )}
                  {/* ⚰ A THREE-LINE EXPLANATION STOOD HERE and is deleted (owner, 2026-09-01). It
                      said the answer "decides which row of Budget vs. Actual tells the truth" and
                      that "neither answer changes anyone's dues" — but the two options in the
                      dropdown already carry their own consequence on their own sub-lines ("adds to
                      what the season has" / "nets into the cost it repaid"), and the form's
                      consequence line above the buttons says what saving will do. Three tellings of
                      one thing.
                      ⚠ The dues reassurance went with it deliberately. Nothing on this form suggests
                      a request could touch a family's bill; saying so unprompted invites the doubt
                      it was meant to settle. The rule is still absolute in the code and is stated
                      where it belongs — the migration, the plan and the help guide. */}
                </div>
              )}

              {/* ⚠⚠ THE ORDER IS THE FEATURE, AND IT IS THE RECORD FORM'S (owner ruling 2026-08-15,
                  applied here 2026-09-01). This form asked Amount → Description → What is it for?,
                  which broke that ruling twice over: the budget word comes BEFORE the description
                  *because choosing it NAMES the record* — the description arrives pre-filled with
                  that word, ready to type over. Asked last, the pre-fill would land on a field the
                  coach had just finished filling in, so this form never pre-filled at all and the
                  convenience the ruling exists to create was simply absent.
                  ⚠ The two branch questions stay ABOVE it: they read as one decision, and the
                  second decides which SIDE of the item library this picker offers. */}
              {/* ⚠⚠ THE FIELD THIS WHOLE PHASE TURNS ON (mig 250, owner's question at the P4 mockup
                  review). Without it an approved request reached NO part of Budget vs. Actual — the
                  report reads neither this table nor the allocations — so on a club-run team the
                  season's largest money was missing from the screen that compares spending to plan.

                  ⚠⚠ THE SIDE IS THE ANSWER ABOVE, NOT THE DIRECTION (mig 271). Until 2026-08-30
                  this was the money-OUT list on both directions, on the reasoning that a "From the
                  club" request brings money in but what it is FOR is a cost — true of a
                  REIMBURSEMENT, and the refund rule that the direction flips the money and never the
                  list still holds for one. It was never true of a GRANT, which is new money and
                  files against the income words. `clubRequestItemDirection` owns the choice, so
                  the same rule reaches this picker and the filing dialog below without either
                  spelling it out.
                  ⚠ One search box either way, and its create door stays the picker's own inline
                  add — one door by construction, never one per kind. */}
              {/* ⚖ THE ASK LOCKS, THE FILING NEVER DOES (D3): once the club has answered, a writer's
                  window keeps exactly one live thing — the team's own reading of the money and the
                  word it files under, written on the answer through the same control the bill's
                  room uses. The row behind the window updates as it saves. */}
              {filingIsLive && liveEditing ? (
                <div className={styles.formGridFull}>
                  <ClubFilingControl
                    key={liveEditing.id}
                    onBusyChange={setFilingBusy}
                    stored={toSelection(liveEditing)}
                    ask={liveEditing.requestType === 'charge_to_org' && !meaningFixed
                      ? { value: liveEditing.moneyInMeaning, id: 'club-meaning' }
                      : undefined}
                    selectId="club-item"
                    categories={categories}
                    direction={meaning => clubRequestItemDirection({ requestType: liveEditing.requestType, moneyInMeaning: meaningFixed ? liveEditing.moneyInMeaning : meaning })}
                    orgSlug={orgSlug}
                    teamId={teamId}
                    save={(sel, meaning) => writeFiling({
                      url: `/api/coaches/${orgSlug}/teams/${teamId}/payment-requests/${liveEditing.id}/filing`,
                      // With no ask the control holds no answer: the row's own goes back unchanged.
                      body: { budgetItemId: sel?.itemId ?? null, moneyInMeaning: meaningFixed ? liveEditing.moneyInMeaning : meaning },
                      failure: 'Failed to file this request.',
                    })}
                    onFailure={setFormError}
                    consequence={val => val?.itemId
                      ? <>This reports under <strong>{val.categoryName} · {val.itemName}</strong> on Budget vs. Actual. Re-filing moves no money.</>
                      : <>Until this is filed, it reports under <strong>Not itemized</strong> on Budget vs. Actual — it still counts, it just has no name.</>}
                  />
                </div>
              ) : (
              <div className={`${styles.field} ${styles.formGridFull}`}>
                <label className={styles.label} htmlFor="club-item">What is it for?</label>
                {readOnly ? (
                  <p className={styles.recordValue}>
                    <Filing category={editing?.budgetCategoryName ?? null} item={editing?.budgetItemName ?? null} />
                  </p>
                ) : (
                  <BudgetItemPicker
                    categories={categories}
                    value={formItem}
                    onChange={chooseFormItem}
                    direction={clubRequestItemDirection({ requestType: formType, moneyInMeaning: formMeaning })}
                    createItemEndpoint={`/api/coaches/${orgSlug}/budget-items`}
                    createItemMode="coach"
                    teamId={teamId}
                    allowCreateCategory
                    /* Where a word invented here will report, when the coach has pointed this picker at the
                       money-in side. The money module owns the sentence. */
                    newItemNote={newMoneyInWordNote}
                    selectId="club-item"
                    disabled={saving}
                  />
                )}
              </div>
              )}

              <div className={`${styles.field} ${styles.formGridFull}`}>
                <label className={styles.label} htmlFor="club-desc">Description {!readOnly && '*'}</label>
                {readOnly ? (
                  <p className={styles.recordValue}>{formDesc}</p>
                ) : (
                  <input
                    id="club-desc"
                    className={styles.input}
                    type="text"
                    value={formDesc}
                    onChange={e => setFormDesc(e.target.value)}
                    placeholder="e.g. Diamond permit reimbursement — July 14"
                    maxLength={500}
                  />
                )}
              </div>

              <div className={styles.field}>
                {/* "Amount", not "Amount ($)" (owner 2026-09-04) — the currency marker was one of only
                    two left in the portal and the field itself already says it. The other was the
                    budget line form, changed in the same pass. */}
                <label className={styles.label} htmlFor="club-amount">Amount {!readOnly && '*'}</label>
                {readOnly ? (
                  <p className={styles.recordValue} style={{ fontVariantNumeric: 'tabular-nums' }}>{fmt(parseFloat(formAmount) || 0)}</p>
                ) : (
                  <input
                    id="club-amount"
                    className={styles.input}
                    type="number" inputMode="decimal"
                    min="0.01"
                    step="0.01"
                    value={formAmount}
                    onChange={e => setFormAmount(e.target.value)}
                    placeholder="0.00"
                    autoFocus
                  />
                )}
              </div>

              {/* ⚖ THE COACH IS ASKED WHAT THE TREASURER NEEDS (Stage 13d-9, owner 2026-11-13): by direction, saved as the
                  code Approve pre-fills from, read back in the words the coach chose — never the code. A request filed under
                  the old question keeps its words, "(as filed)", until the coach picks another. */}
              <div className={styles.field}>
                {readOnly ? (
                  <>
                    <span className={styles.label}>{requestMethodLabel({ requestType: formType, paymentMethod: formMethod || null }, 'coach')}</span>
                    <p className={styles.recordValue}>{methodWord(formMethod) ?? '—'}</p>
                  </>
                ) : (
                  <>
                    <label className={styles.label} htmlFor="club-method">{RMW.ask[formType]}</label>
                    <select id="club-method" className={styles.select} value={formMethod} onChange={e => setFormMethod(e.target.value)}>
                      <option value="">— optional —</option>
                      {formMethod && !(clubRequestMethods(formType) as readonly string[]).includes(formMethod) && (
                        <option value={formMethod}>{RMW.asFiledOption(methodWord(formMethod) ?? formMethod)}</option>
                      )}
                      {clubRequestMethods(formType).map(m => <option key={m} value={m}>{methodWord(m)}</option>)}
                    </select>
                    <span className={styles.formHint}>{RMW.hint(formType)}</span>
                  </>
                )}
              </div>

              {/* ⚖ PAID — how and when the club moved it (Stage 13d-10). The club recorded the day, method and reference at
                  Approve and this screen already loads them; a plain row like the window's other facts. */}
              {readOnly && editing && (() => {
                const paid = requestPaidFacts(editing);
                return paid && (
                  <div className={`${styles.field} ${styles.formGridFull}`}>
                    <span className={styles.label}>{paid.label}</span>
                    <p className={styles.recordValue}>{paid.value}</p>
                    {paid.sub && <span className={styles.formHint}>{paid.sub}</span>}
                  </div>
                );
              })()}

              {/* An empty Notes box is worth offering while a request can still be written; on a
                  reviewed one it would be a labelled dash saying nothing. */}
              {(!readOnly || formNotes) && (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <label className={styles.label} htmlFor="club-notes">Notes</label>
                  {readOnly ? (
                    <p className={styles.recordValue}>{formNotes}</p>
                  ) : (
                    <textarea
                      id="club-notes"
                      className={styles.textarea}
                      value={formNotes}
                      onChange={e => setFormNotes(e.target.value)}
                      placeholder="Optional — any context for the club office"
                      rows={2}
                    />
                  )}
                </div>
              )}

              {/* ⚠ THE CONSEQUENCE LINE COVERS EVERY STATE, including before an amount is typed — a
                  line that appears only once the form is valid is one a coach never learns to read. */}
              {!readOnly && (
                <p className={`${styles.formGridFull} ${styles.formHint} ${styles.formHintConsequence}`}>{consequenceLine()}</p>
              )}

            </div>
            {/* Why the button was refused, beside it in the foot, at any scroll (One Window 2b). */}
            <QuestionReason className={styles.errorText}>{formError}</QuestionReason>
        </QuestionShell>
      )}

    </div>
  );
}
