'use client';
import { useState, useEffect, useLayoutEffect, useCallback, useMemo, useRef, use, Fragment, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Receipt, Plus, AlertTriangle, Upload, ChevronDown, ChevronRight, Trash2, MoreHorizontal } from 'lucide-react';
import { useCoaches, useCoachSeasonPage } from '@/lib/coaches-context';
import { useFieldMenu } from '@/lib/overlay-hooks';
import { creditKindSentence } from '@/lib/dues-credits';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { clubInstallmentDue } from '@/lib/club-money-figures';
import BudgetItemPicker from '@/components/accounting/BudgetItemPicker';
import PayeeCombobox from '@/components/accounting/PayeeCombobox';
import PaymentMethodCombobox from '@/components/accounting/PaymentMethodCombobox';
import type { PayeeSelection } from '@/components/accounting/PayeeCombobox';
import type { PayableItem } from '@/components/accounting/UpcomingPayablesPanel';
import TagSearchCombobox, { MONEY_TAG_MANAGE } from '@/components/coaches/TagSearchCombobox';
import SponsorCreditPlanEditor, { type SponsorCreditPlanRow } from '@/components/coaches/SponsorCreditPlanEditor';
import { fetchFamilyPaymentSchedules, type FamilyPaymentSchedules } from '@/lib/coach-family-schedules';
import { useRoomAddress } from '@/components/coaches/useRoomAddress';
import { roomNeighbours } from '@/lib/room-neighbours';
import type { RoomTile } from '@/components/coaches/RoomShell';

import QuestionShell, { QuestionCancel, QuestionReason } from '@/components/coaches/QuestionShell';
import CoachFormDisclosure from '@/components/coaches/CoachFormDisclosure';
import BudgetImportSheet from '@/components/coaches/BudgetImportSheet';
import { toKnownCategories } from '@/lib/coach-budget-import';
import { touched, snapshotEqual } from '@/components/coaches/useDiscardGuard';
import CoachEmptyState from '@/components/coaches/CoachEmptyState';
import { ledgerReversalPreview } from '@/lib/expense-ledger';
import {
  installmentStatus, installmentStatuses, installmentLabel, PAYABLE_STATUS_LABEL, PAYABLE_STATUS_ORDER,
  PAYABLE_STATUS_DEFAULT, effectivePayerId, billDueNext,
  type BillDueNext, type CommitmentStanding, type AppliedPayment, type PayableRowStatus,
} from '@/lib/payable-standing';
import { nextPayment } from '@/lib/bill-next-payment';
import { whyPlanStrandsPaidMoney } from '@/lib/payable-scope-edit';
import { parseInstallmentPlan } from '@/lib/expense-ledger';
import InstallmentPlanEditor, { BLANK_PLAN_ROW, type PlanRow } from '../InstallmentPlanEditor';
import InstallmentScopeSheet from '../InstallmentScopeSheet';
import DateField from '../DateField';
import DateInput from '@/components/shared/DateInput';
import CommitmentView from '../CommitmentView';
import MoneyExportButton from '@/components/coaches/MoneyExportButton';
import CoachBankView from '@/components/coaches/bank/CoachBankView';
import { moneySectionHref } from '@/lib/coach-money-links';
import {
  EXPENSE_COLUMNS, expenseRows,
  // Aliased: this panel already has a local `scheduleRows` holding the filtered schedule ROWS,
  // and the import is the function that turns them into export rows.
  SCHEDULE_COLUMNS, scheduleRows as scheduleExportRows,
  REGISTER_COLUMNS, registerExportRows,
} from '@/lib/coach-money-exports';
import {
  REGISTER_FILTERS, REGISTER_KIND_LABEL, balanceIsMeaningful, applyDateRange,
  type RegisterBookRow, type RegisterKind,
} from '@/lib/coach-register';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import SublinedChoice from '@/components/coaches/SublinedChoice';
import DateRangeDropdown from '@/components/coaches/DateRangeDropdown';
import FilterGroup from '@/components/coaches/FilterGroup';
import {
  AROUND_WINDOW_DAYS, computeSeasonBounds, isDateRangePresetId, resolveDateRangePreset,
  type DateRangePresetId, type DateRangeSelection,
} from '@/lib/coach-date-range';
import CoachLoadError from '@/components/coaches/CoachLoadError';
import { CLUB_SENT_WAITING_WORD } from '@/lib/club-money-words';
import LoadingState from '@/components/shared/LoadingState';
import styles from '../../../../coaches.module.css';
import { CoachListToolbar, kit, ledgerKit } from '@/components/coaches/kit';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { ledgerBalanceLabel, ledgerRowDate, ledgerRowMatches, ledgerSearchWords } from '@/lib/ledger-format';
import SearchField from '@/components/shared/SearchField';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import LedgerLineWindow from '../LedgerLineWindow';
import PayeesWindow from '../PayeesWindow';
import BudgetItemManagerModal from '@/components/coaches/BudgetItemManagerModal';
import TagManagerDrawer from '@/components/coaches/TagManagerDrawer';
import { payeeMoneyByPayee } from '@/lib/payee-money';
import { expensePayeeName, followPayeeChange, type PayeeChange } from '@/lib/expense-payee';
import type {
  RepTeamExpense, RepTeamTag, BudgetCategoryWithItems, RepBudgetPlan, RepRosterPlayer,
  RepTeamMoneyIn, DuesPaymentMethod,
} from '@/lib/types';
import { DUES_PAYMENT_METHODS, DUES_PAYMENT_METHOD_LABEL } from '@/lib/types';
import {
  useRecordMoneySignal, type ConversationBranch, type RecordMoneyIntent, type IdentityQuestion,
} from '@/lib/coach-record-money';
import { formatPlayerLastFirst, formatPlayerFirstLast } from '@/lib/player-name';
import DuesMethodSelect from '@/components/coaches/DuesMethodSelect';
import { fetchAccountingSettings } from '@/lib/coach-accounting-settings';
import { WHOLE_TEAM_ENTRY_LABEL, raisingForFiling, type CreditUnit } from '@/lib/coach-fundraising';
import RaisingForField, { defaultRaisingFor } from '@/components/coaches/RaisingForField';
import type { BudgetItemSelection } from '@/components/accounting/BudgetItemPicker';
import { doorFill, doorFootLine, findPlatformWord, type GapDoor, type PlatformWordRef } from '@/lib/bank-gap-doors';
import { BANK_WORDS } from '@/lib/bank-tab-words';
import { accrueArrival, deriveAllArrivalCredits, creditPlanProblem, sharesFromRows, stillToCome } from '@/lib/sponsor-arrivals';
import { isFundingKind } from '@/lib/coach-budget-totals';
import { newMoneyInWordNote } from '@/lib/coach-budget-totals';
import { formatMonthLong, monthKeyOf } from '@/lib/coach-budget-months';
import { toggleKey } from '@/lib/toggle-key';
import { useMoneyRevision, useBumpMoneyRevision, useOnMoneyRevisionBump, useSharedMoneyRead } from '@/lib/coach-money-refresh';
import {
  formatStoredDate, tournamentToday, addCalendarDays, daysBetweenDateStrings,
} from '@/lib/timezone';
import { taxonomyKey } from '@/lib/coach-money-derived';
/* The one "what lands beyond what is owed" rule — shared with the dues receipt book, cents-safe. */
import { overpaymentExcess } from '@/lib/dues-payments';
import { futureReceivedDateRefusal, moneyMovedMaxDate } from '@/lib/money-date-guards';
/* ⚰ The "Where it lands" preview imports left with the preview (owner ruling 2026-08-31 —
   see the note where it used to render, in the drive branch). */
/* ⚠ `MONEY_IN_SOURCES` / `MONEY_IN_SOURCE_LABEL` ARE NO LONGER IMPORTED — the "Who paid it back"
   select they rendered is gone (P2 §2.4). The constants stay in the module: the route still
   validates against them, so a saved label survives an edit and an export. */
import { moneyInReversalPreview } from '@/lib/coach-money-in';
import { consequenceMoves, type ConsequenceMove } from '@/lib/coach-money-consequences';
import { claimEscape } from '@/components/coaches/escapeOwnership';
import { possessive } from '@/lib/utils';

function fmt(n: number) {
  return `$${n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * How a re-read of this screen ended, and **`superseded` is not a failure**.
 *
 * A boolean used to carry this, and the two falsy meanings — *it broke* and *something newer
 * overtook it* — got the same treatment: the "could not be refreshed" banner. Part B's autosave
 * made overlapping re-reads ordinary and the lie became visible. See `load`'s sequence bail.
 */
type LoadOutcome = 'ok' | 'superseded' | 'failed';

/** Cent-round for a consequence SENTENCE — display arithmetic only, never a stored figure. */
function r2c(n: number) {
  return Math.round(n * 100) / 100;
}

/**
 * "Summer Classic" / "Summer Classic or Fall Cup" / "A, B or C" — the tag filter's sentence.
 *
 * ⚠ OR, NOT AND, and that is the semantics rather than the prose: ticking two tags WIDENS the
 * answer to both occasions (see `filterTagIds`), so "and" would describe a narrowing the pill does
 * not do.
 *
 * ⚠ KNOWN DUPLICATION, LEFT DELIBERATELY (`/simplify` reuse lens, 2026-08-25). This exact
 * `slice(0,-1).join(', ') + conjunction + last` shape now exists NINE times in this repo — private
 * `joinNames` helpers in `lib/coach-dues-statement.ts` and `lib/coach-family-dues.ts`, plus inline
 * copies in `lib/walkthrough-derive.ts`, `lib/rep-practice-plan.ts`, `lib/payable-scope-edit.ts`,
 * `lib/coach-budget-item-usage.ts`, `lib/export/pdf.ts` and `components/notifications/
 * FanAlertsCard.tsx`. None is exported and every one is "and"-only. The fix that actually pays is
 * ONE exported `joinList(items, conjunction)` and a migration of all nine — which is a job of its
 * own, not something to smuggle into a tags phase, and a new shared module used by a single caller
 * would relocate three lines while reducing nothing. Recorded here so the tenth author finds the
 * count instead of rediscovering it.
 */
function joinWithOr(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}`;
}

/**
 * Expense or payable? — the comparison that sits under BOTH empty states (owner review
 * 2026-08-15, Q7).
 *
 * The portal already explained this well in the help guide and in each empty state's own
 * description, but a coach only ever meets those before they have any rows: the empty state
 * disappears the moment the list fills, and the help is behind the "?" in the page header. So
 * the explanation was present exactly when it wasn't needed.
 *
 * ⚠ EXAMPLES ARE THE POINT, not the definitions. "A commitment you've agreed to pay" is the
 * wording that was already shipping and did not land; "a tournament entry due in March" is what
 * a coach recognises. Keep both columns' examples concrete and keep them plural — one example
 * reads as the only case that qualifies.
 */
/** One card in the comparison: a name, what it means, and the examples that do the real work. */
interface KindCard { title: string; body: ReactNode; examples: string }

/** The two-card comparison itself, plus the one-line test underneath. Shared, because there are
 *  now two of these (money out, money in) and the shape invites a third. */
function KindComparePanel({ cards, test }: { cards: KindCard[]; test: ReactNode }) {
  return (
    <>
      <div className={styles.moneyKindCompare}>
        {cards.map(card => (
          <div key={card.title} className={styles.moneyKindCard}>
            <h4>{card.title}</h4>
            <p>{card.body}</p>
            <p className={styles.moneyKindEgs}>{card.examples}</p>
          </div>
        ))}
      </div>
      <p className={styles.moneyKindTest}>{test}</p>
    </>
  );
}

/**
 * Expense or bill? — under both empty states.
 *
 * ⚠ THE TWO NOW LIVE ON DIFFERENT VIEWS OF ONE LEDGER (fold, 2026-08-28 — they were different
 * TABS from the 2026-08-16 split until then). The quick test still names where the other one
 * reads, because a coach on the wrong view needs to be told where to look, not merely what a
 * thing is called. This block is also the two-doors teaching moment the fold mockup drew: it is
 * the one place both doors face a coach with room for a sentence each.
 */
function KindCompare({ otherHref, onPayables }: { otherHref: string; onPayables: boolean }) {
  return (
    <KindComparePanel
      cards={[
        {
          title: 'Record — money that moved',
          body: <>Money that has <strong>already left</strong> the team (or arrived) — you&apos;re writing down what happened.</>,
          examples: 'Pizza night · a diamond you rented last week · dues a family e-transferred',
        },
        {
          title: 'A bill — money you’ll owe',
          body: <>Money you&apos;ve <strong>agreed to pay but haven&apos;t</strong> — nothing moves today; it joins your payment schedule.</>,
          examples: 'A tournament entry due in March · a dome block · an umpire invoice',
        },
      ]}
      test={<>
        <strong>The quick test:</strong> if it has a due date and nothing has been paid, it&apos;s a bill — read those in{' '}
        {onPayables
          ? <>this view. Money that has already moved is on the <Link href={otherHref} className={styles.linkBtn}>Timeline</Link>.</>
          : <>the <Link href={otherHref} className={styles.linkBtn}>Bills</Link> view, with your payment schedule.</>}
      </>}
    />
  );
}

/**
 * Income or money back? — the comparison under the register's empty state (mig 243).
 *
 * ⚠⚠ THE THIRD CARD IS THE POINT, and it is not about money in at all. A coach says
 * *"a parent paid me back"* for two opposite things, and the one that already exists — a cost the
 * family paid the vendor directly — leaves the team OWING that family a credit. Teaching the
 * income/money-back pair without naming the out-of-pocket case is teaching two thirds of a
 * distinction, and the third is the one that moves money in a real family's ledger.
 *
 * Same shape and same reasoning as `KindCompare` above: examples are what land, definitions are
 * not, and this is the one moment a coach is reading rather than typing.
 */
function MoneyInCompare() {
  return (
    <KindComparePanel
      cards={[
        {
          title: 'Income',
          body: <>Money the team <strong>earned or was given</strong>.</>,
          examples: 'Registrations for a tournament you hosted · concession takings · a grant',
        },
        {
          title: 'Money back',
          body: <>The team paid for something and <strong>some of it came back</strong>.</>,
          examples: 'A cancelled entry refunded · a vendor credit · the club paying back a permit',
        },
      ]}
      test={<>
        <strong>The quick test:</strong> a refund isn’t income — a refunded $150 entry means the team
        <em> spent $150 less</em>, so it reduces that item instead of adding a row.{' '}
        <strong>And neither one is “a family paid the vendor directly”</strong> — that is a cost with{' '}
        <strong>Paid by</strong> set to the family, and it leaves the team owing them a credit.
      </>}
    />
  );
}

/**
 * ⚠⚠ THE SHARED FORMATTER, NOT A LOCAL ONE (/review, 2026-08-16). This was a hand-rolled
 * `new Date(...).toLocaleDateString()` that rendered in the VIEWER'S timezone — so a paid stamp
 * held at org noon printed the NEXT day for anyone whose device sat at UTC+8 or later, and the
 * screen beside it (which already used `formatStoredDate`) disagreed about the same row.
 *
 * It survived because `expense_paid_at` was almost always "a moment earlier today", where local and
 * org agree. Letting a coach CHOOSE the date made every paid cost carry one, which is what turned a
 * latent inconsistency into a wrong day on an ordinary screen.
 *
 * `formatStoredDate` handles both shapes this screen passes it — a bare `date` column like a due
 * date, and a `timestamptz` like a paid stamp — resolving the second through the ORG's calendar.
 * Keeping the name local so the call sites read the same; the behaviour is now the shared one.
 */

/* Quiet-at-rest reference sets (owner 2026-09-02): what each Status pill's RESTING selection is —
   both open on a deliberate subset, so "at rest" is that subset, not empty. One frozen copy each,
   module-level, so the pills' equality check never chases a re-minted Set. */
const PAY_STATUS_REST: ReadonlySet<string> = new Set(PAYABLE_STATUS_DEFAULT);
const REGISTER_STATUS_REST: ReadonlySet<string> = new Set(['actual', 'overdue']);

const fmtDate = (s: string | null) => formatStoredDate(s);

/**
 * ⚠⚠ A WRITE THAT CANNOT HOLD THE ROOM SHUT (`/review`, 2026-09-04). Every writer the bill's room
 * owns reports itself into `RoomShell`'s `busy`, and while that is true the room refuses Escape,
 * the ✕, the backdrop and the walk — deliberately, so a surface is never torn down under its own
 * request. The cost of that contract is that a request which never resolves (a stalled connection
 * that throws no error) leaves every exit dead with no cancel anywhere on screen.
 *
 * A page did not have this problem: its writers gated nothing. So the ceiling arrives with the
 * room. `save()` in `CommitmentView` already carried one for the same reason; this is that belt,
 * shared by the writers the panel owns.
 *
 * ⚠ ABORTING IS NOT UNDOING — a request the server already received still lands. The ceiling
 * exists to return the ROOM's controls to the coach, not to cancel the write; the reload that
 * follows any exit is what tells them which way it went.
 */
const ROOM_WRITE_TIMEOUT_MS = 20_000;
async function roomWrite(url: string, init: RequestInit): Promise<Response> {
  const abort = new AbortController();
  const ceiling = setTimeout(() => abort.abort(), ROOM_WRITE_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: abort.signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') {
      throw new Error('That took too long to save — check your connection and try again.');
    }
    throw e;
  } finally {
    clearTimeout(ceiling);
  }
}

/* ⚠ The Date pill's memory is keyed by TEAM ONLY, no `programYearId` — deliberate, unlike the
   sibling money panels' per-season prefs: a date-viewing habit is not season-shaped data, and a
   preset re-resolves against whatever season is live. */
const datePresetStorageKey = (teamId: string) => `flhq-coach-money-date-preset:${teamId}`;

/** The remembered preset for this team, or the default. Storage can be absent, refused, or hold
 *  a stale id from a future rename — every failure lands on 'around'. Safe to call from a state
 *  initializer only because this panel never server-renders; the `window` guard keeps it honest
 *  if that ever changes. */
function readSavedDatePreset(teamId: string): DateRangeSelection {
  if (typeof window === 'undefined') return 'around';
  try {
    const saved = window.localStorage.getItem(datePresetStorageKey(teamId));
    if (saved && isDateRangePresetId(saved)) return saved;
  } catch { /* private mode / storage off */ }
  return 'around';
}

/* ⛖ `payableStatus()` IS GONE (Payables Rebuild P3). It reduced a whole commitment to ONE word
   for the Commitments row’s Status cell, and the list it served no longer exists: rows are dated
   PIECES now, each carrying its own state, and a bill’s header states what is still owed rather
   than a single adjective for the lot. The four-word vocabulary it approximated is
   `installmentStatus` / `installmentStatuses` in lib/payable-standing.ts, which is also what the
   Status dropdown filters on — one rule, not a screen-local second opinion. */

/**
 * WHICH OF THE TWO TABS THIS PANEL IS BEING (Money split P1, 2026-08-16).
 *
 * One screen used to hold four sub-tabs that divided cleanly along a line nobody had drawn:
 * Expenses and Money in record what HAPPENED, while Payables and the Payment schedule manage what
 * is OWED. The split makes that line the tab boundary.
 *
 * ⚖⚖ THE TWO TABS BECAME ONE LEDGER WITH THREE VIEWS (Payables→Ledger fold, owner-approved
 * 2026-08-28 — COACH_PAYABLES_LEDGER_FOLD_PLAN.md). The `face` prop is GONE: Transactions and
 * Payables were already one component reading one set of records, and the tab boundary was the
 * last thing making them feel like two products. What replaces it is a page-level **View**
 * arrangement — `timeline` (the dated register), `bills` (grouped by bill), `due` (the payment
 * schedule) — promoted from the owed list's own `Group by`. One mounted instance now serves all
 * three, which also retires the double-mount hazards this file used to guard against by face.
 */
type LedgerView = 'timeline' | 'bills' | 'due' | 'bank';
/* ⚖ PLACE-NAMES, NOT SORT ORDERS (owner, fold round 3, 2026-08-28 — "I kind of like A and C").
   "By bill" read like an arrangement; "Bills" reads like the home it actually is — where owed
   money is added, imported, chased and opened. "Payment schedule" is the phrase the product has
   taught everywhere since the rebuild, and it matches that view's own export title. */
const LEDGER_VIEW_LABEL: Record<LedgerView, string> = {
  timeline: 'Timeline',
  bills: 'Bills',
  due: 'Payment schedule',
  /* The fourth view (Bank balance check BC7a; B8 as approved): the team's bank account checked against this book. Named
     for what it does, "Balance check" (Bank check novice UX S1, A2: "Bank" read as another way to arrange the Ledger). */
  bank: 'Balance check',
};
/** The view is REMEMBERED per team on this device (fold decision 3, owner 2026-08-28) — exactly
 *  the Date preset's storage pattern: a treasurer-ish coach who lives in By bill lands there next
 *  visit, which is most of the answer to retiring the dedicated Payables tab. */
const VIEW_PRESS_DROPS = ['filter', 'scheduled'] as const;
const ledgerViewStorageKey = (teamId: string) => `flhq-coach-ledger-view:${teamId}`;
function isLedgerView(v: string | null): v is LedgerView {
  return v === 'timeline' || v === 'bills' || v === 'due' || v === 'bank';
}

/**
 * ⚖ A SHORT HISTORY OF THIS FILE'S GEOGRAPHY, because three generations of names survive in its
 * comments: the 2026-08-16 split made ONE screen into TWO tabs (Transactions / Payables) sharing
 * this component behind a `face` prop; the Payables Rebuild deleted the sub-view concept
 * (`ExpenseTab`/`goToTab`) as a dead abstraction; and the 2026-08-28 fold made the two tabs ONE
 * Ledger again — `view` is the page's arrangement, `groupBy` derives from it for the owed list's
 * machinery, and there is no third thing. Where an older comment says "face" or "the Payables
 * tab", read "the owed views"; where it says "Transactions", read "the Timeline".
 */

/**
 * HOW THE ONE LIST IS ARRANGED — not a filter, and the control says so (plan §7).
 *
 * ⚠ THE SAME ROWS UNDER BOTH. Nothing is added or hidden between the two arrangements; that is the
 * whole claim the control makes, and §64 Part C walks exactly it. `Commitment` gathers a bill's
 * installments under the bill; `Due date` runs them all in one dated sequence under Overdue and
 * month headings.
 */
type PayGroupBy = 'commitment' | 'due';

/** The retired sub-view names, as VIEWS of the one ledger. ⚠ `?tab=schedule` was a LIVE URL
 *  CONTRACT for years (the Money hub's "See full schedule", Budget vs. Actual's Scheduled
 *  drill-in, the legacy-address mapper, the UAT smoke spec) — `?view=` is the fold's replacement,
 *  and every legacy `?tab=` value still lands honestly on the view it always meant. */
const TAB_AS_VIEW: Record<string, LedgerView> = {
  schedule: 'due',
  commitments: 'bills',
  payables: 'bills',
};

/** ⚠⚠ EVERY REGISTER ROW IS EXACTLY ONE OF THESE (owner call, 2026-08-19 — folds the old "Overdue"
 *  chip and "Include scheduled" toggle into one Status dropdown). Actual = settled (`!scheduled`).
 *  Overdue = unsettled with a due date in the past (`scheduled && overdueDays != null`). Scheduled
 *  = unsettled with a due date still ahead, or no due date at all (`scheduled && overdueDays ==
 *  null`). Derived from a row's own fields, never stored — same discipline `overdueDays` itself
 *  already follows. */
type RegisterStatus = 'actual' | 'overdue' | 'scheduled';
const REGISTER_STATUS_ORDER: RegisterStatus[] = ['actual', 'overdue', 'scheduled'];
const REGISTER_STATUS_LABEL: Record<RegisterStatus, string> = {
  actual: 'Actual', overdue: 'Overdue', scheduled: 'Scheduled',
};
function registerStatusOf(r: { scheduled: boolean; overdueDays: number | null }): RegisterStatus {
  return !r.scheduled ? 'actual' : r.overdueDays != null ? 'overdue' : 'scheduled';
}

/* ⚖ `MarkPaidAction` IS GONE (Payables Rebuild P2). Money-out turns paid one way now: a payment
   recorded against the commitment, which can say "part of it" and can be undone — the two things
   the three named actions structurally could not.

   ⚖ AND `ScheduleFilter` (Unpaid | Paid | All) IS GONE WITH P3. Three pills could not express
   "partly paid" at all — the middle state this whole rebuild exists to make representable — so they
   are replaced by the four-option Status dropdown that Transactions already teaches. */

/** A commitment on the schedule feed: exactly what the payables API returns, plus which lane it
 *  came from. Reuses `PayableItem` so the hub panel and this screen can't drift apart. */
type ScheduleRow = PayableItem & { source: 'team' | 'org' };

/**
 * ONE ROW OF THE PAYABLES LIST — a dated piece of something the team owes.
 *
 * ⚠ `owing` IS WHAT IS STILL OWED, not the piece's face value (owner ruling 2026-08-20: *"budget is
 * the overall plan, actual is what was already paid, scheduled is what we are currently obligated to
 * pay"*). A $450 piece with $250 against it reads $200 and says so underneath. A SETTLED piece keeps
 * its face value, because nothing is owed and the face figure is the only honest one left to show —
 * the same rule the payment schedule has always applied.
 */
interface PayPiece {
  key: string;
  dueDate: string;
  /** "Installment 3 of 6", or "One payment" for a lone piece — never "installment 1 of 1". */
  label: string;
  /** 1-based, for the shared  the exports and the register also name pieces by. */
  installmentNumber: number;
  owing: number;
  /** The piece's face amount, and what has landed on it — for the "$250.00 of $450.00 paid" line. */
  faceAmount: number;
  applied: number;
  settled: boolean;
  partlyPaid: boolean;
  daysUntilDue: number;
  /** ⚠ EVERY word true of it — what Status filters and counts on (`installmentStatuses`). */
  statuses: readonly PayableRowStatus[];
  /** The ONE word its badge shows; the screen writes "· partly paid" beside it where both apply. */
  badge: PayableRowStatus;
  installmentId: string | null;
}

/**
 * ONE BILL — a commitment and its dated pieces, or one club allocation and its instalments.
 *
 * ⚠⚠ EVERY BILL IS A FOLDING HEADER, INCLUDING A BILL WITH ONE PAYMENT IN IT (owner ruling
 * 2026-08-20). An earlier pass gave a one-piece bill no chevron on the grounds that it had nothing
 * to hide. That rule cannot survive a real list: a two-installment bill with one left to pay looks
 * exactly like the single case, and any rule keyed on what is LEFT changes a bill's shape as it is
 * paid down — chevrons vanishing from rows a coach has just paid. The cost is knowingly paid: a
 * one-piece bill states itself twice, once as a header and once as its only row.
 */
interface PayBill {
  key: string;
  /** A club allocation is not the team's record to edit — its door is the Club tab, not the drawer. */
  kind: 'team' | 'org';
  description: string;
  category: string | null;
  itemName: string | null;
  total: number;
  paid: number;
  owing: number;
  over: number;
  /** Every piece, before Status narrows — for the header's own figures. */
  pieceCount: number;
  unpaidCount: number;
  /** The pieces the filters admit. A bill with none of these drops off the list entirely. */
  pieces: PayPiece[];
  /** The earliest unsettled due date — what the header shows and what the list sorts on. */
  nextDue: string | null;
  nextBadge: PayableRowStatus | null;
  nextDays: number | null;
  nextPartly: boolean;
  /** Past-due and next-date amounts for the header's Status cell — from every piece, like `owing`. */
  dueNext: BillDueNext;
  /** Aimed at by the header's Record a payment when the bill is folded. */
  nextInstallmentId: string | null;
  nextOwing: number;
  expense?: RepTeamExpense;
  standing?: CommitmentStanding;
  /** CLUB BILLS ONLY — which allocation split this is, so the row's door can open that bill's own
   *  room on the Club tab rather than the top of it. Optional because a team bill has no such id
   *  and because a cached response from before the lane carried it would arrive without one; the
   *  link falls back to the bare tab in that case rather than building a `?clubBill=undefined`. */
  splitId?: string;
}

/**
 * ONE form behind both kinds of record (owner review 2026-08-15, Q8).
 *
 * There used to be two blanks and two modals, opened from two lime buttons sitting side by side.
 * That made the expense-or-payable decision irreversible at the moment it was least informed — a
 * coach who picked wrong had to cancel, lose what they'd typed, and start again in the other form.
 * With one shape, the type becomes a control INSIDE the form: flipping it keeps description,
 * category and amount, which are the three fields both kinds share and the three most likely to
 * already be filled in when the coach realises.
 *
 * ⚠ The payable-only fields stay in this object when the kind is 'expense'. They are simply not
 * rendered and not sent — clearing them on every flip would delete a deposit schedule a coach had
 * entered, purely because they glanced at the other tab.
 */
const BLANK_RECORD = {
  description: '',
  category: '',
  /** What this cost IS (mig 240): the category and the item, which together are the key both
   *  reports group on. Empty until the coach chooses — nothing is assumed for them. */
  budgetCategoryId: '',
  budgetItemId: '',
  /**
   * The chosen item's NAME, as the picker reported it (/review, 2026-08-16 — Critical).
   *
   * ⚠⚠ WITHOUT THIS, AN ITEM CREATED INSIDE THE FORM HAS NO NAME HERE. The picker keeps its own
   * copy of the library and appends an inline-created item to that copy alone — this panel's
   * `categories` does not learn about it until the next full reload, which happens on SAVE. So
   * every reader that looked the name up by id got nothing for exactly the item a coach had just
   * invented: the picker rendered "Equipment · " with a blank half, and — the real damage — the
   * description rule could not recognise its own pre-fill, so picking a DIFFERENT item afterwards
   * left the first item's name sitting on the record. "Bat bag" saved against Umpire fees: the
   * name/thing mismatch this whole taxonomy exists to prevent, reintroduced through the create path.
   *
   * ⚠ NOT SENT TO THE SERVER and not stored: the item id is the record. This is the form
   * remembering what it was told, instead of asking a list that lags behind it.
   */
  budgetItemName: '',
  amount: '',
  notes: '',
  paymentMethod: '',
  /** Out-of-pocket (owner Call 5, mig 234) — '' = the team paid, the usual case. Expense-only. */
  paidByPlayerId: '',
  /* ⚖ `dueDate` AND THE FOUR DEPOSIT/BALANCE FIELDS ARE GONE (Payables Rebuild P4). A commitment's
     schedule is 1..n dated pieces now and lives in `formPlan`, edited by `InstallmentPlanEditor` —
     the same numbered list Player dues has used since 2026-08-13. The two-piece vocabulary was
     never a data shape; it was the shape of the editor, which is why the plan was capped at two
     until this phase could replace it. A one-payment commitment is simply a one-row plan, so the
     "one due date" field it used to need has nothing left to do. */
  /** Money-in only (mig 243): the day it ARRIVED, and — on a refund — who paid it back. */
  receivedDate: '',
  receivedFrom: '',
  /** A paid cost's own date (2026-08-16) — the money-out twin of `receivedDate`. Expense-only:
   *  a payable is settled through its halves, each with its own due and paid date. */
  paidDate: '',
};

/**
 * THREE ANSWERS, BECAUSE ACCOUNTING HAS THREE (COACH_MONEY_IN_TAXONOMY_PLAN §3.1, mockup
 * `ee76cc79`). Replaces the two-way Expense · Payable switch.
 *
 * ⚠ `refund` IS NOT INCOME, and that is the whole reason there are three rather than two. A
 * refunded tournament entry means the team spent $150 less, not that it earned $150 — booking it
 * as income overstates both sides and corrupts every per-item cost figure downstream.
 *
 * ⚠ AND `refund` IS NOT "PAID OUT OF POCKET" (`paidByPlayerId`, the field a few lines down). A
 * coach describes both as "a parent paid me back": one returns money the team spent, the other
 * means the team OWES that family a credit. The form says so out loud on the refund branch.
 *
 * ⚠ THE IDS DELIBERATELY AVOID THE WORDS `cost`, `funding` AND `sponsorship`. Those are budget-LINE
 * kinds, and `tests/unit/budget-line-kind-guard.test.ts` bans comparing them to literals anywhere
 * in a file that touches the kind — this one does (`isFundingKind`, below). Different vocabulary,
 * different names, no collision.
 */
type EntryKind = 'expense' | 'income' | 'refund';

/**
 * ⚠ PAYABLE IS A TIMING ATTRIBUTE, NOT A FOURTH ANSWER (plan §3.1, decided deliberately).
 *
 * A payable has always been a cost with a due date — the money is the same money, only later. Made
 * a peer of Income it would have claimed to be a different KIND of money, and the three-way
 * question the whole release rests on would have read as four unrelated things. So it lives one
 * level down, appearing only once "A cost" is chosen. A scheduled INCOME needs no equivalent: that
 * is a budget line, which the plan side already models.
 */
type CostTiming = 'paid' | 'payable';

/**
 * What the form is called, in every place it has to name itself.
 *
 * ⚠ ONE EXHAUSTIVE RECORD, NOT SIX TERNARY CHAINS. The modal title, the discard-guard noun (gone with the
 * second-window ask, One Window 2d — the window asks in its foot, in one sentence), the examples line, the stated-fact sentence on an edit, the delete-confirm title and the save button
 * each spelled the same four-way fork out for themselves — so a fifth kind, or a reworded example,
 * meant finding all six and getting all six right. A `Record` keyed by the resolved tag makes a
 * missing case a compile error, which is the same lesson `LINE_KIND_SECTION` and
 * `LINE_KIND_ACTUAL_SOURCE` already encode one module over. (It used to cite `LINE_KIND_LABEL`,
 * which mig 280 deleted along with the question it answered — the lesson outlived the example.)
 *
 * ⚠ Keyed by the RESOLVED tag (payable split out of cost), because that is what the copy varies
 * by — `entryKind` alone cannot tell an expense from a payable.
 */
type FormKindTag = 'expense' | 'payable' | 'income' | 'refund';

/* ⚠ `examples` AND `addLabel` ARE GONE (owner ruling 2026-08-16, P2 §5 and §6). The examples were
   teaching copy on a form — the comparison panels on the two empty states and the help guide say
   the same thing, at the moment a coach is reading rather than typing. `addLabel` named the outcome
   on the save button; the consequence line does that in dollars now, and the button says `Save`. */
const FORM_COPY: Record<FormKindTag, {
  /** Modal title when editing a saved record. */
  editTitle: string;
  /** The stated fact shown instead of the switch on an edit. */
  statedFact: string;
}> = {
  expense: {
    editTitle: 'Edit expense',
    statedFact: 'An expense — money the team has already spent.',
  },
  /* ⚖ THE RECORD IS A BILL (fold decision 6A, owner 2026-08-28). "Commitment" and "bill" were two
     names for one object — the Record picker already said "Bills you owe" — and the fold's word
     sweep converged on the one a treasurer actually says. The internal identifiers (`payable`,
     `tournament_payable`, the export dataset) are identifiers, not prose, and stay. */
  payable: {
    editTitle: 'Edit bill',
    statedFact: 'A bill — money the team owes but has not paid.',
  },
  income: {
    editTitle: 'Edit income',
    statedFact: 'Income — money the team earned or was given.',
  },
  refund: {
    editTitle: 'Edit money back',
    statedFact: 'Money back — a refund, credit or reimbursement of something already recorded.',
  },
};

/** Which record the Add door opens on. Payables holds exactly one kind, which is the point of it.
 *  ⚠ The register opens on a paid EXPENSE, not on income: the book holds both directions, and the
 *  form's two pills are one click apart, so the door opens on the far commoner of the two. */
function kindForFace(onPayables: boolean): { kind: EntryKind; timing: CostTiming } {
  return onPayables
    ? { kind: 'expense', timing: 'payable' }
    : { kind: 'expense', timing: 'paid' };
}

/* ═══════════════════════════════════════════════════════════════════════════════════════════
   THE ONE RECORDING CONVERSATION (money centralization P1 — owner-approved spec 2026-08-22:
   mockups 01/02 + supplementary frames A–D; COACH_MONEY_CENTRALIZATION_BUILD_PROMPT.md).

   The form's first question is now a FIELD ON THE FORM — "What happened?", a dropdown whose open
   state carries the eight coach sentences in two groups with live hints. It replaced the
   Expense/Income pills and the refund tick: refund is a first-class answer now, and the
   paid/owed fork ("Has it been paid?") moved INSIDE the cost branch, so Transactions-vs-Payables
   stops being a question the coach answers by picking a tab.

   ⚠ THE FIVE NEW BRANCHES ADD NO WRITE PATHS. Dues receipts, drive amounts, club settlements and
   payouts each POST/PATCH the exact route their home tab has always used, so the register derives
   each record exactly as if it were logged from that tab; the sponsor answer HANDS OFF to the
   Fundraising tab's own sponsor form (a sponsor's money is recorded at the sponsor's creation —
   there is no second sponsor writer).

   ⚠ SWITCHING THE ANSWER MID-ENTRY KEEPS amount/date/how/note AND RESETS the branch's own
   question (frame C, binding) — pre-filling "which player" into "which item" would file money
   against the wrong thing.
   ═══════════════════════════════════════════════════════════════════════════════════════════ */
/* ⚠ THE UNION MOVED TO `lib/coach-record-money` (P2): the doors that name a branch live on other
   panels now, and a door importing a type from a 5,000-line sibling panel is how a shared vocabulary
   ends up copied. The TABLE below — the copy, the groups, the writers — stays here.
   ⚠ The money-out ledger answer is `spend`, NOT `cost` — `cost`, `funding` and `sponsorship` are
   budget-LINE kinds, and the budget-line-kind guard test bans comparing them to literals in any
   file that touches the kind (this one does). The guard caught exactly that on first build. */

/**
 * THE ONE BRANCH TABLE — everything an answer is, in the exact order mockup 01 draws them.
 * The chooser's two groups, the direct-writer set and the ledger side are all
 * DERIVED below: five parallel lists keyed by the same union is how a ninth answer would reach
 * four of them and silently miss the fifth (/simplify, 2026-08-23). A missing key here is a
 * compile error, which is the same lesson FORM_COPY already encodes two screens up.
 */
/**
 * "The whole team" as the drive branch's answer to *who raised it* (owner ruling 2026-09-08).
 *
 * ⚠⚠ A SENTINEL, NOT AN EMPTY STRING, and the distinction is the whole reason it is named. The
 * branch already uses '' for UNANSWERED — the state that refuses the save and greys the button —
 * and "nobody in particular raised it" is a real, deliberate answer that must be able to save. Two
 * meanings on one value would make the required-field check either refuse a legitimate entry or
 * accept an empty form; a value no player id can ever be keeps them apart.
 *
 * ⚠ IT NEVER LEAVES THE BROWSER. The write path translates it to an explicit `playerId: null`,
 * which is what the entries route reads (and which it deliberately distinguishes from a MISSING
 * field). Nothing on the server has heard of this string.
 */
const WHOLE_TEAM_ANSWER = '__whole-team__';

const CONV_BRANCH: Record<ConversationBranch, {
  /** The chosen sentence, exactly as mockup 01 words it — doubles as the modal subtitle. */
  name: string;
  /** Which chooser group it draws under. */
  group: 'in' | 'out';
  /** The drawn sub-line under the sentence. Live hints attach in render from the hub summary. */
  sub: string;
  /** LEDGER answers file on a side of the books — the mig 246 item-clearing rule reads this;
   *  answers with no item to clear carry none. */
  side?: 'in' | 'out';
  /** Submits through its HOME TAB's writer instead of this form's ledger save. */
  direct?: true;
}> = {
  dues:       { name: 'A family paid their dues',        group: 'in',  sub: "Lands on that player's bill",            direct: true },
  drive:      { name: 'Fundraiser money came in',        group: 'in',  sub: 'Logged to a drive — the whole team, or one player', direct: true },
  sponsor:    { name: 'A sponsor came through',          group: 'in',  sub: 'A business or a grant gave directly',    direct: true },
  refund:     { name: 'Money back on something we paid', group: 'in',  sub: 'A refund against a cost on the books',   side: 'out' },
  'other-in': { name: 'Other money in',                  group: 'in',  sub: 'Interest, a facility rebate, a plain donation', side: 'in' },
  spend:      { name: 'We paid for something',           group: 'out', sub: 'Paid already — or owed on a schedule',   side: 'out' },
  club:       { name: 'We settled up with the club',     group: 'out', sub: 'Pay down what the club has billed',      direct: true },
  payout:     { name: 'We paid a family back',           group: 'out', sub: 'Return credit a family has built up',    direct: true },
};
const CONV_IDS = Object.keys(CONV_BRANCH) as ConversationBranch[];
/** The chooser's two groups (mockup 01) — derived; the table's order is the drawn order.
 *  The club answer only exists on an org-linked team (filtered in render). */
const CONV_GROUPS = [
  { label: 'Money came in',  options: CONV_IDS.filter(id => CONV_BRANCH[id].group === 'in') },
  { label: 'Money went out', options: CONV_IDS.filter(id => CONV_BRANCH[id].group === 'out') },
];
/** The hand-off row's words — an ANSWER to "What happened?", not an instruction (owner,
 *  2026-08-29, replacing "We'll owe this later — set up a bill"): what happened is the team took
 *  on the obligation, which is a real event even though no money moved — the same grammar the
 *  refusal already speaks ("Money you've agreed to pay later is a bill"). Named here because two
 *  renders read it: the dropdown's row, and the field's standing answer on a handed-off bill
 *  form. */
const BILL_HAND_OFF_ROW = {
  name: 'We agreed to pay something later',
  sub: 'Nothing moves today — set up a bill on your payment schedule.',
};
/**
 * ⚖⚖ THE MIRROR OF THAT ROW, AND IT SHOULD HAVE BEEN THERE FROM THE START (owner ruling, §135
 * walk 2026-09-03 — this REVERSES the 2026-09-02 Phase B decision to hide the promise inside the
 * sponsor picker).
 *
 * "Not paid yet" was built as a group of one. An obligation the TEAM takes on was a first-class
 * answer to "What happened?"; an obligation a sponsor takes on toward the team was buried two
 * questions deep inside *"A sponsor came through"* — an answer the coach had to assert and then
 * retract, since nothing came through — and picking it CLOSED the conversation, switched the tab
 * and opened a different form with no way back but a link on the far side.
 *
 * ⚠ THE EIGHT-ANSWER CAP IS NOT IN THE WAY, and citing it is what put the promise in the picker.
 * The 2026-08-25 ruling caps the two MONEY groups. "Not paid yet" is a third group that already
 * sits outside them and holds hand-off rows rather than branches — so this fills out a group that
 * was half-built; it does not grow the eight.
 *
 * ⚠ AND "RECORD NEVER CREATES UNPAID MONEY" SURVIVES INTACT. The bill row does not write a bill
 * from the conversation either — it hands the FORM over. This does the same, in place.
 */
const PLEDGE_HAND_OFF_ROW = {
  name: 'A sponsor promised us money',
  sub: 'Nothing arrives today — log the promise and record each cheque as it comes.',
};
/** The answers that submit through their own home-tab writer instead of this form's ledger save. */
const CONV_DIRECT = new Set<ConversationBranch>(CONV_IDS.filter(id => CONV_BRANCH[id].direct));
/** Which side of the books a LEDGER answer files under, or null for the rest. */
function ledgerSideOf(b: ConversationBranch | null): 'in' | 'out' | null {
  return (b && CONV_BRANCH[b].side) || null;
}

/** Branch questions — one flat object so `touched()` can compare it for the discard guard.
 *  ⚠ Methods live here (stored enum tokens), not in `form.paymentMethod` (free text). */
const BLANK_CONV = {
  duesPlayerId: '',
  duesMethod: 'etransfer' as DuesPaymentMethod,
  driveId: '',
  /** '' = unanswered · `WHOLE_TEAM_ANSWER` = the whole team raised it · otherwise a player id. */
  drivePlayerId: '',
  clubInstallmentId: '',   // `${splitId}:${installmentId}`
  payoutPlayerId: '',
  /* Which debts this payback settles (owner ruling R5, 2026-09-07). The AMOUNT is derived from
     these, never typed — see the sheet. */
  payoutCreditIds: [] as string[],
  payoutMethod: 'etransfer' as DuesPaymentMethod,
  /* The sponsor branch records the sponsor INLINE through the same creation POST the Fundraising
     door uses (owner UX ruling 2026-08-23, §80 walk — the original hand-off navigated tabs and
     opened a second modal that re-asked the already-answered question). Received-only: a PLEDGE
     is an expectation and stays on Fundraising. The credit is a PLAN of family rows (Q16,
     2026-08-28) held in its OWN array state beside this object — `touched()` compares flat. */
  sponsorName: '',
  sponsorMethod: '' as DuesPaymentMethod | '',
  /** An EXISTING sponsor (mig 268): set by the band row's locked door OR by the cold picker
   *  below, turning this branch from *create a sponsor* into *record an ARRIVAL against it* —
   *  same fields, the stored credit plan earning as the money lands, POSTed to the arrivals
   *  route. */
  sponsorId: '',
  /** The cold branch's own answer to "which sponsor?" (Direction A, 2026-08-29): '' =
   *  unanswered, 'new' = a sponsor this cheque creates, otherwise an existing sponsor's id
   *  (kept in step with sponsorId). A door's lock never sets this — a locked door has already
   *  answered. */
  sponsorPicked: '',
  /**
   * Which SPONSORSHIP budget line a sponsor created here is raising for (mig 285) — the id only,
   * because the picker's full selection is rebuildable from the taxonomy this panel already holds
   * and a flat string is what `touched()` can compare.
   *
   * ⚠ ON THE COLD BRANCH ONLY. Recording an arrival against an EXISTING sponsor does not ask: the
   * record already answered it, and re-asking would be the second control the identity-lock ruling
   * exists to remove. It is edited afterwards in the sponsor's own room.
   */
  sponsorBudgetItemId: '',
  /**
   * ⚠⚠ AND THE NAMES THE PICKER HANDED BACK, because this panel's `categories` cannot resolve a word
   * the coach invented inside the picker itself (`/review`, 2026-09-08). The picker appends a new
   * item to its OWN local list and never to ours, so an id-only answer re-looked-up against
   * `categories` misses — and the field a coach had just filled in went BLANK in front of them, for
   * the rest of the modal. Display only; the save always sent the right id. This is the same trap
   * `BLANK_RECORD.budgetItemName` records two hundred lines up, reached from a new direction: the
   * fix there is the fix here — keep what the picker told us rather than looking it up again.
   */
  sponsorBudgetItemName: '',
  sponsorBudgetCategoryName: '',
  /* ── Paying down a bill the team already owes (money centralization P2, owner ruling C2) ─────
     Set when the "we paid for something" picker's FIRST group — "Bills you owe" — is what the
     coach chose. It turns the branch from *create a cost* into *record a payment against this
     commitment*, submitting through the payments route the bill's own door has always used.
     ⚠ MUTUALLY EXCLUSIVE WITH `form.budgetItemId`: one field asks the question, so choosing from
     either group clears the other. A record filed against both would be a cost and a payment at
     once, which is not a thing the books have a shape for.
     ⚠ `spendInstallmentId` is ALLOCATION, not identity — it is the coach's override for where the
     money lands (R3), and it stays editable even at a door that locks everything else (owner
     ruling A, 2026-08-23). '' = wherever it is owed, oldest first. */
  spendExpenseId: '',
  spendInstallmentId: '',
};

/**
 * One debt a family is owed — a row on the Pay out sheet's tick-list (owner ruling R5, 2026-09-07).
 *
 * ⚠ THE SUB-LINE IS THE PRODUCT'S OWN WORDS FOR THAT KIND OF MONEY, not a database token. A coach
 * who does not recognise a line will not tick it, and three months on "Socks" and "Mercer" say
 * nothing about which is money they raised and which is money they are owed.
 */
interface ConvDebt {
  id: string;
  /** What the coach typed when the credit was created. */
  description: string;
  /** 'fundraiser' | 'reimbursement' | … — decides the sub-line. */
  creditType: string;
  creditDate: string;
  /** What is still standing on it — what a payback would settle. Whole debts only (R5). */
  standing: number;
}
interface ConvDuesPlayer {
  id: string; name: string; outstanding: number; payableNow: number;
  /** Every debt still standing, newest first. Empty for a family owed nothing. */
  debts: ConvDebt[];
}
/** A drive the conversation can log against — and, since mig 285, the budget line it is raising
 *  for, so the form can state where this money will land before the coach saves it. */
interface ConvDrive { id: string; name: string; raisingFor: string | null }
interface ConvDriveDetail {
  rebatePercent: number;
  players: {
    playerId: string;
    playerName: string;
    /** THE PLAYER'S TOTAL for this drive so far, or null when they have handed nothing in.
     *  ⚠ Since mig 287 this is a SUM, not "their entry" — a player may have handed in several
     *  times. ⚠ `null` is not 0: a player can be recorded with $0 raised, and the consequence
     *  sentence asks this exact question to decide whether to name a resulting total. */
    logged: number | null;
  }[];
}
interface ConvClubBill {
  splitId: string; installmentId: string; description: string; amount: number; dueDate: string;
  /** A team's bill for event tickets (part 2b): one payment, sent through its own door, not an installment's. */
  eventBill?: boolean;
}

/**
 * The commitment's pieces in INSTALLMENT-NUMBER order — the order the plan is written in.
 *
 * ⚠ NOT the standing's own order, which is by DUE DATE because that is the order money applies in.
 * A coach who moves piece 3 to a date before piece 2 has re-ordered the schedule, not renumbered
 * it, and the positional writer would renumber the whole series if handed the date order.
 */
function piecesByNumber(standing: CommitmentStanding | undefined) {
  return [...(standing?.installments ?? [])].sort((a, b) => a.installmentNumber - b.installmentNumber);
}

/** A saved commitment's schedule, as the plan editor's rows. */
function planFromStanding(standing: CommitmentStanding | undefined): PlanRow[] {
  const pieces = piecesByNumber(standing);
  if (pieces.length === 0) return [{ ...BLANK_PLAN_ROW }];
  // ⚠ `auto: false` on every saved row — the badge says "this came from the repeat rule just now",
  // and a figure that has been stored is a figure somebody accepted, whatever produced it.
  // ⚠ EACH ROW NAMES THE STORED PIECE IT IS. Without that the save matches rows by position
  // and removing a non-trailing one re-points a recorded payment at the wrong piece — see PlanRow.id.
  return pieces.map(p => ({ id: p.id, date: p.dueDate, amount: String(p.amount), auto: false }));
}

/**
 * Turn a saved record back into form strings, for Edit.
 *
 * ⚠ THE SCHEDULE AND THE PAID DATE COME FROM THE STANDING — the installments and payments are the
 * record now; the deposit/balance columns stopped being written when the bridge died (P2). The
 * schedule itself is no longer part of this object: it is 1..n rows and lives in `formPlan`, built
 * by `planFromStanding` beside this.
 */
function formFromExpense(e: RepTeamExpense, standing: CommitmentStanding | undefined): typeof BLANK_RECORD {
  /* A single payment's own day, for the plain cost's "Date paid" — already a bare `YYYY-MM-DD`
     (`paid_date` is a `date` column), so no org-noon conversion is left to get wrong. A record
     paid in several payments shows no single date; each payment carries its own. */
  const singlePayment = (standing?.payments.length ?? 0) === 1 ? standing!.payments[0] : null;
  return {
    ...BLANK_RECORD,
    description: e.description,
    category: e.category ?? '',
    budgetCategoryId: e.budgetCategoryId ?? '',
    budgetItemId: e.budgetItemId ?? '',
    amount: String(standing?.total ?? e.amount),
    notes: e.notes ?? '',
    paymentMethod: e.paymentMethod ?? '',
    paidByPlayerId: e.paidByPlayerId ?? '',
    paidDate: e.expenseType === 'tournament_payable' ? '' : (singlePayment?.paidDate ?? ''),
  };
}

/** The same, for an arrival. Shares BLANK_RECORD so the two halves of one form stay one shape. */
function formFromMoneyIn(m: RepTeamMoneyIn): typeof BLANK_RECORD {
  return {
    ...BLANK_RECORD,
    description: m.description ?? '',
    budgetCategoryId: m.budgetCategoryId ?? '',
    budgetItemId: m.budgetItemId ?? '',
    /* An arrival carries its item's NAME as well as its id — the reader joins it — so the form can
       be seeded directly. A cost cannot: `RepTeamExpense` stores ids only, and `chosenItemName`
       falls back to the library lookup for those, which is always loaded for a saved record. */
    budgetItemName: m.budgetItemName ?? '',
    amount: String(m.amount),
    notes: m.notes ?? '',
    receivedDate: m.receivedDate,
    receivedFrom: m.receivedFrom ?? '',
  };
}

/* ⚖ NOTHING ON A SAVED RECORD IS READ-ONLY ANY MORE (owner ruling 2026-08-16). This used to read a
   shared lock predicate twice — once to grey a posted figure, once to strip it out of the save —
   and both copies are gone with the rule. The server moves the team's books to match whatever it is
   given, so the form's job is to say what a change will DO, not to prevent it. */

interface MoneyPanelProps {
  params: Promise<{ orgSlug: string; teamId: string }>;
  /** Is this panel the tab currently on screen? See UnsavedChangesGuard's `interceptClicks`. */
  tabActive?: boolean;
  /** Tells the Money page whether the Balance check view is showing, so its "?" opens the bank guide there. */
  onBankView?: (on: boolean) => void;
}

/** The one Ledger tab — the whole money book (Payables→Ledger fold, 2026-08-28). Three views of
 *  one set of records: the dated register, the bills grouped, the payment schedule. The two
 *  wrapper exports this replaced (`TransactionsPanel` / `PayablesPanel`) are gone with the tab. */
export function LedgerPanel(props: MoneyPanelProps) {
  return <MoneyRecordsPanel {...props} />;
}

function MoneyRecordsPanel({
  params: paramsPromise,
  tabActive = true,
  onBankView,
}: MoneyPanelProps) {
  const params = use(paramsPromise);
  const { orgSlug, teamId } = params;
  const { assignments, loading: ctxLoading } = useCoaches();
  /** Which VIEW of the book is on screen. Seeded from this device's memory for the team (decision
   *  3); `?view=` / legacy `?tab=` deep links override it reactively below. */
  const [view, setView] = useState<LedgerView>(() => {
    try {
      const saved = typeof window !== 'undefined'
        ? window.localStorage.getItem(ledgerViewStorageKey(teamId)) : null;
      return isLedgerView(saved) ? saved : 'timeline';
    } catch { return 'timeline'; }
  });
  // Remember where the coach reads their book — same per-team pattern as the Date preset.
  useEffect(() => {
    try { window.localStorage.setItem(ledgerViewStorageKey(teamId), view); } catch { /* fine */ }
  }, [view, teamId]);
  /** ⚠ Is an OWED view on screen (bills / due)? Said ONCE and said EARLY — this was the two-tab
   *  era's `onPayables` face flag, and every branch below still reads it: the owed views render
   *  the bills list, the timeline renders the register. The NAME survives the fold on purpose —
   *  renaming 35 sites while folding them is how a subtle miss ships. */
  /* ⚠ AND THE BANK VIEW (BC7a) COUNTS HERE AS "NOT THE REGISTER" ON PURPOSE: none of the register's machinery (its read
     window, its pinned toolbar, its sticky deck) runs behind it. Its own screen replaces the toolbar's other controls, the
     strip and the list (`onBank` below), so nothing of the owed views shows either. */
  const onPayables = view !== 'timeline';
  const onBank = view === 'bank';
  // The Money page's "?" follows this view: on the Balance check it opens the bank guide (no link out of the page).
  useEffect(() => { onBankView?.(onBank); }, [onBank, onBankView]);

  const [expenses, setExpenses] = useState<RepTeamExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Structured categories (owner decision 2026-07-08: free-text retired). The picker
  // shares the budget taxonomy so Budget vs. Actual's name-match join can't misfire.
  const [categories, setCategories] = useState<BudgetCategoryWithItems[]>([]);
  /* ⚖ THE BANK VIEW'S FEE AND INTEREST DOORS (Bank check novice UX S3, A5 + ruling 6). `bankDoor`: this Record money was
     opened from "Record a bank fee" / "Record interest" — its foot says the banking-app line, and an unbudgeted word reads
     as the plain off-plan note instead of the amber warning; every other door leaves it null. `pendingWord`: the door's
     platform word, waiting for `categories` — the list is usually still empty when the intent applies (see
     `openConversationFrom`), so it is chosen LATE, below, when the list lands. A word the team can't see is dropped:
     the window keeps the description and the coach picks. Both clear with the form (`resetForm`). */
  const [bankDoor, setBankDoor] = useState<GapDoor | null>(null);
  const [pendingWord, setPendingWord] = useState<PlatformWordRef | null>(null);
  /* Which category+item pairs this team actually BUDGETED for (mig 240) — cost lines only.
     ⚠ IT EXISTS ONLY TO SAY SO AT ENTRY TIME. Nothing here is saved on the cost; the report
     derives the same answer from the same two ids. A coach filing something the plan never
     mentioned is told, in the moment, that it will appear as unplanned spending — the same honesty
     the old category warning carried, one level finer. The panel already fetched the plan, so this
     costs no extra request. */
  const [budgetLines, setBudgetLines] = useState<
    Array<{ categoryId: string | null; itemId: string | null; direction: 'in' | 'out' }>
  >([]);

  /* ── The one owed-money list (Rebuild P3; arrangement folded into `view` 2026-08-28) ──────────
     ⚠ `expandedPayable` IS GONE. It held ONE open row at a time, because the deposit/balance pair
     it revealed was tall enough that a list with every row open was the card list it replaced. The
     detail it showed is the DRAWER now (`drawerFor`), so what folds here is the opposite thing: a
     bill's own installments, several at a time, as a way of clearing what you have dealt with. */
  /** The owed list's arrangement, DERIVED from the page view — `Group by` stopped being its own
   *  control when it became two of the View pill's three options. `PayGroupBy` survives because
   *  the fold/export/band machinery below is written in its vocabulary. */
  const groupBy: PayGroupBy = view === 'due' ? 'due' : 'commitment';
  /* ⚠⚠ SEEDED WITH TWO OF FOUR, NEVER EMPTY — `MultiSelectDropdown`'s own rule is "empty means all",
     which here would open the screen on a season of settled history rather than on what is owed.
     `PAYABLE_STATUS_DEFAULT` is the shared call (same reasoning as the register's Status default),
     and it makes the control name its two choices rather than read "All" over a list that is not all. */
  const [payStatus, setPayStatus] = useState<Set<PayableRowStatus>>(
    () => new Set(PAYABLE_STATUS_DEFAULT));
  const [payItems, setPayItems] = useState<Set<string>>(new Set());
  /**
   * ⚠⚠ WHICH GROUPS ARE FLIPPED OUT OF THEIR ARRANGEMENT'S DEFAULT — not "which are shut".
   *
   * **Bills start SHUT; periods start OPEN** (owner ruling 2026-08-20, revising this same day's
   * earlier call). The first version defaulted everything open, on the argument that "a list that
   * opens folded hides the very numbers it exists to show". ⚠ That argument died with the header
   * rebuild and the note is kept so it is not re-made: a bill's header now carries its next due
   * date, what is still owing and how late it is, so folding it hides NOTHING — the coach sees one
   * clean line per bill and opens the one they came for. A PERIOD band carries only a month name
   * and a total, so folding it by default hides everything, and it would hide *which bills are
   * late* behind an Overdue heading — the most urgent thing on the screen.
   *
   * ⚠ STORED AS A FLIP, NOT AS A STATE, so a bill that arrives after a write (or after a filter
   * change) takes the arrangement's default instead of inheriting whatever the last set happened to
   * hold. No effect has to reconcile it.
   *
   * ⚠ FOR THE VISIT, NOT FOREVER. Nothing writes this to storage — a remembered fold is how a coach
   * loses a bill and blames the product. Bill keys and period keys cannot collide, so a flip made
   * in one arrangement is simply inert in the other.
   */
  const [flippedFolds, setFlippedFolds] = useState<Set<string>>(new Set());
  /** Which bill's drawer is open — the whole commitment in one panel. Every row opens it, settled
   *  or not, which is defect 3 closing. */
  /**
   * ⚖⚖ WHICH COMMITMENT THIS PANEL IS SHOWING — and it comes from the ROUTE now, not from state
   * (owner ruling 2026-08-26; a commitment is a page).
   *
   * ⚠ THE `returnToDrawerRef` BOOKKEEPING THAT USED TO LIVE HERE IS DELETED, and its deletion is
   * the point. It existed because every footer action closed the drawer to make room for its own
   * modal, so cancelling out of Edit dropped the coach on the list — and the fix was to remember
   * where they had been and put it back. That is navigation history, rebuilt by hand, because the
   * container had none. A page has it for free, browser Back included. The workaround outlived its
   * cause by four days.
   */

  /* Money coming IN (mig 243): income and money back, in one list beside the two money-out ones.
     ⚰ `derivedKeys` IS GONE (owner ruling 2026-09-08). It held the category+item rows whose actual
     comes from a drive or a sponsor, so this form could grey them and warn — a courtesy in front of
     a save-time refusal. The words themselves left the "Other money in" list, so there is nothing to
     grey, nothing to warn about, and no payload to carry: see `otherInCategories`. */
  const [moneyIn, setMoneyIn] = useState<RepTeamMoneyIn[]>([]);

  /* ── The register (money redesign P3) ──────────────────────────────────────────────────────
     The whole season's book, assembled server-side, with each row's balance already attached.
     ⚠ THE BALANCE IS NOT RECOMPUTED HERE. The screen's headline claim is that its closing balance
     IS Cash on hand, and that figure is produced by a different route from the same records — a
     second arithmetic in the browser is exactly how the two would start disagreeing by a cent on a
     screen whose entire point is that they don't. */
  const [book, setBook] = useState<{
    book: RegisterBookRow[]; todayIndex: number;
    /** What the season was HANDED on day one (mig 262) — money carried forward at Start next
     *  season. Not a row and never a row: it is where the running balance starts. */
    opening?: number;
    openingFrom?: string | null;
    cashOnHand: number; projectedBalance: number | null; orgLinked: boolean;
  } | null>(null);
  /* ⚠ MULTI-SELECT, EMPTY = ALL (owner call — "fit like QuickBooks/Excel" needed the seven pills
     to fold into one dropdown). `RegisterKind` only — 'all' isn't a kind, it's what an empty set
     already means, so there's no separate state to fall out of sync with it. */
  const [selectedKinds, setSelectedKinds] = useState<Set<RegisterKind>>(new Set());
  /** Narrowing by budget word(s), multi-select, empty = every item. Shares the balance rule with
   *  the type filter — any narrowing at all takes the Balance column away. */
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  /** ⚖ Narrowing by budget CATEGORY (owner 2026-10-07): the club's Ledger had a Category filter and this one didn't,
   *  a difference nobody had ruled; it sits left of Item, as on the club's. Multi-select, empty = every category,
   *  and it takes the Balance away like every other narrowing. */
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  /** ⚖ KEYWORD SEARCH (owner 2026-11-24, both Ledgers): words found in a row's What (name and detail), Category or
   *  Item. A narrowing like the others — it takes the Balance away and is never part of the date window. */
  const [ledgerQuery, setLedgerQuery] = useState('');
  /* ⚠⚠ ONE STATUS DROPDOWN, NOT TWO SEPARATE CONTROLS (owner call, 2026-08-19 — folded "Overdue"
     and "Include scheduled" together, matching the multi-select shape of Show/Item). Every row is
     exactly one of the three: Actual (settled), Overdue (unsettled, due date in the past),
     Scheduled (unsettled, due date still ahead). ⚠⚠ DEFAULTS TO Actual + Overdue, NOT EMPTY —
     `MultiSelectDropdown`'s own rule is "empty means all," which would silently turn Scheduled
     back on by default (a call this project already made deliberately, twice now: the date range
     keeps the everyday view a manageable size, so defaulting every unpaid row into view on top of
     that read as too much at once). See the JSX for how the dropdown reads with a non-empty
     default. */
  const [selectedStatus, setSelectedStatus] = useState<Set<RegisterStatus>>(new Set(['actual', 'overdue']));
  /* ⚠⚠ THE RANGE IS A PRESET FIRST AND DATES SECOND (the Date pill — owner-approved mockup,
     2026-08-19, replacing the two bare date pickers). `datePreset` names the window; the actual
     from/to pair is DERIVED from it (`dateRange` below), so "Last 30 days" re-anchors to today
     the way its name promises and "Whole season" widens itself as rows land — while a CUSTOM
     range stays exactly the pinned dates a coach typed (`customRange`, touched only by the
     panel's own fields). The 'around' default keeps the old behaviour to the day: 30 back /
     30 ahead, the forward half being what shows next month's scheduled commitments when the
     Scheduled status is on. Overdue rows ignore the window regardless (the memo's own rule) —
     it narrows routine history, never an open obligation.
     ⚠ THE PRESET IS REMEMBERED PER TEAM, THE DATES NEVER ARE (open call #2, decided with the
     mockup approval): a remembered preset re-anchors to today and cannot go stale; a remembered
     pinned window quietly emptying a later visit would read as "the book is broken". */
  /* The window's anchor day, FROZEN for the life of the mount — restoring the guarantee the old
     two-picker comment made ("computed once on mount — never recomputed... or the window would
     silently drift under a coach's feet"). Without it, the memo below re-sampled the clock every
     time the book reloaded, and a midnight-adjacent write on ANY money tab (they share one
     refresh signal) shifted this screen's window a day with no touch of the Date pill (/review).
     A preset therefore re-anchors per VISIT, exactly as described when the design was approved. */
  const [rangeToday] = useState(() => tournamentToday());
  /* ⚠ The saved preset is read in the INITIALIZER, not an effect — this panel never
     server-renders (`dynamic(..., { ssr: false })` in the hub page), so there is no hydration
     pass to mismatch, and seeding synchronously kills the one-frame "Around today" flash a saved
     preset painted before the restore effect could run (/review). */
  const [datePreset, setDatePreset] = useState<DateRangeSelection>(() => readSavedDatePreset(teamId));
  const [customRange, setCustomRange] = useState(() => ({
    from: addCalendarDays(rangeToday, -AROUND_WINDOW_DAYS),
    to: addCalendarDays(rangeToday, AROUND_WINDOW_DAYS),
  }));
  /* Re-seed if `teamId` ever changes WITHOUT a remount. No navigation does that today (the
     sidebar's team switcher routes through the team root, which remounts this panel) — but these
     panels carry no `key={teamId}`, the fresh-instance pattern the development pages use, so this
     effect is the fence: team B must never inherit team A's selection, least of all a 'custom'
     one that storage never holds (/review). On mount it re-sets the seeded value — a no-op. */
  useEffect(() => { setDatePreset(readSavedDatePreset(teamId)); }, [teamId]);
  /* ONE memo owns all the derived range arithmetic — the season's bounds and the effective
     window — recomputed only when the book, the selection, or the custom dates change (this
     panel re-renders per keystroke; the big filter memo below exists for the same reason).
     Bounds come from `computeSeasonBounds` (the book's own extent, so 'Whole season' can never
     crop a real row and widens itself as rows land). */
  const dateRange = useMemo(() => {
    const seasonBounds = computeSeasonBounds(book?.book ?? [], rangeToday);
    const win = datePreset === 'custom'
      ? customRange
      : resolveDateRangePreset(datePreset, rangeToday, seasonBounds);
    return { ...win, today: rangeToday, seasonBounds };
  }, [book, datePreset, customRange, rangeToday]);
  const onDateRangeChange = (
    next: { selection: DateRangePresetId } | { selection: 'custom'; from: string; to: string },
  ) => {
    setDatePreset(next.selection);
    if (next.selection === 'custom') {
      setCustomRange({ from: next.from, to: next.to });
    } else {
      try { window.localStorage.setItem(datePresetStorageKey(teamId), next.selection); } catch { /* fine */ }
    }
  };
  /* ⚠⚠ THE REAL BASE — found 2026-08-19 after the sticky column headers shipped broken AND the
     team masthead was reported overlapping this panel's own sticky rows. Every offset here used
     to start from `var(--coach-top-strip, 48px)`, a variable that belongs to a DIFFERENT shell
     (CoachPortalShell, the tournament-record route tree) and is never defined on a team page — it
     was silently falling back to a guessed 48px on every scroll. This shell (CoachesChrome) is
     `--coach-topstrip-top` (the fixed top bar) stacked under `--coach-header-h` (the team masthead,
     already measured live by CoachTeamHeader itself and published onto this panel's `<main>`
     ancestor — no new measurement needed, just the right variable name). Both default to 0px so a
     page with no masthead (or before it mounts) doesn't lose the offset entirely. */
  /* ⚖ + THE BAND (`--coach-band-h`, navigation Phase 4b, R1): Money's tab bar is pinned under the strip on a computer, so the toolbar
     and the column heads dock under IT — strip 48, band 45, toolbar, heads. 0 on a phone and on a page without one. */
  const registerStickyBase = 'calc(var(--coach-topstrip-top, 0px) + var(--coach-header-h, 0px) + var(--coach-band-h, 0px))';
  /* ⚖ The read window a row opens when it is not the coach's to edit here (Ledger Parity D3): a row another
     tab wrote, or — for someone who cannot enter money — a row the team recorded. One at a time. */
  const [readRow, setReadRow] = useState<RegisterBookRow | null>(null);
  /* ⚠ It CLOSES when its view or tab goes away, never just hides: the hub keeps this panel mounted, so a
     window left open while the coach switched to Bills or another Money tab came back on its own — and
     stale — on the way back (/review, 2026-10-02). Adjusted during render, the file's own pattern. */
  const readVisible = tabActive && !onPayables;
  const [readWasVisible, setReadWasVisible] = useState(readVisible);
  if (readVisible !== readWasVisible) {
    setReadWasVisible(readVisible);
    if (!readVisible) setReadRow(null);
  }
  /* ⚖ THE TEAM'S LISTS OPEN OVER THE LEDGER (Ledger Parity round 3, D8 + D10, owner 2026-10-02). Payees is a
     window, not a page — from Tools ('tools'), or from the payee picker inside an open bill or the money
     form ('picker'), where it stands ABOVE that form and closes back to it. Categories & items and Money
     tags open their existing windows from Tools. ⚠ All three CLOSE when the tab goes away, as the read
     window does: the hub keeps this panel mounted, and a window that only hid came back stale. */
  const [payeesFrom, setPayeesFrom] = useState<'tools' | 'picker' | null>(null);
  const [listOpen, setListOpen] = useState<'categories' | 'tags' | null>(null);
  /** The newest change made in the Payees window — a bill open under it follows its payee (`CommitmentView`). */
  const [payeeChange, setPayeeChange] = useState<{ seq: number; change: PayeeChange } | null>(null);
  const [listsWereVisible, setListsWereVisible] = useState(!!tabActive);
  if (!!tabActive !== listsWereVisible) {
    setListsWereVisible(!!tabActive);
    if (!tabActive) { setPayeesFrom(null); setListOpen(null); }
  }
  /* ⚠⚠ ONE STICKY ROW, NOT THREE (reversed 2026-08-19, reading-order ruling follow-up). This used
     to stack the Money tab row, this toolbar, and a second controls row as three independent
     sticky layers, each measured and added to the next — three seams, three places for the
     offset math to drift, which is exactly what kept happening. The tab row no longer pins on
     any tab (a shared nav bar behaving differently on one tab was a bigger inconsistency than
     this page earning its own toolbar), and the former second row's filters merged into this one
     — see the toolbar's own JSX below. What's left is ONE measured height for the column headers
     to dock under, not three summed together. */
  const toolbarRef = useRef<HTMLDivElement | null>(null);
  const [toolbarH, setToolbarH] = useState(96);
  useEffect(() => {
    if (onPayables) return;
    const el = toolbarRef.current;
    if (!el) return;
    /* ⚠ THE BREATHING ROOM BELOW THE TOOLBAR IS PADDING, NOT MARGIN, WHEN PINNED — see
       `.panelToolbar.panelToolbarSticky` in the CSS for why (margin is never painted, so an
       offset that accounted for it as extra space left a see-through gap a scrolled row showed
       through). Padding is part of the border box, so a plain measurement already includes it —
       no manual math needed here. */
    const measure = () => setToolbarH(el.getBoundingClientRect().height);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [onPayables]);
  /* ⚖ RECORD COMES DOWN WITH THE COACH (owner, 2026-10-16 — *"having to scroll all the way up the page
     to add a row"*). Once this toolbar is PINNED, the Money header's Record is under the masthead, so
     a copy of it rides in the pinned row — and only then, so the page never shows the one door twice.
     Pinned = the toolbar sitting on its dock line: `top` resolves the dock's calc() to pixels, so the
     test follows the masthead's measured height rather than a guess. Capture-phase, so it hears the
     scroll whichever box is doing it. A LAYOUT effect, so a coach coming back to Timeline from another
     view or tab never sees one painted frame of the flag the last visit left (/review, 2026-10-16). */
  const [toolbarPinned, setToolbarPinned] = useState(false);
  useLayoutEffect(() => {
    if (onPayables || !tabActive) return;
    const el = toolbarRef.current;
    if (!el) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const dock = parseFloat(getComputedStyle(el).top) || 0;
      setToolbarPinned(el.getBoundingClientRect().top <= dock + 1);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onScroll);
    };
  }, [onPayables, tabActive]);

  // One form, three answers, two modes (add / edit) — see BLANK_RECORD and EntryKind.
  const [formOpen, setFormOpen] = useState(false);
  const [formKind, setFormKind] = useState<EntryKind>('expense');
  const [formTiming, setFormTiming] = useState<CostTiming>('paid');
  /** The record being edited, or null when adding. Held whole so the locks can read its paid state. */
  const [editing, setEditing] = useState<RepTeamExpense | null>(null);
  /** The ARRIVAL being edited. Separate from `editing` on purpose: they are different records in
   *  different tables with different rules, and one nullable union would invite a reader to
   *  forget which they were holding. Exactly one of the two is ever set. */
  const [editingMoneyIn, setEditingMoneyIn] = useState<RepTeamMoneyIn | null>(null);
  const [form, setForm] = useState(BLANK_RECORD);
  const [formPayee, setFormPayee] = useState<PayeeSelection | null>(null);
  /**
   * A COMMITMENT'S SCHEDULE, 1..n dated rows (Payables Rebuild P4) — what the two-piece
   * deposit/balance editor became.
   *
   * ⚠ ITS OWN STATE, NOT A FIELD ON `form`, because it is an array and `touched()` compares flat.
   * The baseline beside it is what the discard guard measures against, through `snapshotEqual` —
   * the shared idiom for exactly this, so a structured form guards the same way as every other.
   */
  const [formPlan, setFormPlan] = useState<PlanRow[]>([{ ...BLANK_PLAN_ROW }]);
  const [formPlanOpenedWith, setFormPlanOpenedWith] = useState<PlanRow[]>([{ ...BLANK_PLAN_ROW }]);
  /**
   * Did the bill form open via the conversation's hand-off (the "What happened?" row or the
   * future-date refusal), rather than through one of the bill's own doors?
   *
   * ⚖ WHAT IT GATES (owner, 2026-08-29): a handed-off coach keeps the "What happened?" control,
   * with the bill row as its standing answer — every OTHER answer in that dropdown is revisable
   * in place, and the hand-off was the one choice a coach could not take back without Cancel
   * discarding their typing. Ruling B2 is untouched where it actually rules: the toolbar's Add a
   * bill asked no question, so it still shows none — this flag is false there.
   */
  const [billHandOff, setBillHandOff] = useState(false);
  /** The conversation showing the PLEDGE form (§135) — the money-in mirror of `billHandOff`, and
   *  it behaves identically: the "What happened?" control stays, with the pledge row as its
   *  standing answer, and picking any other answer hands back. */
  const [pledgeHandOff, setPledgeHandOff] = useState(false);
  /** The pledge's own field — a date in the FUTURE, which no other answer on this form has. */
  const [pledgeExpected, setPledgeExpected] = useState('');
  /**
   * Which scheduled piece the coach is changing or removing, and which of the two they asked for.
   *
   * ⚠ THE SCOPED DOOR IS THE DRAWER'S, NOT THE FORM'S, and the split is deliberate. The form states
   * the WHOLE plan — every row visible — so there is no question about reach and no scope to ask
   * for. This one changes ONE row and therefore has to ask how far that goes (S1–S7).
   */
  const [scopeEdit, setScopeEdit] = useState<
    { expense: RepTeamExpense; installmentId: string; mode: 'edit' | 'remove' } | null>(null);
  /* ⚖ THE `paying` STATE IS GONE WITH ITS MODAL (money centralization P2, 2026-08-23). A payment
     against a commitment is recorded in the ONE conversation now, so the fields live in `form` and
     `conv` like every other answer, and the door only has to say which bill — see
     `openRecordPayment`. What has NOT changed is the model the Payables Rebuild set: a payment is
     still its own record, POSTed to the payments sub-route, never a PATCH stamping the commitment;
     the register renders one row per payment and the commitment's standing re-reads. */
  /**
   * Which payment is waiting on a confirmation before it is undone.
   *
   * ⚖ WAS A TWO-TAP ARM, AND THE ARM WAS THE PROBLEM (owner, 2026-08-20). The first tap used to
   * re-label the button to "Undo $200.00?" and the second executed — which reads as a LABEL, not as
   * a question, so nothing on screen told a coach that their previous click had armed anything.
   * A control that changes its own text is not a confirmation; it is a control that has silently
   * changed meaning. Undo reverses real money, so it gets the same named-consequence confirmation
   * the Delete flow already uses, and for the same reason: the coach reads the figure before the
   * money moves, not after.
   */
  const [undoAsk, setUndoAsk] = useState<string | null>(null);
  const [undoBusy, setUndoBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  /* ⚠⚠ THE SAME BELT `savingRef` WEARS, for the same reason (`/review`, concurrency lens,
     2026-08-21). `undoBusy` is STATE: a second click lands before React commits the disabled
     attribute, and both DELETEs go. The server correctly refuses the second (409), but that
     error is raised on this screen's PAGE-WIDE channel — which replaces the whole list — so a
     double-tap on a SUCCESSFUL undo blanked the payables list behind "already been undone".
     A latch, not a nicer message, is the fix: the second call must never leave the browser. */
  const undoRef = useRef(false);
  const [saveError, setSaveError] = useState('');
  /**
   * WHAT THE FORM LOOKED LIKE when the last refusal was raised (owner, §80 walk 2026-08-23:
   * "Pick which player" kept glowing over a form where the player WAS picked). A refusal
   * describes one save ATTEMPT; the moment any input changes, it is stale and clears — the
   * render-phase change-guard adjustment below, the same sanctioned pattern the hub page uses.
   * Save again for a fresh verdict. Identities, not deep compares: every setter replaces.
   */
  const [saveErrorSnapshot, setSaveErrorSnapshot] = useState<{
    form: unknown; conv: unknown; plan: unknown; payee: unknown; tags: unknown; timing: unknown;
  } | null>(null);
  /** Was the last save refused for a future date? Its own flag rather than a longer sentence,
   *  because the answer needs a LINK to the commitment door and a thrown message cannot carry one. */
  const [futureDateRefused, setFutureDateRefused] = useState(false);
  /* ⚠ `marking` AND `paidPrompt` ARE GONE with the inline date prompt they served (money redesign
     P3) — see the note where `doAction` used to be. Every Mark paid opens the money form now, and
     the form has its own busy state, so a second per-row one would have been a spinner nothing
     could turn off. */

  /* Money tags — the team + org-shared expense-tag library, which tags each expense carries,
     per-form selections, the filter pill, inline re-tag, and the manager modal.

     ⚠ A TAG IS THE OCCASION A BUDGET ITEM CANNOT EXPRESS (owner ruling, money centralization
     plan §5.3): the item says WHAT KIND of cost, the tag says WHICH OCCASION — and the question
     tags exist to answer is "what did the Summer Classic actually cost us?" That sentence is the
     whole spec, and it is why the filter must always state a TOTAL: a narrowed list that makes a
     coach add the rows up themselves has not answered it. */
  const [expenseTags, setExpenseTags] = useState<RepTeamTag[]>([]);
  const [tagsByExpenseId, setTagsByExpenseId] = useState<Record<string, string[]>>({});
  /* Where each commitment stands — its plan, its payments and what that adds up to (Payables
     Rebuild P1). ⚠ THE EXPORT IS ITS ONLY READER FOR NOW: this screen is rebuilt in P3 and nothing
     rendered here reads it, but a spreadsheet that disagreed with every other money surface about
     what a part-paid bill has paid would be the one copy of the figures that leaves the product. */
  const [standings, setStandings] = useState<Record<string, CommitmentStanding>>({});
  const [formTags, setFormTags] = useState<string[]>([]);
  /** The roster, for the "Paid by" choice. Fetched once — the picker is the only reader, and an
   *  expense form on a team with no players simply offers nothing but "The team". */
  const [roster, setRoster] = useState<Pick<RepRosterPlayer, 'id' | 'playerFirstName' | 'playerLastName'>[]>([]);
  /**
   * ⚖ SEVERAL TAGS AT ONCE, EMPTY = ALL (owner call, money centralization P3, 2026-08-25). This
   * was a single `filterTagId` behind a row of one-at-a-time chips; it is now the same
   * multi-select contract every other control on this toolbar speaks, because the pill it became
   * is `MultiSelectDropdown` — and a checkbox list that only lets you tick one is a radio button
   * wearing the wrong clothes.
   *
   * ⚠ THE TAGS ARE OR-ed, NOT AND-ed. Tick Summer Classic and Fall Cup and you get the costs of
   * BOTH occasions, which is the reading the total then states. A cost carrying both tags is
   * still one row and is counted once — the match is per row, so nothing double-counts.
   *
   * ⚠ NOT PERSISTED, deliberately. Show/Status/Item and the date preset are remembered per team;
   * an occasion filter is a question a coach asks once, and a remembered one would greet them
   * with a book that silently omits most of the season. (It also keeps the deep-link debt the
   * date pill created from spreading — memory: persisted filters create deep-link debt.)
   */
  const [filterTagIds, setFilterTagIds] = useState<Set<string>>(() => new Set());

  /* ── The conversation's own state (P1 — see the block comment above CONV_BRANCH) ──────────────
     `convBranch` is the answer to "What happened?" in ADD mode; null = not answered yet, which is
     the cold open (frame A: the dropdown starts open). An EDIT never reads it — a saved record's
     kind is stated, not switchable, exactly as before. */
  const [convBranch, setConvBranch] = useState<ConversationBranch | null>(null);
  /**
   * ⚠⚠ WHAT A CONTEXT DOOR ANSWERED, STATED RATHER THAN OFFERED (owner ruling A, 2026-08-23 —
   * this SUPERSEDES frame D's "changeable like any field", which was written for the cold open).
   *
   * A door that names one RECORD locks; a door that names a SCREEN only suggests. Standing on
   * Jenny's row, switching the question to "we paid for something" and saving filed money against
   * dome rentals while nothing on the page behind the modal changed — a ghost save, and the coach's
   * only clue was that Jenny's figures had not moved.
   *
   * Rendered as ONE stated band at the top of the form — the owner's treatment ii, taken against
   * his own dropdown convention with the reason recorded: *"the items are read only anyway"*, and a
   * dropdown that cannot be opened is a control lying about itself. This is mockup 02's who-line
   * returning in the one place it makes sense, WITHOUT its "Change" hatch: the escape from a wrong
   * door is Cancel and reopen.
   *
   * ⚠⚠ `asks` IS THE PARTIAL LOCK (owner ruling, §135 walk 2026-09-03) — the door stated the event
   * and its record, and named the ONE identity question it did not answer. The DRIVE ROOM is why it
   * exists: the room names one drive, so the event and the drive are its to state, but it still has
   * to ask which player raised the money — and the all-or-nothing lock could only offer both or
   * neither. The full argument lives on `RecordMoneyIntent.lock`; the gate is `identityField`.
   */
  const [convLock, setConvLock] = useState<{ subject: string; detail?: string; asks?: IdentityQuestion } | null>(null);
  /** What the save settles with the payment (Club Tier Stage 5c: the club's hand-off) — set only by a door that names it. */
  const [convClaims, setConvClaims] = useState<RecordMoneyIntent['claims'] | null>(null);
  const [whatOpen, setWhatOpen] = useState(false);
  /** The "What happened?" field + its open list — outside-press closes the list. */
  const whatWrapRef = useRef<HTMLDivElement>(null);
  /** The field's button and its open list — the shared `useFieldMenu` places the FIXED list from the
   *  button's rect (opens below, flips above or shrinks when the room is short, follows a scroll).
   *  Fixed positioning is what lets a real dropdown float over the form without the modal's scroll
   *  region clipping it OR the modal changing size (owner, §80 walk — both were tried, both
   *  rejected on sight). The first cut here placed it by hand — always below, never checking the
   *  room — so on a short screen the list ran off the bottom of the window. */
  const whatFieldRef = useRef<HTMLButtonElement>(null);
  const whatListRef = useRef<HTMLDivElement>(null);
  useFieldMenu(whatOpen, whatFieldRef, whatListRef, () => setWhatOpen(false));
  /* ⚠ A LISTENER, NOT A BACKDROP (/review, 2026-08-23 — Medium). The first cut rendered a fixed
     full-viewport click-catcher under the list, and it swallowed the coach's actual click: aiming
     at Cancel while the list was open closed the list and did nothing else — a first-click-does-
     nothing bug on a form's own buttons. A capture-phase pointerdown that merely CLOSES (never
     preventDefault) lets that same press also reach whatever it was aimed at. */
  useEffect(() => {
    if (!whatOpen) return;
    const close = (e: Event) => {
      if (!whatWrapRef.current?.contains(e.target as Node)) setWhatOpen(false);
    };
    document.addEventListener('pointerdown', close, true);
    return () => document.removeEventListener('pointerdown', close, true);
  }, [whatOpen]);
  const [conv, setConv] = useState(BLANK_CONV);
  const [convOpenedWith, setConvOpenedWith] = useState(BLANK_CONV);
  /* Branch working data — fetched fresh each time its branch is chosen (user-triggered, so a
     write on another surface can never leave a stale picker), never on mount. ⚠ These are the
     branch's OWN reads, the same ones its home tab does; the CHOOSER's hints deliberately come
     from the hub summary instead (build prompt §2.8 — no per-open probe fan-out). */
  const [duesBook, setDuesBook] = useState<ConvDuesPlayer[] | null>(null);
  const [duesBookError, setDuesBookError] = useState('');
  const [drives, setDrives] = useState<ConvDrive[] | null>(null);
  const [drivesError, setDrivesError] = useState('');
  const [driveDetail, setDriveDetail] = useState<Record<string, ConvDriveDetail>>({});
  /** ⚠ The LEADERBOARD's own failure slot (/review, 2026-08-23 — Medium): written into
   *  `drivesError` it replaced the working drive picker with an error, and the player section
   *  sat on "Loading…" forever with no retry. Its message renders beside a Try-again link. */
  const [driveDetailError, setDriveDetailError] = useState('');
  const [clubBills, setClubBills] = useState<ConvClubBill[] | null>(null);
  const [clubBillsError, setClubBillsError] = useState('');
  /** The team's standard player-credit share, for the sponsor branch — fetched once per open so
   *  a conversation-recorded sponsor credits EXACTLY what the Fundraising door would have. */
  const [sponsorDefaultPct, setSponsorDefaultPct] = useState<number | null>(null);
  /** The sponsor branch's credit-family rows (Q16) — an ARRAY, so its own state + snapshot
   *  baseline, the formPlan idiom exactly. */
  const [convSponsorPlan, setConvSponsorPlan] = useState<SponsorCreditPlanRow[]>([]);
  const [convSponsorPlanOpenedWith, setConvSponsorPlanOpenedWith] = useState<SponsorCreditPlanRow[]>([]);
  /* The families' CURRENT payment schedules and the team's setting, for the arrangement line under
     each credited family (Sponsorship Applies To, D1–D8). Fetched once per open of the sponsor
     branch or the pledge form — GET dues/schedules, a light read; never the dues GET's whole
     position — and cleared on close like every other branch read. Until it lands the line states
     the default with no door. */
  const [convSchedules, setConvSchedules] = useState<FamilyPaymentSchedules | null>(null);
  /** The cold picker's choices (Direction A): every sponsor this season, promises first — so
   *  "which sponsor came through?" is answered from a list, and a NEW name is one option, not a
   *  separate form. Null until the branch is first opened. */
  const [convSponsors, setConvSponsors] = useState<{ id: string; name: string; stillToCome: number }[] | null>(null);
  /** The locked door's target (mig 268): the sponsor's plan, pledge and arrivals, fetched once
   *  per open so the consequence line can do the accrual arithmetic the save will do. */
  const [convSponsorTarget, setConvSponsorTarget] = useState<{
    id: string; name: string; pledged: number | null; arrived: number;
    arrivalAmounts: number[]; plan: { playerId: string; value: number; unit: 'amount' | 'percent' }[];
  } | null>(null);
  /**
   * ⚠⚠ THE GENERATION LATCH the four branch loaders bail on (/review, 2026-08-23 — High).
   * `resetForm` bumps it; a response from a PREVIOUS form session that lands after the reset (or
   * after a reopen) is dropped instead of repopulating state the reset just cleared — without
   * this, the `=== null` fetch guards then see "already loaded" and the picker silently shows a
   * dead session's figures, defeating the fetch-fresh-per-open design outright. Same disease,
   * same cure as `loadSeq`/`scheduleSeq` a screen up; a ref, because bumping must never render.
   */
  const convLoadGen = useRef(0);
  /* The bump lives HERE, not in resetForm (which the render phase can reach — see its note):
     every close path flips formOpen false, and an effect may write a ref. In-flight responses
     from the closed session bail on the stale generation. */
  useEffect(() => {
    if (!formOpen) convLoadGen.current += 1;
  }, [formOpen]);

  /* ⚖ `openCommitmentsRef` IS GONE (2026-08-27), and its headstone is the lesson. It existed for
     ONE caller — an amount suggestion applied during render — and it shipped a crash:
     *"Cannot access 'openCommitmentsRef' before initialization"*, because the ref was declared
     beside the list it mirrored, hundreds of lines BELOW the render-phase handler that read it.
     **A ref's VALUE is safe to read at any time; its BINDING is not** — moving state into a ref
     buys nothing against ordering. The suggestion it served was removed on its own merits (see
     `openConversationFrom`), which is why nothing replaced it: the fix for a value that is not
     available yet is usually not to reach harder for it. */

  // Drives the form's Details disclosure (Batch 2, P0 #8). Read on mount, so a form pre-filled
  // with a bookkeeping detail — an EDIT, most often — opens it by itself rather than hiding what
  // the coach came to change. (The deposit/balance split used to be one of these; a commitment's
  // schedule is `InstallmentPlanEditor` now and is never folded away — see the note beside it.)
  /* ⚠ `paidByPlayerId` COUNTS NOW (Money form P2). It moved inside this fold, so a saved
     out-of-pocket cost opened for editing would otherwise hide the very fact that makes it
     unusual — behind a toggle labelled as optional. It is the strongest reason a form has to open
     itself. */
  const detailsSet = Boolean(
    form.paymentMethod || form.notes || formPayee || formTags.length || form.paidByPlayerId,
  );
  /* ⚠ `editedPaidOn` IS GONE (Money form P2). It existed for one sentence under the Amount field —
     "Paid <date>. Changing this updates the team's books too" — which is now one branch of
     `consequenceLine`, reading `editing.expensePaidAt` where it is needed. A derived value kept
     alive for a paragraph that moved is how the next reader learns a rule that no longer applies. */
  /* ⚠ THE SAVED RECORD WINS when there is one. The switch is hidden while editing, so `formKind`
     could only ever go stale there — deriving from the record instead means the form cannot render
     a payable's fields for an expense (or vice versa) because a state setter was forgotten. In add
     mode `formKind` is the coach's actual choice and is authoritative. */
  const entryKind: EntryKind = editingMoneyIn
    ? (editingMoneyIn.kind === 'income' ? 'income' : 'refund')
    : editing ? 'expense'
    : formKind;
  const isMoneyInForm = entryKind !== 'expense';
  /**
   * WHICH PILL IS PRESSED, and which words the picker may offer (owner ruling 2026-08-16, mig 246).
   *
   * ⚠⚠ A REFUND SITS ON THE **EXPENSE** PILL, and this one line is where the whole tick-box design
   * holds together. The money moves IN on a refund — but the thing it is paying back is something
   * the team SPENT, so the word it is filed against is an expense word. §2's "the tick box flips
   * the direction of the money and never changes the list you choose from" is exactly this: the
   * pill decides the list, the tick decides the direction, and only `income` is on the other side.
   */
  const formSide: 'in' | 'out' = entryKind === 'income' ? 'in' : 'out';
  /**
   * The item a set of form values points at, or null.
   *
   * ⚠ ONE LOOKUP, THREE READERS (/simplify, 2026-08-16). The category→item find→find chain was
   * written out three times in this file — in the picker field, in the refund consequence sentence,
   * and in `setEntrySide` — and the third copy had already dropped one branch of the shared rule.
   * It takes the values rather than reading `form` because `setEntrySide` runs inside a functional
   * updater, where the render-scope `form` is the stale one.
   */
  const itemFor = useCallback((values: Pick<typeof BLANK_RECORD, 'budgetCategoryId' | 'budgetItemId'>) =>
    (categories.find(c => c.id === values.budgetCategoryId)?.items ?? [])
      .find(i => i.id === values.budgetItemId) ?? null,
  [categories]);
  /**
   * What the chosen item is CALLED — the form's own memory first, the library second.
   *
   * ⚠⚠ THE ORDER IS THE FIX (/review, Critical). The library lookup alone cannot name an item the
   * coach created inside this form, because the picker adds it to its own copy and this panel does
   * not reload until the save. `budgetItemName` is what the picker actually handed us, so it is
   * right in exactly the case the lookup is wrong; the lookup still covers a record opened from a
   * list, which carries ids and no name (`RepTeamExpense` stores no item name).
   */
  const chosenItemName = useCallback((values: typeof BLANK_RECORD) =>
    values.budgetItemName || itemFor(values)?.name || '',
  [itemFor]);
  /**
   * Is this description still just the item's own pre-filled name?
   *
   * ⚠⚠ THE RULE THAT DECIDES WHETHER A COACH'S TYPING SURVIVES, and it had two definitions. The
   * picker's `onChange` and `setEntrySide` each spelled it out, and they disagreed: only one
   * treated an EMPTY description as untouched. That happened not to matter because the two paths
   * clear different things — which is precisely the kind of accident that stops being true when a
   * third caller arrives.
   */
  const isItemLabel = useCallback((values: typeof BLANK_RECORD) => {
    const previousName = chosenItemName(values);
    return values.description.trim() === ''
      || (previousName !== '' && values.description.trim() === previousName);
  }, [chosenItemName]);
  /* ⚖ `setEntrySide` IS GONE (money centralization P1, 2026-08-22) — the Expense/Income pills it
     served became answers of the "What happened?" dropdown, and its one real rule (the item
     clears on a side switch, the description follows only while it is still the item's name)
     lives on verbatim inside `selectBranch`. */
  /* ⚖ THE SETTLE MODE IS GONE (Payables Rebuild P2): recording money against a commitment is the
     Record-a-payment modal (`paying`, above), which is its own door and never this form. The mode
     union shrank back to the two things this form actually does. */
  const formMode: 'edit' | 'add' = (editing || editingMoneyIn) ? 'edit' : 'add';
  const isPayableForm = editing
    ? editing.expenseType === 'tournament_payable'
    : entryKind === 'expense' && formTiming === 'payable';
  /** The one place the four-way fork is resolved; every label below reads from `copy`. */
  const formTag: FormKindTag = entryKind !== 'expense' ? entryKind : isPayableForm ? 'payable' : 'expense';
  const copy = FORM_COPY[formTag];
  /** The standing behind the record being edited — the plan and the payments the form now reads
   *  instead of the legacy columns. Undefined until the list load lands, like the list itself. */
  const editingStanding = editing ? standings[editing.id] : undefined;
  /* What the coach is told before confirming a delete. Reads the same payments the server reverses
     (lib/expense-ledger.ts), so the sentence and the outcome cannot drift apart — and on a
     part-paid commitment it quotes what was ACTUALLY paid, never the total (§27 Part D).
     ⚠ Money IN reverses the other way — deleting it LOWERS cash on hand — so it gets its own
     sentence rather than sharing the expense one with a flipped word. */
  const deletePreview = editing
    ? ledgerReversalPreview(editingStanding, editing.paidByPlayerId)
    /* ⚠ The EMPTY shape, matching the function's, not a subset of it — a fallback missing a key
       makes `deletePreview` a union and every reader of the new key a type error. Nothing is being
       deleted in this state, so every field is its zero. */
    : { amount: 0, legs: 0, owesFamily: false, owedByFamily: [] as Array<{ playerId: string; amount: number }> };
  const moneyInDeletePreview = editingMoneyIn ? moneyInReversalPreview(editingMoneyIn) : null;

  // Chunk H — the payment schedule: every money-OUT commitment in one list, by due date.
  // Player dues stay on the Dues page, where the reminders that chase them live.
  /* ⚠ THE FEED IS NOW READ FOR ITS CLUB LANE ALONE (Payables Rebuild P3). The team's own
     commitments are built here from `expenses` + `standings` — the same records the drawer reads —
     so the list and the drawer cannot disagree about what a bill has paid. What this endpoint still
     uniquely knows is what the CLUB has allocated to the team, which is not a `rep_team_expenses`
     record and has no standing. */
  const [schedule, setSchedule] = useState<ScheduleRow[] | null>(null);
  /** ⚠ SURFACED, NOT SWALLOWED. If this feed fails on a club-run team, the club's own bills are
   *  simply absent from a list that claims to hold everything the team owes — so the list says so
   *  above itself rather than quietly showing a shorter season. There is no spinner beside it: the
   *  team's own bills render from data already in hand, and a second skeleton for a lane that is
   *  empty on most teams would be chrome. */
  const [scheduleError, setScheduleError] = useState('');

  // Chunk H2 — a season of commitments arrives as a schedule far more often than one at a time.
  const [importOpen, setImportOpen] = useState(false);
  const [importMessage, setImportMessage] = useState('');
  /**
   * ⚠⚠ A REFRESH AFTER THE COACH'S OWN WRITE MAY NOT FAIL SILENTLY (/review, 2026-08-26).
   *
   * `quiet` exists so someone ELSE's write can't blank the book a coach is reading — for that,
   * keeping the last good screen is exactly right. It is the WRONG answer after the coach's own
   * save, because the screen they are keeping is the one the save just made wrong: the register
   * states outright that its closing balance IS cash on hand, and a swallowed refresh failure
   * leaves it quietly disagreeing with the money. The realistic cost is a coach who believes the
   * payment did not go through and records it a second time.
   *
   * So a post-write refresh is quiet about its SPINNER and loud about its FAILURE — this line,
   * above the book, with a way to try again. It never takes the screen: the figures below are
   * stale, not absent, and hiding them helps nobody.
   */
  const [staleAfterWrite, setStaleAfterWrite] = useState(false);
  const [seasonYear, setSeasonYear] = useState<number>(() => new Date().getFullYear());
  const [seasonOpened, setSeasonOpened] = useState<string | null>(null);

  /* ⚰ `useOverlayOpen(formOpen)` STOOD HERE (nav-hide + body-scroll-lock for the record form). The form is the one
     window now (One Window 2d), which registers with the portal's counter itself — one registration per overlay, at
     the overlay (the scope sheet's and the bill room's lesson, 2026-09-04). */

  /* What counts as typed (Chunk A, review f7-3/f7-7): a half-filled form must never close without asking.
     Dirtiness covers the combobox/tag selections too, not just the text fields.

     ⚠ WHEN EDITING, "dirty" IS MEASURED AGAINST THE SAVED RECORD, not against blank. Comparing an
     edit form to BLANK_RECORD would call every edit dirty the instant it opened — including one the
     coach opened to read and closed untouched — and the guard would cry wolf until it was ignored.

     ⚠⚠ THE BASELINE IS WHAT THE FORM OPENED WITH, not a re-derivation of it (/review, 2026-08-16).
     Re-deriving from the record was already wrong for anything an opener PRE-FILLS, and the guard
     had been crying wolf for exactly that reason: every Add form seeds today's date, and a settle
     seeds the half's amount and today's date — none of which appear in `BLANK_RECORD` or in
     `formFromExpense`, so the form read as dirty before a single keystroke. A coach opening Mark
     paid, thinking better of it and pressing Cancel got "Discard this commitment?" over a form
     they had not touched. Recording the opening state makes "dirty" mean what it says, whatever a
     future opener decides to pre-fill. */
  const [formOpenedWith, setFormOpenedWith] = useState(BLANK_RECORD);
  const formBaseline = formOpenedWith;
  const baselineTags = editing ? (tagsByExpenseId[editing.id] ?? []) : [];
  const formDirty = touched(form, formBaseline)
    // The schedule is an array, which `touched`'s flat compare cannot reach — see `snapshotEqual`.
    || !snapshotEqual(formPlan, formPlanOpenedWith)
    // Against the name the form OPENED with — the payee as it reads now (D9b), never the typed text.
    || (formPayee?.displayName ?? null) !== (editing ? expensePayeeName(editing) : null)
    || formTags.length !== baselineTags.length
    || formTags.some(id => !baselineTags.includes(id))
    // A branch's own answers (which player, which drive, which installment) are work too.
    || touched(conv, convOpenedWith)
    // The sponsor branch's credit-family rows are an array — the formPlan idiom.
    || !snapshotEqual(convSponsorPlan, convSponsorPlanOpenedWith);
  /* ⚰ `useDiscardGuard` (the second window, "Discard this expense?" · Keep editing) and `useDialogFloor` STOOD HERE.
     The form is the one window (One Window 2d, call B1): with something typed, ×, ←, Cancel, Escape and the phone's
     Back ask in its own foot, in the one sentence — never a second window over it. Its floor is the window's: Tab stays
     inside, focus returns to the door that opened it, and stacked over an open room (a drive's Record door) one Escape
     closes only this window. ⚠ The window is open on `formOpen` ALONE, never `tabActive`: it is PORTALED and on screen
     whenever it is open, including when the hub's Record button opened it while this panel sits hidden under another
     tab — gating on the tab would hide it exactly then (see the render). */

  /* A bank door's word, chosen as soon as the team's list has landed (see `pendingWord`): a render-phase adjustment, so
     the form never paints a frame with the list in and the word missing. Into the baseline too: a word the door chose
     is not the coach's typing (the discard guard's rule). Declared here, after the form's own state. */
  if (pendingWord && categories.length > 0) {
    const hit = findPlatformWord(categories, pendingWord);
    setPendingWord(null);
    if (hit && !form.budgetItemId) { // never over a word the coach has already chosen while the list was coming
      const seed = { budgetCategoryId: hit.category.id, budgetItemId: hit.item.id, budgetItemName: hit.item.name, category: hit.category.name };
      setForm(f => ({ ...f, ...seed }));
      setFormOpenedWith(f => ({ ...f, ...seed }));
    }
  }

  /* One reset, three callers (close, save, delete). It was four lines repeated at each — which is
     the shape where a fifth form field gets added to two of them and quietly persists into the next
     record opened at the third. */
  function resetForm() {
    setEditing(null);
    setEditingMoneyIn(null);
    setForm(BLANK_RECORD);
    // The guard's reference point resets with the form it describes — an opener that pre-fills
    // overwrites it a line later; anything that does not is genuinely comparing against blank.
    setFormOpenedWith(BLANK_RECORD);
    setFormPlan([{ ...BLANK_PLAN_ROW }]);
    setFormPlanOpenedWith([{ ...BLANK_PLAN_ROW }]);
    setBillHandOff(false);
    setPledgeHandOff(false);
    setPledgeExpected('');
    setFormTags([]);
    setFormPayee(null);
    setConfirmDelete(false);
    setFutureDateRefused(false);
    // The conversation's own state clears with the form — a player picked for one record must
    // not persist into the next (this function's standing rule, restated below).
    setConvBranch(null);
    setConvLock(null);
    setConvClaims(null);
    setBankDoor(null);
    setPendingWord(null);
    setWhatOpen(false);
    setConv(BLANK_CONV);
    setConvOpenedWith(BLANK_CONV);
    setConvSponsorPlan([]);
    setConvSponsorPlanOpenedWith([]);
    setConvSponsorTarget(null);
    setConvSponsors(null);
    /* Branch working data dies with the form: fetched once per OPEN (so a dues↔payout toggle —
       both read the same book — never refetches) and never carried ACROSS opens, because the
       figures move under it. ⚠ `driveDetail` especially: cached across opens, a player whose
       amount was just logged still read as unlogged on the next open (/simplify, 2026-08-23). */
    /* ⚠ The generation BUMP does not live here: resetForm is reachable from the render phase
       (the hub-press adjustment → openConversation → openAdd → here), and writing a ref from a
       render-reachable function trips the compiler's ref rule — the same reason `savingRef` is
       released in a `finally` rather than in this function. The bump is an effect on form close. */
    setDuesBook(null);
    setDuesBookError('');
    setDrives(null);
    setDrivesError('');
    setDriveDetail({});
    setDriveDetailError('');
    setClubBills(null);
    setClubBillsError('');
    setSponsorDefaultPct(null);
    setConvSchedules(null);
    /* ⚠ THE RULE THIS FUNCTION IS FOR, restated because its most recent example has just been
       deleted: state added for one row must clear here, or it persists into the NEXT record. The
       inline "when was this paid?" prompt was left out when it was added, and a coach who opened it
       on one row, added a different cost and saved found it reopened on the first row afterwards,
       holding a date they had typed before doing something else entirely (/review, 2026-08-16).
       The prompt went with the register (P3); the trap is still here for whatever is added next. */
  }

  /** Open the form to ADD, opening on whatever the current sub-tab is about (Q8). */
  function openAdd(opening: { kind: EntryKind; timing: CostTiming } = kindForFace(onPayables)) {
    resetForm();
    setFormKind(opening.kind);
    setFormTiming(opening.timing);
    /* A door that knows what it is adding opens the conversation PRE-ANSWERED (frame D): the
       "What happened?" field arrives filled, and stays editable — unless the door named one
       RECORD rather than one screen, in which case it locks (owner ruling A, 2026-08-23; see
       `convLocked`).
       ⚠ A COMMITMENT IS NOT A CONVERSATION ANSWER (owner ruling B2, 2026-08-23). Payables' Add
       is a setup form for a PLAN, and every sentence in that list describes money that moved —
       so it carries no answer at all and states its kind instead. */
    setConvBranch(opening.timing === 'payable' ? null
      : opening.kind === 'income' ? 'other-in'
      : opening.kind === 'refund' ? 'refund'
      : 'spend');
    /* An arrival is dated the day it landed, and a payment the day it left — almost always today,
       either way. Pre-filled through the ORG's clock, never the runtime's, or a coach entering
       after 8 PM Eastern gets tomorrow.
       ⚠ ONLY THE DATE THIS FORM WILL ACTUALLY SHOW. Seeding both put a paid date on the commitment
       door, which does not render one — invisible state that still counted as a change. */
    const seeded = {
      ...BLANK_RECORD,
      ...(opening.kind !== 'expense' ? { receivedDate: tournamentToday() } : {}),
      ...(opening.kind === 'expense' && opening.timing === 'paid' ? { paidDate: tournamentToday() } : {}),
    };
    setForm(seeded);
    setFormOpenedWith(seeded);
    setSaveError('');
    setFormOpen(true);
  }

  /**
   * Everything that is true of opening a SAVED record, whichever door was used.
   *
   * ⚠ ONE PLACE, TWO CALLERS (/simplify, 2026-08-16). Edit and settle repeated five identical
   * setup lines with the settle's own two dropped in the middle — which is the shape `resetForm`
   * already carries a warning about one screen up: the next field added to "open a record" gets
   * remembered in one of them and quietly persists stale state in the other. The caller supplies
   * only what actually differs: the form values, and (on a settle) what is being settled.
   */
  function openSavedRecord(e: RepTeamExpense, values: typeof BLANK_RECORD, plan?: PlanRow[]) {
    resetForm();
    setEditing(e);
    /* ⚠ THE VALUES COME IN so the form and the guard's baseline are set from ONE object. Letting
       the caller `setForm` afterwards is how a settle's pre-filled amount ended up counting as an
       unsaved change: two writes, one of them forgotten. */
    setForm(values);
    setFormOpenedWith(values);
    /* ⚠ THE SCHEDULE GOES IN THROUGH THE SAME DOOR, AND ITS BASELINE WITH IT. Setting the form and
       its guard baseline from one object is the rule this function exists for; the plan is a second
       object only because it is an array. A caller that pre-fills a row (Add an installment) passes
       it here rather than calling `setFormPlan` afterwards — two writes, one of them forgotten, is
       exactly how a pre-filled amount once counted as an unsaved change. */
    const opening = plan ?? planFromStanding(standings[e.id]);
    setFormPlan(opening);
    setFormPlanOpenedWith(opening);
    setFormTags(tagsByExpenseId[e.id] ?? []);
    /* ⚠ The payee AS IT READS NOW (Ledger Parity D9b): by its id, never only the text typed when the cost was
       entered — a renamed payee kept its old spelling here, and one with no text showed empty and saved empty. */
    const payeeName = expensePayeeName(e);
    setFormPayee(payeeName ? { payeeId: e.payeeId, payeePayer: e.payeePayer, displayName: payeeName } : null);
    setSaveError('');
    setFormOpen(true);
  }

  /** Open the form to EDIT a saved record. Type is stated, never switchable (owner ruling) — which
   *  is why `formKind` is not set here: `entryKind` derives it from the record itself. */
  function openEdit(e: RepTeamExpense) {
    openSavedRecord(e, formFromExpense(e, standings[e.id]));
  }

  /* ⚖⚖ `openAddInstallment` IS GONE (§114 walk, 2026-08-27), AND WITH IT THE LAST WAY THIS FORM
     OPENED ON A SAVED COMMITMENT.

     What it did: opened the record's own form with a blank plan row appended. That was the right
     answer while the form was a commitment's only editor — one door to the plan. Part B moved the
     bill's six fields onto the page and re-pointed the register at it, which left this button
     opening a window over six fields the page already edits so a coach could type a date and an
     amount. Adding a row is now the row itself (`addInstallmentInline`).

     ⚠⚠ THE CONSEQUENCE, STATED BECAUSE IT IS EASY TO MISS: **the shared money form is now
     CREATE-ONLY for commitments.** `openEdit` is reached only by a plain cost or an arrival on the
     register; nothing else opens this form on a saved payable. Every act on a commitment has its
     own door — the six fields on the page, `Change` / `Remove` / `Record` on a row, `Add an
     installment` under the schedule, `Delete` at the foot. If a future change needs the form to
     edit a saved commitment again, that is a decision to take deliberately, not a helper to
     reinstate: it would put a second editor back on the same six fields.
     ⚠ `Add a commitment` is untouched — a setup form of the same standing as New Fundraiser
     (standing owner ruling, P2). */

  /**
   * Record a payment (Payables Rebuild P2) — the door that replaced Mark paid.
   *
   * ⚠ THE PIECE DECIDES THE SUGGESTED AMOUNT, and it is the piece's REMAINDER, never its face
   * value: a $450 piece with $200 already on it opens asking about the $250 — pre-filling more
   * would invite a coach to confirm a figure larger than the payment they made. Opened from the
   * commitment itself (no piece), it suggests everything still owing.
   *
   * ⚠ OPENING FROM A PIECE PRE-AIMS THE OVERRIDE (R3): the coach clicked THAT installment, so the
   * pour starts there. The picker in the modal can still put it back to "wherever it's owed".
   */
  function openRecordPayment(e: RepTeamExpense, target?: { installmentId?: string | null; amount?: number }) {
    const standing = standings[e.id];
    const suggested = target?.amount ?? standing?.remaining ?? e.amount;
    setUndoAsk(null);
    /* ⚖⚖ THIS OPENS THE ONE CONVERSATION NOW (money centralization P2, 2026-08-23). It used to
       raise its own small modal — date, amount, method, note, which installment — one of the five
       money forms the project exists to merge. Every field it asked for is a field the conversation
       already asks, in the same order and the same words, and the act is the same act: "we paid for
       something", against a bill the team already owes.
       ⚠ LOCKED (owner ruling A): this door named ONE record, so the answers it arrives with are
       stated rather than offered. What stays editable is WHICH INSTALLMENT the money lands on —
       that is allocation, not identity, and a coach who clicked one piece may be paying another. */
    openConversationFrom({
      branch: 'spend',
      lock: {
        subject: e.description,
        detail: standing && standing.remaining > 0.005
          ? `${fmt(standing.remaining)} still owing · opened from the bill`
          : 'Opened from the bill',
      },
      ids: { spendExpenseId: e.id, spendInstallmentId: target?.installmentId ?? '' },
      amount: String(suggested),
    });
  }

  /* ⚖ `submitPayment` IS GONE — `saveBillPayment` is its successor, on the form's own save path
     with the form's own error channel, refusal clearing and double-submit latch. Same route, same
     body, same R6 behaviour: an over-payment saves and the sentence says so; the server does not
     compare. */

  /**
   * Remove a recorded payment — the books go back by exactly that payment's amount (R5).
   * Two taps: the first arms the button with the figure, the second sends the DELETE.
   */
  /**
   * Shut the bill panel, and take the unanswered Remove question with it.
   *
   * ⚠ THE SECOND HALF IS THE POINT. A coach who opens "Remove the $200 payment?" and then closes the
   * panel has answered nothing — leaving the flag set means the question is still hanging there the
   * next time any bill is opened, on a row they never touched. Same rule the form's reset carries:
   * state raised for one action clears when that action's surface goes away.
   */
  /** One bill, one route. ⚠ Club allocations have no page — their door is the Club tab. */
  function openBill(bill: PayBill) {
    if (bill.kind === 'org') return;
    openBillById(bill.key);
  }

  /**
   * Open one bill's room, from wherever the coach is standing.
   *
   * ⚖ THE `?from=` ORIGIN PARAM RETIRED WITH THE SECOND TAB (fold, 2026-08-28); the `backTo` label
   * it fed retired with the PAGE (Phase C). A room opens over the list the coach is already
   * reading and closes back onto it, so there is nothing left to name or to return to — which is
   * what the code's own note about that label being "a fragility" was pointing at.
   * ⚠ IT SETS THE ADDRESS AND NOTHING ELSE. The `section=ledger` this used to force is already
   * where the coach is standing; forcing it again would move a coach who opened a bill from the
   * register's own row onto a different view of the tab.
   */
  function openBillById(expenseId: string) {
    setFocusBillId(expenseId);
  }

  /**
   * Leave a bill's room for the list behind it.
   *
   * ⚠ THE BILL IS GONE BY THE TIME THIS RUNS — a room addressing a record that no longer exists is
   * an empty overlay, reached by the coach's own successful action. Closing reveals the Ledger,
   * which was mounted underneath the whole time.
   */
  function leaveBillPage() {
    setFocusBillId(null);
  }

  /**
   * Close the record form.
   *
   * ⚠ ONE HELPER, SIX CALLERS. `setFormOpen(false); resetForm();` was written out at the discard
   * guard, at four save paths and at the delete — so a seventh close path added later would have
   * drifted. The pair had already come apart once in this file's history.
   *
   * ⚠ IT NO LONGER RESTORES ANYTHING. It used to put the commitment drawer back, because these
   * modals had replaced it; over a PAGE there is nothing to restore — closing the modal reveals the
   * page that was there all along.
   */
  function dismissForm() {
    setFormOpen(false);
    resetForm();
  }

  /** Confirmed — actually reverse it. The question is asked in the panel; this only does the work. */
  async function undoPayment(e: RepTeamExpense, payment: AppliedPayment) {
    if (undoRef.current) return;          // see `undoRef` — a second tap must not reach the server
    undoRef.current = true;
    setUndoBusy(payment.id);
    try {
      const res = await roomWrite(
        `/api/coaches/${orgSlug}/teams/${teamId}/expenses/${e.id}/payments/${payment.id}`,
        { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not undo the payment');
      setUndoAsk(null);
      await refreshAfterWrite();
    } catch (err: any) {
      /* ⚠ NOT `setError` (/review, 2026-08-26). This is the one WRITE on the screen that reported
         itself through the panel-wide LOAD error, which had two consequences: it replaced the whole
         register with "Failed to load…" over a failed undo, and — now that a winning load clears
         that state — any background re-read could wipe the message before the coach read it. The
         import line is the honest home for it: it says its piece above the book without taking it. */
      setImportMessage(err.message);
      setUndoAsk(null);
    } finally {
      undoRef.current = false;
      setUndoBusy(null);
    }
  }

  /** The same door for an arrival. Its kind is stated too — income and money back are not two
   *  labels on one event, so switching between them is a delete and a re-add. */
  function openEditMoneyIn(m: RepTeamMoneyIn) {
    resetForm();
    setEditingMoneyIn(m);
    const values = formFromMoneyIn(m);
    setForm(values);
    setFormOpenedWith(values);
    setSaveError('');
    setFormOpen(true);
  }

  /* ── The conversation's doors and branches (P1) ─────────────────────────────────────────── */

  /** The hub's Record button — nothing answered, the "What happened?" field showing "Choose…".
   *  ⚠ The list does NOT start open (owner ruling 2026-08-23, §80 walk — superseding frame A's
   *  "the dropdown starts open"): seen live, the wall of eight options bursting open read as
   *  heavier than the drawing; the sentences are one tap away behind the field.
   *  ⚠ COMPOSES `openAdd` rather than re-writing its opening sequence — `openSavedRecord`'s own
   *  warning is the reason: a second hand-rolled opener is where the next seeded field quietly
   *  goes stale (/simplify altitude, 2026-08-23). What this layers on top: the question starts
   *  UNANSWERED, and BOTH dates seed (into the baseline too — a seed the guard doesn't know
   *  about is a wolf-cry) because no branch has said which date matters yet. */
  function openConversation() {
    openAdd({ kind: 'expense', timing: 'paid' });   // seeds paidDate=today into form + baseline
    const today = tournamentToday();
    setForm(f => ({ ...f, receivedDate: today }));
    setFormOpenedWith(b => ({ ...b, receivedDate: today }));
    setConvBranch(null);
  }

  /**
   * Pre-answer part of the branch — into the form AND into the discard guard's baseline.
   *
   * ⚠⚠ BOTH STORES, ALWAYS, AND THAT IS WHY THIS IS A FUNCTION (/simplify, altitude lens
   * 2026-08-23). A pre-answer is not the coach's typing: written only to `conv`, it reads as an
   * unsaved change and the discard guard asks "discard this?" over a form nobody has touched —
   * the wolf-cry `formOpenedWith` carries its own warning about. Three call sites were each
   * doing the pair by hand and each re-explaining why; a fourth that set only `conv` would look
   * exactly like the other three and be wrong.
   */
  function prefillConv(patch: (c: typeof BLANK_CONV) => typeof BLANK_CONV) {
    setConv(patch);
    setConvOpenedWith(patch);
  }

  /**
   * "Raising for" opens on the Sponsorship shelf's standard word — on BOTH sponsor branches.
   *
   * ⚠ PRE-FILLED, NEVER ASKED (owner ruling 2026-09-08): the coach does not have to answer it, only
   * change it. A render-phase adjustment through `prefillConv`, the idiom the club branch's
   * single-bill pre-answer already uses — mirrored into the discard baseline so the product
   * answering does not read as the coach typing, and re-applied on re-entry because `selectBranch`
   * clears the branch's questions.
   *
   * ⚠ ONE FUNCTION, TWO BRANCHES. "A sponsor came through" and "A sponsor promised us money" both
   * create a sponsor and both need the same opening word; written out twice it was the same three
   * lines 450 lines apart, with nothing to tell a maintainer fixing one that the other existed.
   */
  function prefillSponsorRaisingFor() {
    if (conv.sponsorBudgetItemId) return;
    const fallback = defaultRaisingFor(categories, 'sponsor');
    if (fallback?.itemId) {
      prefillConv(c => ({
        ...c,
        sponsorBudgetItemId: fallback.itemId!,
        sponsorBudgetItemName: fallback.itemName,
        sponsorBudgetCategoryName: fallback.categoryName,
      }));
    }
  }

  /**
   * Open the conversation the way a DOOR asked for it (money centralization P2).
   *
   * ⚠ COMPOSES `openConversation` + `selectBranch` rather than re-implementing either. Every door
   * in the product now lands here, so the branch's own loaders, the date seeding and the frame-C
   * carry-across cannot diverge between "pressed Record" and "pressed Record on Jenny's row".
   *
   * ⚠ THE PRE-ANSWERS GO IN AFTER `selectBranch`, WHICH RESETS THEM. That ordering is the whole
   * function: `selectBranch` clears the branch's questions by design (frame C — a player picked for
   * a dues receipt must never pre-answer which item a cost files under), so a door's own answers
   * are written on top of the reset, never before it.
   *
   * ⚠ AND INTO THE BASELINE TOO. A pre-answer is not the coach's typing — leaving it out of
   * `convOpenedWith` makes the discard guard cry wolf on a form nobody has touched, which is the
   * exact trap `formOpenedWith` carries its own warning about.
   */
  function openConversationFrom(intent: RecordMoneyIntent | null) {
    openConversation();
    if (!intent) return;
    /* ⚠ A HAND-OFF DOOR NAMES NO BRANCH (§135). "+ Pledge" opens this same conversation on the
       promise form; with a lock the answer is stated and there is nothing to select away to, which
       is the ONLY difference between that door and picking the same answer inside Record. */
    if (intent.handOff === 'pledge') handOffToPledgeForm();
    else if (intent.branch) selectBranch(intent.branch);
    if (intent.lock) setConvLock(intent.lock);
    if (intent.ids) {
      /* ⚠ `sponsorNewName` is NOT a conv key — it maps onto the picker's own two ("new" +
         the typed name) rather than riding the spread, or a stray property lands in conv. */
      const { sponsorNewName, ...ids } = intent.ids;
      prefillConv(c => ({
        ...c,
        ...ids,
        ...(sponsorNewName !== undefined ? { sponsorPicked: 'new', sponsorName: sponsorNewName } : {}),
      }));
      // The drive branch's leaderboard is fetched when a drive is CHOSEN; a door that already
      // chose one has to ask for it, or the player list never arrives.
      if (ids.driveId && !driveDetail[ids.driveId]) void loadDriveDetail(ids.driveId);
      // The sponsor record page's locked door (mig 268): fetch the target's plan + pledge +
      // arrivals so the consequence line can run the same accrual the save will.
      if (ids.sponsorId) void loadSponsorTarget(ids.sponsorId);
    }
    if (intent.amount !== undefined) {
      setForm(f => ({ ...f, amount: intent.amount! }));
      setFormOpenedWith(f => ({ ...f, amount: intent.amount! }));
    }
    /* A door's other pre-answers (the club's hand-off, Stage 5c: the day it came, how, a note) go in like the amount —
       into the baseline too, so a form nobody touched never asks "discard this?". */
    if (intent.prefill) {
      const { receivedDate, paidDate, method, note, description, word, bankDoor: door } = intent.prefill;
      const seed = {
        ...(receivedDate ? { receivedDate } : {}), ...(paidDate ? { paidDate } : {}), ...(note !== undefined ? { notes: note } : {}),
        ...(description !== undefined ? { description } : {}),
      };
      setForm(f => ({ ...f, ...seed }));
      setFormOpenedWith(f => ({ ...f, ...seed }));
      if (method && (DUES_PAYMENT_METHODS as readonly string[]).includes(method)) {
        prefillConv(c => ({ ...c, duesMethod: method as DuesPaymentMethod }));
      }
      // The bank view's fee / interest door (S3): its word is chosen once the list lands (`pendingWord`).
      if (word) setPendingWord(word);
      if (door) setBankDoor(door);
    }
    if (intent.claims) setConvClaims(intent.claims);
    /* ⚖⚖ A DOOR THAT NAMES A BILL DOES **NOT** SUGGEST AN AMOUNT, and this was built the other way
       first and taken back out (2026-08-27). The idea was to mirror `spendLeadGroup.onPick`, which
       fills the bill's whole remaining when a coach picks it by hand. Two things killed it:

       · **It could not work reliably.** This runs during RENDER, on the FIRST render of the
         Transactions panel — which pressing Record may itself be what mounts — so the commitments
         list is usually still empty at that instant and there is no remaining to read. Reaching for
         it through a ref to dodge the ordering is what put *"Cannot access 'openCommitmentsRef'
         before initialization"* on a coach's screen. The BILL pre-fills fine without any of that:
         `prefillConv` stores the id, and the picker resolves the name the moment its list lands.

       · **It was the wrong figure anyway.** `onPick`'s suggestion is the whole bill's remainder. A
         coach standing on a bill and pressing Record is usually paying ONE installment — so the
         helpful-looking default is the one most likely to be wrong, and a pre-filled figure invites
         confirmation. The per-row `Record` is the door that knows which piece, and it suggests that
         piece's remainder; this one is deliberately the row's minus the precision, so it names the
         bill and asks for the figure. */
  }

  /** Fetch the branch's working data — the same reads its home tab does, on demand.
   *  ⚠ Every loader captures the generation FIRST and bails before ANY setState if the form has
   *  since been reset — see `convLoadGen`. */
  async function loadDuesBook() {
    const gen = convLoadGen.current;
    setDuesBookError('');
    setDuesBook(null);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/dues`);
      const data = await res.json().catch(() => ({}));
      if (gen !== convLoadGen.current) return;
      if (!res.ok) throw new Error(data.error ?? 'Could not load the dues book');
      setDuesBook(((data.players ?? []) as Array<{
        player: RepRosterPlayer; outstanding: number; payableNow: number;
        credits?: Array<{
          id: string; description: string | null; creditType: string;
          creditDate: string; amount: number; paidBack?: number;
        }>;
      }>).map(row => ({
        id: row.player.id,
        name: formatPlayerLastFirst(row.player),
        outstanding: row.outstanding,
        payableNow: row.payableNow,
        /* ⚠ FORGIVENESS IS NOT ON THE LIST, and the server says so too. A forgiven balance is debt
           relief the team GAVE, never money it holds — offering it here would be a button the save
           refuses. Two doors, one rule (`selectPayback`, `payoutCeiling`). */
        debts: (row.credits ?? [])
          .filter(c => c.creditType !== 'forgiven')
          .map(c => ({
            id: c.id,
            description: (c.description ?? '').trim() || 'Credit',
            creditType: c.creditType,
            creditDate: c.creditDate,
            standing: Math.round((c.amount - (c.paidBack ?? 0)) * 100) / 100,
          }))
          .filter(d => d.standing > 0.005),
      })));
    } catch (e: any) {
      if (gen === convLoadGen.current) setDuesBookError(e.message);
    }
  }

  async function loadDrives() {
    const gen = convLoadGen.current;
    setDrivesError('');
    setDrives(null);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers`);
      const data = await res.json().catch(() => ({}));
      if (gen !== convLoadGen.current) return;
      if (!res.ok) throw new Error(data.error ?? 'Could not load the drives');
      // Running drives only: a sponsor is not a drive, and the entries writer refuses a
      // finished one — offering it would be a refusal wearing a picker.
      setDrives(((data.fundraisers ?? []) as Array<{
        id: string; name: string; kind?: string; isActive?: boolean;
        budgetCategoryName?: string | null; budgetItemName?: string | null;
      }>).filter(f => (f.kind ?? 'fundraiser') !== 'sponsor' && f.isActive !== false)
        .map(f => ({
          id: f.id,
          name: f.name,
          /* "Fundraising · Merchandise sales" — the shelf and the word, the way every other money
             surface prints a filing. Null on a legacy drive, which simply shows no note. */
          raisingFor: raisingForFiling(f),
        })));
    } catch (e: any) {
      if (gen === convLoadGen.current) setDrivesError(e.message);
    }
  }

  async function loadDriveDetail(driveId: string) {
    const gen = convLoadGen.current;
    setDriveDetailError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers/${driveId}/entries`);
      const data = await res.json().catch(() => ({}));
      if (gen !== convLoadGen.current) return;
      if (!res.ok) throw new Error(data.error ?? 'Could not load the drive');
      setDriveDetail(prev => ({
        ...prev,
        [driveId]: {
          rebatePercent: Number(data.fundraiser?.playerRebatePercent ?? 0),
          /* ⚠ THE SERVER SUMS IT NOW (mig 287). This used to unwrap a single `entry` object, which
             the route could only serve while the database guaranteed one row per player. */
          players: ((data.players ?? []) as Array<{
            playerId: string; playerName: string; logged: number | null;
          }>).map(p => ({
            playerId: p.playerId,
            playerName: p.playerName,
            logged: p.logged === null || p.logged === undefined ? null : Number(p.logged),
          })),
        },
      }));
    } catch (e: any) {
      if (gen === convLoadGen.current) setDriveDetailError(e.message);
    }
  }

  async function loadClubBills() {
    const gen = convLoadGen.current;
    setClubBillsError('');
    setClubBills(null);
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/allocations`);
      const data = await res.json().catch(() => ({}));
      if (gen !== convLoadGen.current) return;
      if (!res.ok) throw new Error(data.error ?? "Could not load the club's bills");
      const owed: ConvClubBill[] = [];
      for (const s of (data.splits ?? []) as Array<{
        id: string; allocationDescription: string; eventBill?: unknown;
        installments: Array<{ id: string; amount: number; credited?: number; dueDate: string; paidAt: string | null; sentAt: string | null }>;
      }>) {
        for (const inst of s.installments ?? []) {
          // Still the team's to pay: not received, and not already SENT (Club Tier Stage 3a).
          if (!inst.paidAt && !inst.sentAt) {
            // A team's bill for event tickets offers what is left to send, after its credit notes (part 3, mig 638), and never a
            // line credit covers whole (the server would refuse it).
            const due = s.eventBill ? clubInstallmentDue({ amount: inst.amount, credited: inst.credited ?? 0 }) : inst.amount;
            if (s.eventBill && due <= 0) continue;
            owed.push({
              splitId: s.id, installmentId: inst.id, eventBill: !!s.eventBill,
              description: s.allocationDescription, amount: due, dueDate: inst.dueDate,
            });
          }
        }
      }
      owed.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      setClubBills(owed);
      /* ⚠ The one-owed PRE-SELECT does not live here any more (/review, 2026-08-23): written from
         a resolve callback it could land after the coach had switched branches, merging a club key
         into another branch's working state — inert only because nothing else read it, which is an
         invariant nothing enforced. It is a render-phase adjustment in the club body now, which
         also re-preselects when the coach leaves the branch and comes back. */
    } catch (e: any) {
      if (gen === convLoadGen.current) setClubBillsError(e.message);
    }
  }

  async function loadSponsorDefaults() {
    const gen = convLoadGen.current;
    const settings = await fetchAccountingSettings(orgSlug, teamId);
    if (gen !== convLoadGen.current) return;
    // A failed read falls back to 0% — the server forces 0 without a player anyway, and the
    // consequence line states the credit before saving, so nothing is silently invented.
    const pct = settings?.defaultPlayerCreditPercent ?? 0;
    setSponsorDefaultPct(pct);
    // PRE-FILLED, NOT GOVERNED — the same seeding the Fundraising door does, mirrored into the
    // baseline so a prefill never counts as the coach's typing. Only into an untouched plan.
    const seeded = [{ playerId: '', value: String(pct), unit: 'percent' as CreditUnit }];
    setConvSponsorPlan(p => (p.length === 0 ? seeded : p));
    setConvSponsorPlanOpenedWith(p => (p.length === 0 ? seeded : p));
  }

  async function loadFamilySchedules() {
    const gen = convLoadGen.current;
    try {
      const next = await fetchFamilyPaymentSchedules(orgSlug, teamId);
      if (gen === convLoadGen.current) setConvSchedules(next);
    } catch { /* the line falls back to the default wording with no door */ }
  }

  /** The cold picker's list: name + what each promise still has to come, promises first. */
  async function loadConvSponsors() {
    const gen = convLoadGen.current;
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers`);
      if (!res.ok) return;
      const data = await res.json();
      if (gen !== convLoadGen.current) return;
      const rows = ((data.fundraisers ?? []) as { id: string; kind?: string; name: string; stillToCome?: number }[])
        .filter(f => f.kind === 'sponsor')
        .map(f => ({ id: f.id, name: f.name, stillToCome: Number(f.stillToCome) || 0 }))
        .sort((a, b) => (b.stillToCome > 0.005 ? 1 : 0) - (a.stillToCome > 0.005 ? 1 : 0) || a.name.localeCompare(b.name));
      setConvSponsors(rows);
    } catch { /* the picker shows its loading line until a retry lands */ }
  }

  /** The locked door's target (mig 268): plan + pledge + arrivals, for the accrual consequence. */
  async function loadSponsorTarget(sponsorId: string) {
    const gen = convLoadGen.current;
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers/${sponsorId}/entries`);
      if (!res.ok) return;
      const data = await res.json();
      if (gen !== convLoadGen.current) return;
      const arrivalAmounts: number[] = (data.sponsorArrivals ?? []).map((a: { amount: number }) => Number(a.amount));
      setConvSponsorTarget({
        id: sponsorId,
        name: data.fundraiser?.name ?? '',
        pledged: data.pledgedAmount != null ? Number(data.pledgedAmount) : null,
        arrived: arrivalAmounts.reduce((s, a) => s + a, 0),
        arrivalAmounts,
        plan: (data.sponsorCreditPlan ?? []).map((p: { playerId: string; value: number; unit: string }) => ({
          playerId: p.playerId, value: Number(p.value), unit: p.unit === 'amount' ? 'amount' as const : 'percent' as const,
        })),
      });
    } catch { /* the consequence degrades to the generic sentence; the save still lands */ }
  }

  /**
   * Answer (or re-answer) "What happened?" — the field is the change control (frame B).
   *
   * What survives a switch and what resets is the spec's own rule (frame C, binding): amount,
   * date, how and note stay; the branch's OWN question resets — a player picked for a dues
   * payment must never pre-answer which item a cost files under. The mig 246 item rule carries
   * over from the pills it replaced: an item cannot survive a SIDE switch.
   */
  function selectBranch(next: ConversationBranch) {
    setWhatOpen(false);
    /* ⚠⚠ THIS EARLY RETURN READS THE RENDER CLOSURE, NOT THE QUEUED VALUE, and a door's reopen
       depends on an invariant nothing enforces (/review, 2026-08-23 — Low, no live trigger).
       `openConversationFrom` calls `openConversation()` (which QUEUES `setConvBranch`) and then
       calls this synchronously, so `convBranch` here is whatever the last COMMIT held. The reopen
       only fires when `!formOpen`, and every path in this file that clears `formOpen` pairs it
       with `resetForm()`, which nulls `convBranch` in the same batch — so "form closed ⇒ branch
       null" holds and `next === convBranch` can never be true at a door.
       ⚠ IF A FUTURE CLOSE PATH SKIPS `resetForm()`, this returns early at a door whose branch
       happens to match: `convLock` would be set while `convBranch` stayed stale, the lock band
       would not render, and Save would refuse with "Choose what happened first" over a form the
       coach believes the row already answered. Keep every close going through `resetForm`. */
    if (next === convBranch) return;
    /* ⚖ THE SPONSOR HAND-OFF IS GONE (owner UX ruling 2026-08-23, §80 walk). It closed the
       conversation, navigated the tab underneath, and opened a different modal that re-asked
       "what is this?" — the question the coach had just answered. The sponsor records INLINE now,
       through the SAME creation POST the Fundraising door uses (the plan's "no second sponsor
       writer" rule was about writers, not about which form calls the one that exists). */
    const prev = convBranch;
    setConvBranch(next);
    // The bank view's fee / interest door (S3) described THIS branch: once the coach picks another, its banking-app line
    // and plain off-plan note no longer apply. (Opened from the door, `openConversationFrom` sets it again right after.)
    setBankDoor(null);
    /* A refusal about the unanswered question ("Choose what happened first.") must not outlive
       the answer — it read as a live error over a fully-filled form (owner, §80 walk). Any save
       refusal clears here: the form under it has materially changed either way. */
    setSaveError('');
    if (next === 'spend') setFormKind('expense');
    else if (next === 'refund') setFormKind('refund');
    else if (next === 'other-in') setFormKind('income');
    // mig 246 — the pill rule, restated for the dropdown: a side switch clears the item, and the
    // description follows only while it is still the item's own name.
    const prevSide = ledgerSideOf(prev);
    const nextSide = ledgerSideOf(next);
    if (prevSide && nextSide && prevSide !== nextSide) {
      setForm(f => ({
        ...f,
        budgetCategoryId: '', budgetItemId: '', budgetItemName: '', category: '',
        description: isItemLabel(f) ? '' : f.description,
      }));
    }
    // Frame C: the target's date field inherits the one already typed (or today), into the
    // BASELINE too when the baseline had none — a carried date is not the coach's typing.
    // One transform, both stores: the inheritance rule must not exist twice.
    const today = tournamentToday();
    const seedDates = <T extends { receivedDate: string; paidDate: string }>(o: T): T => ({
      ...o,
      receivedDate: o.receivedDate || o.paidDate || today,
      paidDate: o.paidDate || o.receivedDate || today,
    });
    setForm(seedDates);
    setFormOpenedWith(seedDates);
    // The branch's own question resets — and "how" carries INTO an enum branch when the typed
    // method is one of the five (a coach who wrote "cheque" on the cost keeps it on the dues
    // receipt; anything unmatched stays behind rather than being silently coerced).
    const typedMethod = form.paymentMethod.trim().toLowerCase();
    const matched = (DUES_PAYMENT_METHODS as readonly DuesPaymentMethod[])
      .find(t => DUES_PAYMENT_METHOD_LABEL[t].toLowerCase() === typedMethod);
    setConv(c => ({
      ...BLANK_CONV,
      duesMethod: (next === 'dues' && matched) || c.duesMethod,
      payoutMethod: (next === 'payout' && matched) || c.payoutMethod,
    }));
    // Fetched once per OPEN (resetForm clears these on close) — a dues↔payout toggle reads the
    // same book and costs nothing; a failed load stays null, so re-picking the branch retries.
    // `loadDriveDetail` guards itself the same way at its call site.
    if ((next === 'dues' || next === 'payout') && duesBook === null) void loadDuesBook();
    if (next === 'drive' && drives === null) void loadDrives();
    if (next === 'club' && clubBills === null) void loadClubBills();
    if (next === 'sponsor' && sponsorDefaultPct === null) void loadSponsorDefaults();
    if (next === 'sponsor' && convSponsors === null) void loadConvSponsors();
    if (next === 'sponsor' && convSchedules === null) void loadFamilySchedules();
  }

  /**
   * Hand the coach out of the conversation and into the BILL form, keeping their typing.
   *
   * ⚖⚖ TWO CALLERS, ONE PATH (owner, fold round 3, 2026-08-28 — option C): the future-date
   * REFUSAL (where this code was born, money centralization P2) and the picker's "Not paid yet"
   * row, which is the same hand-off promoted to a front door. ⚠ THE GUARDRAIL IS RULING B
   * (2026-08-23) AND IT STANDS AMENDED, NOT REVERSED: the conversation itself still never creates
   * unpaid money — no fork, no in-modal schedule editor riding a "has it been paid?" question.
   * What it may do is HAND OFF, visibly: the modal retitles to "Add a bill", states "nothing
   * moves today", and the coach is told they have changed acts. The old fork failed because a
   * record could BECOME unpaid mid-entry without the coach noticing; a hand-off cannot fail that
   * way because the whole window announces the change.
   *
   * Carries the work across rather than restarting it: the item, the amount and the description
   * are the same facts either way, and a typed date becomes the DUE date (from the refusal it was
   * always a future date; from the picker it is whatever the coach meant, editable on the row).
   * ⚠⚠ THE AMOUNT AND DATE LAND ON THE SCHEDULE'S FIRST ROW, because that is the only home a
   * bill has for either since Payables Rebuild P4 — this function used to write them into a
   * `dueDate` field P4 had deleted, so the carry it promised was silently false: the bill form
   * opened with a blank schedule and the typed figures nowhere (found 2026-08-29 building the
   * way back; the refusal's "your amount... come(s) with you" sentence was wrong the whole time).
   * ⚠⚠ THE PAYEE AND THE TAGS TRAVEL TOO (/review, 2026-08-16) — they live in their own state,
   * not in `form`, and the original hop dropped them: the commitment saved with no payee, on a
   * record that exists to say what the team owes and to whom.
   * ⚠ `paidByPlayerId` rides along in the spread but is inert: the bill branch neither renders
   * nor sends it. ⚖ `convBranch` still does not travel (ruling B) — but the hand-off is
   * REVERSIBLE now (owner, 2026-08-29): `billHandOff` keeps the "What happened?" control on the
   * bill form with the bill row as its standing answer, and picking any other answer goes back
   * through `handBackFromBillForm`, the mirror of this function.
   * ⚠ The dirty-check baseline stays BLANK: everything here is work the coach typed, so walking
   * away SHOULD ask before discarding.
   */
  /**
   * ⚰⚰ `handOffToPledge` IS GONE (owner ruling, §135 walk 2026-09-03), and with it the whole
   * cross-panel pledge wire. It closed the conversation, switched the tab underneath and opened a
   * different sheet — the shape the §80 walk had already rejected once for the sponsor branch
   * ("it re-asked the question the coach had just answered"), rebuilt for the promise.
   *
   * The promise is an ANSWER now, in the same list as everything else, and it transforms this form
   * in place. Below is the transform and its mirror — exactly the pair the bill row has.
   *
   * ⚠ WHAT TRAVELS: the sponsor's typed name and the amount, because neither field is touched.
   * Nothing else can — a pledge has no method and no date-received, and its date is in the FUTURE,
   * which is why `pledgeExpected` is its own field rather than a reuse of any date on `form`.
   */
  function handOffToPledgeForm() {
    setPledgeHandOff(true);
    setConvBranch(null);
    setWhatOpen(false);
    if (convSchedules === null) void loadFamilySchedules();
  }

  /**
   * The way BACK out of the pledge form, into any other answer — the twin of
   * `handBackFromBillForm`. This is what replaced the pledge sheet's "Record it instead" link:
   * switching is picking a different answer now, like every other row in the list.
   *
   * ⚠ The expected-by date is dropped on purpose: it is a promise's field, and no other answer has
   * anywhere to put a date that has not happened yet.
   */
  function handBackFromPledgeForm(target: ConversationBranch) {
    setPledgeHandOff(false);
    setPledgeExpected('');
    selectBranch(target);
  }

  /**
   * The cold sponsor branch's first answer — WHICH sponsor (Direction A, 2026-08-29): an existing
   * sponsor (its target is then loaded for the accrual consequence), or a new one this cheque
   * creates.
   *
   * ⚰ THE PROMISE ROW IS GONE FROM HERE (owner ruling, §135 walk 2026-09-03). It sat in this list
   * on the reasoning that the eight-answer cap forbade a ninth sentence — but the cap governs the
   * two MONEY groups, and the promise belongs to neither: nothing came in. It is a row in
   * "Not paid yet" now, beside the bill, where a coach never has to answer *"a sponsor came
   * through"* in order to say that one has not.
   */
  function pickSponsor(v: string) {
    setConv(c => ({ ...c, sponsorPicked: v, sponsorId: v && v !== 'new' ? v : '', sponsorName: '' }));
    if (v && v !== 'new') void loadSponsorTarget(v);
  }

  function handOffToBillForm() {
    const carried = { ...form, amount: '', paidDate: '' };
    const seedRow: PlanRow = (form.paidDate || form.amount)
      ? { date: form.paidDate, amount: form.amount, auto: false }
      : { ...BLANK_PLAN_ROW };
    const carriedPayee = formPayee;
    const carriedTags = formTags;
    resetForm();
    setFormKind('expense');
    setFormTiming('payable');
    setForm(carried);
    setFormPlan([seedRow]);
    setFormPayee(carriedPayee);
    setFormTags(carriedTags);
    setBillHandOff(true);
    setFormOpen(true);
  }

  /**
   * The way BACK out of a handed-off bill form, into the conversation (owner, 2026-08-29): the
   * exact mirror of `handOffToBillForm`. Every other "What happened?" answer is revisable in
   * place; this makes the bill answer revisable too, instead of Cancel-and-retype.
   *
   * What travels: the schedule's first meaningful row returns as the payment's amount and date —
   * ⚠ a FUTURE date stays behind, because money that moved cannot have moved tomorrow (carrying
   * it would trip the refusal that offers the bill form back: a loop). `selectBranch` then owns
   * everything it always owns — kind, date seeding, the side-switch item rule, branch loads.
   * The item, description, payee, tags and notes never left `form`, so they simply stay.
   */
  function handBackFromBillForm(target: ConversationBranch) {
    const row = formPlan.find(r => r.date || r.amount) ?? formPlan[0];
    const rowDate = row?.date ?? '';
    setFormTiming('paid');
    setBillHandOff(false);
    setForm(f => ({
      ...f,
      amount: row?.amount || f.amount,
      paidDate: rowDate && rowDate <= tournamentToday() ? rowDate : '',
    }));
    setFormPlan([{ ...BLANK_PLAN_ROW }]);
    selectBranch(target);
  }

  /**
   * Submit a branch that writes through its HOME TAB's route (dues receipt, drive amount, club
   * settlement, payout). Called from `saveRecord`'s try block, so a thrown refusal lands on the
   * same error channel as every other save. ⚠ NO new arithmetic here: amounts go to the writer
   * exactly as typed, and every derived figure on screen afterwards comes from the re-read.
   */
  /**
   * Pay down a bill the team already owes (money centralization P2, owner ruling C2).
   *
   * ⚠ THE SAME WRITER THE BILL'S OWN DOOR USES — the payments sub-route, one POST, identical body.
   * That is what makes this a different DOOR onto one act rather than a second way to record a
   * payment: the server applies the money oldest-piece-first unless the override names one, an
   * over-payment saves and is stated (R6), and the register derives the row exactly as it would
   * have from the Payables face. No new arithmetic lives here.
   *
   * ⚠ THE METHOD IS THE FREE-TEXT ONE. A commitment payment has always stored typed methods and
   * the shared combobox seeds it with the same five words the enum branches offer — the one-method
   * -list ruling was about what is OFFERED, not about converting a column.
   */
  async function saveBillPayment() {
    const amount = parseFloat(form.amount);
    if (isNaN(amount) || amount <= 0) throw new Error('Enter a valid amount');
    if (!form.paidDate) throw new Error('Enter the day the money left.');
    const res = await fetch(
      `/api/coaches/${orgSlug}/teams/${teamId}/expenses/${conv.spendExpenseId}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          paidDate: form.paidDate,
          method: form.paymentMethod.trim() || null,
          note: form.notes.trim() || null,
          installmentId: conv.spendInstallmentId || null,
          /* ⚠⚠ THE ANSWER THE FORM HAD ALREADY BEEN COLLECTING AND THROWING AWAY (money
             centralization P4). `renderPaidBy()` has drawn an editable roster picker on this branch
             since P1 — inside the fold whose own label reads "More — paid by, payee, tags, notes" —
             and this body did not carry it, so a coach could name a family, press Save, and be told
             by the consequence line that the team's cash left. A ghost save of exactly the shape
             owner ruling A (2026-08-23) condemned.
             ⚠ NULL WHEN THE BILL ITSELF NAMES A PAYER: the cost's own answer already claims every
             payment against it, the field renders as a stated fact rather than a question, and the
             server refuses a second answer that disagrees. */
          paidByPlayerId: payingBill?.expense.paidByPlayerId ? null : (form.paidByPlayerId || null),
        }),
      });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not record the payment');
    /* ⚖ THE ROOM'S HISTORY FOLD OPENS ITSELF FOR THIS BILL (plan §4). A payment recorded from the
       room lands in a fold that is closed by default, so without this the coach's own act appears
       to have produced nothing. Stamped with the bill, not a bare flag: recording on one must not
       throw the next bill's history open when the walk arrives there. */
    if (conv.spendExpenseId) setPaidThisSession(conv.spendExpenseId);
    dismissForm();
    await refreshAfterWrite();
  }

  async function saveConversationBranch() {
    const amount = parseFloat(form.amount);
    if (convBranch === 'dues') {
      if (!conv.duesPlayerId) throw new Error('Pick which player the payment is for.');
      if (isNaN(amount) || amount <= 0) throw new Error('Enter a valid amount');
      if (!form.receivedDate) throw new Error('Enter the day the money arrived.');
      /* ⚠ Record is for money that has already moved (QA §123 Phase C). The spend branch's
         refusal reads `form.paidDate`; this branch runs on `form.receivedDate`, which is why it
         was never covered. The server refuses too — one sentence, lib/money-date-guards.ts. */
      const duesFutureRefusal = futureReceivedDateRefusal(form.receivedDate, 'payment');
      if (duesFutureRefusal) throw new Error(duesFutureRefusal);
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/players/${conv.duesPlayerId}/dues-payments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount,
            receivedDate: form.receivedDate,
            method: conv.duesMethod,
            note: form.notes.trim() || null,
            // The club's hand-off this receipt settles (Stage 5c). The door's lock keeps the player the one it named; the
            // server checks the hand-off's team, player, season and state again.
            ...(convClaims?.handoffId ? { handoffId: convClaims.handoffId } : {}),
          }),
        });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not record the payment');
    } else if (convBranch === 'drive') {
      if (!conv.driveId) throw new Error('Pick which drive the money came from.');
      if (!conv.drivePlayerId) throw new Error('Say who raised it — a player, or the whole team.');
      if (isNaN(amount) || amount <= 0) throw new Error('Enter a valid amount');
      if (!form.receivedDate) throw new Error('Enter the day the money arrived.');
      // The same grammar as the dues branch above (Phase C) — the third money-in door, kept in
      // step in the same pass rather than left behind for a third release.
      const driveFutureRefusal = futureReceivedDateRefusal(form.receivedDate, 'drive entry');
      if (driveFutureRefusal) throw new Error(driveFutureRefusal);
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/fundraisers/${conv.driveId}/entries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            /* ⚠ AN EXPLICIT null IS "the whole team" — the server distinguishes it from a MISSING
               field, because "I did not say" and "nobody in particular" are different answers and
               only one of them is a coach's. The sentinel never leaves the browser. */
            playerId: conv.drivePlayerId === WHOLE_TEAM_ANSWER ? null : conv.drivePlayerId,
            amountRaised: amount,
            receivedDate: form.receivedDate,
            notes: form.notes.trim() || null,
          }),
        });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not log the amount');
    } else if (convBranch === 'club') {
      const bill = (clubBills ?? []).find(b => `${b.splitId}:${b.installmentId}` === conv.clubInstallmentId);
      if (!bill) throw new Error('Pick which installment to settle.');
      /* The one tap, exactly as the Club tab's "We've sent it" sends it: NO body — the server records
         the team SENT it today (Club Tier Stage 3a; the club confirms it received) and derives the
         amount. Session 2 draws the window that asks the day, how and the reference. */
      const res = await fetch(bill.eventBill
        // A team's bill for event tickets says it was sent at its own door (part 2b), the same bare tap.
        ? `/api/coaches/${orgSlug}/teams/${teamId}/event-bills/${bill.splitId}`
        : `/api/coaches/${orgSlug}/teams/${teamId}/allocations/${bill.splitId}/installments/${bill.installmentId}`,
        // Part 3 (mig 638): the amount the coach read goes with it; a bill the club changed meanwhile is refused, not recorded.
        bill.eventBill
          ? { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expectCents: Math.round(bill.amount * 100) }) }
          : { method: 'PATCH' });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not settle the installment');
    } else if (convBranch === 'sponsor') {
      if (isNaN(amount) || amount <= 0) throw new Error('Enter a valid amount');
      if (!form.receivedDate) throw new Error('Enter the day the money arrived.');
      /* ⚠ THE FOURTH MONEY-IN DOOR (owner-raised 2026-08-30, walking §122). Phase C wired the dues
         and drive branches and its own header called the drive "the third money-in door" — there
         are four, and this was the one left open: the arrivals route refused a future date while
         this form still offered one, so a coach filled the whole thing in and learned on save. A
         foreseeable refusal must be shown, not discovered (§118). The picker now caps too; this is
         the belt, because a typed date can still get past a `max`. */
      const sponsorFutureRefusal = futureReceivedDateRefusal(form.receivedDate, 'sponsor cheque');
      if (sponsorFutureRefusal) throw new Error(sponsorFutureRefusal);
      if (conv.sponsorId) {
        /* An ARRIVAL against an existing sponsor (mig 268) — the record page's locked door. The
           stored credit plan earns as the money lands; this branch only says what came and when. */
        const res = await fetch(
          `/api/coaches/${orgSlug}/teams/${teamId}/fundraisers/${conv.sponsorId}/arrivals`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              amount,
              receivedDate: form.receivedDate,
              method: conv.sponsorMethod || null,
              notes: form.notes.trim() || null,
            }),
          });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not record the arrival');
      } else {
        if (conv.sponsorPicked !== 'new') throw new Error('Pick which sponsor came through.');
        if (!conv.sponsorName.trim()) throw new Error('The sponsor needs a name.');
        const plan = sharesFromRows(convSponsorPlan);
        const problem = creditPlanProblem(plan, amount);
        if (problem) throw new Error(problem);
        /* The SAME creation POST the Fundraising door submits — status received (this branch is
           "came through"; a pledge stays on Fundraising), dated and methodized (mig 268), with
           the credit PLAN exactly as that door takes it. */
        const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kind: 'sponsor',
            name: conv.sponsorName.trim(),
            description: form.notes.trim() || null,
            sponsorStatus: 'received',
            sponsorAmount: amount,
            receivedDate: form.receivedDate,
            method: conv.sponsorMethod || null,
            // Which Sponsorship line it is raising for (mig 285) — the same field the sponsor's own
            // room edits later, and the server re-checks the shelf whatever is sent.
            budgetItemId: conv.sponsorBudgetItemId || null,
            creditPlan: plan,
            tagIds: formTags,
          }),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not record the sponsor');
      }
    } else if (convBranch === 'payout') {
      if (!conv.payoutPlayerId) throw new Error('Pick which family to pay back.');
      if (conv.payoutCreditIds.length === 0) throw new Error('Pick what you are paying back.');
      if (!form.paidDate) throw new Error('Enter the day the money left.');
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/players/${conv.payoutPlayerId}/dues-payouts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          /* ⚠ NO AMOUNT SENT. The server sums the ticked debts itself (owner ruling R5) — a
             number from here could only ever disagree with what it computes, and it refuses a
             disagreement rather than reconciling it. */
          body: JSON.stringify({
            creditIds: conv.payoutCreditIds,
            paidDate: form.paidDate,
            method: conv.payoutMethod,
            note: form.notes.trim() || null,
          }),
        });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not record the payout');
    }
    dismissForm();
    await refreshAfterWrite();
  }

  // Which SEASON is on screen — the team's LIVE one, always. `page.capabilities` are that
  // season's. ⚠ `page.canWrite()` is GONE (2026-08-18): it folded read-only into every write
  // flag, and a closed season no longer renders this screen at all, so a capability check is
  // just a capability check.
  const seasonSearchParams = useSearchParams();
  /* ⚰ `const router = useRouter()` STOOD HERE AND WAS DELETED (Phase C). It existed for the two
     `router.push`es that opened and closed the bill's PAGE; `useRoomAddress` owns the address now,
     and it `replace`s rather than pushes so opening a record never stacks a history entry.
     ⚠ IT IS BACK FOR ONE THING ONLY, AND NOT THAT ONE (2026-09-06): a CLUB bill's row leaves this
     tab entirely for the Club tab, which no room address on this screen can reach. It `push`es on
     purpose — that IS a navigation, and Back should return the coach to the Ledger they left.
     ⚠ Do not reach for it to open a TEAM bill: that is a room over this list and belongs to
     `useRoomAddress`, for every reason the paragraph above gives. */
  const router = useRouter();
  /**
   * ⚠⚠ ADDRESSED BY `?bill=`, A ROOM OVER THE LEDGER — not a page beside the hub, and not a
   * sub-view that replaces the list either (List · Room · Question Phase C, 2026-09-02 D4).
   *
   * The first build of this gave a commitment its own ROUTE, on the reasoning that every other
   * coach record with children has one — a game, a practice, a player, a lineup. **That read the
   * wrong neighbours.** Money went deliberately the OTHER way on 2026-08-14: one fundraiser used to
   * be a standalone page and was pulled back INTO the hub as `?fundraiser=`, because leaving the
   * hub "took the tab row, the archive chip and the Import door with it — the last such exception
   * in Money". A commitment page would have re-created precisely what that sweep removed.
   *
   * Everything the page shape was chosen FOR survives: it is still a URL, so a link is shareable
   * and the schedule may grow as long as it likes. What Phase C adds back is the list — the Ledger
   * stays mounted BEHIND the room, filters and scroll intact.
   *
   * ⚠⚠ THIS FILE IS THE ONE WRITER OF `?bill=`, THROUGH THE HOOK. Its own `searchParams` read and
   * its two `router.push`es retired here: `useRoomAddress` replaces rather than pushes (opening and
   * closing a record must not stack history entries) and preserves every sibling param. The key is
   * on the hub's `ONE_SHOT_KEYS`, and `tests/unit/room-address-keys-guard.test.ts` fails the build
   * if a SECOND file ever reads it — the 2026-08-26 "mounted twice" defect, which is also why the
   * paragraph below still matters.
   *
   * ⚠ THE TWO-EDITORS HAZARD THIS USED TO GUARD IS STRUCTURALLY GONE (fold, 2026-08-28).
   * Before the fold, Transactions and Payables were two mounted instances of this component
   * reading one `?bill=` URL — so an invisible second copy of the bill's editor ran its own
   * autosave timers against the same record (Part B's defect fix gated it to one face). One tab,
   * one instance: the guard's cause retired with the second mount. If a second instance of this
   * panel is ever mounted again, that hazard comes straight back — re-read Part B (2026-08-26).
   */
  const [focusBillId, setFocusBillId] = useRoomAddress('bill');
  // The View pill's writer (`?view=`): the READ is `wantedView` below, so only the setter is used here.
  // A view press also drops `?filter=` / `?scheduled=`: they name register controls and force the timeline on a reload
  // (the effects below), so an address that kept them would name a view the screen does not show (/review S2).
  const [, setViewInAddress] = useRoomAddress('view', VIEW_PRESS_DROPS);
  const drawerFor = focusBillId;
  const page = useCoachSeasonPage(orgSlug, teamId);
  const assignment = assignments.find(a => a.teamId === teamId);
  const base = `/${orgSlug}/coaches/teams/${teamId}`;
  const canWriteMoney = (page.capabilities?.money === 'write');
  /** The record form offers Delete: an edit the coach may write, never a commitment (its Delete is its page's, Part B). */
  const formOffersDelete = formMode === 'edit' && canWriteMoney && editing?.expenseType !== 'tournament_payable';
  // The team's OWN money tags (org-shared ones are managed by the org admin, not here).

  /* ── The hub's Record button reaches this form here (P1) ────────────────────────────────────
     ⚠ THE TRANSACTIONS FACE ALONE listens — both faces are instances of this one component, and
     two listeners would open two modals over each other. Render-phase adjustment on a change
     guard (the React-sanctioned derive-from-prop pattern the hub page itself uses) rather than an
     effect: the open must not lag a paint behind the press. A press while the form is ALREADY
     open is swallowed deliberately — resetting under the coach would discard their half-entered
     record with no guard. */
  /* A stale refusal clears the moment the form under it changes — render-phase adjustment on a
     change guard. Every field setter replaces its object, so identity inequality IS "the coach
     edited something since the refusal". */
  if (saveError && saveErrorSnapshot && (
    saveErrorSnapshot.form !== form || saveErrorSnapshot.conv !== conv
    || saveErrorSnapshot.plan !== formPlan || saveErrorSnapshot.payee !== formPayee
    || saveErrorSnapshot.tags !== formTags || saveErrorSnapshot.timing !== formTiming
  )) {
    setSaveError('');
    setSaveErrorSnapshot(null);
  }

  const recordSignal = useRecordMoneySignal();
  const [handledRecordNonce, setHandledRecordNonce] = useState(0);
  // `canWriteMoney` is defense-in-depth (/review 2026-08-23): today the nonce's only producer is
  // the hub's write-gated button, but this component shouldn't stay correct only by that fact.
  /* ⚠ A PRESS ARRIVING WHILE A FORM IS ALREADY OPEN IS DELIBERATELY DROPPED (/review, 2026-08-23).
     The nonce is marked handled either way, so the request does not fire later, out of the context
     it was made in. What it protects is bigger than what it costs: reopening would reset a form the
     coach has half filled, and because this modal PORTALS out of the (possibly hidden) panel, an
     open form is on screen in front of them — so a press that does nothing is a press aimed past a
     window they can see and close. Do not "fix" this into a queue. */
  /* ⚠ The `face === 'transactions'` gate is gone with the second instance (fold, 2026-08-28):
     there is exactly one listener now, so the two-modals-over-each-other hazard it prevented
     cannot occur. The conversation opens from any view — the modal portals out regardless. */
  if (recordSignal && recordSignal.openNonce > handledRecordNonce) {
    setHandledRecordNonce(recordSignal.openNonce);
    // The intent is read at the SAME nonce it was raised with — one object, so a door's branch and
    // its ids can never arrive on different renders and half-answer the form.
    if (!formOpen && canWriteMoney) openConversationFrom(recordSignal.intent);
  }
  /**
   * ⚠⚠ WHAT "OTHER MONEY IN" MAY BE FILED AGAINST — the typed words, and nothing else (owner
   * ruling 2026-09-08, mockup 8aa1e633 screen C).
   *
   * THE REMOVAL IS THE MODEL. Fundraising and Sponsorship words are filled in from the Fundraising
   * tab now, so they are not offered here at all — not blocked, not greyed, not warned about:
   * simply absent. What that deletes with it is the whole apparatus that used to stand in for this
   * one filter — an amber note that read like advice over a live Save, a server 409 repeating the
   * same sentence as an error, and a "carry me there" design that was drawn and dropped. **There is
   * nothing to refuse because there is nothing to pick.** The first question of the conversation
   * already routes fundraising money to its own answer.
   *
   * ⚠ THE FILTER IS THE WORD'S OWN SOURCE, never a list of names. A coach's word on the Fundraising
   * shelf is born `fundraiser` (mig 285), so it leaves this list on the day it is created without
   * anybody maintaining anything.
   *
   * ⚠⚠ EXCEPT THE ROW ALREADY CHOSEN, WHICH IS THE PICKER'S OWN LOAD-BEARING RULE ("a saved
   * record's own word must never fall out of the list it is displayed in"). A LEGACY income record
   * — one written before this release, when the words were still offered — must stay editable: its
   * amount, its date and its note are all correctable, and a picker that answered "nothing
   * selected" would let an ordinary edit silently strip the item off the row. The server agrees:
   * it refuses only a record being MOVED onto a derived word, never one already sitting there.
   *
   * ⚠ EMPTY CATEGORIES ARE DROPPED, so the list never shows a heading with no rows under it — the
   * platform Fundraising shelf disappears entirely rather than becoming an empty group.
   */
  const otherInCategories = useMemo(() => categories
    .map(c => ({
      ...c,
      items: c.items.filter(i =>
        i.direction !== 'in' || i.actualSource === 'typed' || i.id === form.budgetItemId),
    }))
    .filter(c => c.items.length > 0),
  [categories, form.budgetItemId]);

  /**
   * The sponsor branch's "Raising for", as the picker's own shape — assembled from what the branch
   * stored, never looked up again.
   *
   * ⚠⚠ IT USED TO SCAN `categories` FOR THE ID, AND THAT WAS THE DEFECT. A word created inside the
   * picker exists only in the picker's own local list until this panel's next full reload, so the
   * scan missed and the field blanked itself the moment a coach added their own sponsorship word.
   * Holding the two names beside the id costs two flat strings `touched()` can compare and removes
   * the lookup entirely.
   */
  const sponsorRaisingFor = useMemo<BudgetItemSelection | null>(() => (
    conv.sponsorBudgetItemId
      ? {
        categoryId: '', categoryName: conv.sponsorBudgetCategoryName,
        itemId: conv.sponsorBudgetItemId, itemName: conv.sponsorBudgetItemName,
        suggestedAmount: null,
      }
      : null
  ), [conv.sponsorBudgetItemId, conv.sponsorBudgetItemName, conv.sponsorBudgetCategoryName]);

  /** The category+item pairs this team budgeted for — rebuilt only when the plan reloads, not on
   *  every keystroke in the open form (the form's state lives in this same component). */
  const plannedPairs = useMemo(() => ({
    out: new Set(budgetLines.filter(l => l.direction === 'out').map(l => taxonomyKey(l.categoryId, l.itemId))),
    in:  new Set(budgetLines.filter(l => l.direction === 'in').map(l => taxonomyKey(l.categoryId, l.itemId))),
  }), [budgetLines]);
  const tagById = new Map(expenseTags.map(t => [t.id, t]));

  /** One request per URL per revision, across both money faces — see the provider. */
  const sharedRead = useSharedMoneyRead();

  /**
   * ⚠⚠ MONOTONIC REQUEST SEQUENCES — THE LAST RESPONSE TO ARRIVE MUST NOT WIN (/review, 2026-08-17).
   *
   * Every write on this screen reloads TWICE: once explicitly, and once more because bumping the
   * money revision re-fires the load effect. That has always been true here (the pre-P3 code did
   * `await load(); bumpMoneyRevision();` — same two loads, opposite order), and it was survivable
   * while a load only refreshed a sub-list. The register made it the WHOLE SCREEN, so the symptom
   * changed: a coach marking two commitments paid a few seconds apart can have the first write's
   * slower response land after the second's, and **the payment they just made reverts to Scheduled
   * in front of them** until something else refreshes it.
   *
   * The fix is the one this portal already uses one file over (`MoneyNextThirtyDays`): stamp each
   * call, and let a response that is no longer the newest drop on the floor. It costs nothing and
   * it makes "which answer wins" a fact rather than a race.
   *
   * ⚠ A ref, not state — bumping a counter must never itself cause a render.
   */
  const loadSeq = useRef(0);
  const scheduleSeq = useRef(0);

  /* ⚠ `quiet` RE-READS KEEP THE LAST GOOD SCREEN (UX review 2026-08-26) — the same rule the Dues
     panel already documents, and this face needed it more. Everything below the toolbar sits inside
     one `{loading ? …}` ternary, so a loud reload flashes the WHOLE register — every row, the
     running balance, the filters — back to "Loading…" and in again. Every write here reloads TWICE
     (see `refreshAfterWrite`), so recording one expense did that to the coach twice in a row.
     Quiet swallows its own failure too: stale-but-good beats blanking the book a coach is reading
     because someone else's write bumped the revision. */
  /** Resolves TRUE only if this call is the one that wrote the screen. A quiet load swallows its
   *  own failure, so its caller is the only thing left that can notice one — see `staleAfterWrite`.
   *  A superseded load resolves false too: it did not write the screen either. */
  const load = useCallback(async (quiet = false): Promise<LoadOutcome> => {
    const seq = ++loadSeq.current;
    if (!quiet) { setLoading(true); setError(''); }
    try {
      /* ⚠⚠ THE THREE SHARED READS GO THROUGH `sharedRead`, WHICH IS THE OTHER HALF OF P1'S
         `/simplify` FINDING (money plan §10 P1, deferred to here). Transactions and Payables are two
         mounted instances of this component, so `/expenses`, `/budget-items` and `/budget-plan` ran
         TWICE for a coach who opened both — and thereafter every save re-ran all six, for the rest
         of the session. The provider now collapses them to one request per URL per revision, and a
         bump is what clears it, so the cache can never be staler than the screen already was.

         ⚠ THE OTHER TWO STAY ON A PLAIN FETCH, deliberately. The arrivals and the register have
         exactly ONE caller — this panel, whose Timeline view renders both — so there is nothing to
         share with, and putting them in a shared cache would only make them harder to re-read on
         their own. The register is also the heaviest read on the screen: it touches every money
         table the season has. (Since the fold they load unconditionally: one instance serves all
         three views, and the Timeline is the default landing for a first visit anyway.) */
      const [res, catRes, planRes, inRes, bookRes] = await Promise.all([
        sharedRead(`/api/coaches/${orgSlug}/teams/${teamId}/expenses`),
        sharedRead(`/api/coaches/${orgSlug}/budget-items?teamId=${teamId}`),
        sharedRead(`/api/coaches/${orgSlug}/teams/${teamId}/budget-plan`),
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/money-in`),
        fetch(`/api/coaches/${orgSlug}/teams/${teamId}/register`),
      ]);
      /* ⚠ EVERY BODY IS READ BEFORE ANYTHING IS WRITTEN, so the staleness check below has exactly
         one place to sit. Reading a body is another await, and a guard with awaits after it guards
         only the statements it happens to precede. */
      const inData = inRes?.ok ? await inRes.json() : null;
      const bookData = bookRes ? await bookRes.json().catch(() => ({})) : null;

      /* ⚠⚠ FROM HERE DOWN IS THE WRITING, AND ONLY THE NEWEST LOAD MAY DO IT. A slower earlier
         response landing last is how a payment a coach just made reverts to Scheduled in front of
         them. Bailing here also skips the `finally`'s spinner reset — correct, because the newer
         load owns the spinner now — see the `finally`, which a `return` here still runs.

         ⚠⚠ IT SAYS `superseded`, NOT `false`, AND THE DIFFERENCE IS A FALSE ALARM A COACH READ
         (found in the §114 walk, 2026-08-27). `refreshAfterWrite` turns a falsy answer into
         "Your change was saved, but these figures could not be refreshed" — a real and useful
         warning when a re-read FAILS, and a lie when it was merely overtaken. Two writes close
         together are enough: the second load bumps the sequence, the first returns here, and its
         `setStaleAfterWrite(true)` can land AFTER the winner's `setStaleAfterWrite(false)` — so the
         banner sticks over figures that are perfectly current.
         It was survivable while every write went through a modal, because two saves a second apart
         were rare. **Part B's autosave made overlapping re-reads the normal case**, and the banner
         appeared on a page where nothing had gone wrong. A superseded load is not a failure: it is
         a load that correctly declined to write, and something newer is already doing the job. */
      if (seq !== loadSeq.current) return 'superseded';

      if (!res.ok) throw new Error((res.data.error as string) ?? 'Failed to load');
      const data = res.data as {
        expenses?: RepTeamExpense[]; expenseTags?: RepTeamTag[];
        tagsByExpenseId?: Record<string, string[]>;
        standings?: Record<string, CommitmentStanding>;
      };
      setError(''); // a winning load that succeeded means there is no error any more — see the convention
      setStaleAfterWrite(false);
      setExpenses(data.expenses ?? []);
      setExpenseTags(data.expenseTags ?? []);
      setTagsByExpenseId(data.tagsByExpenseId ?? {});
      setStandings(data.standings ?? {});
      /* Best-effort, like the taxonomy beside it: a money-in read that fails must not blank the
         expenses list a coach came here for. The tab shows its own empty state instead. */
      if (inData) {
        setMoneyIn(inData.moneyIn ?? []);
      }
      /* ⚠ NOT BEST-EFFORT. The other reads here decorate a list; this one IS the list. A silent
         failure would render an empty book on a team with a season of money in it — the worst
         possible answer on a screen a coach opens to reconcile their books. */
      if (bookRes) {
        if (!bookRes.ok) throw new Error(bookData?.error ?? 'Failed to load the register');
        setBook(bookData);
      }
      if (catRes.ok) {
        setCategories((catRes.data.categories as BudgetCategoryWithItems[]) ?? []);
      }
      if (planRes.ok) {
        const planData = planRes.data;
        const plan = planData.plan as RepBudgetPlan | undefined;
        /* ⚠ BOTH DIRECTIONS NOW (mig 243). This used to drop money-in lines, which was correct
           while they carried no category or item; they carry both from this release, and an income
           entry needs the same "is this in your plan?" honesty a cost gets. The direction comes
           from `isFundingKind`, never a literal — the whole-tree guard, and the reason a fourth
           kind will reach this line for free. */
        setBudgetLines((plan?.lines ?? []).map(l => ({
          categoryId: l.categoryId,
          itemId: l.itemId,
          direction: isFundingKind(l.lineKind) ? 'in' as const : 'out' as const,
        })));
        if (typeof planData.seasonYear === 'number') setSeasonYear(planData.seasonYear);
        setSeasonOpened(typeof planData.seasonOpened === 'string' ? planData.seasonOpened : null);
      }
      return 'ok';
    } catch (e: any) {
      if (!quiet && seq === loadSeq.current) setError(e.message ?? 'Failed to load expenses.');
      return 'failed';
    } finally {
      /* ⚠⚠ ONLY THE WINNING LOAD MAY CLEAR THE SPINNER, and the note above the `seq` bail used to
         claim this block was skipped by it. It is not — a `return` inside `try` still runs
         `finally`. So a superseded load switched the screen from "Loading…" to "done" having
         written NOTHING, and the coach got the full "Nothing on the books yet" empty state —
         headline, teaching copy, Add Expense and Add Income — for a beat before the real register
         replaced it (owner, UX review 2026-08-26). Two loads race on every mount under StrictMode
         and after every write, so this fired constantly. Same guard the Dues, Club and Roster
         loaders already carry. `quiet` means "don't SHOW a spinner", never "leave one hanging". */
      if (seq === loadSeq.current) setLoading(false);
    }
    // `sharedRead` is stable from the provider. (The `face` dep left with the prop — every fetch
    // runs unconditionally now that one instance serves all three views.)
  }, [orgSlug, teamId, sharedRead]);

  /** The tag drawer changed the library — quiet re-read so the open form's chips rename in
      place. Hook-wrapped so the refs lint can see it is an event handler, never render-invoked. */
  const refreshTagLibrary = useCallback(() => { void load(true); }, [load]);

  // Re-read (never remount) when the hub's Import menu commits payables while this panel is
  // mounted but off-screen — an in-progress expense form on another tab must survive it.
  const moneyRevision = useMoneyRevision();
  /**
   * ⚠ THIS SCREEN'S WRITES MAKE THE REST OF MONEY STALE, and it was not saying so (/review,
   * concurrency lens). The hub keeps every visited tab MOUNTED behind `display:none`, and Budget
   * vs. Actual and the Budget Plan only re-read when this revision changes — so a coach who read
   * the report, came here, recorded a $500 income entry and switched back saw the old Season net
   * until a hard reload. The Fundraisers panel has bumped this since sponsors shipped, for exactly
   * the same reason; the money form simply never joined it.
   *
   * ⚠ It covers COSTS as well as arrivals, which closes the same pre-existing gap: an expense
   * marked paid changes the report just as much as an arrival does.
   */
  const bumpMoneyRevision = useBumpMoneyRevision();
  useEffect(() => { load(); }, [load]);
  /* ⚠ THE SHARED HOOK, NOT `moneyRevision` IN THE DEPS (UX review 2026-08-26). Listing the
     revision beside `load` fired a SECOND full load on mount — which is what made the empty-state
     flash above reachable — and turned every outside write into a loud reload.
     `useOnMoneyRevisionBump` skips the mount revision by VALUE (StrictMode-safe; its own header
     explains why a boolean latch is not), and a bump is by definition someone else's write, so it
     re-reads quietly. */
  const quietReload = useCallback(() => { void load(true); }, [load]);
  useOnMoneyRevisionBump(quietReload);

  // The roster behind "Paid by" — fetched the first time the Add Expense form opens, not on
  // every mount (the same lazy rule this panel already applies to the schedule tab, and the
  // payee picker to its own search). Best-effort: a failure just means the picker offers only
  // "The team", never a broken form.
  /* ⚠⚠ GATED ON `entryKind`, NEVER THE RAW `formKind` (/review, 2026-08-16 — High). `formKind` is
     written only by `openAdd` and the refund tick, and `resetForm` deliberately leaves it alone —
     so it goes STALE the moment a coach opens Add Income, cancels, and then edits a cost. The
     effective kind of a saved record is `entryKind`, derived from the record itself.
     The stale gate meant the roster never loaded for the rest of that session, and this release is
     what made it visible: the consequence line names the family from `roster`, so an out-of-pocket
     cost read "the team owes that family" in the one sentence built to say WHICH household. */
  useEffect(() => {
    if (!formOpen || entryKind !== 'expense' || roster.length > 0) return;
    fetch(`/api/coaches/${orgSlug}/teams/${teamId}/roster`)
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const players = Array.isArray(d?.players) ? d.players : [];
        setRoster(players.filter((p: { status?: string }) => !p.status || p.status === 'active'));
      })
      .catch(() => {});
  }, [formOpen, entryKind, roster.length, orgSlug, teamId]);

  // The schedule is its own fetch (no window, paid rows included) and only runs when the coach
  // opens that tab — the other two tabs shouldn't pay for a list they aren't showing.
  const loadSchedule = useCallback(async () => {
    // Its own sequence, for the reason spelled out over `loadSeq` — this list is reloaded twice per
    // write as well, and it is the one screen whose entire job is to be current.
    const seq = ++scheduleSeq.current;
    setScheduleError('');
    try {
      /* ⚠ `lanes=org_payables` — ASK FOR THE ONE LANE WE READ (/simplify, altitude lens). The dues
         lane was never parsed here, and the team lane is `getCommitmentStandings` run a second time
         for an answer this panel already holds. P3 made that waste recurring by fetching on every
         visit to the face and after every write; narrowing the REQUEST is the honest fix. */
      const res = await fetch(
        `/api/coaches/${orgSlug}/teams/${teamId}/upcoming-payables?days=0&includePaid=1&lanes=org_payables`);
      const data = await res.json().catch(() => ({}));
      if (seq !== scheduleSeq.current) return;
      if (!res.ok) throw new Error(data.error ?? 'Failed to load');
      const lanes = (data.lanes ?? []) as Array<{ id: string; items: Omit<ScheduleRow, 'source'>[] }>;
      /* ⚠ THE CLUB LANE ONLY, and the request now says so. The team's own bills are built from
         `standings`, so the list and the drawer read ONE object and cannot disagree about what a
         bill has paid; asking for the team lane as well would be that same answer computed twice.
         The array keeps its `source` tag because the grouping still distinguishes a club bill from
         a team one — a club bill's door is the Club tab, not the drawer. */
      const rows: ScheduleRow[] = (lanes.find(l => l.id === 'org_payables')?.items ?? [])
        .map(i => ({ ...i, source: 'org' as const }))
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
      setSchedule(rows);
    } catch (e: any) {
      // Same rule as the register loader beside it: a superseded read must not post its error
      // over a table a newer read has already filled.
      if (seq === scheduleSeq.current) setScheduleError(e.message ?? 'Could not load what your club has billed this team.');
    }
  }, [orgSlug, teamId]);

  /* ⚠⚠ THE SCHEDULE HAS TO WATCH THE REVISION TOO (/review, 2026-08-16). This fired only on a
     CHANGE of sub-view, so the one screen a coach reads to answer "what is coming due" could sit
     there stale: Payables now OPENS on the schedule, and the hub's Import ▾ — reachable from any
     tab — brings in a whole season of commitments and bumps the revision. The list beside it
     refreshed; this table did not, until the coach happened to switch sub-views and back. Silent
     stale money on the screen whose entire job is to be current. */
  useEffect(() => { loadSchedule(); }, [loadSchedule, moneyRevision]);

  /**
   * WHAT EVERY WRITE ON THIS SCREEN DOES AFTERWARDS. One function, three callers.
   *
   * ⚠⚠ THE ORDER IS THE WHOLE REASON IT EXISTS (money redesign P3). The three shared reads are
   * cached per revision now, so a `load()` run BEFORE the invalidation replays the answers the save
   * has just made wrong — the screen settles back to exactly what it looked like before the coach
   * pressed Save. The bump clears the cache, so it has to come first.
   *
   * ⚠ AND IT IS A WRAPPER RATHER THAN A COMMENT AT EACH CALL SITE. Three copies of a warning is
   * not a guard — the fourth write path would simply not read them. (This file used to cite
   * `goToTab` as the precedent for that; `goToTab` was deleted with the sub-view concept in P3,
   * and the rule it stood for is the reason this wrapper survives it.)
   */
  const refreshAfterWrite = useCallback(async () => {
    bumpMoneyRevision();
    /* Quiet about the SPINNER — the rows a coach just changed should change under them rather than
       the whole register blanking and coming back. Loud about FAILURE — see `staleAfterWrite`. */
    const outcome = await load(true);
    /* ⚠⚠ ONLY A REAL FAILURE RAISES THE BANNER. A `superseded` load did not fail — a newer one
       overtook it and is writing the figures right now — and treating the two the same put
       "these figures could not be refreshed" on a page whose figures were current (§114 walk,
       2026-08-27). See the bail inside `load` for why Part B made that common. */
    if (outcome !== 'superseded') setStaleAfterWrite(outcome === 'failed');
    // The club-bill feed is its own fetch; the one instance re-reads it with everything else.
    await loadSchedule();
  }, [bumpMoneyRevision, load, loadSchedule]);

  /**
   * A payee changed in the Payees window (round 3, D8). The book is re-read, so every row and figure names
   * the payee as it is now; an open bill follows through `payeeChange`; and the money form's own pick follows
   * here — a merged-away payee would be refused on save, a renamed one would show its old spelling.
   */
  /* ⚠ A RENAME IS RE-READ ONCE THE COACH STOPS, not once per autosave (the bill room's own rule, "re-read
     once the coach stops, not once per field"): a name typed with pauses saves several times. A merge, a
     delete or a new payee changes which records name what, so it is re-read at once. */
  const payeeRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (payeeRefreshTimer.current) clearTimeout(payeeRefreshTimer.current); }, []);
  const onPayeeChange = useCallback((change: PayeeChange) => {
    setPayeeChange(prev => ({ seq: (prev?.seq ?? 0) + 1, change }));
    setFormPayee(p => followPayeeChange(p, change));
    if (payeeRefreshTimer.current) clearTimeout(payeeRefreshTimer.current);
    if (change.kind === 'renamed') {
      payeeRefreshTimer.current = setTimeout(() => { payeeRefreshTimer.current = null; void refreshAfterWrite(); }, 1_200);
    } else {
      payeeRefreshTimer.current = null;
      void refreshAfterWrite();
    }
  }, [refreshAfterWrite]);

  /**
   * THE BOOK, AS THE FILTER STRIP IS SHOWING IT — derived once per change of its actual inputs.
   *
   * ⚠ MEMOISED BECAUSE THE MONEY FORM LIVES IN THIS COMPONENT. The modal is an overlay: the register
   * beneath it is not unmounted, so every keystroke in a description or an amount re-renders the
   * whole panel. Unmemoised, that re-filtered and re-sorted the entire season's book — five sources
   * merged into one unpaginated table — on every character typed into a form that has nothing to do
   * with it. The old screen paid less for this because each of its two lists was half the size.
   *
   * ⚠ THE FILTER PREDICATE LIVES INSIDE, not beside. Hoisting it out would make it a new function
   * identity on every render and silently defeat the memo it is an input to.
   */
  const {
    showBalance, bookRows, bookStartingBalance, bookOpensSeason, bookEmpty, registerCategoryNames, registerItemNames,
    statusCounts, registerTagCounts,
  } = useMemo(() => {
    /* ⚠⚠ WHEN A FILTER HIDES ROWS, THE BALANCE COLUMN HIDES WITH IT (plan §4.3). A running balance
       over a subset is a number that looks like cash and isn't — a coach reading "Expenses only"
       would see a column of figures descending from zero and have every reason to read it as the
       team's position. The column is REMOVED rather than blanked, so there is no empty space
       inviting the question. `balanceIsMeaningful` is the one rule, shared with the export.
       ⚠ THE DATE RANGE IS DELIBERATELY NOT ONE OF ITS INPUTS — narrowing by date hides rows from
       one continuous timeline rather than excluding a category from a sum, so every visible
       balance stays honest. See `applyDateRange`'s own header for the full argument.
       ⚖ STATUS COUNTS ONCE ACTUAL IS OFF (owner, §255, 2026-10-02 — found on the club's Ledger, the
       same rule there). Actual rows are the ones that move the cash; with them hidden, the Opening /
       Starting line is worked out over the visible rows only and the column stops adding up. An
       Overdue row never moves the balance and Scheduled rows only continue it past Today, so
       dropping either keeps it honest. */
    const balanceShown = balanceIsMeaningful(
      selectedKinds.size === 0 ? 'all' : 'expense', selectedCategories.size > 0 ? 'x' : '',
      selectedItems.size > 0 ? 'x' : '', filterTagIds.size > 0 ? 'x' : '',
      selectedStatus.size > 0 && !selectedStatus.has('actual') ? 'x' : '',
      ledgerQuery.trim(),
    );
    const searchWords = ledgerSearchWords(ledgerQuery);
    const matchesKindItem = (r: RegisterBookRow) => {
      if (!ledgerRowMatches(searchWords, r.description, r.detail, r.categoryName, r.itemName)) return false;
      if (selectedKinds.size > 0 && !selectedKinds.has(r.kind)) return false;
      if (selectedCategories.size > 0 && (!r.categoryName || !selectedCategories.has(r.categoryName))) return false;
      if (selectedItems.size > 0 && (!r.itemName || !selectedItems.has(r.itemName))) return false;
      return true;
    };
    /* Money tags live on expenses, so a tag filter narrows the book to the rows that can carry one
       — every other row simply has no such label, which is a match of zero, not a match of all. */
    const matchesTag = (r: RegisterBookRow) => {
      if (filterTagIds.size === 0) return true;
      if (r.open?.kind !== 'expense') return false;
      return (tagsByExpenseId[r.open.id] ?? []).some(id => filterTagIds.has(id));
    };
    /**
     * Status, then the date window — everything the pipeline does AFTER kind/item/tag.
     *
     * ⚠ EXTRACTED SO IT CAN RUN TWICE, and that is the whole reason it exists: once for the book on
     * screen, and once over the same rows with the tag filter LIFTED, which is how the Tags
     * dropdown counts what ticking an option would actually put in front of the coach. One
     * pipeline, two callers — a second arithmetic over the same rows is precisely how a list and
     * the figure captioning it drift apart (`check:register` exists because that already happened).
     */
    const windowRows = (rows: RegisterBookRow[]) => {
      const statusFiltered = selectedStatus.size === 0 ? rows
        : rows.filter(r => selectedStatus.has(registerStatusOf(r)));
      /* ⚠⚠ OVERDUE ALWAYS IGNORES THE DATE RANGE, REGARDLESS OF WHAT ELSE IS SELECTED (owner call,
         2026-08-19). It must never be the reason a coach doesn't see an open obligation — whether
         they've narrowed to Overdue alone (an audit) or are browsing Actual + Overdue together (the
         default). Actual and Scheduled rows are windowed normally. */
      const overdueRows = statusFiltered.filter(r => r.overdueDays != null);
      const rangeableRows = statusFiltered.filter(r => r.overdueDays == null);
      /* An Overdue-only selection (neither Actual nor Scheduled chosen) isn't a slice of the
         timeline, it's a cross-section of it — same as the old audit toggle. No starting balance to
         state there; `rangeableRows` is empty by construction whenever this is true. */
      const auditOnly = selectedStatus.size > 0 && !selectedStatus.has('actual') && !selectedStatus.has('scheduled');
      /* ⚠⚠ THE WINDOW STARTS FROM THE CARRY (mig 262). "Starting balance" has always meant the real
         cash immediately before the first visible row — with nothing before the window that used to
         be zero, and on a season that carried money forward it is the carry. Left at zero, the
         whole-season view would open on $0.00 while every row below it carried a higher balance. */
      const { rows: ranged, startingBalance, isSeasonOpening } = auditOnly
        ? { rows: rangeableRows, startingBalance: null as number | null, isSeasonOpening: false }
        : applyDateRange(rangeableRows, dateRange.from, dateRange.to, book?.opening ?? 0);
      /* Recombine in the book's own chronological order rather than concatenating the two groups —
         `statusFiltered` is already ordered, so filtering IT by membership is simpler than merging
         two separately-ordered arrays back together. */
      const visibleIds = new Set([...ranged.map(r => r.id), ...overdueRows.map(r => r.id)]);
      return { rows: statusFiltered.filter(r => visibleIds.has(r.id)), startingBalance, isSeasonOpening };
    };

    const kindItemRows = (book?.book ?? []).filter(matchesKindItem);
    const beforeStatus = kindItemRows.filter(matchesTag);
    /* Counted BEFORE the Status selection narrows further — otherwise the dropdown's own counts
       would just report themselves back once picked, the same rule the old Overdue chip's count
       followed. */
    const counts: Record<RegisterStatus, number> = { actual: 0, overdue: 0, scheduled: 0 };
    for (const r of beforeStatus) counts[registerStatusOf(r)]++;
    const { rows: finalRows, startingBalance, isSeasonOpening } = windowRows(beforeStatus);
    /**
     * ⚖⚖ WHAT TICKING THAT TAG WOULD PUT ON SCREEN (owner ruling 2026-08-26). The number on a
     * filter option is a promise about the list underneath it, so it counts ROWS — over the rows
     * every OTHER control already admits, the same "count before THIS filter narrows" rule Status
     * follows one block up.
     *
     * ⚠ IT COUNTS THE SAME UNIT THE BAND TOTALS, and that is the point: the register's unit is a
     * LINE, so a commitment paid in three installments is one tagged record but three rows, and
     * the option used to say "(1)" six inches above a band saying "across 3 costs".
     *
     * ⚠ WITH NO TAG TICKED THE TAG-FREE SET *IS* THE BOOK ON SCREEN, so the common case — reading
     * the counts before picking anything — costs nothing. Only a live tag filter pays for the
     * second pass, which is the case where the two sets genuinely differ.
     */
    /* ⚖ THE LISTS OFFER WHAT IS IN THE DATES ON SCREEN (owner 2026-10-09, both Ledgers): Category and Item list the
       words on the rows the date window shows — an overdue row shows whatever the window and an undated row never
       vanishes, so both count — never the whole season's: a choice with nothing in view could only empty the
       screen. The dates only: the other filters never shorten these lists, so a tick never reshuffles them (Item
       follows Category, below, is the one ruled exception). A TICKED word always stays listed, outside the window
       too: it is a narrowing in force, and quietly unticking it would change a filter the coach set. */
    const inDates = (book?.book ?? []).filter(r => r.overdueDays != null || r.date === null
      || (r.date >= dateRange.from && r.date <= dateRange.to));
    const tagCountRows = filterTagIds.size === 0 ? finalRows : windowRows(kindItemRows).rows;
    const registerTagCounts = new Map<string, number>();
    for (const r of tagCountRows) {
      if (r.open?.kind !== 'expense') continue;
      for (const id of (tagsByExpenseId[r.open.id] ?? [])) {
        registerTagCounts.set(id, (registerTagCounts.get(id) ?? 0) + 1);
      }
    }
    return {
      registerTagCounts,
      showBalance: balanceShown,
      bookRows: finalRows,
      bookStartingBalance: startingBalance,
      /* Nothing before the window ⇒ the figure a coach is reading IS the season's opening balance,
         and the line says so in those words with a link to the one place it can be corrected.
         Narrow the window and it goes back to being an ordinary starting balance, because it is. */
      bookOpensSeason: isSeasonOpening && (book?.opening ?? 0) !== 0,
      bookEmpty: finalRows.length === 0,
      statusCounts: counts,
      // The words on the rows in the dates on screen (above), and the ticked ones.
      registerCategoryNames: [...new Set([
        ...inDates.map(r => r.categoryName).filter((n): n is string => !!n),
        ...selectedCategories,
      ])].sort((a, b) => a.localeCompare(b)),
      /* ⚖ ITEM FOLLOWS CATEGORY (owner 2026-10-07): an item is part of a category, so with categories picked the
         list offers only their items — one way only (an item never shortens Category). A ticked item always stays
         listed, even outside the picked categories. */
      registerItemNames: [...new Set([
        ...inDates
          .filter(r => selectedCategories.size === 0 || (r.categoryName != null && selectedCategories.has(r.categoryName)))
          .map(r => r.itemName).filter((n): n is string => !!n),
        ...selectedItems,
      ])].sort((a, b) => a.localeCompare(b)),
    };
  }, [book, selectedKinds, selectedCategories, selectedItems, ledgerQuery, filterTagIds, selectedStatus, dateRange, tagsByExpenseId]);

  /* ⚠ HOISTED ABOVE THE MEMO THAT READS THEM. These used to sit below the access guard with the
     rest of the render-time derivations — fine for JSX, illegal for a hook's dependency list. */
  /**
   * ⚠⚠ MEMOISED, AND THAT IS NOT A MICRO-OPTIMISATION (/simplify, efficiency lens). A bare
   * `.filter()` in the render body returns a NEW ARRAY EVERY RENDER, and this is a dependency of
   * the `payBills` memo below — so React compared references, saw a change every time, and
   * recomputed the entire list on every keystroke in the money form that shares this component.
   * That is precisely the cost `payBills`'s own header says it exists to avoid: the memo was there,
   * and this one line was quietly defeating it.
   */
  const allPayablesRaw = useMemo(
    () => expenses.filter(e => e.expenseType === 'tournament_payable'),
    [expenses],
  );

  /**
   * ⚠⚠ THE BILLS A COACH CAN PAY DOWN — the "Bills you owe" group in the record form's one picker
   * (money centralization P2, owner ruling C2, 2026-08-23).
   *
   * ⚠ DELIBERATELY NOT `payBills`. That list is the PAYABLES FACE's — narrowed by its Status, Item
   * and tag filters and by whichever arrangement is showing. A coach who has filtered that screen
   * down to overdue rows has not told the record form to forget the rest of their bills, and this
   * field renders on the Transactions face too, where those filters do not exist at all.
   *
   * ⚠ SETTLED BILLS ARE NOT OFFERED. Nothing is owed on them, so a payment against one has no
   * honest landing place; the drawn frame says "Bills you owe" and this is what makes that true.
   *
   * ⚠ THE CLUB'S OWN BILLS ARE NOT HERE EITHER. A club allocation is not a `rep_team_expenses`
   * record and is settled through the Club tab, which owns that conversation — the conversation's
   * own "we settled up with the club" answer is its door, and offering it twice under two different
   * sentences is how one act grows two vocabularies again.
   *
   * Soonest due first, the order the Payables list itself sorts by, so the bill a coach is most
   * likely reaching for is the first row under the heading.
   */
  const commitmentsAll = useMemo(() => {
    const today = tournamentToday();
    const rows = allPayablesRaw.flatMap(e => {
      const standing = standings[e.id];
      if (!standing) return [];
      const next = [...standing.installments]
        .sort((a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0))
        .find(i => i.state !== 'settled');
      return [{
        id: e.id,
        name: e.description,
        remaining: standing.remaining,
        nextDue: next?.dueDate ?? null,
        /* What the bill asks NOW — the row's figure and the Amount a pick pre-fills, one answer. */
        ask: nextPayment(standing.installments, today),
        expense: e,
        standing,
      }];
    });
    rows.sort((a, b) => {
      if (a.nextDue && b.nextDue) return a.nextDue < b.nextDue ? -1 : a.nextDue > b.nextDue ? 1 : 0;
      if (a.nextDue) return -1;
      if (b.nextDue) return 1;
      return a.name.localeCompare(b.name);
    });
    return rows;
  }, [allPayablesRaw, standings]);

  /** What the picker OFFERS: only bills with something still owing — "Bills you owe" is the
   *  heading, and a payment against a settled bill has no honest landing place. */
  const openCommitments = useMemo(
    () => commitmentsAll.filter(c => c.remaining > 0.005),
    [commitmentsAll],
  );

  /** The bill this record is paying down, or null when the branch is creating a new cost.
   *  ⚠ LOOKED UP IN THE FULL LIST, NOT THE OFFERED ONE. A door on the Payables face can name a
   *  bill the picker would not offer — an over-paid one, or one settled in another tab a moment
   *  ago — and resolving that to `null` would silently turn a payment into a brand-new cost.
   *  ⚠ ADD MODE ONLY. A SAVED payment is not this form's record at all — it belongs to its
   *  commitment and is corrected from the bill's own payment details, exactly as before. */
  /* ⚠ MEMOISED LIKE THE TWO LISTS ABOVE IT (/simplify, efficiency lens 2026-08-23): the money form
     lives inside this component, so a bare `.find` here re-scans every commitment on every
     keystroke in the open form — exactly the cost those lists' own headers exist to explain. */
  const payingBill = useMemo(
    () => ((formMode === 'add' && convBranch === 'spend' && conv.spendExpenseId)
      ? commitmentsAll.find(c => c.id === conv.spendExpenseId) ?? null
      : null),
    [formMode, convBranch, conv.spendExpenseId, commitmentsAll],
  );

  /**
   * ⚠⚠ THE PICKER'S "Bills you owe" GROUP, BUILT ONCE — NOT PER KEYSTROKE (/simplify, efficiency
   * lens 2026-08-23). Built inline in the JSX it was a fresh object with a fresh `options` array on
   * every render of this panel — which is every keystroke anywhere in the open form — and the
   * picker memoises its filtered lead rows on this very value, so the memo was defeated by the
   * prop that feeds it. The same defect `allPayablesRaw`'s own header records, one field over.
   *
   * ⚠ ADD MODE ONLY, AND NEVER ON A COMMITMENT'S OWN FORM: editing a saved record must not offer to
   * turn it into a payment against something else, and Payables' Add is a SETUP door for a plan —
   * the one thing this conversation deliberately does not do.
   */
  /**
   * Roster names by id — what the bill page's delete confirmation needs to say WHOSE credit goes
   * (owner ruling 2026-08-27).
   *
   * ⚠ MEMOISED, like the two lists above it: the money form lives inside this component, so a bare
   * `.map` here would rebuild the object on every keystroke in the open form and defeat the prop's
   * own identity — the same defect `spendLeadGroup`'s header records one field down.
   */
  const playerNameById = useMemo(
    () => new Map(roster.map(p => [p.id, formatPlayerFirstLast(p)])),
    [roster],
  );

  const spendLeadGroup = useMemo(() => {
    const offer = formMode === 'add' && convBranch === 'spend' && !isPayableForm
      && (openCommitments.length > 0 || Boolean(conv.spendExpenseId));
    if (!offer) return undefined;
    /* ⚠⚠ A DOOR CAN NAME A SETTLED BILL — the bill-aware Record button (owner, §114 walk
       2026-08-27) pre-fills whichever bill the coach is standing on, and that bill may already be
       fully paid, so it will not be among `openCommitments` (nothing left to pay down there is the
       whole reason that list excludes it). Same fact `payingBill` already reads from the FULL list
       for the identical reason — this is that fix reaching the visible field: without it, the
       field read back blank the moment the pre-filled bill happened to be a paid one. */
    const selectedSettled = conv.spendExpenseId && !openCommitments.some(c => c.id === conv.spendExpenseId)
      ? commitmentsAll.find(c => c.id === conv.spendExpenseId)
      : undefined;
    return {
      label: 'Bills you owe',
      /* ⚠⚠ THE ROW SAYS WHAT THE BILL ASKS NOW, NOT WHAT IT WILL ASK IN TOTAL (owner 2026-10-29): a
         dues plan spread over six months read as the whole balance on every row. The next payment
         and its date lead, the whole balance sits quietly under the name, and RED IS FOR A BILL
         THAT IS BEHIND — never for an amount (ruling 2026-10-16: colour on the verdict). The
         balance line is dropped when it would only repeat the figure (a one-payment bill). */
      options: openCommitments.map(c => {
        const ask = c.ask;
        if (!ask) return { id: c.id, name: c.name, meta: fmt(c.remaining) };
        return {
          id: c.id,
          name: c.name,
          sub: Math.round(ask.amount * 100) === Math.round(c.remaining * 100) ? undefined : `${fmt(c.remaining)} total owing`,
          meta: ask.left ? `${fmt(ask.amount)} left` : fmt(ask.amount),
          metaDetail: ask.line,
          late: ask.late,
        };
      }),
      selectedId: conv.spendExpenseId || null,
      selectedName: selectedSettled?.name,
      /* ⚠ THE OTHER HALF OF THE FIELD CLEARS. One question, one answer: a record carrying both a
         bill and a budget item would be a payment and a new cost at once. The description goes too
         when it is still the item's own name — the same `isItemLabel` rule the picker's own
         pre-fill uses, so a coach's typing is never thrown away. */
      onPick: (id: string) => {
        const bill = openCommitments.find(c => c.id === id);
        setConv(c => ({ ...c, spendExpenseId: id, spendInstallmentId: '' }));
        setForm(f => ({
          ...f,
          budgetCategoryId: '', budgetItemId: '', budgetItemName: '', category: '',
          description: isItemLabel(f) ? '' : f.description,
          /* What the row said — the late total, else the next installment (owner 2026-10-29) — so a
             row that reads "$737.64" never opens a form that reads $4,425.86. Never the face value,
             the same rule the bill's own payment door follows: pre-filling more invites a coach to
             confirm a figure larger than the payment they actually made. Editable, like any
             suggestion; a bigger payment spills forward onto the later installments. */
          amount: f.amount || (bill ? String(bill.ask?.amount ?? bill.remaining) : ''),
        }));
      },
    };
  }, [formMode, convBranch, isPayableForm, openCommitments, conv.spendExpenseId, commitmentsAll]);

  /**
   * ⚠⚠ THE ONE PAYABLES LIST, DERIVED ONCE (Rebuild P3) — the bills, their pieces, and what the
   * Status dropdown counts. Memoised for the reason the register's memo already gives: the money
   * form lives in this component, so every keystroke in it re-renders the whole panel, and this
   * walks every commitment's plan.
   *
   * ⚠ COUNTS ARE TAKEN BEFORE STATUS NARROWS (plan §3.3) — over the rows the OTHER filters admit,
   * never after Status itself has cut them down. Get it wrong and the numbers chase their own tail:
   * tick Overdue and every other option reads zero.
   *
   * ⚠ THE TWO ARRANGEMENTS SHARE THIS EXACTLY. `payBills` is built once; `Group by` only decides
   * how it is laid out below. That is what makes "nothing appears, nothing disappears" true by
   * construction rather than by two code paths agreeing — the check §64 Part C walks.
   */
  const {
    payBills, payStatusCounts, payItemNames, payTagBillCounts, payTagPieceCounts,
  } = useMemo(() => {
    const today = tournamentToday();
    const counts: Record<PayableRowStatus, number> = {
      outstanding: 0, overdue: 0, partly_paid: 0, paid: 0,
    };

    /** What a budget item is CALLED, for the Item filter and the drawer's subtitle.
     *  ⚠ ONE MAP, NOT A NESTED SCAN PER BILL (/simplify, efficiency lens). Looking the name up by
     *  walking every category's items for every commitment is O(bills × categories × items) inside
     *  the heaviest memo on the screen; built once it is O(1) per bill. */
    const itemNameById = new Map<string, string>();
    for (const c of categories) for (const i of c.items) itemNameById.set(i.id, i.name);
    const itemName = (e: RepTeamExpense): string | null =>
      (e.budgetItemId && itemNameById.get(e.budgetItemId)) || null;

    /* Everything the OTHER controls admit — the tag chip and the Item dropdown. Status is applied
       after the counts are taken, which is the whole point of doing it in two passes. */
    /* ⚠ A DRAFT IS NOT A BILL (/simplify). The eight fields below describe a bill's NEXT unpaid
       payment, and nothing knows them until Status has narrowed the pieces in the second pass — so
       the draft type omits them rather than seeding placeholders that are always overwritten. It is
       now structurally impossible to read a bill's `next*` figures before they are real. */
    type PayBillDraft = Omit<PayBill,
      'pieces' | 'nextDue' | 'nextBadge' | 'nextDays' | 'nextPartly' | 'dueNext' | 'nextInstallmentId' | 'nextOwing'>;
    /**
     * ⚠ THE TAG FILTER IS RECORDED HERE AND APPLIED IN PASS TWO, not applied here. The Tags
     * dropdown has to count what ticking an option WOULD show, which means walking the bills the
     * tag filter currently excludes — impossible once they have been `continue`d past. `tagIds`
     * carries what each bill is labelled with; `passesTag` is the answer this render needs.
     */
    const admitted: Array<{
      bill: PayBillDraft; pieces: PayPiece[]; tagIds: readonly string[]; passesTag: boolean;
    }> = [];
    const itemNames = new Set<string>();

    for (const e of allPayablesRaw) {
      const name = itemName(e);
      if (name) itemNames.add(name);
      const standing = standings[e.id];
      if (!standing) continue;
      if (payItems.size > 0 && (!name || !payItems.has(name))) continue;
      /* The tag pill, inlined rather than called through a helper: a predicate rebuilt on every
         render is a dependency this memo could never satisfy, and its two real inputs
         (`filterTagIds`, `tagsByExpenseId`) are already in the list below. */
      const tagIds = tagsByExpenseId[e.id] ?? [];
      const passesTag = filterTagIds.size === 0 || tagIds.some(id => filterTagIds.has(id));

      const count = standing.installments.length;
      const pieces: PayPiece[] = standing.installments.map(inst => {
        const statuses = installmentStatuses(inst, today);
        /* Status counts stay narrowed by the tag pill exactly as before — a bill the tag filter is
           hiding must not add to the number beside a status a coach can tick. */
        if (passesTag) for (const s of statuses) counts[s]++;
        return {
          key: inst.id,
          dueDate: inst.dueDate,
          /* The shared naming rule: a lone piece takes NO number — "installment 1 of 1" is noise,
             and "One payment" is the word P2's drawer already uses for exactly this. */
          label: count > 1 ? `Installment ${inst.installmentNumber} of ${count}` : 'One payment',
          installmentNumber: inst.installmentNumber,
          owing: inst.state === 'settled' ? inst.amount : inst.remaining,
          faceAmount: inst.amount,
          applied: inst.applied,
          settled: inst.state === 'settled',
          partlyPaid: inst.state === 'partly_paid',
          daysUntilDue: daysBetweenDateStrings(today, inst.dueDate),
          statuses,
          badge: installmentStatus(inst, today),
          installmentId: inst.id,
        };
      });

      admitted.push({
        bill: {
          key: e.id,
          kind: 'team',
          description: e.description,
          category: e.category ?? null,
          itemName: name,
          total: standing.total,
          paid: standing.paid,
          owing: standing.remaining,
          over: standing.over,
          pieceCount: count,
          unpaidCount: pieces.filter(p => !p.settled).length,
          expense: e,
          standing,
        },
        pieces,
        tagIds,
        passesTag,
      });
    }

    /* ⚠ THE CLUB'S OWN BILLS STAY ON THIS LIST, in both arrangements, exactly as they appeared on
       the schedule before the rebuild. They are not the team's records to edit — a club allocation
       is settled through Club, which owns that conversation — so the bill's door is the Club tab
       rather than the drawer. Dropping them would silently lose a club-run team's other half. */
    const orgRows = (schedule ?? []).filter(r => r.source === 'org');
    /* ⚠⚠ GROUPED BY THE BILL, NOT BY ITS WORDS (2026-09-06). This keyed on `description` — so two
       club bills a club happened to describe the same way ("League registration", twice in a
       season) silently merged into ONE row whose figures were their sum, and no filter or fold
       could take them apart again. The description is a LABEL a person typed; the split is the
       record. Keying on the split also gives the row the id its door needs.
       ⚠ The fallback is not defensive dressing: a response cached from before the lane carried
       `splitId` has none, and falling back to the old key keeps those bills grouped as they were
       rather than exploding one row per instalment. Such a bill's door then opens the Club tab
       without an address — the pre-2026-09-06 behaviour, which is the honest degradation. */
    const byAllocation = new Map<string, { description: string; splitId?: string; rows: ScheduleRow[] }>();
    for (const r of orgRows) {
      const key = r.splitId ?? `desc:${r.description}`;
      // Append in place — spreading the bucket into a fresh array per row makes grouping O(n²)
      // in the instalments sharing one allocation (/simplify, efficiency lens).
      const bucket = byAllocation.get(key);
      if (bucket) bucket.rows.push(r);
      else byAllocation.set(key, { description: r.description, splitId: r.splitId, rows: [r] });
    }
    for (const [billKey, { description, splitId, rows }] of byAllocation) {
      /* ⚠⚠ A CLUB BILL CARRIES NO TAG, SO A TAG FILTER DROPS IT (fixed 2026-08-26). This is the
         register's own rule — "every other row simply has no such label, which is a match of zero,
         not a match of all" — finally applied to the other face. Until now these were pushed onto
         the list AFTER the tag filter and so bypassed it entirely: filtering Payables by an
         occasion left every club bill sitting among the results, while the band beneath counted
         only the tagged team bills and therefore disagreed with the rows on screen. */
      const passesTag = filterTagIds.size === 0;
      const pieces: PayPiece[] = rows.map(r => {
        const settled = !!r.paid;
        const status: PayableRowStatus = settled ? 'paid'
          : (r.dueDate ?? '') < today ? 'overdue' : 'outstanding';
        if (passesTag) counts[status]++;
        return {
          key: r.id,
          dueDate: r.dueDate ?? today,
          label: r.label ?? 'Installment',
          installmentNumber: 1,
          owing: r.amount,
          faceAmount: r.amount,
          applied: 0,
          settled,
          partlyPaid: false,
          daysUntilDue: r.daysUntilDue ?? 0,
          statuses: [status],
          badge: status,
          installmentId: null,
        };
      });
      const owing = pieces.filter(p => !p.settled).reduce((s, p) => s + p.owing, 0);
      const total = pieces.reduce((s, p) => s + p.faceAmount, 0);
      admitted.push({
        bill: {
          key: `org:${billKey}`,
          kind: 'org',
          description,
          splitId,
          category: 'From your club',
          itemName: null,
          total, paid: total - owing, owing, over: 0,
          pieceCount: pieces.length,
          unpaidCount: pieces.filter(p => !p.settled).length,
        },
        pieces,
        tagIds: [],
        passesTag,
      });
    }

    /* Pass two — Status narrows, and a bill whose every piece was filtered out drops off the list.
       The header's OWN figures (paid of total, still owing) are deliberately taken from the whole
       bill above, never from the visible slice: "$1,550 still owing" must not change because the
       coach ticked a filter. */
    const bills: PayBill[] = [];
    /**
     * ⚖⚖ WHAT TICKING THAT TAG WOULD PUT ON SCREEN (owner ruling 2026-08-26) — counted over the
     * bills every OTHER control already admits, so the number on the option is a promise about the
     * list underneath it rather than a census of the label.
     *
     * ⚠ BOTH UNITS ARE TALLIED HERE, and the arrangement picks one later. Payables shows bills
     * under `Group by: commitment` and dated payments under `Group by: due date` — the band already
     * switches nouns between them, so the count has to switch with it. Tallying both keeps `groupBy`
     * OUT of this memo's dependencies: flipping the arrangement must not rebuild every bill.
     */
    const tagBillCounts = new Map<string, number>();
    const tagPieceCounts = new Map<string, number>();
    for (const { bill, pieces, tagIds, passesTag } of admitted) {
      const visible = payStatus.size === 0
        ? pieces
        : pieces.filter(p => p.statuses.some(s => payStatus.has(s)));
      /* A bill Status has emptied is off the list, so it counts towards no tag either — the rows
         and the number leave through the same `continue`. */
      if (visible.length === 0) continue;
      for (const id of tagIds) {
        tagBillCounts.set(id, (tagBillCounts.get(id) ?? 0) + 1);
        tagPieceCounts.set(id, (tagPieceCounts.get(id) ?? 0) + visible.length);
      }
      if (!passesTag) continue;
      const next = pieces.find(p => !p.settled) ?? null;
      bills.push({
        ...bill,
        pieces: visible,
        nextDue: next?.dueDate ?? null,
        nextBadge: next?.badge ?? null,
        nextDays: next?.daysUntilDue ?? null,
        nextPartly: next?.partlyPaid ?? false,
        dueNext: billDueNext(pieces),
        nextInstallmentId: next?.installmentId ?? null,
        nextOwing: next?.owing ?? 0,
      });
    }

    /* ⚠ SOONEST NEXT PAYMENT FIRST (owner ruling 2026-08-20) — so the longest-overdue bill sits at
       the top and the furthest-off sinks. A fully settled bill has no next payment and therefore
       nothing to sort by: it goes to the bottom, most recently due first, and only appears at all
       once Paid is ticked. */
    bills.sort((a, b) => {
      if (a.nextDue && b.nextDue) return a.nextDue < b.nextDue ? -1 : a.nextDue > b.nextDue ? 1 : 0;
      if (a.nextDue) return -1;
      if (b.nextDue) return 1;
      const al = a.pieces[a.pieces.length - 1]?.dueDate ?? '';
      const bl = b.pieces[b.pieces.length - 1]?.dueDate ?? '';
      return al < bl ? 1 : al > bl ? -1 : 0;
    });

    return {
      payBills: bills,
      payStatusCounts: counts,
      payTagBillCounts: tagBillCounts,
      payTagPieceCounts: tagPieceCounts,
      /* The words actually on THIS list, not the whole library — a filter offering an item the team
         has never committed against is a control that can only ever empty the screen. */
      payItemNames: [...itemNames].sort((a, b) => a.localeCompare(b)),
    };
  }, [allPayablesRaw, standings, schedule, payStatus, payItems, categories, tagsByExpenseId, filterTagIds]);

  /**
   * The list as the chosen arrangement lays it out.
   *
   * ⚠ ONE INPUT, TWO SHAPES. Both read `payBills` — the arrangement never re-filters, which is what
   * makes the row count identical between them by construction.
   */
  const payPeriods = useMemo(() => {
    if (groupBy !== 'due') return [];
    const today = tournamentToday();
    /** One dated band — Overdue, or a month — and the pieces filed under it. Named rather than
     *  inlined so the `?? { … rows: [] }` fallback below infers its row type instead of `never[]`. */
    interface PayBand {
      key: string;
      label: string;
      owing: number;
      rows: Array<{ bill: PayBill; piece: PayPiece }>;
    }
    const bands = new Map<string, PayBand>();
    for (const bill of payBills) {
      for (const piece of bill.pieces) {
        /* ⚠ OVERDUE IS ITS OWN BAND, ahead of every month — an open obligation is not a point on
           the calendar, it is the thing that needs doing. Settled pieces file by their due month
           like anything else. */
        const overdue = !piece.settled && piece.dueDate < today;
        /* ⚠ `monthKeyOf`, not a hand-rolled `.slice(0, 7)` (/simplify, reuse lens) — the same module
           this band's label already comes from, and it validates the date the slice would not. A
           due date is always well-formed here, so the fallback is unreachable rather than lenient. */
        const month = monthKeyOf(piece.dueDate) ?? piece.dueDate.slice(0, 7);
        const key = overdue ? '!overdue' : month;
        const label = overdue ? 'Overdue' : formatMonthLong(month);
        const band: PayBand = bands.get(key) ?? { key, label, owing: 0, rows: [] };
        band.rows.push({ bill, piece });
        if (!piece.settled) band.owing += piece.owing;
        bands.set(key, band);
      }
    }
    const ordered = [...bands.values()].sort((a, b) =>
      a.key === '!overdue' ? -1 : b.key === '!overdue' ? 1 : a.key.localeCompare(b.key));
    for (const band of ordered) {
      band.rows.sort((x, y) => x.piece.dueDate.localeCompare(y.piece.dueDate));
    }
    return ordered;
  }, [payBills, groupBy]);

  /**
   * ⚠⚠ EVERYTHING THE TAG FILTER NEEDS, MEMOISED AND HOISTED ABOVE THE ACCESS GUARD — and both
   * halves of that are load-bearing.
   *
   * **Hoisted**, because `if (ctxLoading) return …` sits below this and a `useMemo` after an early
   * return is a conditional hook. This is the same move (and the same reason) as the note on
   * `allPayablesRaw` further up: *fine for JSX, illegal for a hook's dependency list.*
   *
   * **Memoised**, because this panel hosts the money-entry FORM as well as both money screens, so
   * it re-renders on every keystroke a coach types into it — and this block walks every expense on
   * the season to count tags. It was in the render body until `/simplify`'s efficiency lens
   * measured it (2026-08-25).
   *
   * ⚠ It depends on `expenseTags`, NOT on the render-body `tagById` Map — that Map is rebuilt on
   * every render, so depending on it would have defeated the memo silently while looking correct.
   *
   * ⚠⚠ A TAG THAT IS SELECTED IS ALWAYS AN OPTION, even when this face uses it on nothing, and that
   * is not tidiness — it is the difference between a control and a trap. The selection SURVIVES A
   * TAB CHANGE (nothing clears it, deliberately: a coach comparing the two faces of one occasion
   * should not have to re-pick). Offering only the tags this face uses meant filtering Payables by
   * a bills-only label and switching to Transactions could hide the pill entirely — while the
   * filter it had set was still narrowing the book to nothing. An empty screen, no explanation, and
   * no control left to undo it. So a selected-but-unused tag stays, honestly counted `(0)`, and the
   * band says which label produced nothing — which "Nothing matches that" cannot.
   */
  const tagFacts = useMemo(() => {
    const byId = new Map(expenseTags.map(t => [t.id, t]));
    /**
     * ⚖⚖ THE COUNT IS A PROMISE ABOUT THE LIST (owner ruling 2026-08-26): "how many rows am I going
     * to see when I filter". Each face hands over a tally already taken in the unit that face
     * renders, over the rows its OTHER controls admit —
     *
     *   Transactions           register lines
     *   Payables · commitment  bills
     *   Payables · due date    dated payments
     *
     * ⚠ IT USED TO BE A CENSUS OF THE LABEL — one count of tagged RECORDS, shown on both faces and
     * in both arrangements. A commitment paid in three installments is one record and three
     * register lines, so the option read "(1)" directly above a band reading "across 3 costs": the
     * same question, two units, six inches apart.
     */
    const counts = onPayables
      ? (groupBy === 'due' ? payTagPieceCounts : payTagBillCounts)
      : registerTagCounts;
    /* ⚠⚠ WHICH TAGS ARE OFFERED IS *NOT* DERIVED FROM THOSE COUNTS, and that separation is
       load-bearing. A count is now the row count, so it legitimately reads (0) when the Date or
       Status pill excludes every row a tag is on — and a list built from the counts would make the
       option VANISH as a coach moved the date pill, which is the trap the block above this memo
       exists to prevent. The offer stays what it always was: every tag this face's records carry,
       plus anything selected. Only the number changed. */
    const activeAll = onPayables ? allPayablesRaw : expenses;
    const present = new Set<string>();
    for (const e of activeAll) for (const id of (tagsByExpenseId[e.id] ?? [])) present.add(id);
    const used = [...new Set([...present, ...filterTagIds])]
      .map(id => byId.get(id))
      .filter((t): t is RepTeamTag => !!t)
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      used,
      /* ⚖ THE COUNT RIDES BESIDE THE NAME, never in it (Filter Counts D1, owner 2026-10-05) — the convention
         every filter now shares, Status included: at the row's end, so the pill and the phone sheet's row,
         which repeat the name, never repeat the count. `?? 0` is load-bearing rather than defensive, and
         more so since the count became a row count: a tag selected on the other face, or one every visible
         row has been filtered away from, is deliberately still offered and must read 0, never blank.
         ⚠ `swatch` is the org/team distinction the row chips already draw; it is a NAMED ROLE, not
         a colour, so the dropdown's own stylesheet owns which token paints it. */
      options: used.map(t => ({
        id: t.id,
        label: t.name,
        count: counts.get(t.id) ?? 0,
        swatch: t.teamId === null ? ('org' as const) : ('own' as const),
      })),
      /* "Summer Classic" · "Summer Classic or Fall Cup" · "A, B or C". OR, not AND — the pill
         widens the answer rather than narrowing it twice (see `filterTagIds`). */
      phrase: joinWithOr(used.filter(t => filterTagIds.has(t.id)).map(t => t.name)),
      /** The commitments this face is showing, for the total and for the export. */
      filteredActive: payBills.map(b => b.expense).filter((e): e is RepTeamExpense => !!e),
    };
  }, [expenseTags, onPayables, allPayablesRaw, expenses, tagsByExpenseId, filterTagIds, payBills,
      groupBy, payTagBillCounts, payTagPieceCounts, registerTagCounts]);

  /**
   * ⚖⚖ WHAT THE TAGGED LIST COMES TO — the answer tags exist to give (owner ruling, plan §5.3):
   * "what did the Summer Classic actually cost us?" A filtered view that shows rows but no total
   * has not answered it, and until P3 Transactions showed no total at all while Payables showed one
   * written back-to-front ("vs {tag}: 3 commitments, $900.00 total").
   *
   * ⚠⚠ IT TOTALS WHATEVER THE LIST IN FRONT OF YOU IS SHOWING, and that is the whole rule. It is
   * NOT a second arithmetic over the same records (`check:register` / `check:money-report` exist
   * because two places computing one figure is how they drift): each face reduces the rows its own
   * filters ALREADY produced, in that face's own unit —
   *
   *   Transactions        the book's money-out, over `bookRows`      "$1,240.00 across 3 costs"
   *   Payables · bills    each commitment's amount                   "$900.00 across 3 commitments"
   *   Payables · due date each dated piece's face amount             "$900.00 across 5 payments"
   *
   * ⚠⚠ THE DUE-DATE FACE READS `faceAmount`, AND READING `owing` THERE WAS A BUG (`/simplify`,
   * 2026-08-25). `PayPiece.owing` is dual-purpose: on an UNSETTLED piece it is the remaining
   * balance, but on a SETTLED one it is the full face amount. Summing it across every visible piece
   * and calling the result "still owing" therefore counted every paid installment at full value the
   * moment a coach ticked Paid. The face amount has one meaning in both states, so the sentence
   * stays true whatever Status is showing — and the two Payables arrangements then agree on the
   * same money, which is the point of their being two views of one list.
   *
   * ⚠ SCHEDULED AND OUT-OF-POCKET ROWS COUNT. A cost a parent fronted still cost the occasion (the
   * team owes them for it), and a scheduled piece is on screen wearing its own badge. Excluding
   * either would make the total disagree with rows a coach can see and add up themselves — which is
   * the complaint this band closes.
   */
  const tagFilterSummary = useMemo(() => {
    if (filterTagIds.size === 0) return null;
    if (!onPayables) {
      return { total: bookRows.reduce((s, r) => s + r.moneyOut, 0), count: bookRows.length, noun: 'cost' };
    }
    if (groupBy === 'due') {
      const pieces = payPeriods.flatMap(b => b.rows);
      return { total: pieces.reduce((s, { piece }) => s + piece.faceAmount, 0), count: pieces.length, noun: 'payment' };
    }
    const bills = tagFacts.filteredActive;
    return { total: bills.reduce((s, e) => s + e.amount, 0), count: bills.length, noun: 'bill' };
  }, [filterTagIds, onPayables, bookRows, groupBy, payPeriods, tagFacts]);

  /**
   * The bill whose page is open, and its standing.
   *
   * ⚠ LOOKED UP, NEVER HELD IN STATE: after a payment lands the data rebuilds, and a held copy
   * would go on showing the figures from before the write until the coach left and came back.
   *
   * ⚠⚠ **AND LOOKED UP UNFILTERED — `allPayablesRaw`, DELIBERATELY NOT `payBills`** (Part B,
   * 2026-08-26). `payBills` is the PAYABLES FACE's list: narrowed by its Status, Item and tag
   * filters, and **Status hides settled bills by default**. So the old lookup could not find a
   * fully-paid commitment at all, and a link to one showed the LIST instead of the bill — with
   * nothing on screen to say why. That was survivable while the only way here was tapping a visible
   * row; the register re-point makes following a link to a bill you already paid an ordinary
   * journey, which is exactly the case the filtered lookup got wrong.
   *
   * This is the same rule `spendLeadGroup` states three hundred lines up, in as many words: a coach
   * who has filtered a screen has not told the product to forget the rest of their bills.
   *
   * ⚠ AN EXPENSE, NOT A `PayBill`. The header, the filing line and the payee moved into
   * `CommitmentView` with the phase, so the two things left to hand it are the record and its
   * standing — and neither of those has ever been filtered.
   */
  const drawerExpense = drawerFor ? allPayablesRaw.find(e => e.id === drawerFor) ?? null : null;
  const drawerStanding = drawerExpense ? standings[drawerExpense.id] : undefined;

  /* A stale address — a bill from a season the coach has left, one another device just deleted —
     must not leave a room "open" on nothing. Once the list has loaded without it, the key is
     dropped, quietly. ⚠ `loading` gates it: dropping the key while the first read is still in
     flight would close a deep link before its record arrived. */
  useEffect(() => {
    if (drawerFor && !loading && !error && !drawerExpense) setFocusBillId(null);
  }, [drawerFor, loading, error, drawerExpense, setFocusBillId]);

  /**
   * ⚖ THE HISTORY FOLD OPENS ITSELF WHEN A PAYMENT LANDS THIS SESSION (plan §4), and stays closed
   * otherwise — the schedule is the room's one open view, and what already happened is read on
   * demand. Stamped with the BILL, so recording on one bill does not throw the next one's history
   * open on the way past.
   */
  const [paidThisSession, setPaidThisSession] = useState<string | null>(null);

  /**
   * The open bill's room — its four figures, its status chip and the walk it offers.
   *
   * ⚠ THE WALK IS THE LEDGER'S BILLS AS THE COACH SEES THEM, minus the club's: an org allocation is
   * not the team's record to edit and has no room here (see `PayBill.kind`), so walking onto one
   * would open an overlay with nothing in it.
   * ⚠ AND IT FALLS BACK TO EVERY BILL when the open one is not in the filtered list — recording the
   * last payment under a "Outstanding" filter moves the bill out from under its own walk, and
   * "0 of N" on the record you are reading is worse than a walk that widened (`/review`, Phase A).
   */
  const billRoom = useMemo(() => {
    if (!drawerExpense) return null;
    const shown = payBills.filter(b => b.kind !== 'org');
    const walkList = shown.some(b => b.key === drawerExpense.id)
      ? shown
      : allPayablesRaw.map(e => ({ key: e.id, description: e.description }));
    const walk = roomNeighbours(walkList, drawerExpense.id, b => b.key, b => b.description);

    if (!drawerStanding) return { tiles: [] as RoomTile[], status: null as ReactNode, walk };

    /* ⚠ THE LIST'S OWN CLASSIFIER, not a second reading of `state` (the vocabulary lesson the
       schedule row already carries): `installmentStatus` is what the Status filter, the row badge
       and the group headers all agree on, so the chip here cannot say "2 of 3 paid" about pieces
       the list beneath is counting differently. */
    const today = tournamentToday();
    const unpaid = drawerStanding.installments.filter(i => installmentStatus(i, today) !== 'paid');
    const nextDue = unpaid[0] ?? null;   // `installments` is already in due-date order
    const paidCount = drawerStanding.installments.length - unpaid.length;
    const overdue = unpaid.some(i => installmentStatus(i, today) === 'overdue');
    const tiles: RoomTile[] = [
      { label: 'Total', value: fmt(drawerStanding.total) },
      { label: 'Paid', value: fmt(drawerStanding.paid), tone: drawerStanding.paid > 0.005 ? 'good' : undefined },
      {
        label: 'Left',
        value: fmt(drawerStanding.remaining),
        tone: overdue ? 'danger' : drawerStanding.remaining > 0.005 ? 'warn' : undefined,
      },
      {
        /* ⚠ "Paid off", the CLUB BILL ROOM'S OWN WORD for this state, not a second spelling of it.
           Two rooms describing one condition two ways is the drift the one-word rule exists to
           stop, and the club room got here first. */
        label: 'Next due',
        value: nextDue ? fmt(nextDue.remaining) : 'Paid off',
        sub: nextDue ? fmtDate(nextDue.dueDate) : undefined,
      },
    ];
    /* ⚠ THE CHIP COUNTS PIECES, NEVER DOLLARS — "2 of 3 paid" is the mockup's own words, and the
       dollars are three tiles to its left.
       ⚠ THE SAME THREE DRESSES THE CLUB BILL'S CHIP WEARS, deliberately: red overdue, green paid,
       quiet otherwise. Two rooms showing one kind of standing must not do it in two palettes.
       ⚠ An over-payment gets its own sentence rather than a fourth silent state — the tiles would
       read "Left $0.00" and say nothing about the excess. AMBER, not red: over-payment is
       ACCEPTED by design (R6), so it is worth noticing and is not a failure. */
    const status = drawerStanding.over > 0.005
      ? <span className={`${styles.badge} ${styles.badgeCompleted}`}>{fmt(drawerStanding.over)} over the total</span>
      : unpaid.length === 0
        ? <span className={`${styles.badge} ${styles.badgeApproved}`}>Paid</span>
        : <span className={`${styles.badge} ${overdue ? styles.badgeOverdue : styles.badgeDraft}`}>
            {paidCount} of {drawerStanding.installments.length} paid
          </span>;
    return { tiles, status, walk };
  }, [drawerExpense, drawerStanding, payBills, allPayablesRaw]);

  /** The payment this room is asking about, read from the OPEN bill's standing — an id left over
   *  from a bill the walk has moved off simply finds nothing. */
  const undoAskPayment = drawerStanding?.payments.find(p => p.id === undoAsk) ?? null;
  /* ⚠ Neither the question nor the fold's self-opening travels between records. Without the first,
     a coach who asked about a payment, stepped to the next bill and stepped back would find the
     question still standing.
     ⚠⚠ THE SECOND IS THE `/review` FIX (2026-09-04). `paidThisSession` was set and never cleared,
     so "a payment landed on THIS bill" stayed true for the rest of the visit — and because the
     shell re-keys the fold on that flag, every RETURN to that bill remounted History open again,
     overriding a coach who had collapsed it. Clearing it when the room moves on is what makes the
     shell's own claim ("it flips at most twice in a record's life") true rather than aspirational. */
  useEffect(() => {
    setUndoAsk(null);
    setPaidThisSession(null);
  }, [drawerFor]);

  /**
   * WHAT ACTUALLY HAPPENED — the recorded payments, inside the room's History fold (Phase C).
   *
   * ⚖ THEY USED TO SIT UNDER THE SCHEDULE, ALWAYS OPEN. The room's anatomy puts what already
   * happened behind a fold and leaves the schedule as the one open view, which is the same call
   * every other room made. Nothing about the rows changed on the way in EXCEPT where the Remove
   * question lands: it docks in the foot now (`paymentRemoveQuestion`), never under its own row.
   */
  const billHistoryRows = drawerExpense && drawerStanding
    ? drawerStanding.payments.map(p => {
      const expense = drawerExpense;
      /* ⚠⚠ WHO PAID IT, ON THE LIST ITSELF (money centralization P4). It is here rather than behind
         an Edit because a read-only money assistant never gets one — the §104 walk found details
         that existed only behind a button that account cannot press, and "who is the team out of
         pocket to?" is not a detail to hide from whoever is reading the books. */
      const payer = effectivePayerId(p, expense.paidByPlayerId);
      /* ⚠ A WHOLE PHRASE, never a bare name substituted into a possessive — the same fallback rule
         the consequence line follows. A payer whose roster row has gone (the column is ON DELETE
         SET NULL) still reads honestly. */
      const payerName = formatPlayerFirstLast(payer ? roster.find(r => r.id === payer) : undefined);
      return (
        <div className={styles.payDrawerLine} key={p.id}>
          <span className={styles.payDrawerDate}>{fmtDate(p.paidDate)}</span>
          <span className={styles.payDrawerWhat}>
            {p.method || 'Payment'}
            {p.note ? <span className={styles.mutedInline}> · {p.note}</span> : null}
            {payer && (
              <span className={styles.mutedInline}>
                {' '}· {payerName ? `${possessive(payerName)} family` : 'A family'} paid direct
                {' '}— no team cash moved
              </span>
            )}
          </span>
          <span className={styles.payDrawerAmt}>{fmt(p.amount)}</span>
          {/* ⚠ R5 — Remove deletes THIS payment, and the books go back by exactly its amount, read
              from its own recorded entry. It ASKS first, in the same named-consequence shape the
              Delete flow uses — but the question is in the FOOT (plan §10), so the button simply
              raises it and stays where it is.
              ⚠⚠ "REMOVE", RED, LIKE EVERY OTHER DOOR THAT ASKS FIRST (owner ruling, §135 walk
              2026-09-03). The word tracks the guard across the whole portal: UNDO is one tap with
              no question and nothing destroyed (a club installment, and only that); REMOVE asks,
              because money or a family's credit moves. This one asks. */}
          {canWriteMoney && undoAsk !== p.id && (
            <button
              className={`${styles.btnGhost} ${styles.compactAction}`}
              style={{ color: 'var(--danger)' }}
              aria-label={`Remove the ${fmt(p.amount)} payment`}
              disabled={undoBusy === p.id}
              onClick={() => setUndoAsk(p.id)}
            >
              {undoBusy === p.id ? 'Removing…' : 'Remove'}
            </button>
          )}
        </div>
      );
    })
    : null;

  /**
   * THE QUESTION A REMOVE RAISES, WITH THE FIGURE IN IT (owner, 2026-08-20) — docked in the room's
   * foot (owner, §134 walk 2026-09-03; plan §10).
   *
   * ⚠⚠ IT REPLACED A TWO-TAP ARM that re-labelled the button to "Undo $200.00?" — which reads as a
   * label rather than a question, so nothing told a coach their previous click had armed anything.
   * ⚠⚠ AND IT MOVED OUT OF THE BODY. Rendered under its own row it could land below the fold on a
   * bill with a dozen pieces, so pressing Remove looked like it did nothing — the same defect the
   * club request's Withdraw had, found by the owner on that screen and fixed on every sibling.
   */
  /** Who fronted the payment the room is asking about — a family, or the team itself. */
  const askPayer = drawerExpense && undoAskPayment
    ? effectivePayerId(undoAskPayment, drawerExpense.paidByPlayerId) : null;
  const askPayerName = formatPlayerFirstLast(askPayer ? roster.find(r => r.id === askPayer) : undefined);
  /**
   * ⚠⚠ WHAT THIS BILL WILL OWE ONCE THE PAYMENT IS GONE — RE-DERIVED, never `remaining + amount`
   * (`/review`, money lens, 2026-09-04). That addition is right only while the bill is not
   * OVER-paid, and `remaining` is floored at zero by design (R6 accepts over-payment), so on a
   * $100 bill carrying $130 the sentence promised "$50.00 still owing" where the truth after the
   * removal was $20 — and past the tipping point it promised money owed on a bill that was still
   * over. The removal takes exactly this payment off `paid`, so the answer is the standing's own
   * arithmetic run once more without it.
   * ⚠ Carried in from the code this phase re-homed rather than introduced here — but it now sits
   * inside a confirmation whose whole promise is that its figure and the outcome cannot drift.
   */
  const owingAfterRemoval = undoAskPayment && drawerStanding
    ? Math.max(0, Math.round((drawerStanding.total - (drawerStanding.paid - undoAskPayment.amount)) * 100) / 100)
    : 0;
  const billFootQuestion = drawerStanding && undoAskPayment ? (
    <div className={styles.dangerConfirm} role="alertdialog" aria-label={`Remove the ${fmt(undoAskPayment.amount)} payment?`}>
      <p className={styles.dangerConfirmTitle}>
        Remove the {fmt(undoAskPayment.amount)} payment from {fmtDate(undoAskPayment.paidDate)}?
      </p>
      {/* ⚖ THE BRANCH THIS COMMENT PREDICTED HAS ARRIVED (money centralization P4). It used to
          read: "a commitment can never be paid out of pocket… if a family is ever allowed to
          front a commitment, this sentence is one of the places that has to learn about it." A
          family can now front one PAYMENT of a bill the team otherwise pays, so the two outcomes
          are opposites and the coach is told which. */}
      {askPayer ? (
        <p className={styles.dangerConfirmBody}>
          <strong>No team cash moves</strong> — a family paid this direct. This bill returns to{' '}
          {fmt(owingAfterRemoval)} still owing, and what the team owes{' '}
          {askPayerName ? `${possessive(askPayerName)} family` : 'that family'} drops by{' '}
          <strong>{fmt(undoAskPayment.amount)}</strong>.
        </p>
      ) : (
        <p className={styles.dangerConfirmBody}>
          Cash on hand goes back <strong>up by {fmt(undoAskPayment.amount)}</strong>, and this bill
          returns to {fmt(owingAfterRemoval)} still owing.
        </p>
      )}
      <div className={styles.dangerConfirmActions}>
        <button className={styles.btnGhost} disabled={undoBusy === undoAskPayment.id}
          onClick={() => setUndoAsk(null)}>
          Keep it
        </button>
        <button className={styles.btnDanger} disabled={undoBusy === undoAskPayment.id}
          onClick={() => { if (drawerExpense) void undoPayment(drawerExpense, undoAskPayment); }}>
          {undoBusy === undoAskPayment.id ? 'Removing…' : `Remove ${fmt(undoAskPayment.amount)}`}
        </button>
      </div>
    </div>
  ) : undefined;

  /* ── Adding one dated payment, in place under the schedule (§114 walk, 2026-08-27) ───────────
     ⚠ THE FIELDS LIVE HERE RATHER THAN IN A CHILD COMPONENT because the row belongs to the
     schedule, and the schedule is this panel's — the whole split of Part B is that the fields on
     the page are `CommitmentView`'s and everything that touches the plan or the money stays here. */
  const [addingRow, setAddingRow] = useState(false);
  const [addRowDate, setAddRowDate] = useState('');
  const [addRowAmount, setAddRowAmount] = useState('');
  const [addRowBusy, setAddRowBusy] = useState(false);
  /** The belt to `addRowBusy`'s braces — see `addInstallmentInline` (`/review`, 2026-09-04). */
  const addRowRef = useRef(false);
  const [addRowError, setAddRowError] = useState('');

  function closeAddRow() {
    setAddingRow(false);
    setAddRowDate('');
    setAddRowAmount('');
    setAddRowError('');
  }

  /**
   * Append one payment to a bill's schedule.
   *
   * ⚠⚠ THE PLAN IS REBUILT FROM THE LIVE STANDING AT SUBMIT, and every existing row carries its
   * STORED ID. The server matches rows by id and treats anything it does not recognise as brand
   * new, so a plan sent without them reads as "delete all of these and create these" — the exact
   * shape in which a positional row key once re-pointed a recorded payment at the wrong piece.
   * Reading the standing here rather than at open time also means a payment recorded in another
   * tab while this row sat open cannot be written back out of existence.
   *
   * ⚠ NO CLIENT-SIDE COPY OF THE PLAN RULES. The route runs `parseInstallmentPlan`, which owns the
   * ceiling, the per-row sentences and the id carry-through; its refusal is written for a coach and
   * is shown here as-is. A second validator on this side is how the schedule editor's two copies
   * drifted apart before.
   */
  async function addInstallmentInline(e: RepTeamExpense) {
    /* ⚠⚠ A REF LATCH, NOT THE STATE FLAG BESIDE IT (`/review`, 2026-09-04) — the same belt
       `savingRef` and `undoRef` already wear in this file, for the reason stated on both: a second
       click lands before React commits `disabled`, and here that sends a SECOND plan rebuilt from
       the same pre-click schedule, appending the row twice. The state flag stays: it is what the
       button reads. */
    if (addRowRef.current || addRowBusy) return;
    addRowRef.current = true;
    const standing = standings[e.id];
    setAddRowBusy(true);
    setAddRowError('');
    try {
      const existing = piecesByNumber(standing).map(p => ({
        id: p.id, dueDate: p.dueDate, amount: p.amount,
      }));
      const res = await roomWrite(`/api/coaches/${orgSlug}/teams/${teamId}/expenses/${e.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          installments: [...existing, { dueDate: addRowDate, amount: addRowAmount }],
        }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not add the installment.');
      closeAddRow();
      await refreshAfterWrite();
    } catch (err: any) {
      setAddRowError(err?.message ?? 'Could not add the installment.');
    } finally {
      addRowRef.current = false;
      setAddRowBusy(false);
    }
  }

  /* ⚰ `billBackTo` WAS DELETED HERE (Phase C). It named the arrow at the top of the bill's PAGE —
     "Ledger" — and the code's own note called the hardcoded label a fragility. A room closes onto
     the list it opened over, so there is nothing left to name. */

  const foldKeys = groupBy === 'due' ? payPeriods.map(p => p.key) : payBills.map(b => b.key);
  /**
   * Bills open shut, periods open open — see `flippedFolds`.
   *
   * ⚠⚠ THIS MAY ONLY DEPEND ON `groupBy`, NEVER ON HOW MANY GROUPS ARE CURRENTLY VISIBLE.
   * Two reasons, and the second one is a bug that actually shipped into this working copy:
   *
   * 1. **A filter narrows content; it does not restyle the screen** (owner ruling 2026-08-26,
   *    choosing this over a "one group opens itself" variant). Ticking a tag must not change the
   *    resting shape of the list it filters.
   * 2. **`flippedFolds` is a DELTA, not a state.** It records the keys that differ from this
   *    default, so the moment the default moves, every entry in it reverses meaning. A version of
   *    this line reading `groupBy === 'commitment' && foldKeys.length > 1` did exactly that: open a
   *    bill among several, then filter down to that one bill, and it re-folded itself — hiding the
   *    very thing the coach had just narrowed to, with the bulk toggle gone too. Three independent
   *    review lenses found it. If a future default needs to vary with anything else on screen,
   *    `flippedFolds` has to stop being a delta first.
   */
  const foldDefaultShut = groupBy === 'commitment';
  /** Is this group shut right now? The default, flipped by anything the coach has toggled. */
  const isShut = (key: string) => foldDefaultShut !== flippedFolds.has(key);
  /** Is everything shut? Decides whether the one control says "Fold all" or "Open all" — two
   *  buttons for one toggle would be the click tax this strip is trying to avoid. */
  const allFolded = foldKeys.length > 0 && foldKeys.every(isShut);

  /** The two id lookups a register row needs to find its record. Same reasoning as the memo above:
   *  rebuilding two Maps over every expense and arrival on each keystroke is work the form's text
   *  inputs were making this screen do for nothing. */
  const expenseById = useMemo(() => new Map(expenses.map(e => [e.id, e])), [expenses]);
  /* Each payee's money THIS SEASON, read from the book's own rows (round 3, D9 + D9a): the Payees window
     and the Ledger can never disagree about one payment. A row names a payee through the bill behind it. */
  const payeeMoney = useMemo(() => payeeMoneyByPayee(
    book?.book ?? [],
    r => (r.open?.kind === 'expense' ? expenseById.get(r.open.id)?.payeeId ?? null : null),
  ), [book, expenseById]);
  const moneyInById = useMemo(() => new Map(moneyIn.map(m => [m.id, m])), [moneyIn]);

  // ?view= — the fold's address for a view of the one book (?view=timeline|bills|due), with the
  // legacy ?tab= names still honoured (schedule/commitments/payables — years of bookmarks, the
  // BvA drill-in, the legacy-address mapper and the UAT smoke spec all sent them). Reactive on
  // the search params, not mount-only: under the Money hub this panel stays mounted across
  // visits, so following "See the full payment schedule" a second time must jump the view again
  // rather than silently doing nothing because it already fired once.
  /* ⚠ THE URL OUTRANKS THE REMEMBERED VIEW, and then BECOMES it: landing on ?view=due switches
     the book to the schedule AND updates this device's memory (the persist effect watches
     `view`), so the commitment page's back arrow — which carries no view — returns to what the
     coach was last reading. */
  const wantedView = seasonSearchParams.get('view');
  const wantedTab = seasonSearchParams.get('tab');
  useEffect(() => {
    if (wantedView && isLedgerView(wantedView)) { setView(wantedView); return; }
    if (wantedTab && TAB_AS_VIEW[wantedTab]) setView(TAB_AS_VIEW[wantedTab]);
  }, [wantedView, wantedTab]);

  /* ?filter= and ?scheduled= — where the Overview's next-30-days window lands (plan §4.5).
     ⚠ SAME REACTIVITY RULE AS `?view=` ABOVE, for the same reason: this panel stays mounted across
     visits under the hub, so clicking a second window row must re-narrow the book rather than
     silently do nothing because the effect already fired once.
     ⚠ THESE PARAMS NAME REGISTER CONTROLS, SO THEY FORCE THE TIMELINE (fold, 2026-08-28). A coach
     whose remembered view is By bill would otherwise follow "show me the scheduled dues" and land
     on a list whose narrowing they cannot see — the filter applied to an invisible register. */
  const wantedFilter = seasonSearchParams.get('filter');
  const wantedScheduled = seasonSearchParams.get('scheduled');
  useEffect(() => {
    if (!wantedFilter && wantedScheduled !== '1') return;
    setView('timeline');
    if (wantedFilter && REGISTER_FILTERS.some(f => f.id === wantedFilter)) {
      // 'all' means "clear the filter" — an empty set, never a set containing the literal string
      // 'all', which isn't a real kind.
      setSelectedKinds(wantedFilter === 'all' ? new Set() : new Set([wantedFilter as RegisterKind]));
    }
    /* ⚖ 'all' IS THE WHOLE BOOK ("See the whole book", owner 2026-11-27): every narrowing this sitting
       holds goes, not the kind alone — the panel stays mounted, so a dues "View" pressed earlier would
       otherwise still be on it. And the dates go to Whole season (owner 2026-11-27), so the link means
       what it says; the saved habit is not overwritten. */
    if (wantedFilter === 'all') {
      setDatePreset('season');
      setSelectedCategories(new Set());
      setSelectedItems(new Set());
      setFilterTagIds(new Set());
      setLedgerQuery('');
      setSelectedStatus(new Set<RegisterStatus>(['actual', 'overdue', 'scheduled']));
    }
    /* Adds Scheduled to whatever's already selected rather than replacing it — the deep link means
       "also show what's coming," not "show only what's coming." */
    if (wantedScheduled === '1') {
      setSelectedStatus(s => new Set([...s, 'scheduled']));
      /* ⚠ AND the date window must be able to SEE forward (/review). A remembered backward preset
         ("Last 30 days" ends today) — or a pinned custom range — would window out the exact row
         this link promised to show, a miss the old always-fresh ±30 default made impossible. The
         same reasoning as the line above: the link's intent outranks the sitting narrowing.
         Widens the VIEW only — the coach's saved habit is deliberately not overwritten. */
      setDatePreset(p => (p === 'around' || p === 'season') ? p : 'around');
    }
  }, [wantedFilter, wantedScheduled]);

  // Create a new money tag on the fly from the combobox; returns the new tag so the picker can
  // select it immediately. Adds it to the loaded library so it shows up without a full reload.
  async function createMoneyTag(name: string): Promise<RepTeamTag | null> {
    setSaveError('');
    try {
      const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/expense-tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        setSaveError((await res.json().catch(() => ({}))).error ?? 'Could not create tag');
        return null;
      }
      const { tag } = await res.json();
      setExpenseTags(prev => [...prev, tag]);
      return tag as RepTeamTag;
    } catch {
      setSaveError('Could not create tag');
      return null;
    }
  }

  /**
   * Save the form — a create or an update, both kinds, one path.
   *
   * ⚠ AN EDIT SENDS ONLY WHAT THE COACH COULD ACTUALLY CHANGE. A locked figure is left out of the
   * request entirely rather than sent back unchanged: the server refuses any locked field it is
   * given, so echoing the current amount on a paid record would turn "I renamed it" into a 409.
   */
  /**
   * Save an arrival — income, or money back on something (mig 243).
   *
   * ⚠ ITS OWN PATH, ITS OWN ENDPOINT, ITS OWN TABLE. A refund is not a negative expense, so nothing
   * here goes near the expenses route: every existing sum over that table keeps its sign because
   * these rows never enter it. Kept beside `saveRecord` rather than folded into it because the two
   * share only the picker — different fields, different validation, different consequences.
   */
  async function saveMoneyIn() {
    const amount = parseFloat(form.amount);
    if (categories.length > 0 && !form.budgetItemId) {
      throw new Error(entryKind === 'refund'
        ? 'Pick what this is paying you back for — it is what lets the refund reduce the right row.'
        : 'Pick a category and item — they line this up with your budget.');
    }
    if (isNaN(amount) || amount <= 0) throw new Error('Enter a valid amount');
    if (!form.receivedDate) throw new Error('Enter the date the money arrived');

    const payload = {
      amount,
      receivedDate: form.receivedDate,
      budgetItemId: form.budgetItemId || null,
      description: form.description.trim() || null,
      notes: form.notes.trim() || null,
      // Only a refund has a "who paid it back"; an income record has nothing it could mean.
      receivedFrom: entryKind === 'refund' ? (form.receivedFrom || null) : null,
    };

    const res = editingMoneyIn
      ? await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/money-in/${editingMoneyIn.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
      : await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/money-in`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          // ⚠ The KIND is set at creation and never sent on an edit — income and money back are
          // different events, not two labels on one.
          body: JSON.stringify({ ...payload, kind: entryKind === 'income' ? 'income' : 'money_back' }),
        });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Save failed');
  }

  /**
   * Create a sponsorship that is still a PROMISE (§135). The sponsor branch's create with
   * `sponsorStatus: 'pledged'` — no date received, no method, an expected-by instead — which is
   * exactly the body the retired pledge sheet sent, to the same route.
   *
   * ⚠ THE REFUSALS ARE THE SHEET'S, WORD FOR WORD. They were the only thing that form owned that
   * this one did not, and re-wording them on the way across would have been a silent copy change
   * inside a mechanical move.
   */
  async function savePledge() {
    const name = conv.sponsorName.trim();
    if (!name) throw new Error('The sponsor needs a name.');
    const n = Number(form.amount);
    if (isNaN(n) || n <= 0) throw new Error('A pledge needs an amount greater than zero.');
    const plan = sharesFromRows(convSponsorPlan);
    const planProblem = creditPlanProblem(plan, n);
    if (planProblem) throw new Error(planProblem);
    const res = await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/fundraisers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'sponsor',
        sponsorStatus: 'pledged',
        name,
        description: form.notes.trim() || null,
        sponsorAmount: n,
        expectedBy: pledgeExpected || null,
        /* ⚠ THE PROMISE NAMES ITS LINE TOO (mig 285), and this half is the one that matters most: a
           pledge is precisely the record whose money has not landed yet, so telling the plan where
           it will land is the whole point of budgeting it. Leaving the pledge form off while its
           received twin carried the field would have been the same record born two different ways
           on one screen. */
        budgetItemId: conv.sponsorBudgetItemId || null,
        creditPlan: plan,
        tagIds: formTags,
      }),
    });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not log the pledge');
    dismissForm();
    await refreshAfterWrite();
  }

  async function saveRecord() {
    /* ⚠⚠ BELT TO `saving`'s BRACES (`/review`, concurrency lens, 2026-08-20). A second click can
       land before React commits the disabled attribute, and on the ADD path there is no server-side
       idempotency to catch it — two clicks make two costs. `GenerateInstallmentsModal` carries this
       same ref for the same reason; this form did not. */
    if (savingRef.current) return;
    savingRef.current = true;
    setSaveError('');
    setFutureDateRefused(false);
    setSaving(true);
    try {
      /* The conversation's branch records go through their HOME TAB's writer — never this form's
         ledger save (P1: the conversation adds no write paths). Add mode only: an edit derives
         its kind from the record and `convBranch` is never set for one. */
      if (!editing && !editingMoneyIn) {
        /* ⚠ A COMMITMENT'S OWN DOOR ASKS NO SUCH QUESTION. Payables' "Add a commitment" opens this
           form in its setup mode — one kind of record, stated rather than chosen — so there is no
           conversation answer to be missing (owner ruling B2, 2026-08-23). */
        if (convBranch === null && !isPayableForm && !pledgeHandOff) throw new Error('Choose what happened first.');
        /* ⚠ THE PLEDGE WRITES THROUGH THE SAME ROUTE THE "+ Pledge" DOOR ALWAYS USED (§135) —
           one flag apart from the sponsor branch's own create. Like every other hand-off answer
           it leaves this form's ledger save entirely: the conversation still adds no write path,
           it just hosts one more form. */
        if (pledgeHandOff) {
          await savePledge();
          return;
        }
        if (convBranch !== null && CONV_DIRECT.has(convBranch)) {
          await saveConversationBranch();
          return;
        }
        /* Paying down a bill is the SAME first answer — "we paid for something" — with the picker's
           "Bills you owe" group chosen instead of a budget item (C2). It writes through the bill's
           own payments route, so it leaves this form's ledger save entirely. */
        if (convBranch === 'spend' && conv.spendExpenseId) {
          await saveBillPayment();
          return;
        }
      }
      if (isMoneyInForm) {
        await saveMoneyIn();
        dismissForm();
        await refreshAfterWrite();
        return;
      }
      /* ⚠ `isPayableForm`, NEVER `formKind`, AND THE DISTINCTION IS NOT COSMETIC. `formKind` is only
         written when ADDING; an edit derives its kind from the record. Reading the raw state here
         meant that opening the screen fresh and going straight to a pencil on a PAYABLE saved as
         though it were an expense — the deposit and balance were silently dropped from the request,
         the server saw no such fields, and the save returned 200 with the figures unchanged. The
         form rendered correctly the whole time, because the JSX had always used the derived value.
         Caught by the correctness lens, 2026-08-15; introduced by the cleanup pass that made
         `isPayableForm` derived without following it here. */
      const isPayable = isPayableForm;
      const amount = parseFloat(form.amount);
      if (!form.description.trim()) throw new Error('Description is required');

      /* ── The commitment's plan, as the editor states it (Payables Rebuild P4) ──────────────
         ⚠⚠ VALIDATED BY THE SERVER'S OWN VALIDATOR, NOT BY A COPY OF ITS RULES (`/simplify`,
         altitude lens, 2026-08-20). `parseInstallmentPlan` is the one door every writer of a plan
         goes through — the cent floor, the real-calendar-date check, the row-naming refusals and
         the series ceiling all live there. This screen had hand-copied the first two so it could
         name the offending row, and the two copies had already drifted apart in wording; the row
         naming moved INTO the shared function instead, so a stale tab that reaches the route is
         told exactly what the form would have told it. */
      let commitmentInstallments: Array<{ amount: number; dueDate: string }> = [];
      if (isPayable) {
        const parsed = parseInstallmentPlan(formPlan.map(r => ({
          amount: parseFloat(r.amount),
          dueDate: r.date,
          // Carried so the server can match this row to the piece it already is (PlanRow.id).
          ...(r.id ? { id: r.id } : {}),
        })));
        if ('error' in parsed) throw new Error(parsed.error);
        commitmentInstallments = parsed.plan;
        /* ⚠⚠ MONEY ALREADY PAID MUST NOT BE STRANDED (S6) — the successor of "a settled split
           cannot go back to one amount". Removing rows makes the payments re-apply, and if there is
           no longer room for them the bill silently starts reading as over-paid. The SERVER's check
           is the real one; this is the same decision, run on the same module, so the refusal a
           coach reads here and the one that would come back are one sentence. */
        if (editingStanding) {
          const strands = whyPlanStrandsPaidMoney(editingStanding, commitmentInstallments);
          if (strands) throw new Error(strands);
        }
      }
      /* ⚠ THE ASTERISK ON "What is this?" HAS TO MEAN SOMETHING. It was drawn as required and the
         comment above the field asserted it was, but nothing checked — so a coach could save a cost
         with no category and no item at all, and it landed in the "Not itemized" bucket this whole
         change exists to empty, silently. A label that promises and does not enforce is worse than
         no label: it teaches coaches the field is optional. The server refuses too. */
      if (categories.length > 0 && !form.budgetItemId) {
        throw new Error('Pick a category and item — they line this cost up with your budget.');
      }
      /* ⚠ R2 — A COMMITMENT HAS NO TYPED TOTAL to validate: its total is the sum of its pieces,
         checked row by row above and derived by the server. The form does not show the field. */
      if (!isPayable && (isNaN(amount) || amount <= 0)) {
        throw new Error('Enter a valid amount');
      }

      /* ⚠⚠ A DATE IN THE FUTURE IS NOT A PAYMENT (plan §3, ruled 2026-08-16). *Add money* records
         what HAPPENED — the whole reason the split exists — so a coach reaching for it to say
         "we've agreed to pay this in March" is on the wrong screen, and the honest answer names
         the right one rather than saving a payment that has not occurred.
         ⚠ The picker's `max` already blocks the calendar, so this catches the TYPED date, which is
         how the field is filled on a desktop. The server refuses it too; this is the courtesy, and
         the only place that can offer the door as a link. */
      if (!isPayable && form.paidDate && form.paidDate > tournamentToday()) {
        setFutureDateRefused(true);
        throw new Error('That hasn’t happened yet.');
      }

      /* ⚠⚠ A COST RECORDED HERE HAS A DATE (owner ruling B2, 2026-08-23). Leaving it blank used to
         be the documented way to say "not paid yet" — a second, invisible door to a commitment,
         beside the paid/owed fork that has now been deleted and the future-date refusal that hands
         a coach to Payables. Record is for money that MOVED, so it has a day. An EDIT is exempt:
         records created under the old rule exist and must stay editable without being forced into
         a date the coach cannot know. */
      if (!isPayable && !editing && !form.paidDate) {
        throw new Error('Enter the day the money left — or make it a bill if it hasn’t been paid yet.');
      }

      const common = {
        description:   form.description.trim(),
        category:      form.category.trim() || null,
        /* mig 240 — what the cost IS. The server derives the text category from the item, so the
           two keys the report reads can never disagree about one row.
           ⚠ SENT ON EVERY SAVE, INCLUDING AN EDIT OF A PAID RECORD. Re-filing a cost against the
           right item moves no money and posts nothing — which is why it was editable even under the
           old figure lock, and is unremarkable now that the figures are too. */
        budgetItemId: form.budgetItemId || null,
        notes:         form.notes.trim() || null,
        paymentMethod: form.paymentMethod.trim() || null,
        payeeId:       formPayee?.payeeId ?? null,
        payeePayer:    formPayee?.displayName ?? null,
        tagIds:        formTags,
      };

      /* ⚖ AN EDIT NOW SENDS EVERY FIGURE (owner ruling 2026-08-16). This used to omit anything that
         had posted, because the server refused it — echoing back an unchanged amount would have
         turned "I fixed a typo in the description" into a rejection. Nothing refuses now: the
         server moves the team's books to match whatever it is given, so there is no send-filter
         left to keep in step with a lock rule, which is one fewer copy of a rule that used to live
         in three places and failed silently in this one. */
      const edits: Record<string, unknown> = { ...common };
      if (isPayable) {
        /* R2 — no `amount` is sent for a commitment: its total IS the sum of its installments,
           and the server derives it. Sending one would be a second way of typing the same fact. */
        edits.installments = commitmentInstallments;
      } else {
        edits.amount = amount;
        if ((editingStanding?.payments.length ?? 0) === 1 && form.paidDate) {
          /* Correcting WHEN it was paid — sent only on a record with exactly ONE payment, because
             that is the only shape with a single date to correct. A record paid in pieces corrects
             a date by undoing the wrong payment and recording it again. */
          edits.paidDate = form.paidDate;
        }
      }

      const res = editing
        ? await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/expenses/${editing.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(edits),
          })
        : await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/expenses`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              expenseType: isPayable ? 'tournament_payable' : 'expense',
              ...common,
              /* ⚠ R2 — NO `amount` ON A COMMITMENT. Its total is the sum of its installments,
                 derived by the server, and the form no longer has a box for one. Sending the
                 unparsed field would put a `null` on the wire for a key the route reads only on
                 the other branch — harmless today, and exactly the kind of dead field a later
                 reader mistakes for a fact. */
              ...(isPayable ? {} : { amount }),
              ...(isPayable
                ? { installments: commitmentInstallments }
                : {
                    paidByPlayerId: form.paidByPlayerId || null,
                    /* ⚠ WHEN IT WAS PAID, and omitted entirely when the coach cleared the field —
                       that is how a cost gets recorded BEFORE it is settled, which is the state
                       every hand-entered cost used to land in whether the coach meant it or not.
                       ⚠ SENT ON AN OUT-OF-POCKET COST TOO, where it dates the family's credit
                       rather than a cash entry: a parent who paid the vendor a fortnight ago is
                       owed from then, and showing a date field that was quietly ignored would be
                       worse than not showing one. */
                    ...(form.paidDate ? { expensePaidAt: form.paidDate } : {}),
                  }),
            }),
          });

      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Save failed');
      dismissForm();
      await refreshAfterWrite();
    } catch (e: any) {
      setSaveError(e.message);
      // The refusal is ABOUT this exact state — editing anything makes it stale (see snapshot).
      setSaveErrorSnapshot({
        form, conv, plan: formPlan, payee: formPayee, tags: formTags, timing: formTiming,
      });
    } finally {
      /* ⚠ RELEASED WHEN THE REQUEST ENDS, which is the whole window that matters: the defect is a
         second click landing while the first save is IN FLIGHT, before React has committed the
         disabled attribute. Once it has returned, the form has either closed or is showing a
         refusal the coach must act on. ⚠ Released here rather than in `resetForm` — writing a ref
         from a function the render path can reach trips the compiler's ref rule. */
      savingRef.current = false;
      setSaving(false);
    }
  }

  /**
   * Delete the record being edited, reversing whatever it posted.
   *
   * The consequence is stated in the confirmation before this runs — see `deletePreview`. A refusal
   * (a pre-2026-08-15 payment whose ledger entry can't be identified uniquely) comes back as a
   * sentence written for the coach, so it is shown as-is and the form stays open.
   */
  async function deleteRecord() {
    if (!editing && !editingMoneyIn) return;
    setDeleting(true);
    setSaveError('');
    try {
      const res = editingMoneyIn
        ? await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/money-in/${editingMoneyIn.id}`, {
            method: 'DELETE',
          })
        : await fetch(`/api/coaches/${orgSlug}/teams/${teamId}/expenses/${editing!.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'Could not delete');
      dismissForm();
      /* ⚠⚠ DELETING THE BILL YOU ARE STANDING IN MUST CLOSE ITS ROOM — a room addressing a record
         that no longer exists is an empty overlay, reached by the coach's own successful action.
         ⚠ AND THE LIST STILL HAS TO BE RE-READ (Phase C). On the page this returned early: the
         navigation itself re-rendered the list. The room closes over a Ledger that is already
         mounted and still holding the deleted bill's row, so the refresh below is no longer
         optional — dropping it leaves the row on screen. */
      if (focusBillId) setFocusBillId(null);
      await refreshAfterWrite();
    } catch (e: any) {
      setSaveError(e.message);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  /* ⚠ THE INLINE "WHEN WAS THIS PAID?" PROMPT IS GONE, AND SO IS `doAction` (money redesign P3).
     They served ONE caller: the plain unpaid expense on the old Transactions list, which P1 kept
     deliberately — it was not a commitment, only its date was missing, and a modal for one field
     would have been more ceremony than the decision deserved. P1 said in as many words that "the
     register absorbs this row in P3, and this control goes with it." It has. Every Mark paid on
     the register — a commitment half or a plain cost — now opens the money form pre-filled and
     asks when, which is the one door a transaction is ever born through (plan §3).

     ⚠ The lesson that outlived the control, kept because it will apply again: the server took a
     chosen date on all three actions from the start, but the picker was built inline on the
     lump-sum button alone — so the two halves silently stamped today, on the records where
     back-dating matters MOST. Sharing the control is what made "all three" checkable rather than
     remembered. */

  /* The per-row tag editor that used to live here is gone (owner review 2026-08-15). Tags are a
     field on the record's own form now, so a row offers ONE door to a record rather than a general
     one and a narrower one to the same thing. Tagging costs a click more than it did; that trade
     was made deliberately, because tagging mostly happens at entry time in the Add form. */

  // Read-only chip row for an expense's tags (colour distinguishes org-shared from team-own).
  function tagChips(expenseId: string) {
    const ids = tagsByExpenseId[expenseId] ?? [];
    if (ids.length === 0) return null;
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.25rem', marginTop: '0.3rem' }}>
        {ids.map(id => {
          const tag = tagById.get(id);
          if (!tag) return null;
          return (
            <span key={id} className={`${styles.moneyTagChip} ${tag.teamId === null ? styles.moneyTagChipOrg : ''}`}>
              {tag.name}
            </span>
          );
        })}
      </div>
    );
  }

  /**
   * "Paid by" — the out-of-pocket choice, which only an EXPENSE has and only at creation.
   *
   * ⚠⚠ IT MOVED UNDER `More` (owner ruling 2026-08-16), REVERSING Q1's "stays above the
   * disclosure". Q1's reasoning was sound and is the reason the ruling comes as a PAIR: this is the
   * one field that does not describe the record but changes what it MEANS, so it could not be
   * hidden while nothing else announced it. What changed is that something else now does — the
   * consequence line above the buttons names the family and the credit, on every state, and it is
   * not collapsible. **Do not fold this without that line; do not remove that line while this is
   * folded.**
   *
   * ⚠ AND THE FOLD NAMES IT. "Add details (optional)" hid a decision behind a word that promised
   * nothing was inside; the label lists what is, so a coach recording a cost a parent fronted can
   * see where the question lives without opening anything.
   *
   * ⚠ CREATION ONLY. Changing it later would move a debt to a different household without touching
   * the credit, so an edit shows it as a stated fact — and only when there is something to state.
   * A team-paid expense says nothing, because "Paid by: the team" is the absence of news.
   *
   * Extracted from the JSX because as an inline expression it was three nested ternaries deep, which
   * is the point at which a reader counts brackets instead of reading branches.
   */
  function renderPaidBy() {
    /* ⚠ NEVER ON A MONEY-IN FORM, and the reason is the trap this release is most likely to fall
       into. "Paid by · a family, out of pocket" means the team OWES that family a credit; money
       back means the team owes nobody. Offering it here would put the two confusable halves on one
       screen with one meaning between them. */
    if (isPayableForm || isMoneyInForm) return null;

    /* ⚠⚠ THE COLLISION, PREVENTED RATHER THAN RESOLVED (money centralization P4, owner-approved
       2026-08-27). A bill that already says a family fronted it OWNS every payment against it, so
       the question is not asked a second time a few inches from its own answer — it is STATED, and
       the payment inherits it. Two answers to one question on one screen is the defect the filter-
       count ruling (2026-08-26) named; the server refuses a disagreeing pair for the same reason.
       ⚠ A cost genuinely split between two fronting households is a THIRD thing and is recorded as
       two costs. Do not reopen this as an override. */
    if (payingBill?.expense.paidByPlayerId) {
      const fronted = roster.find(p => p.id === payingBill.expense.paidByPlayerId);
      return (
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.label}>Paid by</label>
          <div className={styles.lockedField}>
            <span>
              A family, out of pocket
              {fronted ? <> — {formatPlayerLastFirst(fronted)}</> : null}
            </span>
            <span className={styles.lockedTag}>Set on the cost</span>
          </div>
          {/* The chip says WHAT; this says WHY — and this is the one screen where a coach could
              reasonably expect to be asked, so the silence needs a sentence. */}
          <p className={styles.formHint}>
            This cost says a family paid it. Every payment against it is theirs.
          </p>
        </div>
      );
    }

    if (editing) {
      if (!form.paidByPlayerId) return null;
      return (
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.label}>Paid by</label>
          <div className={styles.lockedField}>
            <span>A family, out of pocket</span>
            <span className={styles.lockedTag}>Set at creation</span>
          </div>
        </div>
      );
    }

    return (
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.label} htmlFor="expense-paid-by">Paid by</label>
        <SublinedChoice id="expense-paid-by" label="Paid by" variant="select" showClosedSub
          value={form.paidByPlayerId}
          onChange={id => setForm(f => ({ ...f, paidByPlayerId: id }))}
          options={[
            { value: '', name: 'The team', sub: '' },
            ...roster.map(p => ({ value: p.id, name: formatPlayerLastFirst(p), sub: '', closedSub: 'a family, out of pocket', group: 'A family, out of pocket' })),
          ]} />
        {/* ⚠ THE MONEY SENTENCE MOVED TO THE CONSEQUENCE LINE, and is not repeated here. It said
            the same thing twice, once inside a fold that can be shut — and the whole reason the
            fold is safe is that the surviving copy cannot be. See `consequenceLine`. */}
      </div>
    );
  }

  /**
   * "What happened?" — the conversation's first question, as a FIELD on the form (frames A/B).
   *
   * The open list IS approved mockup 01: eight sentences, two groups, live hints where the hub's
   * summary already knows something useful. ⚠ The hints read the summary riding the hub context —
   * never a fresh fetch on open (build prompt §2.8). Without a hub around (no provider), the
   * options simply carry no hints; the club answer needs to know org linkage and falls back to
   * the register's own flag.
   */
  function renderWhatField() {
    /* ⚠ LOCKED — the door named one record (owner ruling A). Both answers collapse into one stated
       band: the branch's own sentence, the subject the door supplied, and a quiet second line. No
       control at all, so there is nothing to switch and no ghost save to make. */
    if (convLock && (convBranch || pledgeHandOff)) {
      /* ⚠ THE SUBJECT IS OPTIONAL SINCE §135. Every lock until now came from a door standing on
         one existing RECORD, so there was always something to name after the dash. Fundraising's
         "+ Pledge" locks without one: it names what the form is FOR, not a record that exists —
         the sponsor is what the coach is about to type. A bare dash with nothing after it would be
         the band describing a subject it does not have. */
      const stated = convBranch ? CONV_BRANCH[convBranch].name : PLEDGE_HAND_OFF_ROW.name;
      return (
        <div className={`${styles.formGridFull} ${styles.convLockBand}`}>
          <span className={styles.convLockLine}>
            {stated}{convLock.subject ? ` — ${convLock.subject}` : ''}
          </span>
          {convLock.detail && <span className={styles.convLockDetail}>{convLock.detail}</span>}
        </div>
      );
    }
    const s = recordSignal?.summary ?? null;
    const live: Partial<Record<ConversationBranch, string>> = {};
    if (s) {
      if (s.dues.overdueCount > 0) {
        live.dues = `${s.dues.overdueCount} overdue · ${fmt(s.dues.overdueAmount)}`;
      } else if (s.dues.balanceOwing > 0.005) {
        /* ⚠ WHAT IS ACTUALLY LEFT TO CHASE, not the gross bill less cash (owner R1, 2026-09-09 ·
           /review). The old pair ignored every credit, so this chip could say "$300.00 still to
           come" in the record-money door while the Money Overview beside it said the bills were
           all in — and a written-off bill made that gap permanent, since it never reaches zero.
           `balanceOwing` is the figure the dues band and the Bills settled card both use. */
        live.dues = `${fmt(s.dues.balanceOwing)} still to come`;
      }
      if (s.fundraisers.activeCount > 0) {
        live.drive = s.fundraisers.activeCount === 1 ? '1 drive running'
          : `${s.fundraisers.activeCount} drives running`;
      }
      if (s.allocations.outstanding > 0.005) live.club = `${fmt(s.allocations.outstanding)} owed`;
      if (s.dues.familiesInCreditCount > 0) {
        // Dollars ride along like every other hint — and this is the summary's held-total's
        // one consumer, so the figure is not shipped speculatively (/simplify, 2026-08-23).
        live.payout = `${s.dues.familiesInCreditCount === 1 ? '1 family' : `${s.dues.familiesInCreditCount} families`} in credit · ${fmt(s.dues.familyCreditHeld)}`;
      }
    }
    const orgLinked = s ? s.orgLinked : (book?.orgLinked ?? false);
    return (
      <div
        ref={whatWrapRef}
        className={`${styles.field} ${styles.formGridFull} ${styles.convWhatWrap}`}
        data-escape-owner={whatOpen ? '' : undefined}
        onKeyDown={e => { if (e.key === 'Escape' && whatOpen) { claimEscape(e); setWhatOpen(false); } }}
      >
        {/* ⚠ Owns Escape while the list is open — same contract as `SublinedChoice`, and for the
            same reason: this field lives inside the Record conversation, which stacks over a room. */}
        <label className={styles.label}>What happened? *</label>
        <button
          type="button"
          ref={whatFieldRef}
          className={`${styles.convWhatField} ${convBranch === null && !isPayableForm ? styles.convWhatFieldEmpty : ''}`}
          aria-haspopup="listbox"
          aria-expanded={whatOpen}
          /* The list anchors to the BUTTON, not the wrapper (owner report from prod, 2026-09-28): the
             wrapper is a grid item, and on a phone a stretched form body once made it half the screen
             tall, so the list hung mid-screen over Cancel/Save. */
          onClick={() => setWhatOpen(o => !o)}
        >
          {/* On a handed-off form the field's standing answer is that form's own row — the whole
              reason it renders there (see `billHandOff` / `pledgeHandOff`). */}
          <span>
            {convBranch ? CONV_BRANCH[convBranch].name
              : pledgeHandOff ? PLEDGE_HAND_OFF_ROW.name
              : isPayableForm ? BILL_HAND_OFF_ROW.name
              : 'Choose…'}
          </span>
          <ChevronDown size={15} className={styles.convWhatCaret} aria-hidden />
        </button>
        {whatOpen && (
          <>
            <div
              ref={whatListRef}
              className={styles.convWhatList}
              role="listbox"
              aria-label="What happened?"
            >
              {CONV_GROUPS.map(group => (
                <Fragment key={group.label}>
                  <div className={styles.convWhatGroup}>{group.label}</div>
                  {group.options
                    .filter(id => id !== 'club' || orgLinked)
                    .map(id => (
                      <button
                        key={id}
                        type="button"
                        role="option"
                        aria-selected={convBranch === id}
                        className={styles.convWhatOpt}
                        /* The compiler flags selectBranch because the branch LOADERS it calls
                           read `convLoadGen.current` — but only inside their async bodies, after
                           the click, never during render (the same read pattern `loadSeq` has
                           always used one screen up). False positive, documented not obeyed. */
                        /* From a handed-off bill form, choosing a real answer is the way BACK —
                           the mirror of the hand-off, typing carried (owner, 2026-08-29). */
                        /* ⚠⚠ THE DIRECTIVE BELOW COVERS ONE LINE, SO THE HANDLER STAYS ON ONE
                           LINE. Both traps were sprung building §135: prose slipped BETWEEN the
                           directive and `onClick` moves the exemption onto the prose, and breaking
                           the handler across lines leaves everything past the first line
                           unexempted. Comments go above the directive; the expression stays here.
                           Picking an ordinary answer from a handed-off form hands BACK first —
                           each hand-off has its own mirror because each carries different fields
                           home (§135: the pledge's expected-by has nowhere else to live). */
                        // eslint-disable-next-line react-hooks/refs
                        onClick={() => (isPayableForm ? handBackFromBillForm(id) : pledgeHandOff ? handBackFromPledgeForm(id) : selectBranch(id))}
                      >
                        <span>
                          <span className={styles.convWhatOptName}>{CONV_BRANCH[id].name}</span>
                          <span className={styles.convWhatOptSub}>{CONV_BRANCH[id].sub}</span>
                        </span>
                        {live[id] && <span className={styles.convWhatOptLive}>{live[id]}</span>}
                      </button>
                    ))}
                </Fragment>
              ))}
              {/* ⚖⚖ THE THIRD GROUP IS A HAND-OFF, NOT A BRANCH (owner, fold round 3, 2026-08-28
                  — option C). It is deliberately NOT in `CONV_GROUPS` and NOT a
                  `ConversationBranch`: picking it walks the coach out of the conversation into
                  the BILL form with their typing kept — the same act as the future-date refusal,
                  promoted to a front door. The modal retitles to "Add a bill" and its "nothing
                  moves" consequence pins by Save, so the change of acts is announced. See
                  `handOffToBillForm`'s header for why ruling B allows a hand-off and forbids a
                  fork. ⚖ Its words became an ANSWER and the hand-off became REVERSIBLE
                  (owner, 2026-08-29): what happened is the team AGREED to pay — a real event even
                  though no money moved — so the field can stand on this row on the bill form and
                  every choice in this list stays revisable, this one included. */}
              {/* ⚖ TWO ROWS NOW, ONE EACH WAY (owner ruling, §135 walk 2026-09-03). The group was
                  built holding only the obligation the TEAM takes on; the one a sponsor takes on
                  toward the team was hidden inside "a sponsor came through" — an answer a coach had
                  to give before they could say that nobody had. Both are the same event: a promise,
                  no money, a form that sets one up. */}
              <div className={styles.convWhatGroup}>Not paid yet</div>
              <button
                type="button"
                role="option"
                aria-selected={isPayableForm}
                className={styles.convWhatOpt}
                /* Already on the bill form: re-picking the standing answer is a no-op close, the
                   same shape as `selectBranch`'s own same-answer early return. */
                onClick={() => { setWhatOpen(false); if (!isPayableForm) handOffToBillForm(); }}
              >
                <span>
                  <span className={styles.convWhatOptName}>{BILL_HAND_OFF_ROW.name}</span>
                  <span className={styles.convWhatOptSub}>{BILL_HAND_OFF_ROW.sub}</span>
                </span>
              </button>
              <button
                type="button"
                role="option"
                aria-selected={pledgeHandOff}
                className={styles.convWhatOpt}
                onClick={() => { setWhatOpen(false); if (!pledgeHandOff) handOffToPledgeForm(); }}
              >
                <span>
                  <span className={styles.convWhatOptName}>{PLEDGE_HAND_OFF_ROW.name}</span>
                  <span className={styles.convWhatOptSub}>{PLEDGE_HAND_OFF_ROW.sub}</span>
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  /**
   * The four home-tab branches' bodies (dues receipt · drive amount · club settlement · payout).
   * Same grammar as the ledger branches: the branch's one real question, the shared fields, and a
   * consequence line stating dollars before anything saves. ⚠ Consequences RESTATE the writer's
   * own behaviour (overpayment becomes a credit; a payout is capped) — they never compute a
   * figure the register would then have to agree with.
   */
  function renderConvBody() {
    const amount = Number(form.amount) || 0;
    const consequence = (body: ReactNode) => (
      <p className={`${styles.formHint} ${styles.formHintConsequence} ${styles.formGridFull}`}>
        <strong>When you save:</strong> {body}
      </p>
    );

    /**
     * ⚖ THE PLEDGE FORM — the promise, in the conversation (owner ruling, §135 walk 2026-09-03).
     *
     * It is the new-sponsor form with the two facts that only apply to money that ARRIVED taken
     * out (date received, how it came) and the one that only applies to money that has not put in
     * its place (expected by, a date in the FUTURE — the only such field on this form, which is
     * why `max` is deliberately absent where every other date here carries `moneyMovedMaxDate()`).
     *
     * ⚠ IT IS THE SAME FORM THE "+ Pledge" DOOR OPENS, not a copy of it — that door opens THIS
     * conversation locked (see the Fundraising panel). One form means the owner's "both should
     * look the same" cannot rot: there is no second thing to keep in step.
     */
    if (pledgeHandOff) {
      prefillSponsorRaisingFor();
      const plan = sharesFromRows(convSponsorPlan);
      const planProblem = amount > 0 ? creditPlanProblem(plan, amount) : null;
      return (
        <>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            {/* ⚠ "Sponsor or grant", and the picker above says the same (owner ruling
                2026-09-08). The two behave identically — a promise, then money arriving, optionally
                crediting families — and the only consequence of the difference is which Sponsorship
                line it reports against, which is what "Raising for" answers. Three labels say
                "grant" where none did; there is no sponsor-or-grant switch and there is not going
                to be one. */}
            <label className={styles.label}>Sponsor or grant *</label>
            <input
              className={styles.input}
              value={conv.sponsorName}
              onChange={e => setConv(c => ({ ...c, sponsorName: e.target.value }))}
              placeholder="e.g. Riverdale Dental, or Community Sport Grant"
            />
          </div>
          <RaisingForField
            kind="sponsor"
            categories={categories}
            value={sponsorRaisingFor}
            onChange={v => setConv(c => ({
              ...c,
              sponsorBudgetItemId: v.itemId ?? '',
              sponsorBudgetItemName: v.itemName,
              sponsorBudgetCategoryName: v.categoryName,
            }))}
            orgSlug={orgSlug}
            teamId={teamId}
          />
          {convAmountField('Pledged amount *')}
          <div className={styles.field}>
            {/* ⚠ NO `max`. Every other date on this form is a day money moved and cannot be in the
                future; this one is the whole point of the answer — when the money is expected. */}
            <label className={styles.label}>Expected by</label>
            <DateInput
              className={styles.input}
              value={pledgeExpected}
              onChange={v => setPledgeExpected(v)}
            />
          </div>
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.label}>Credit families</label>
            <SponsorCreditPlanEditor
              rows={convSponsorPlan}
              onChange={setConvSponsorPlan}
              families={roster.map(pl => ({ id: pl.id, name: formatPlayerLastFirst(pl) }))}
              defaultShare={sponsorDefaultPct !== null ? String(sponsorDefaultPct) : '0'}
              problem={planProblem}
              schedules={convSchedules?.schedules ?? null}
              creditMode={convSchedules?.creditMode ?? null}
            />
          </div>
          {/* Folded the same way as its received twin below (owner, 2026-09-21) — the two forms
              hand typing to each other, so a note that sits behind "More" on one cannot stand in
              the open on the other. No "how" here: no money has moved yet. */}
          {convMoreFold('More — tags, note', Boolean(form.notes || formTags.length), <>
            {convTagsField()}
            {convNoteField('Optional details…')}
          </>)}
          {consequence(<>
            <strong>nothing moves.</strong> The promise joins the plan and the forward view —
            record each cheque against it as it arrives.
          </>)}
        </>
      );
    }

    if (convBranch === 'dues') {
      const sel = (duesBook ?? []).find(p => p.id === conv.duesPlayerId) ?? null;
      /* ⚠ THE SHARED RULE, IN CENTS (/simplify reuse pass, 2026-08-23). This was a local float
         ternary for the same question the dues panel two files over already asks through
         `overpaymentExcess` — the one place the "anything beyond what is owed becomes a credit"
         rule lives, and the one with tests behind it. Two implementations of one money rule is how
         the form and the receipt book start disagreeing about a family's credit by a cent. */
      const over = sel ? overpaymentExcess(sel.outstanding, 0, amount) : 0;
      return (
        <>
          {convPickerField({
            question: 'dues-player',
            label: 'Which player *',
            error: duesBookError,
            items: duesBook,
            loading: 'Loading the dues book…',
            empty: <>No dues schedules yet — set them up on <strong>Player dues</strong> first.</>,
            forId: 'record-money-dues-player',
            /* ⚖ THE PORTAL'S TWO-LINE LIST (owner 2026-11-20): the player's name, then what the family owes
               beneath it — a native `<option>` could only run the two together on one line with a dash. */
            select: (
              <SublinedChoice
                id="record-money-dues-player"
                label="Which player *"
                options={(duesBook ?? []).map(p => ({
                  value: p.id,
                  name: p.name,
                  sub: p.outstanding > 0.005 ? `Owes ${fmt(p.outstanding)}` : 'Paid up',
                }))}
                value={conv.duesPlayerId || null}
                onChange={id => setConv(c => ({ ...c, duesPlayerId: id }))}
              />
            ),
          })}
          {convAmountField('Amount *')}
          <div className={styles.field}>
            <label className={styles.label}>Date received *</label>
            <DateInput
              className={styles.input} max={moneyMovedMaxDate()}
              value={form.receivedDate}
              onChange={v => setForm(f => ({ ...f, receivedDate: v }))}
            />
          </div>
          {convMethodField('duesMethod')}
          {convNoteField('e.g. paid at practice')}
          {sel && amount > 0 && consequence(<>
            <strong>{possessive(sel.name.split(', ').reverse().join(' '))} bill drops to{' '}
            {fmt(Math.max(0, r2c(sel.outstanding - amount)))}</strong>.
            {over > 0 && <> The {fmt(over)} beyond their bill becomes a credit the family can use.</>}
            {' '}Shows on the ledger right away.
          </>)}
        </>
      );
    }

    if (convBranch === 'drive') {
      const detail = conv.driveId ? driveDetail[conv.driveId] : undefined;
      /* ⚰⚰ THE EXCLUSION STOOD HERE AND IS GONE (mig 287, owner ruling 2026-09-10 on mockup
         `94c27428`). `openPlayers` filtered the roster down to players with nothing logged and
         `loggedCount` counted the ones it had hidden — so on a running drive the three players most
         likely to hand in AGAIN were the three missing from the list, and the form told the coach to
         go and find their row instead. It was the friction that surfaced this whole change, at step
         F1 of the §157 walk.
         Every player is in the list now, permanently. What went with the filter: its "N players
         already have an amount logged" hint, and the dead end underneath it — a drive where
         everybody had logged once drew a `<select>` holding only "Choose…" beside a required label,
         over a Save that could not succeed. */
      /* ⚠ "The whole team" IS AN ANSWER TO "who raised it", NOT A PLAYER — so it never resolves to
         one, never earns a credit, and never counts toward the drive's participation fraction. The
         sentinel is checked by identity against the constant, never by an empty string: '' is the
         unanswered state and the two must not collapse into each other. */
      const raisedByTeam = conv.drivePlayerId === WHOLE_TEAM_ANSWER;
      const selPlayer = detail?.players.find(p => p.playerId === conv.drivePlayerId) ?? null;
      const selDrive = (drives ?? []).find(d => d.id === conv.driveId) ?? null;
      const credit = detail && !raisedByTeam ? r2c(amount * detail.rebatePercent / 100) : 0;
      return (
        <>
          {convPickerField({
            question: 'drive',
            label: 'Which drive *',
            error: drivesError,
            items: drives,
            loading: 'Loading the drives…',
            empty: <>No drive is running — start one on <strong>Fundraising</strong> first.</>,
            forId: 'record-money-drive',
            /* ⚖ THE PORTAL'S TWO-LINE LIST (owner 2026-12-12): the drive's name, and what it is raising for
               beneath it where the drive names a budget line — the same words the hint under the field
               repeats once one is picked. */
            select: (
              <SublinedChoice
                id="record-money-drive"
                label="Which drive *"
                options={(drives ?? []).map(d => ({
                  value: d.id,
                  name: d.name,
                  sub: d.raisingFor ? `Raising for ${d.raisingFor}` : '',
                }))}
                value={conv.driveId || null}
                onChange={id => {
                  setConv(c => ({ ...c, driveId: id, drivePlayerId: '' }));
                  if (!driveDetail[id]) void loadDriveDetail(id);
                }}
              />
            ),
            /* ⚠ WHERE THIS MONEY WILL LAND, STATED BEFORE THE SAVE (mig 285, mockup screen F). A
               drive names the budget line it is raising for, and this is the moment a coach cares:
               the money is about to exist and they are choosing which drive gets it. Quiet, and
               absent on a legacy drive that names no line — the nudge for that lives in the drive's
               own room, where it can be acted on. */
            after: selDrive?.raisingFor
              ? <p className={styles.formHint}>Raising for <strong>{selDrive.raisingFor}</strong></p>
              : undefined,
          })}
          {/* Hand-built rather than `convPickerField` (it has a retry link and a footnote), but it
              goes through the SAME lock gate — see `identityField`. Opened from a leaderboard row,
              the drive AND the player are stated in the band above.
              ⚠⚠ THIS IS THE QUESTION THE DRIVE ROOM'S LOCK SPARES (owner ruling, §135 walk
              2026-09-03). That door states the event and the drive and passes `asks: 'drive-player'`,
              so this one control survives its lock while "Which drive" above it does not — the room
              has already named the drive, and the money still has to be credited to somebody.
              ⚠ NO DOOR PRE-ANSWERS THE PLAYER TODAY, though the intent carries `drivePlayerId` for
              one that names a leaderboard ROW. Such a door would name a whole money record and so
              would pass NO `asks` — hiding this control again, which is the correct behaviour for
              it and the reason the key is matched rather than merely present. */}
          {conv.driveId && identityField(
            <div className={`${styles.field} ${styles.formGridFull}`}>
              {/* ⚠⚠ "WHO RAISED IT", NOT "WHICH PLAYER" (owner ruling 2026-09-08, mockup screen F).
                  The question changed because the answer set did: the whole team can be the one who
                  raised it, and with Fundraising words gone from "Other money in" that is the ONLY
                  way hoodie-table money reaches the books at all. */}
              <label className={styles.label}>Who raised it *</label>
              {driveDetailError ? (
                /* Its own slot + a retry — re-picking the same drive can't refire onChange, so
                   without this link a failed leaderboard read wedged the branch on "Loading…"
                   until the whole conversation was reopened (/review, 2026-08-23). */
                <p className={styles.errorText}>
                  {driveDetailError}{' '}
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => void loadDriveDetail(conv.driveId)}
                  >
                    Try again
                  </button>
                </p>
              ) : !detail ? <p className={styles.formHint}>Loading the leaderboard…</p>
                /* ⚰ THE EVERY-PLAYER-LOGGED DEAD END IS GONE WITH THE RULE THAT CAUSED IT (mig 287).
                   A drive whose every player already had an amount drew a `<select>` holding only
                   "Choose…" beside a required label, over a Save that could never succeed — and
                   §135's lock, which states the drive, had closed the coach's one exit out of it.
                   /review found it on 2026-09-03 and answered it with words; the state cannot occur
                   at all now, because a player who has logged something is still in the list.
                   ⚠ THE ONE LESSON THAT OUTLIVES IT, because this block is still hand-built while
                   every other identity question on this form says its empty state through
                   `convPickerField`'s `empty`: if you add a state this control can reach, say it
                   out loud here. The roster-is-empty note below is the only one left. */
                : (
                <>
                  {/* ⚠⚠ A DROPDOWN, NOT AN OPEN LIST (owner ruling 2026-09-08). The mockup drew this
                      as a menu standing open with a "No family share" chip on the first row; every
                      other identity question on this form — which drive, which sponsor, which
                      installment — is a plain dropdown, and the house rule says form selects are
                      dropdowns. The chip's fact moved to the hint below, where a phone can read it.
                      ⚠ "The whole team" IS FIRST, above the Players group, because it is the answer
                      the model made load-bearing rather than an afterthought at the end of a
                      roster.
                      ⚠⚠ AND THE PLAYERS GROUP IS THE WHOLE ROSTER (mig 287). It was the roster
                      MINUS whoever had already logged something, which is why the group could empty
                      and why this block once needed an every-player-logged dead end. A player hands
                      in as many times as it takes now, so the list neither shrinks as the drive runs
                      nor has anything to explain: no "N players already have an amount logged"
                      sentence, and nothing to say about a group that can no longer be empty except
                      when the roster itself is. */}
                  <select
                    className={styles.select}
                    value={conv.drivePlayerId}
                    onChange={e => setConv(c => ({ ...c, drivePlayerId: e.target.value }))}
                  >
                    <option value="">Choose…</option>
                    <option value={WHOLE_TEAM_ANSWER}>{WHOLE_TEAM_ENTRY_LABEL}</option>
                    {detail.players.length > 0 && (
                      <optgroup label="Players">
                        {detail.players.map(p => (
                          <option key={p.playerId} value={p.playerId}>{p.playerName}</option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  {raisedByTeam ? (
                    <p className={styles.formHint}>
                      Nobody raised it individually, so no family share comes off anyone&rsquo;s dues.
                    </p>
                  ) : detail.players.length === 0 ? (
                    /* The one state that still says something: a team with nobody on its roster.
                       It is about the ROSTER, not about what has been logged, so mig 287 leaves it
                       exactly as it was — and the whole-team answer above is still available, which
                       is what keeps the form from stranding. */
                    <p className={styles.formHint}>
                      Nobody is on this team&rsquo;s roster yet — log it for the whole team.
                    </p>
                  ) : null}
                </>
              )}
            </div>,
            'drive-player',
          )}
          {convAmountField('Amount raised *')}
          {/* Ruled IN (owner, §80 walk 2026-08-23 — was deviation ①): treasurers log drive money
              after the fact and need it in the PERIOD it arrived. Shares form.receivedDate, so it
              survives a branch switch like every date. ⚠ The drive's own Log-amount door still
              stamps today — it converges in P2 with the rest of the doors. */}
          <div className={styles.field}>
            <label className={styles.label}>Date received *</label>
            <DateInput
              className={styles.input} max={moneyMovedMaxDate()}
              value={form.receivedDate}
              onChange={v => setForm(f => ({ ...f, receivedDate: v }))}
            />
          </div>
          {convNoteField('Optional')}
          {/* ⚰ THE "WHERE IT LANDS" PREVIEW IS RETIRED (owner ruling 2026-08-31 — "keep it
              simple", superseding binding mockup §2's preview with eyes open). It computed which
              of the family's dues installments the credit would lower — and its two prose branches
              could BOTH render on a family with nothing owing, saying the same fact twice in
              words the owner himself couldn't parse ("open bills" — a word the Ledger fold had
              meanwhile claimed for money the TEAM owes). What a coach needs before saving is one
              sentence, and the consequence line below is it: the family is CREDITED — true in
              every application mode, whether the credit lowers what they still send or becomes
              money owed back. The landing arithmetic still runs where it always really lived:
              in the save itself, and on the family's own dues screen. */}
          {detail && (selPlayer || raisedByTeam) && amount > 0 && consequence(<>
            <strong>the drive&apos;s total rises by {fmt(amount)}</strong>
            {/* ⚠ THE CREDIT CLAUSE IS ABOUT A FAMILY, so a team entry does not get a silent
                omission — it gets the reason. A coach logging hoodie money on a drive that DOES pay
                a share would otherwise be left to wonder whether the share was forgotten. */}
            {raisedByTeam
              ? <> · <strong>no family share</strong>, because nobody raised it individually</>
              : credit > 0.005 && <> · <strong>{fmt(credit)}</strong> is credited to{' '}
                {possessive(selPlayer!.playerName)} family ({detail.rebatePercent}%)</>}
            {/* ⚠⚠ THIS CLAUSE IS THE WHOLE DEFENCE AGAINST THE ACCIDENTAL DOUBLE, and it is the
                answer the owner chose over a refusal (ruling 2 of three, 2026-09-10 on mockup
                `94c27428`). Before mig 287 the server turned a player's second entry away with a
                409; now it succeeds, so recording $60 for Avery twice by mistake leaves Avery
                quietly holding $120. Rather than block the door, the form STATES THE CONSEQUENCE —
                the same trade this product made when a bill lowered stopped being a collection.
                ⚠ IT APPEARS EXACTLY WHEN THE RISK DOES: only for a player who ALREADY has an entry,
                which is the only case where the saved amount and the resulting total differ.
                ⚠ `!== null` RATHER THAN TRUTHY. A player recorded with $0 raised has an entry and a
                total of zero (`amount_raised` is CHECK `>= 0`, deliberately) — a truthiness test
                would treat them as never having handed anything in and silently drop the clause on
                the one shape where the arithmetic is least obvious.
                ⚠ A REJECTED ALTERNATIVE, so it is not re-proposed as new: a soft confirm on a
                same-day, same-amount repeat. Ruled against — one extra tap on a rare shape is a rule
                that shapes the whole board. */}
            {!raisedByTeam && selPlayer && selPlayer.logged !== null && (
              <> · <strong>{possessive(selPlayer.playerName)} total for this drive becomes{' '}
                {fmt(r2c(selPlayer.logged + amount))}</strong></>
            )}.
            {' '}Shows on the ledger as fundraising income.
          </>)}
        </>
      );
    }

    if (convBranch === 'club') {
      /* One thing owed = no real question — pre-answer it. A render-phase adjustment on a change
         guard (the hub page's own idiom), mirrored into the baseline so the pre-answer never
         counts as the coach's typing. Running at render rather than at fetch-resolve means it
         can't land on a branch the coach has since left, and it re-preselects on re-entry. */
      if (clubBills?.length === 1 && conv.clubInstallmentId === '') {
        const key = `${clubBills[0].splitId}:${clubBills[0].installmentId}`;
        prefillConv(c => ({ ...c, clubInstallmentId: key }));
      }
      const sel = (clubBills ?? []).find(b => `${b.splitId}:${b.installmentId}` === conv.clubInstallmentId) ?? null;
      return (
        <>
          {convPickerField({
            question: 'club-installment',
            label: 'Which bill *',
            error: clubBillsError,
            items: clubBills,
            loading: "Loading the club's bills…",
            empty: <>Nothing is owed — the club&apos;s bills are settled.</>,
            forId: 'record-money-club-installment',
            /* ⚖ THE PORTAL'S TWO-LINE LIST (owner 2026-12-12, same shape as "Which player"): the bill's
               name, its due date beneath, the amount in the right-hand slot — a native `<option>` ran
               all three together on one line with a dash. The closed field keeps the due date because
               a recurring bill (a dome rented monthly) repeats its name, and the name alone could not
               say which installment was picked. */
            select: (
              <SublinedChoice
                id="record-money-club-installment"
                label="Which bill *"
                showClosedSub
                options={(clubBills ?? []).map(b => ({
                  value: `${b.splitId}:${b.installmentId}`,
                  name: b.description,
                  sub: `Due ${fmtDate(b.dueDate)}`,
                  closedSub: `due ${fmtDate(b.dueDate)}`,
                  trail: { text: fmt(b.amount) },
                }))}
                value={conv.clubInstallmentId || null}
                onChange={id => setConv(c => ({ ...c, clubInstallmentId: id }))}
              />
            ),
            /* Fieldless ON PURPOSE (§2.2): today's settle is one tap — the server derives the
               amount and the date, and an allocation installment has nowhere to keep a method
               or note. A form here would make settling SLOWER, which the plan forbids. */
          })}
          {sel && consequence(<>
            <strong>{fmt(sel.amount)} moves from the team to the club</strong> —
            {sel.eventBill ? TEAM_BILL_WORDS.coach.expensesLine(sel.description)
              : <>{' '}{possessive(sel.description)} installment shows settled, and the register gets the row.</>}
          </>)}
        </>
      );
    }

    if (convBranch === 'sponsor') {
      const nameOf = (id: string) => {
        const p = roster.find(pl => pl.id === id);
        return p ? formatPlayerLastFirst(p).split(', ').reverse().join(' ') : 'a family';
      };

      /** The cold branch's first question (Direction A, 2026-08-29): WHICH sponsor — promises
       *  first with what they still owe, past sponsors after, and "a new sponsor" as one option
       *  rather than a separate form. A locked door never draws this: it has already answered. */
      const sponsorPicker = () => (
        <div className={`${styles.field} ${styles.formGridFull}`}>
          <label className={styles.label} htmlFor="record-money-sponsor">Which sponsor or grant? *</label>
          {convSponsors === null ? (
            <p className={styles.formHint} style={{ margin: 0 }}>Loading your sponsors…</p>
          ) : (
            // Re-picking the sponsor already chosen does nothing: a pick starts what follows it over.
            <SublinedChoice id="record-money-sponsor" label="Which sponsor or grant?" variant="select"
              value={conv.sponsorPicked || null}
              onChange={v => { if (v !== conv.sponsorPicked) pickSponsor(v); }}
              options={[
                { value: 'new', name: 'A new sponsor or grant…', sub: '' },
                ...convSponsors.map(sp => ({ value: sp.id, name: sp.name, sub: sp.stillToCome > 0.005 ? `${fmt(sp.stillToCome)} still to come` : '' })),
              ]} />
          )}
        </div>
      );

      // ── LOCKED to an existing sponsor: record an ARRIVAL (mig 268, the record page's door).
      //    The identity is stated, not offered; the stored credit plan earns as the money lands,
      //    and the consequence runs the exact accrual the save will. ──
      if (conv.sponsorId) {
        const t = convSponsorTarget;
        const prior = new Map<string, number>();
        if (t) {
          for (const round of deriveAllArrivalCredits({ plan: t.plan, pledged: t.pledged, arrivalAmounts: t.arrivalAmounts })) {
            for (const s of round) prior.set(s.playerId, (prior.get(s.playerId) ?? 0) + s.credit);
          }
        }
        const shares = t && amount > 0
          ? accrueArrival({ plan: t.plan, pledged: t.pledged, arrivalAmount: amount, priorArrivalsTotal: t.arrived, priorAccrued: prior })
          : [];
        const remainingAfter = t ? stillToCome(t.pledged, t.arrived + Math.max(0, amount || 0)) : 0;
        const arrivalBody = (
          <>
            {convAmountField('Amount *')}
            <div className={styles.field}>
              <label className={styles.label}>Date received *</label>
              <DateInput
                className={styles.input}
                max={moneyMovedMaxDate()}
                value={form.receivedDate}
                onChange={v => setForm(f => ({ ...f, receivedDate: v }))}
              />
            </div>
            {/* No tags in this fold: an arrival against a standing sponsor sends method and note
                only — the tags live on the sponsor record itself. The label lists what is inside. */}
            {convMoreFold('More — how, note', Boolean(conv.sponsorMethod || form.notes), <>
              <div className={styles.formSectionGrid}>{convSponsorMethodField()}</div>
              {convNoteField('Optional details…')}
            </>)}
            {amount > 0 && consequence(<>
              <strong>{fmt(amount)} arrives</strong> — shows on the ledger as sponsorship income.
              {shares.length > 0 && <>
                {' '}
                {shares.map((s, i) => (
                  <Fragment key={s.playerId}>
                    {i > 0 && ', '}{possessive(nameOf(s.playerId))} family earns <strong>{fmt(s.credit)}</strong>
                  </Fragment>
                ))}
                {' '}off dues.
              </>}
              {t && (remainingAfter > 0.005
                ? <> <strong>{fmt(remainingAfter)}</strong> of the pledge is still to come.</>
                : (t.pledged ?? 0) > 0 ? <> The pledge is fully kept.</> : null)}
            </>)}
          </>
        );
        /* A locked door already answered "which sponsor"; the cold picker's choice keeps the
           question on screen so it can be changed. ⚠ Through the SAME gate as every other identity
           control since §135 — it read `convLock` directly before, which is exactly the "one picker
           not routed through it" the gate's own header warns about. */
        return <>{identityField(sponsorPicker(), 'sponsor')}{arrivalBody}</>;
      }

      // The question comes first, and nothing else renders until it is answered — a form that
      // showed amount fields before knowing the sponsor would be the fused modal reborn.
      if (conv.sponsorPicked !== 'new') {
        return <>{sponsorPicker()}</>;
      }

      // ── COLD: a sponsor came through — create the record with its first arrival. ──
      prefillSponsorRaisingFor();
      const coldPlan = sharesFromRows(convSponsorPlan);
      const coldPlanProblem = amount > 0 ? creditPlanProblem(coldPlan, amount) : null;
      const coldShares = amount > 0 && !coldPlanProblem
        ? accrueArrival({ plan: coldPlan, pledged: amount, arrivalAmount: amount, priorArrivalsTotal: 0, priorAccrued: new Map() })
        : [];
      return (
        <>
          {sponsorPicker()}
          <div className={`${styles.field} ${styles.formGridFull}`}>
            {/* ⚠ "Sponsor or grant", and the picker above says the same (owner ruling
                2026-09-08). The two behave identically — a promise, then money arriving, optionally
                crediting families — and the only consequence of the difference is which Sponsorship
                line it reports against, which is what "Raising for" answers. Three labels say
                "grant" where none did; there is no sponsor-or-grant switch and there is not going
                to be one. */}
            <label className={styles.label}>Sponsor or grant *</label>
            <input
              className={styles.input}
              value={conv.sponsorName}
              onChange={e => setConv(c => ({ ...c, sponsorName: e.target.value }))}
              placeholder="e.g. Riverdale Dental, or Community Sport Grant"
            />
          </div>
          {/* ⚠⚠ THIS FIELD *IS* THE SPONSOR-VERSUS-GRANT DISTINCTION (owner ruling 2026-09-08), which
              is why no type switch was added beside it. A grant and a sponsor behave identically —
              a promise, then money arriving, optionally crediting families — and the only
              consequence of the difference is which Sponsorship line it reports against. A separate
              control would be a second place to say one thing.
              ⚠ THE SAME COMPONENT THE SPONSOR'S OWN ROOM USES, so a sponsor born here and one
              edited later meet one field with one filter and one set of words. */}
          <RaisingForField
            kind="sponsor"
            categories={categories}
            value={sponsorRaisingFor}
            onChange={v => setConv(c => ({
              ...c,
              sponsorBudgetItemId: v.itemId ?? '',
              sponsorBudgetItemName: v.itemName,
              sponsorBudgetCategoryName: v.categoryName,
            }))}
            orgSlug={orgSlug}
            teamId={teamId}
          />
          {convAmountField('Amount *')}
          <div className={styles.field}>
            {/* ⚠ THE DAY THE MONEY ARRIVED (SP-2, 2026-08-28) — this branch posted income dated
                by keyboard time for two releases; a backdated cheque now lands in its month. */}
            <label className={styles.label}>Date received *</label>
            <DateInput
              className={styles.input}
              max={moneyMovedMaxDate()}
              value={form.receivedDate}
              onChange={v => setForm(f => ({ ...f, receivedDate: v }))}
            />
          </div>
          {/* CREDIT FAMILIES — the shared plan editor (Q16; one component for all three doors
              after the §120 walk met the inline row squished).
              ⚠ DIRECTLY UNDER THE DATE (owner, 2026-09-21). "How" stood between them, and a
              bookkeeping detail sitting above the one field that decides whether a family is owed
              money read as if it mattered more. It now lives in the fold below with tags and the
              note — the expense form's own shape, and the same reasoning that put `Paid by` there:
              the label lists what is inside, and the consequence line states the credit whether
              the fold is open or shut. */}
          <div className={`${styles.field} ${styles.formGridFull}`}>
            <label className={styles.label}>Credit families</label>
            <SponsorCreditPlanEditor
              rows={convSponsorPlan}
              onChange={setConvSponsorPlan}
              families={roster.map(p => ({ id: p.id, name: formatPlayerLastFirst(p) }))}
              defaultShare={sponsorDefaultPct !== null ? String(sponsorDefaultPct) : '0'}
              problem={coldPlanProblem}
              schedules={convSchedules?.schedules ?? null}
              creditMode={convSchedules?.creditMode ?? null}
            />
          </div>
          {/* Tags reach money coming IN (mig 239) — the modal door has carried this field since
              08-15; the conversation door lacking it was the forms review's SP-9. */}
          {convMoreFold('More — how, tags, note', Boolean(conv.sponsorMethod || form.notes || formTags.length), <>
            <div className={styles.formSectionGrid}>{convSponsorMethodField()}</div>
            {convTagsField()}
            {convNoteField('Optional details…')}
          </>)}
          <p className={`${styles.formHint} ${styles.formGridFull}`}>
            Nothing arrived yet? Answer <strong>{PLEDGE_HAND_OFF_ROW.name}</strong> instead — your
            typing stays.
          </p>
          {amount > 0 && conv.sponsorName.trim() && consequence(<>
            <strong>{fmt(amount)} arrives</strong> — shows on the ledger as sponsorship income.
            {/* The credit outcome is ALWAYS stated once families are picked — including "none"
                (owner, §80 walk 2026-08-23: a silent clause read as the credit being forgotten
                rather than being zero). */}
            {coldShares.length > 0
              ? <>
                  {' '}
                  {coldShares.map((s, i) => (
                    <Fragment key={s.playerId}>
                      {i > 0 && ', '}{possessive(nameOf(s.playerId))} family earns <strong>{fmt(s.credit)}</strong>
                    </Fragment>
                  ))}
                  {' '}off dues.
                </>
              : coldPlan.length === 0 && convSponsorPlan.some(r => r.playerId)
                ? <> <strong>No dues credit</strong> — the credit above is zero, so it all stays with the team.</>
                : null}
          </>)}
        </>
      );
    }

    if (convBranch === 'payout') {
      const inCredit = (duesBook ?? []).filter(p => p.payableNow > 0.005);
      const sel = inCredit.find(p => p.id === conv.payoutPlayerId) ?? null;
      /* ⚠⚠ THE SUM IS DERIVED FROM THE TICKS, NEVER TYPED (owner ruling R5, 2026-09-07). The server
         computes it again from the same selection and refuses a disagreement rather than
         reconciling one, so this figure is a preview of the save and not an input to it. */
      const ticked = new Set(conv.payoutCreditIds);
      const payoutTotal = (sel?.debts ?? [])
        .filter(d => ticked.has(d.id))
        .reduce((s, d) => Math.round((s + d.standing) * 100) / 100, 0);
      /* ⚠⚠ EVERY FIGURE ON THIS BRANCH READS `payoutTotal`, NEVER `amount` (found by review,
         2026-09-07). When the amount FIELD went, two readers of it stayed — this ceiling test and
         the consequence sentence below — and `amount` is still pre-filled with the family's WHOLE
         payable figure by the dues screen's own Record button, which opens this conversation locked
         to one family. So a coach arriving that way read "Paying back $0.00" in the tick-list and
         "$250.00 leaves cash on hand · drops to $0.00" underneath it: a confident, fully-formed
         sentence about money nobody had selected. **A consequence line exists to say what the save
         is about to do; one computed from a field the coach can no longer set says it about a
         different save.** */
      const overCeiling = sel !== null && payoutTotal > sel.payableNow + 0.005;
      return (
        <>
          {convPickerField({
            question: 'payout-family',
            label: 'Which family *',
            error: duesBookError,
            items: duesBook === null ? null : inCredit,
            loading: 'Loading the dues book…',
            empty: <>No family is in credit right now.</>,
            forId: 'record-money-payout-family',
            /* ⚖ THE PORTAL'S TWO-LINE LIST (owner 2026-12-12, the same shape as the dues branch's "Which
               player"): the name, then the family's credit beneath it. */
            select: (
              <SublinedChoice
                id="record-money-payout-family"
                label="Which family *"
                options={inCredit.map(p => ({
                  value: p.id,
                  name: p.name,
                  sub: `${fmt(p.payableNow)} in credit`,
                }))}
                value={conv.payoutPlayerId || null}
                onChange={id => {
                  /* ⚠ CHANGING FAMILY CLEARS THE TICKS. Debt ids belong to one family; carrying a
                     selection across would send the server ids it will (correctly) refuse. */
                  setConv(c => ({ ...c, payoutPlayerId: id, payoutCreditIds: [] }));
                  setForm(f => ({ ...f, amount: '' }));
                }}
              />
            ),
          })}
          {/* ⚠⚠ THE AMOUNT BOX IS GONE (owner ruling R5, 2026-09-07). A coach typed a number and
              nothing recorded WHAT the money was for, so the report had to guess which pot it came
              out of — and the product held two different guesses, which put $37.50 of one family's
              cash on the wrong line of a panel a coach can open. Ticking whole debts makes the link
              a fact they asserted. It also removes a guard: a coach can no longer hand back more
              than a family is owed, because there is nothing left to type. */}
          {sel && (
            /* ⚠ THE WHOLE ROW (design review 2026-09-08). Without `formGridFull` this field took ONE
               column of the two-column grid — 229px of the 472px the form has — and the date sat
               alone opposite it with dead space the height of the list; every title wrapped and three
               debts ran to nine lines. On a phone the grid is already one column, so the defect was
               desktop-only, the reverse of the usual miss. */
            <div className={`${styles.field} ${styles.formGridFull}`}>
              <label className={styles.label}>What are you paying back? *</label>
              {sel.debts.length === 0 ? (
                /* The family-level ceiling says they are owed something, but no single credit is
                   standing — a pre-281 payout settled part of one and said nothing about which.
                   Say so rather than showing an empty box. */
                <p className={styles.formHint}>
                  Nothing itemised is outstanding for this family. This can happen on a season that
                  recorded paybacks before they named what they settled.
                </p>
              ) : (
                <>
                  <div className={styles.debtList}>
                    {sel.debts.map(d => {
                      const on = ticked.has(d.id);
                      return (
                        <label key={d.id} className={`${styles.debtRow}${on ? ` ${styles.debtRowOn}` : ''}`}>
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => setConv(c => ({
                              ...c,
                              payoutCreditIds: on
                                ? c.payoutCreditIds.filter(x => x !== d.id)
                                : [...c.payoutCreditIds, d.id],
                            }))}
                          />
                          <span className={styles.debtWhat}>
                            <b>{d.description}</b>
                            <span>{creditKindSentence(d.creditType)} · {formatStoredDate(d.creditDate)}</span>
                          </span>
                          <span className={styles.debtAmt}>{fmt(d.standing)}</span>
                        </label>
                      );
                    })}
                    {/* The list's own footer row — a total under a column of amounts reads as their
                        sum when it shares their box and their right edge. */}
                    <div className={styles.debtTotal}>
                      <span>Paying back</span>
                      <span>{fmt(payoutTotal)}</span>
                    </div>
                  </div>
                  <p className={styles.formHint}>
                    Whole debts only. Tick as many as one payment covers.
                  </p>
                </>
              )}
            </div>
          )}
          <div className={styles.field}>
            <label className={styles.label}>Date paid *</label>
            <DateInput
              className={styles.input} max={moneyMovedMaxDate()}
              value={form.paidDate}
              onChange={v => setForm(f => ({ ...f, paidDate: v }))}
            />
          </div>
          {convMethodField('payoutMethod')}
          {convNoteField('Optional')}
          {sel && payoutTotal > 0 && !overCeiling && consequence(<>
            <strong>{fmt(payoutTotal)} leaves cash on hand</strong> · the credit the team holds for{' '}
            {possessive(sel.name.split(', ').reverse().join(' '))} family drops to{' '}
            {fmt(Math.max(0, r2c(sel.payableNow - payoutTotal)))}.
          </>)}
        </>
      );
    }

    return null;
  }

  /**
   * One shape for the branches' "Which X" pickers: error → loading → empty → the select.
   * Three copies of the same four-way ternary is a fix applied three times (/simplify, 2026-08-23).
   */
  /**
   * ⚠⚠ THE ONE GATE RULING A'S LOCK PASSES THROUGH (/simplify, altitude lens 2026-08-23).
   *
   * A door that names one RECORD states its answers instead of offering them, so every control
   * that asks *which one?* must disappear under a lock. That rule was enforced in THREE textually
   * distant places — this helper, the drive branch's hand-built player block, and the budget-item
   * picker — each with its own condition and its own comment admitting the next branch would have
   * to remember. Now every identity control is wrapped in this one call, so "what did the lock
   * hide?" is a single grep, and a new branch that forgets is visible as the one picker not routed
   * through it.
   *
   * ⚠ IDENTITY ONLY. Allocation — which installment a payment lands on — stays editable under a
   * lock by the same ruling, so it is deliberately NOT wrapped.
   *
   * ⚠⚠ A LOCK CAN LEAVE ONE QUESTION OPEN (owner ruling, §135 walk 2026-09-03). `question` is what
   * this control asks; a door's `lock.asks` is the one it admits it did not answer, and they are
   * matched here. Everything else about the lock is unchanged — a lock with no `asks` hides every
   * identity control exactly as it did before, which is every door but the drive room's.
   *
   * ⚠ THE KEY IS REQUIRED, ON PURPOSE. An optional one would let a new branch's picker default to
   * "hidden under any lock", which is the old all-or-nothing behaviour returning silently through
   * the one place built to prevent it. A branch that forgets is a compile error instead.
   */
  function identityField(node: ReactNode, question: IdentityQuestion): ReactNode {
    if (!convLock) return node;
    return convLock.asks === question ? node : null;
  }

  function convPickerField(opts: {
    /** Which *which one?* this picker is — matched against a door's `lock.asks`. */
    question: IdentityQuestion;
    label: string;
    error: string;
    /** null = still loading. The EMPTY test runs on this list, so pass the filtered one. */
    items: ReadonlyArray<unknown> | null;
    loading: string;
    empty: ReactNode;
    select: ReactNode;
    after?: ReactNode;
    /** The id of the control in `select`, so the label names it — set by a picker that is a button, not a `<select>`. */
    forId?: string;
  }) {
    /* ⚠⚠ ONE RULE, EVERY BRANCH (owner ruling A, 2026-08-23). Under a lock the door already named
       the player / the drive / the installment / the family, and the stated band at the top of the
       form says so — a picker underneath repeating the question would be the second control the
       ruling exists to remove, and re-answering it is the ghost save. Every branch's identity
       question goes through this helper, so a lock reaches all of them from one place; a future
       branch that hand-builds its own picker has to remember, which is what the drive's player
       block's own guard is a note about.
       ⚠ SINCE §135 THE LOCK CAN SPARE ONE QUESTION — `opts.question` is which one this is, and the
       gate matches it against the door's `lock.asks`. Passing the wrong key does not fail loudly;
       it silently hides a question the door meant to leave open (or shows one it answered), so the
       key belongs beside the label it names. */
    return identityField(
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.label} htmlFor={opts.forId}>{opts.label}</label>
        {opts.error ? <p className={styles.errorText}>{opts.error}</p>
          : opts.items === null ? <p className={styles.formHint}>{opts.loading}</p>
          : opts.items.length === 0 ? <p className={styles.formHint}>{opts.empty}</p>
          : opts.select}
        {opts.after}
      </div>,
      opts.question,
    );
  }

  /** The shared amount field — writes `form.amount` so it SURVIVES a branch switch (frame C). */
  function convAmountField(label: string, hint?: ReactNode) {
    return (
      <div className={styles.field}>
        <label className={styles.label}>{label}</label>
        <input
          className={styles.input} type="number" inputMode="decimal" min={0} step="0.01" placeholder="0.00"
          value={form.amount}
          onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
        />
        {hint}
      </div>
    );
  }

  /** The shared "How" — a dropdown, per the owner's form-field convention (2026-08-22), storing
   *  the dues enum token. The options themselves are `DuesMethodSelect`, the ONE renderer of the
   *  one method list (also the payout sheet's and the dues panel's). */
  function convMethodField(key: 'duesMethod' | 'payoutMethod') {
    return (
      <div className={styles.field}>
        <label className={styles.label}>How</label>
        <DuesMethodSelect
          className={styles.select}
          value={conv[key]}
          onChange={m => setConv(c => ({ ...c, [key]: m }))}
        />
      </div>
    );
  }

  /**
   * The SPONSOR branch's method is OPTIONAL, unlike dues/payouts above (owner question, §120
   * walk 2026-08-29): a family payment is recorded at receipt and "e-transfer unless said
   * otherwise" is a fair default, but a sponsor cheque is often recorded from a statement — a
   * silently-defaulted method there records a GUESS as fact. Blank means "not recorded", and
   * both sponsor doors (this branch and the Fundraising modal) say it the same way.
   */
  function convSponsorMethodField() {
    return (
      <div className={styles.field}>
        <label className={styles.label}>How</label>
        <select
          className={styles.select}
          value={conv.sponsorMethod}
          onChange={e => setConv(c => ({ ...c, sponsorMethod: e.target.value as DuesPaymentMethod | '' }))}
        >
          <option value="">—</option>
          {DUES_PAYMENT_METHODS.map(m => (
            <option key={m} value={m}>{DUES_PAYMENT_METHOD_LABEL[m]}</option>
          ))}
        </select>
      </div>
    );
  }

  /** The shared note field — writes `form.notes` so a note SURVIVES a branch switch (frame C). */
  function convNoteField(placeholder: string) {
    return (
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.label}>Note</label>
        <input
          className={styles.input}
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
          placeholder={placeholder}
        />
      </div>
    );
  }

  /** The shared money-tag picker — the ONE `TagSearchCombobox` call the sponsor forms share, so
   *  the pledge and its received twin cannot drift on a placeholder or a manage door. */
  function convTagsField() {
    return (
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.label}>Tags</label>
        <TagSearchCombobox library={expenseTags} selectedIds={formTags} onChange={setFormTags} onCreate={createMoneyTag} placeholder="Type to find or create a money tag…" manage={{ ...MONEY_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/expense-tags` }} onManageChanged={refreshTagLibrary} />
      </div>
    );
  }

  /**
   * The sponsor forms' bookkeeping fold (owner, 2026-09-21) — the expense form's "More" shape,
   * on the conversation: how it came, tags and the note fold away under one dashed row whose
   * label lists what is inside, and the credit decision stands in the open above it.
   *
   * ⚠ `set` DOES TWO JOBS, exactly as `detailsSet` does on the expense form: it is the "Set"
   * badge on the shut toggle, and the mount-only hint that opens the fold by itself. The second
   * matters here more than there — a note SURVIVES a branch switch (`convNoteField`), so a coach
   * who typed one under "Dues" and then picked "A sponsor came through" must meet it open, not
   * find it behind a toggle that looks empty. Full-width in the form grid, like its sibling.
   */
  function convMoreFold(label: string, set: boolean, children: ReactNode) {
    return (
      <div className={styles.formGridFull}>
        <CoachFormDisclosure label={label} title="More" meta={set ? 'Set' : undefined} defaultOpen={set}>
          {children}
        </CoachFormDisclosure>
      </div>
    );
  }

  /**
   * WHAT SAVING WILL DO — one line, above the buttons, on EVERY state (owner ruling 2026-08-16).
   *
   * ⚠⚠ THIS IS THE SENTENCE THAT REPLACED THE READ-ONLY LOCK, so it carries the weight the lock
   * used to. Until 2026-08-15 a posted figure simply refused to be edited; the ruling that nothing
   * on a saved record is read-only removed the refusal, and what a coach needs in its place is to
   * be told, before they press the button, that this edit reaches the team's books. Two branches of
   * it already existed — the commitment's "nothing moves" and the settle's "when you save …" — and
   * everything else said nothing at all, which is why an out-of-pocket cost could be recorded with
   * the family's credit mentioned only inside an optional fold.
   *
   * ⚠ IT NAMES THE FAMILY. "The team owes this family" was true and useless: a coach recording
   * three costs in a row needs to know WHICH household is owed, and the roster is already loaded
   * for the picker two fields up.
   *
   * ⚠ ONE FUNCTION, NOT SIX SCATTERED PARAGRAPHS. The old copies sat under the Amount field, inside
   * `renderPaidBy`, beside the split and under the settle — four places to keep in step, which is
   * exactly the shape that let "nothing moves" survive on a commitment whose deposit had posted
   * (found by /review in P1). A fifth state now has one place to be added.
   */
  function consequenceLine() {
    const amount = Number(form.amount) || 0;
    const money = fmt(amount);
    const line = (body: ReactNode) => (
      <p className={`${styles.formHint} ${styles.formHintConsequence} ${styles.formGridFull}`}>{body}</p>
    );

    /**
     * ⚖ THE FIGURES ARE CHIPS, THE RULES ARE THE SENTENCE (owner ruling 2026-09-02).
     *
     * A consequence line makes two kinds of claim. A NUMERIC one — "Umpires drops by $200" — is a
     * figure, and `consequenceMoves` derives it from the same facts the save acts on, so a wrong
     * number is a failing unit test instead of a fluent lie. A STRUCTURAL one — "it isn't counted as
     * income", "nobody is owed anything" — has no figure to return and stays here, in words.
     *
     * ⚠⚠ NEITHER REPEATS THE OTHER. If a chip says "Umpires ▼ $200" and the sentence says it too,
     * the form has said everything twice and got longer instead of clearer. **The sentence keeps the
     * DATE and the RULES; the strip keeps the figures.** That division is what stopped the income
     * state from being left with no sentence at all.
     *
     * ⚠ AN EMPTY LIST DRAWS NO STRIP. Three chips reading "no change" would be the loudest thing on
     * a form about the quietest event on it — a commitment says "nothing moves" in words instead.
     */
    /**
     * ⚖ THE STRIP WAITS RATHER THAN GUESSING A NAME (owner ruling, §130 walk 2026-09-02, answering
     * the walk's own Q2).
     *
     * When a family has fronted a cost, one chip names them and what they are owed. If the roster
     * has not resolved yet, the name is not known — and the two ways of coping are both worse than
     * pausing:
     *   · a placeholder ("That family") puts an unnamed household on a money figure, which is the
     *     one chip a coach would act on by going and finding the person;
     *   · dropping just that chip is worse still — it violates the rule the whole strip rests on,
     *     that a missing figure must be VISIBLE. It would silently show a complete-looking strip
     *     with a household quietly missing from it.
     * So the whole strip waits. The sentence still renders, so the form is never mute, and the chips
     * appear a moment later saying something true.
     * ⚠ It waits only when a payer IS chosen and unresolved — never on the ordinary path.
     */
    const withMovesUnlessWaiting = (waiting: boolean, moves: ConsequenceMove[], body: ReactNode) =>
      (waiting ? <>{body}</> : withMoves(moves, body));

    const withMoves = (moves: ConsequenceMove[], body: ReactNode) => (
      <>
        {moves.length > 0 && (
          <div className={`${styles.moveStrip} ${styles.formGridFull}`} aria-label="What this changes">
            {moves.map(m => {
              /* ⚠ THE MARK IS DECORATION AND THE WORD IS THE ANSWER. A chip that leant on a mark
                 alone would say the same thing to a screen reader for "spent more" and "received
                 more" — the two facts the quantity exists to separate.
                 ⚠⚠ `reads` IS ASKED FIRST, AND THAT ORDER IS THE FIX (owner, 2026-09-06). A result
                 chip carries a BALANCE, not a change: reading its mark off `direction` drew
                 "still owing ▼ $523.00" on a $17 payment — the figure a coach came for, dressed as
                 the size of the drop. See `reads` in coach-money-consequences.ts. */
              const mark = m.reads === 'result' ? '→'
                : m.direction === 'up' ? '▲' : m.direction === 'down' ? '▼' : null;
              return (
              <span key={`${m.label}-${m.quantity ?? ''}`} className={styles.moveChip}>
                <span className={styles.moveChipLabel}>
                  {m.label}{m.quantity ? <span className={styles.moveChipQty}> · {m.quantity}</span> : null}
                </span>
                {/* ⚠ COLOUR IS RESERVED FOR CASH — see `tone` in coach-money-consequences.ts.
                    Colouring by arrow painted "spent ▲" green, which congratulates a coach for
                    spending money. */}
                <span className={`${styles.moveChipFig} ${
                  m.tone !== 'cash' ? styles.moveNeutral
                    : m.direction === 'up' ? styles.moveUp
                      : m.direction === 'down' ? styles.moveDown : styles.moveFlat}`}>
                  {mark && <span aria-hidden>{mark} </span>}
                  {m.amount !== null ? fmt(m.amount) : m.words}
                </span>
              </span>
              );
            })}
          </div>
        )}
        {body}
      </>
    );

    /* ── Paying down a bill the team already owes (P2, owner ruling C2) ──────────────────────
       ⚠ THE THIRD OF THE THREE SIGNALS that the coach picked the other kind of answer in the one
       picker — the description field left, the installment row arrived, and this sentence changed
       from "a new cost" to naming the bill and what it drops to. The owner accepted one field with
       two outcomes on the strength of these three saying so before anything saves.
       ⚠ THE FIGURES ARE THE STANDING'S, not a re-derivation: what is left is `remaining` minus what
       is being paid, floored at zero, and the over-payment case is stated under the Amount field by
       the same rule the bill's own door uses. */
    if (payingBill) {
      const left = Math.max(0, Math.round((payingBill.remaining - amount) * 100) / 100);
      const balance = left > 0.005
        ? <>drops to <strong>{fmt(left)} still owing</strong></>
        : <>is <strong>fully paid</strong></>;

      /* ⚠⚠ WHO PAID IT IS THIS PAYMENT'S ANSWER FIRST, THE COST'S SECOND (money centralization P4).
         The cost-level sentence was here from P2 and was the ONLY place the product correctly said
         a family's credit grows — but nothing could reach it from a bill the team otherwise pays,
         which is exactly the $200-deposit case.
         ⚠ THROUGH `effectivePayerId`, NOT A HAND-ROLLED `||`. This comment used to say "same rule
         as the server's" while writing its own copy of it — one more place to drift the day the
         form's mutual-exclusivity changes (`/simplify`, altitude lens). */
      const payerId = effectivePayerId(
        { paidByPlayerId: form.paidByPlayerId || null }, payingBill.expense.paidByPlayerId);
      if (payerId) {
        const player = roster.find(p => p.id === payerId);
        /* ⚠ THE WHOLE PHRASE FALLS BACK, NOT THE NAME — the possessive is what goes, never the
           grammar. Same fix, same reason, as the cost branch below (`/review`, 2026-08-16). */
        const named = formatPlayerFirstLast(player);
        return withMovesUnlessWaiting(
          !named,
          consequenceMoves({
            kind: 'billPayment', amount, paid: true,
            paidByFamily: `${possessive(named)} family`,
            itemName: chosenItemName(form),
            billName: payingBill.name, billRemainingAfter: left,
          }),
          line(<>Saved as a credit you can put against their dues or pay out any time.</>),
        );
      }
      return withMoves(
        consequenceMoves({
          kind: 'billPayment', amount, paid: true, paidByFamily: null,
          itemName: chosenItemName(form),
          billName: payingBill.name, billRemainingAfter: left,
        }),
        line(<>
          Recorded as paid{form.paidDate ? <> on {fmtDate(form.paidDate)}</> : null}. You can undo it
          from the bill’s payment details.
        </>),
      );
    }

    // ── A commitment: the one form in the portal that moves no money ──
    if (isPayableForm) {
      /* ⚠⚠ "NOTHING MOVES" IS ONLY TRUE WHILE NOTHING HAS MOVED (/review, 2026-08-16). The line was
         rendered for every commitment, including one money had already landed on — where changing a
         settled figure DOES move the books. A consequence line that contradicts the screen it sits
         on is worse than none: it is the sentence a coach trusts instead of checking. */
      if ((editingStanding?.paid ?? 0) > 0) {
        return line(<>
          <strong>{fmt(editingStanding!.paid)} of this has been paid.</strong> The rest of the
          schedule is still just a plan — but changing a figure that has already been paid updates
          the team’s books too, and cash on hand follows the new number.
        </>);
      }
      /* ⚠ THE FIRST DATE ON THE SCHEDULE, not "the due date" — a repeating cost has six of them,
         and naming the earliest is what a coach is actually going to be reminded about next. */
      const due = formPlan.map(r => r.date).filter(Boolean).sort()[0] ?? '';
      const many = formPlan.length > 1;
      return line(<>
        <strong>When you save: nothing moves.</strong> Cash on hand is unchanged and no family is
        affected. {many
          ? <>All {formPlan.length} payments join your payment schedule</>
          : <>This joins your payment schedule</>}
        {due ? <>, {many ? 'the first' : 'due'} {fmtDate(due)}</> : null}
        {' '}— record payments against {many ? 'them' : 'it'} as the money actually leaves.
      </>);
    }

    // ── An arrival: income, or money back on something ──
    if (isMoneyInForm) {
      const when = form.receivedDate ? <> on {fmtDate(form.receivedDate)}</> : null;
      /* ⚠⚠ A REFUND IS NOT INCOME, and this is the last screen that can say so before it is saved.
         It REDUCES the row it repays rather than adding one — the netting rule the whole money-back
         design rests on — and it leaves nobody owed anything, which is the half a coach confuses
         with "a family paid the vendor directly". */
      if (entryKind === 'refund') {
        return withMoves(
          consequenceMoves({
            kind: 'refund', amount, paid: true, paidByFamily: null, itemName: chosenItemName(form),
          }),
          /* ⚠⚠ WHAT SURVIVES HERE IS THE PART NO CHIP CAN CARRY, and it is the reason a refund has a
             sentence at all: it is the line that stops a treasurer counting a repayment as a second
             source of income. The figures — including the CASH one this sentence used to forget
             entirely — are now the strip's job. */
          line(<>Recorded as arriving{when}. A refund reduces what you spent — it isn’t counted as
            income, and <strong>nobody is owed anything</strong>.</>),
        );
      }
      return withMoves(
        /* ⚖ THE BUDGET LINE IS SHOWN HERE TOO (owner ruling 2026-09-02), and it was VERIFIED before
           it was drawn: an income record is placed on its budget line as an arrival, so the report
           genuinely carries it. The old sentence named only cash and never mentioned the line. */
        consequenceMoves({
          kind: 'income', amount, paid: true, paidByFamily: null, itemName: chosenItemName(form),
        }),
        line(<>Recorded as arriving{when}.</>),
      );
    }

    // ── A cost. Four states, and the out-of-pocket one is why this exists ──
    if (form.paidByPlayerId) {
      const player = roster.find(p => p.id === form.paidByPlayerId);
      const named = formatPlayerFirstLast(player);
      /* ⚠ THE FALLBACK IS A WHOLE PHRASE, NOT A NAME (/review, 2026-08-16). It used to substitute
         the string "that family" into "<name>'s family", which read "that family's family" the
         moment the roster had not loaded — the exact state the stale roster gate above used to
         produce. A missing name now costs the possessive, not the grammar. */
      return withMovesUnlessWaiting(
        !named,
        consequenceMoves({
          kind: 'cost', amount, paid: true,
          paidByFamily: `${possessive(named)} family`,
          itemName: chosenItemName(form),
        }),
        line(<>Saved as a credit you can put against their dues or pay out any time.</>),
      );
    }
    if (form.paidDate) {
      /* An edit of something that HAS posted is the case the lock used to cover — say that the
         books follow, because that is the change the coach cannot see from this screen. */
      /* ⚠ AN EDIT OF SOMETHING ALREADY POSTED KEEPS ITS WARNING AND GETS NO STRIP. The chips answer
         "what will this move?"; this state's real answer is "it already moved, and your edit
         follows" — a delta the form cannot state without knowing what changed. Drawing a strip here
         would assert a movement that is not this save's. */
      if ((editingStanding?.paid ?? 0) > 0) {
        return line(<><strong>When you save:</strong> this stays paid, dated {fmtDate(form.paidDate)}.
          Changing the figure or the date updates the team’s books too — cash on hand and the month
          it lands in both follow what you enter here.</>);
      }
      return withMoves(
        consequenceMoves({
          kind: 'cost', amount, paid: true, paidByFamily: null, itemName: chosenItemName(form),
        }),
        line(<>Recorded as paid on {fmtDate(form.paidDate)}.</>),
      );
    }
    return line(<>
      <strong>When you save: nothing moves yet.</strong> This waits as an unpaid cost until you
      record its payment, and cash on hand is unchanged until then.
    </>);
  }

  /** The warning line both halves of the field use — one shape, so a category warning and a
   *  budget warning can't drift into two different-looking sentences one above the other. */
  function fieldWarning(text: string) {
    return (
      <p style={{ margin: '0.3rem 0 0', fontSize: '0.75rem', color: 'var(--warning)', display: 'flex', alignItems: 'flex-start', gap: '0.3rem' }}>
        <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} aria-hidden />
        <span>{text}</span>
      </p>
    );
  }

  /**
   * WHAT IS THIS COST? — category, then item (owner ruling 2026-08-15).
   *
   * ⚠ THIS REPLACED "WHAT IS THIS AGAINST?", A CONTROL EXACTLY ONE DAY OLD, and the reasoning is
   * worth keeping because it is a rule about the whole report rather than about this field. That
   * control asked the coach to point at a BUDGET LINE, because two lines sharing an item were
   * ambiguous and their actuals could not be split. The ruling that such lines simply SUM into one
   * row dissolved the ambiguity — so the category+item pair became a complete answer on its own,
   * and a line pointer beside it was a second classification that could only agree or drift.
   *
   * ⚠ AND "NOT IN THE BUDGET" WENT WITH IT. Whether something was planned is no longer a thing a
   * coach declares: a budget line exists for this category and item, or it does not, and the report
   * works that out. The coach says what the cost IS. Nothing is hidden by this — spending on
   * something unplanned now gets its own flagged row on Budget vs. Actual, which is more visible
   * than the "Unbudgeted" list it used to fall into, not less.
   *
   * ⚠ THE ITEM IS REQUIRED, and that is what makes both reports line up. A cost recording only a
   * category can be placed under a heading and no further, which is the entire defect this change
   * closes. A team that has never built a plan still picks from the standard library, so its
   * spending is classified from day one and its first budget lines meet it already sorted.
   *
   * ⚠ ONE FIELD, THREE ANSWERS (mig 243). The same control serves a cost, an income entry and money
   * back, because they are the same question asked of the same taxonomy — "what is this?" — and
   * splitting it into three would have been three pickers, three sport rails and three ownership
   * models to keep in step. Only the LABEL changes, and only on the refund branch, where the honest
   * wording is what it is paying you back FOR.
   *
   * ⚠⚠ THE DIRECTION NOW **FILTERS** — this reverses plan §3.6, on the record (owner ruling
   * 2026-08-16): *"the items coaches add need to be tied to income or expense, they cannot be
   * unlinked or untagged to those. So a coach clicking income should not see expense items or vice
   * versa."* §3.6 had it sort and never filter, because a refund legitimately points at either side
   * and because club- and coach-created words carried no direction at all — filtering then would
   * have hidden every word an organization ever invented. Both objections are answered rather than
   * ignored: migration 246 made the column mandatory and backfilled the untagged ones, and the
   * refund tick box keeps a refund on the EXPENSE list, which is where the word it repays lives.
   *
   * ⚠ NO LONGER A HAND-BUILT FIELD. It is `BudgetItemPicker` — the same control the Budget Plan and
   * the Org Budget have used for months, taught to search and to follow a direction. What stays
   * here is everything that is about THIS form rather than about picking: the description pre-fill
   * and the three warnings, which read the plan and the derived-row set this panel already holds.
   */
  function budgetItemField() {
    const category = categories.find(c => c.id === form.budgetCategoryId) ?? null;
    // Through the shared lookup, so the three readers of "which item is chosen?" stay one rule.
    // Through the shared resolver, so a word created inside this form is named here too rather
    // than falling back to a bare "This".
    const chosenName = chosenItemName(form);
    const wantIn = entryKind === 'income';

    /* Does the team's plan actually budget for this? Derived here purely to SAY so at entry time —
       the report derives it again from the same two ids, and neither stores an answer.
       The Sets are memoised above the form: this function runs on every keystroke while the modal
       is open, and the plan they are built from only changes on a reload.
       ⚠ COMPARED AGAINST THE MATCHING DIRECTION. A team that plans Tournaments → Entry fees as a
       cost has NOT planned Tournaments → Registration revenue as income, and saying otherwise
       would make the warning meaningless on exactly the rows it is most useful for.
       ⚠ NOT SHOWN ON MONEY BACK AT ALL: a refund is not a plan item, and "this isn't in your
       budget" would read as an accusation about the wrong thing. */
    // From the memoised Sets, not a fresh scan of the raw lines — this function runs on every
    // keystroke while the modal is open, which is the whole reason those Sets exist.
    const planned = wantIn ? plannedPairs.in : plannedPairs.out;
    const hasPlan = planned.size > 0;
    const unplanned = Boolean(
      entryKind !== 'refund' && hasPlan && form.budgetCategoryId && form.budgetItemId
      && !planned.has(taxonomyKey(form.budgetCategoryId, form.budgetItemId)),
    );

    /* ⚠⚠ ONE FIELD, TWO KINDS OF ANSWER (owner ruling C2, 2026-08-23). On the "we paid for
       something" branch this picker also offers the bills the team already owes, as its FIRST
       group — so a coach never has to decide whether their payment is "a cost" or "a payable"
       before the product will show them anything. Picking a bill turns the record into a payment
       against it; picking an item creates a new cost, exactly as before. The group itself is built
       once, in `spendLeadGroup` — see its header for why it is not built here. */
    const offerBills = spendLeadGroup !== undefined;

    /* Locked to a bill (a door on the Payables face or the register): the band above states which
       one, so this field has nothing left to ask. Through the SAME gate as every other branch's
       identity question — see `identityField`. */
    if (payingBill) return identityField(field(), 'spend-target');

    return field();

    function field() {
    return (
      <div className={`${styles.field} ${styles.formGridFull}`}>
        <label className={styles.label}>
          {entryKind === 'refund' ? 'What is it paying you back for? *'
            : offerBills ? 'What did this pay for? *'
            /* ⚠ "Filed under", NOT "What is this?", on the bill form (fold form redesign,
               finding 2). The old label asked a question its own placeholder repeated — and the
               SAME phrase heads the conversation's picker one view away meaning something else
               (a collision the forms review carried). "Filed under" is the word the bill's own
               page uses for this exact field ("Filing"), so the two screens finally agree. */
            : isPayableForm ? 'Filed under *'
            : 'What is this? *'}
        </label>
        {/* ⚠⚠ THE SHARED PICKER, NOT TWO SELECTS (Money form P2, 2026-08-16). This was the ONE
            surface still asking the category and the item as two chained dropdowns while the Budget
            Plan and the Org Budget had used the shared control for months — so the same question
            was asked two different ways inside one product, and only here did a coach have to guess
            our filing system before the word they wanted would appear. The picker searches both
            halves at once: four letters of "diamond" finds Facilities · Diamond permits. */}
        <BudgetItemPicker
          /* ⚠⚠ "OTHER MONEY IN" HOLDS ONLY WHAT IS TYPED (owner ruling 2026-09-08) — the removal
             this whole model turns on. See `otherInCategories`. */
          categories={wantIn ? otherInCategories : categories}
          /* ⚠ The bill form's label is "Filed under", so the picker's default "Search what this
             is…" hint went back to being circular — the override states the act instead (fold form
             redesign, finding 2, caught live in the §119 walk).
             ⚠ AND THE INCOME HINT CHANGED WITH THE LIST. It used to suggest "sponsorship", "grant"
             — two words that are no longer in it, so the box was offering an example of something a
             coach could search for and never find. */
          placeholder={isPayableForm ? 'Choose a budget item — e.g. Tournaments · Entry fees'
            : wantIn ? 'Search what this is — e.g. “interest”, “rebate”'
            : undefined}
          /* One sentence for the coach who typed "merch" before reading the question above. Cheap
             insurance on an empty state that already existed — the first dropdown already says
             where fundraising goes. */
          emptyNote={wantIn
            ? 'Fundraising and sponsor money is recorded under “Fundraiser money came in” or “A sponsor came through”, above.'
            : undefined}
          /* Where a word invented here will report — the money module's sentence, not this
             control's. It only ever speaks for a typed shelf; see `newMoneyInWordNote`. */
          newItemNote={newMoneyInWordNote}
          /* ⚠ The bill form's ONE grounds story (design pass D3, owner-approved 2026-08-29): its
             picker wears the portal's standard field ground like every input beside it. Only the
             bill branch — the conversation's branches keep the picker's own clothes until the
             money forms review rules portal-wide. */
          paperGround={isPayableForm}
          value={form.budgetItemId ? {
            categoryId:      form.budgetCategoryId,
            categoryName:    category?.name ?? form.category,
            itemId:          form.budgetItemId,
            itemName:        chosenItemName(form),
            suggestedAmount: null,
          } : null}
          /* ⚠ A REFUND CHOOSES FROM THE EXPENSE LIST — see `formSide`. The tick box flips which way
             the money moves; it never changes the words on offer, because what a refund pays back
             is something the team SPENT. */
          direction={formSide}
          teamId={teamId}
          createItemEndpoint={`/api/coaches/${orgSlug}/budget-items`}
          createItemMode="coach"
          allowCreateCategory
          manage={{ orgSlug, categories, onChanged: bumpMoneyRevision }}
          /* The bills group (C2). What is still owing rides each row — it is the fact that makes
             one worth choosing, and the reason a coach recognises their bill in a list of words. */
          /* The bills group (C2), built once above — a fresh object here would be a new identity
             on every keystroke and would defeat the picker's own memo. */
          leadGroup={spendLeadGroup}
          /* ⚠ THE PRE-FILL NEVER OVERWRITES A COACH'S OWN WORDS. It lands only on a description that
             is empty, or one still holding the name of the item being switched AWAY from — text this
             control put there and nobody has touched. That test is `isItemLabel`, shared with the
             pill switch so the two cannot drift. */
          onChange={v => {
            /* The mirror of `leadGroup.onPick`: choosing a WORD abandons the bill. Without this a
               coach who picked a bill, changed their mind and picked an item would save a payment
               against the bill with an item stapled to it. */
            // A word the coach chose is not the one a bank door chose (S3): its foot line and off-plan note step aside.
            setBankDoor(null);
            if (conv.spendExpenseId) setConv(c => ({ ...c, spendExpenseId: '', spendInstallmentId: '' }));
            setForm(f => ({
            ...f,
            budgetCategoryId: v.categoryId,
            budgetItemId:     v.itemId ?? '',
            // ⚠ REMEMBER THE NAME THE PICKER JUST GAVE US — see `budgetItemName` on BLANK_RECORD.
            // An item created inside this form exists in no list this panel can read yet.
            budgetItemName:   v.itemName,
            // The free-text `category` column every legacy reader still uses. The server derives
            // its own from the item, so this can never be the thing they disagree about.
            category:         v.categoryName,
            description:      isItemLabel(f) ? v.itemName : f.description,
            }));
          }}
        />
        {/* Honest at entry time, exactly as the old category warning was — one level finer, and
            now describing a row the coach will actually see rather than a list they might not. */}
        {/* ⚖ Opened from the bank view's fee or interest door (S3, ruling 6), the same fact reads as a plain note: the
            door chose the word, so it is expected rather than a slip. Every other door keeps the warning. */}
        {unplanned && bankDoor && <p className={styles.formHint} style={{ margin: '0.3rem 0 0' }}>{BANK_WORDS.coachOffPlanNote}</p>}
        {unplanned && !bankDoor && fieldWarning(
          wantIn
            ? `${chosenName || 'This'} isn’t in your budget — it will show on Budget vs. Actual as income you didn’t plan for.`
            : `${chosenName || 'This'} isn’t in your budget — it will show on Budget vs. Actual as spending you didn’t plan for.`,
        )}
        {/* ⚰ THE DERIVED-ROW WARNING IS GONE, AND IT WAS NEVER A WARNING (owner ruling 2026-09-08).
            It showed an amber note under this field when the chosen row's actual came from a drive
            or a sponsor — advice-shaped, with Save still live, in front of a server refusal that
            said the same sentence back as an error after the coach had typed everything in. And it
            was conditional on the team having BUDGETED that word, so the identical double count
            saved without complaint on a team that had not. Both halves go: the words are not in
            this list any more (see `otherInCategories`), so there is nothing to warn about. */}
        {/* ⚠ "PICK AN ITEM TOO" IS GONE, AND THAT IS THE POINT OF ONE CONTROL. It existed because
            the two chained selects let a coach answer half the question — a category with no item —
            and leave the form looking finished. A single searchable control cannot reach that
            state: a selection is always a category AND an item, or it is nothing. The save's own
            check on `budgetItemId` stays, because the server's does. */}
      </div>
    );
    }
  }

  if (ctxLoading) return <LoadingState label={onBank ? 'Loading the bank checks…' : onPayables ? 'Loading the bills…' : 'Loading the register…'} />;
  if (!page.hasAccess) {
    return (
      <div className={styles.notAssigned}>
        <h2>Team not found</h2>
        <p>You are not assigned to this team.</p>
      </div>
    );
  }

  /* ⚠ ONLY THE COMMITMENTS ARE SPLIT OUT NOW. The plain-expense list was the other half of this
     pair and the register replaced it — the book does not group by expense TYPE, because a coach
     reading their books in date order does not care which of the two shapes a cost was recorded
     as; they care what left the account and when. */
  const allPayables = allPayablesRaw;

  /**
   * ⚠⚠ THE EXPORT IS WHAT THE ARRANGEMENT IS SHOWING (Payables Rebuild P3), which keeps BOTH files
   * a coach's downloads folder already holds. Grouped by commitment it is the `payables` file;
   * grouped by due date it is the `payment-schedule` file — exactly the two the retired sub-tabs
   * each owned, now chosen by the arrangement rather than by a tab.
   *
   * ⚠ AND IT FOLLOWS THE FILTERS, which is the rule every other Export on this toolbar obeys and
   * the reason Export lives down here rather than in a hub-wide menu. The schedule half already
   * behaved this way (its Unpaid/Paid/All pills narrowed the file). The COMMITMENTS half changes:
   * it used to carry every bill regardless, and now respects Status — so the default view exports
   * what is still owed, and a coach wanting the settled history ticks Paid first. Called out in
   * §64 Part C so the walk does not read it as a lost record.
   */
  /* ⚠ MEMOISED ABOVE THE ACCESS GUARD (`tagFacts`'s sibling) — it is an input to the tag total,
     which is a hook, and a bare `.filter()` here would hand it a new array every render. */
  const filteredActive = tagFacts.filteredActive;
  /** The dated pieces, in the order the due-date arrangement shows them, for that file. */
  const payScheduleExport = payPeriods.flatMap(band => band.rows.map(({ bill, piece }) => ({
    description: bill.kind === 'org'
      ? `${bill.description} — ${piece.label}`
      : installmentLabel(bill.description, piece.installmentNumber, bill.pieceCount),
    amount: piece.owing,
    dueDate: piece.dueDate,
    paid: piece.settled,
    overdue: !piece.settled && piece.badge === 'overdue',
    source: bill.kind === 'org' ? ('org' as const) : ('team' as const),
  })));

  /** Is the list empty because the SEASON is, or because the FILTERS are? Two different sentences,
   *  and offering "Add a commitment" to a coach who has merely ticked Paid-only answers a question
   *  they did not ask. ⚠ The default Status hides settled bills, so a season of fully-paid history
   *  legitimately lands on the narrowed message — which is right: the money is there, it is just
   *  one tick away. */
  const payBillsEmpty = payBills.length === 0;
  const payNarrowed = payBillsEmpty
    && (allPayablesRaw.length > 0 || (schedule ?? []).some(r => r.source === 'org'));

  /* ⚠ "from Club" COMES OUT ON A STANDALONE TEAM. A filter that can never match anything is a dead
     control, and on a team with no club it would also imply a relationship the team does not have. */
  const registerFilters = REGISTER_FILTERS.filter(f => f.id !== 'club' || book?.orgLinked !== false);
  /* What the downloaded file is called, and its filename segment.
     ⚠ `expenses` AND `money-in` STAY AS SEGMENTS where the filter reproduces the retired dataset —
     a coach's downloads folder already holds a season of files under those words, and the export
     catalog lists them. The register's own file is `register`.
     ⚠ MULTI-SELECT ONLY PRESERVES THAT CONTINUITY FOR A SINGLE SELECTED KIND — the old single-kind
     file names have nothing to fall back to once two kinds are combined, so a combined selection
     exports as the general `register` file, still narrowed to exactly the rows on screen. */
  const singleSelectedKind = selectedKinds.size === 1 ? [...selectedKinds][0] : null;
  /** Nothing narrowing the register at all — the season genuinely has no rows yet, as opposed to
   *  a filter combination that happens to match none. */
  const noNarrowing = selectedKinds.size === 0 && selectedCategories.size === 0 && selectedItems.size === 0 && filterTagIds.size === 0 && ledgerQuery.trim() === '';
  const registerExportLabel = selectedKinds.size === 0 ? 'Register'
    : singleSelectedKind ? REGISTER_FILTERS.find(f => f.id === singleSelectedKind)!.label
    : `Register (${selectedKinds.size} kinds)`;
  const registerExportDataset = singleSelectedKind === 'expense' ? 'expenses'
    : singleSelectedKind ?? 'register';

  /* ⚠ THE SHARED TOGGLE, not a seventh hand-rolled copy (/simplify, reuse lens). `lib/toggle-key.ts`
     exists because six call sites had already drifted into two spellings of this same three-line
     Set flip before anyone noticed — and the sibling money screen imports it in this very diff. */
  const toggleFold = (key: string) => setFlippedFolds(prev => toggleKey(prev, key));

  /**
   * How late, or how soon — the same sentence on a header and on a row, so a folded bill and the
   * piece inside it never word the same fact differently.
   *
   * ⚠ "· partly paid" IS APPENDED, NOT SUBSTITUTED. A late part-paid piece is BOTH things
   * (`installmentStatuses`), and the badge has room for one word — so the date word wins the badge
   * and the middle state is said beside it. This is the wording the payment schedule already used
   * before the rebuild; nothing new is being invented for a coach to learn.
   *
   * ⚠ `remaining` IS THE SAME RULE ON A WIDER SURFACE (owner-approved mockup 2026-08-28,
   * `claude.ai/code/artifact/ca583ce4-1dbc-47e1-b7c4-e2f8e1887a37`). The bill LIST says "· partly
   * paid" because its Status cell is one narrow column; the commitment page's schedule gives the
   * whole left half of the row to this sentence, so it can afford the FIGURE instead of the label —
   * same structure, same separator, more use. Omitted, the wording is byte-identical to before, so
   * the list is untouched by construction rather than by promise.
   */
  function payStatusText(
    badge: PayableRowStatus, days: number, partly: boolean, remaining?: number,
  ): ReactNode {
    const tone = badge === 'paid' ? styles.payStatePaid
      : badge === 'overdue' ? styles.payStateOverdue
      : partly ? styles.payStatePartly : styles.payStateAhead;
    const words = badge === 'paid' ? 'Paid'
      : badge === 'overdue' ? `${Math.abs(days)} days overdue`
      : days === 0 ? 'Due today' : `In ${days} days`;
    const aside = !partly || badge === 'paid' ? ''
      : remaining === undefined ? ' · partly paid'
      : ` · ${fmt(remaining)} still owing`;
    return (
      <span className={`${styles.payState} ${tone}`}>
        <span className={styles.payStateDot} aria-hidden />
        {words}{aside}
      </span>
    );
  }

  /**
   * A BILL HEADER'S STATUS CELL — what is owed now and what comes next, beside the whole balance in
   * Owing. One fact to a line, never joined by a dot (owner, 2026-11-27): the date word (a late bill
   * is aged by its oldest payment), then the amount — everything past due, or the next amount — then,
   * on a late bill, the next payment.
   *
   * ⚠ NO "partly paid" HERE: it describes one payment and these amounts can cover several. They are
   * what is still left to pay, Owing shows the total once money has landed, and the rows beneath
   * say which payment is part paid.
   */
  function payBillStatus(bill: PayBill) {
    if (!bill.nextBadge) return payStatusText('paid', 0, false);
    const { pastDue, nextAmount, nextDate, nextDays } = bill.dueNext;
    const late = pastDue > 0;
    return (
      <span className={styles.payBillStatus}>
        {payStatusText(bill.nextBadge, bill.nextDays ?? 0, false)}
        <span className={styles.payDueNow}>{fmt(late ? pastDue : nextAmount)} {late ? 'past due' : 'due'}</span>
        {late && nextDate && (
          <span className={styles.payThenNext}>
            Next {fmt(nextAmount)} {nextDays === 0 ? 'due today' : `on ${fmtDate(nextDate)}`}
          </span>
        )}
      </span>
    );
  }

  /**
   * A BILL'S HEADER — the summary line the list is really made of.
   *
   * ⚠⚠ IT LINES UP WITH THE COLUMNS BENEATH IT rather than spanning them (owner-directed rebuild,
   * 2026-08-20). The mockup's original header was a run of text — "$1,150.00 paid of $2,700.00 ·
   * $1,550.00 still owing" — with three figures where two would do and, critically, NO DUE DATE. It
   * now puts the next payment's date under Due, the bill under What, what is left under Owing and
   * its urgency under Status, so a FOLDED bill reads exactly like an ordinary row. That is what
   * makes folding lossless, which was the whole objection to giving every bill a header.
   *
   * ⚠ "$X paid of" CAME OUT (owner call): it is the subtraction of the two figures already present.
   * The total sits small beneath the owing figure, and ONLY where something has been paid — an
   * untouched one-off bill would otherwise print $450 twice, one line apart.
   *
   * ⚠ EVERY BILL FOLDS, INCLUDING A ONE-PAYMENT BILL. See `PayBill`'s own header for why the "no
   * chevron when there is nothing to hide" rule was abandoned: a two-piece bill with one left to
   * pay is indistinguishable from the single case, and any rule keyed on what is LEFT changes a
   * bill's shape as it is paid down.
   */
  /**
   * WHERE A CLUB BILL'S DOOR GOES — the Club tab, OPENED ON THAT BILL.
   *
   * ⚠⚠ IT USED TO CARRY NO ADDRESS AT ALL (fixed 2026-09-06). The link landed on the TOP of the
   * Club tab, whose bills band lists the very rows the coach was just reading — so the door read
   * as a repeat of the list they left, and reaching the bill took two more taps: find the same row
   * again, then open its room. The Club tab has been addressable by `?clubBill=` since List · Room
   * · Question and every other money link in this hub deep-links; this one simply never did.
   *
   * ⚠ NO ADDRESS WHEN THE BILL HAS NO `splitId` — a response cached from before the club lane
   * carried one. Falling back to the bare tab is the old behaviour, which is worse but not wrong;
   * building `?clubBill=undefined` would open the tab on a room that cannot exist.
   */
  function clubBillHref(bill: PayBill) {
    return moneySectionHref(base, 'club', bill.splitId ? { clubBill: bill.splitId } : undefined);
  }

  /**
   * THE ROW'S REAL DOOR, ON EVERY ROW OF BOTH ARRANGEMENTS (owner ruling 2026-09-03, applied in
   * Phase C). A bare clickable `<tr>` is MOUSE-ONLY: no keyboard, no screen reader, which is why
   * the Club tab's rows were given a real `<button>` chevron and why this list needed one too. It
   * carries the honest verb in its accessible name.
   *
   * ⚖ ONE GLYPH SERVES BOTH KINDS, and that is the ruling being kept rather than departed from:
   * both rows OPEN — a team bill into its room, a club bill onto the tab that owns it. What
   * separates them is the WORD, not the shape: a club row's button says "Open in Club". ⚠ That
   * word is `.cardActionLabel`, so it is visible in card mode only; on a desktop the row's own
   * "From your club" line is what says where the chevron leads. Giving a club row a DIFFERENT
   * GLYPH would reverse the 2026-09-03 ruling and needs the owner, not this function.
   *
   * ⚠ A CLUB BILL IS NOT THE TEAM'S RECORD TO EDIT — it is settled through Club, which owns that
   * conversation — so it has no room here and its door NAVIGATES. Same rule the register's derived
   * rows already follow; the accessible name says so out loud.
   *
   * ⚠ ONE FUNCTION, TWO CALLERS. The bill header and the piece row had a byte-identical copy of
   * this each, so a fix to one door was a fix to half the rows (which is exactly how the missing
   * address survived a rebuild). Whichever arrangement drew the row, it gets the same door.
   */
  function payRowDoor(bill: PayBill) {
    if (bill.kind === 'org') {
      return (
        <Link
          href={clubBillHref(bill)}
          className={`${styles.linkBtn} ${styles.listRowToggle}`}
          aria-label={`Open ${bill.description} on the Club tab`}
          onClick={ev => ev.stopPropagation()}
        >
          <span className={styles.cardActionLabel}>Open in Club</span>
          <ChevronRight size={16} className={styles.listRowChevron} aria-hidden />
        </Link>
      );
    }
    return (
      <button
        type="button"
        className={`${styles.linkBtn} ${styles.listRowToggle}`}
        aria-label={`Open ${bill.description}`}
        onClick={ev => { ev.stopPropagation(); openBill(bill); }}
      >
        <span className={styles.cardActionLabel}>Open</span>
        <ChevronRight size={16} className={styles.listRowChevron} aria-hidden />
      </button>
    );
  }

  /**
   * WHAT TAPPING A ROW DOES — the same thing its trailing chevron does, which is the whole rule.
   *
   * ⚠⚠ A CLUB ROW IS TAPPABLE AGAIN (2026-09-06), and this is not the false affordance of 2026-08-20
   * coming back. That defect was a row styled as clickable whose handler bailed on the first line:
   * pointer cursor, hover highlight, nothing on click, because a club bill had no door at all here.
   * It has one now — the Club tab, opened on that bill — so the affordance is honest and the row
   * behaves like every neighbour around it. ⚠ If a future change ever takes that destination away,
   * take the CURSOR away with it; a row that looks tappable and is not is the bug being fixed here.
   */
  function payRowTap(bill: PayBill) {
    // A coach dragging to copy a figure is selecting, not opening — the same guard both rows had.
    if (window.getSelection()?.toString()) return;
    if (bill.kind === 'org') router.push(clubBillHref(bill));
    else openBill(bill);
  }

  function payBillHeader(bill: PayBill) {
    const shut = isShut(bill.key);
    const isOrg = bill.kind === 'org';
    /* ⚠ THE HEADER'S FIGURES ARE THE WHOLE BILL'S, never the filtered slice: "$1,550 still owing"
       must not change because the coach ticked Overdue. */
    const owing = bill.over > 0 ? bill.over : bill.owing;
    /* ⚠ ONE VARIABLE DECIDES BOTH THE CURSOR AND THE HANDLER (/review, 2026-08-20). They were two
       different conditions — the class said `canWriteMoney || !isOrg`, the handler bailed on
       `isOrg` — so a coach WITH write access got a pointer cursor and hover styling on a club bill
       that did nothing at all when clicked.
       ⚠ THE ANSWER IS NOW YES FOR BOTH KINDS (2026-09-06) and the rule is untouched: `payRowTap`
       is the single handler, every row is styled tappable, and every row opens — which is only
       true because a club bill finally has a door. See that function's own note.
       ⚠ Reading a bill is never gated on write — the drawer is legible to a read-only money coach,
       and it is the write CONTROLS inside it that are gated. */
    return (
      <tr
        className={`${styles.tr} ${styles.payBillRow} ${styles.rowTappable}`}
        onClick={() => payRowTap(bill)}
      >
        <td className={`${styles.td} ${styles.payDueCell}`} data-label="Due">
          <button
            type="button"
            className={styles.payFoldBtn}
            aria-expanded={!shut}
            aria-label={`${shut ? 'Show' : 'Hide'} the payments on ${bill.description}`}
            onClick={ev => { ev.stopPropagation(); toggleFold(bill.key); }}
          >
            {shut ? <ChevronRight size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
          </button>
          <span className={styles.payBillDue}>
            {bill.nextDue ? fmtDate(bill.nextDue) : <span className={styles.mutedInline}>—</span>}
          </span>
        </td>
        {/* No `data-label` — a card's lead cell is its TITLE and takes no caption (owner +
            /design, §134 walk); the labelled cells below caption figures, which is the test. */}
        <td className={`${styles.td} ${styles.cardStackCell}`}>
          <span className={styles.payBillName}>{bill.description}</span>
          <span className={styles.payBillMeta}>
            {isOrg ? 'From your club' : (bill.itemName ?? bill.category ?? 'Uncategorised')}
            {/* ⚠ "4 of 6 left" ONLY WHERE THERE IS MORE THAN ONE PAYMENT. "1 of 1 left" is a phrase
                nobody would write. This is the one place a one-payment bill reads differently, and
                it is prose rather than behaviour — it still folds, opens and pays identically. */}
            {bill.pieceCount > 1 && ` · ${bill.unpaidCount} of ${bill.pieceCount} left`}
          </span>
          {bill.expense && tagChips(bill.expense.id)}
        </td>
        <td className={`${styles.td} ${styles.tdNum} ${styles.payOwingCell}`} data-label="Owing">
          <span className={`${styles.payOwing} ${bill.over > 0 ? styles.payOwingOver : ''}`}>
            {fmt(owing)}
          </span>
          {bill.over > 0
            ? <span className={styles.payTotalUnder}>over the total</span>
            : bill.paid > 0 && <span className={styles.payTotalUnder}>{fmt(bill.total)} total</span>}
        </td>
        <td className={styles.td} data-label="Status">{payBillStatus(bill)}</td>
        {/* ⚠⚠ `.cardActionCell`, NOT `.cardActionCorner` — and that is the 2026-09-03 ruling being
            FOLLOWED rather than departed from. The corner pin is for an *icon-only* trailing cell:
            it lifts a lone chevron out of the card's flow so it costs no height. This cell also
            holds **Record**, a worded button the owner kept here (2026-09-04), and the same ruling
            says in as many words that every other trailing action cell keeps its full-width worded
            button. Pinned, the corner dragged "Record" up beside the due date and crowded it.
            ⚠ Which is also why the chevron takes `.cardActionLabel` here: at card width it is no
            longer alone at the right edge, so it says "Open" beside its glyph. */}
        <td className={`${styles.td} ${styles.cardActionCell}`}>
          <span className={styles.listRowActions}>
            {/* ⚠⚠ THE PAYMENT DOOR IS ON THE HEADER ONLY WHILE THE BILL IS FOLDED, aimed at the next
                unpaid piece. Unfolded, the row directly beneath it IS that piece and carries its own
                button — two identical buttons one line apart read as a bug, not as generosity. */}
            {shut && !isOrg && canWriteMoney && bill.expense && bill.nextInstallmentId && (
              <button
                className={`${styles.btnSecondary} ${styles.compactAction}`}
                onClick={ev => {
                  ev.stopPropagation();
                  openRecordPayment(bill.expense!, {
                    installmentId: bill.nextInstallmentId, amount: bill.nextOwing,
                  });
                }}
              >
                Record
              </button>
            )}
            {/* ⚠⚠ THE ROW'S REAL DOOR, ON EVERY ROW (owner ruling 2026-09-03, applied here in
                Phase C — see the deviation note below). A bare clickable `<tr>` is MOUSE-ONLY: no
                keyboard, no screen reader, which is why the Club tab's rows were given a real
                `<button>` chevron and why this list needed one too. It carries the honest verb in
                its accessible name, and one glyph serves both kinds of row because both of them
                open — a team bill into its room, a club bill onto the tab that owns it.

                ⚖ AND `Record` STAYS BESIDE IT — a NAMED DEVIATION from "nothing conditional beside
                the chevron" (owner, asked and ruled 2026-09-04). The §134 reasoning that deleted
                the Club tab's pill does not carry: that pill fired on a MINORITY of rows, so an
                exception sized the column for everyone. Here Record fires on nearly every unpaid
                row, and the By-due-date lens exists so a coach can work down everything owed this
                month across several bills in one pass — the room's walk steps between BILLS, not
                installments, so moving the act inside would make the month-end instrument two taps
                slower per payment. */}
            {payRowDoor(bill)}
          </span>
        </td>
      </tr>
    );
  }

  /**
   * ONE DATED PIECE.
   *
   * ⚠ `withBill` IS THE ARRANGEMENT SPEAKING, not a different row. Grouped by commitment the bill's
   * name is on the header above, so the row leads with the piece; grouped by due date there is no
   * such header, so the row carries the bill's name and files the piece underneath it. Same record,
   * same figures, same count — which is the claim `Group by` makes.
   */
  function payPieceRow(bill: PayBill, piece: PayPiece, withBill: boolean) {
    const isOrg = bill.kind === 'org';
    return (
      <tr
        key={piece.key}
        className={`${styles.tr} ${styles.payPieceRow} ${styles.rowTappable} ${piece.settled ? styles.payPieceSettled : ''}`}
        onClick={() => payRowTap(bill)}
      >
        <td className={`${styles.td} ${styles.payDueCell}`} data-label="Due">{fmtDate(piece.dueDate)}</td>
        {/* No `data-label` — a card's lead cell is its TITLE and takes no caption (owner +
            /design, §134 walk); the labelled cells below caption figures, which is the test. */}
        <td className={`${styles.td} ${styles.cardStackCell}`}>
          <span className={styles.payPieceName}>{withBill ? bill.description : piece.label}</span>
          <span className={styles.payPieceMeta}>
            {withBill && `${piece.label} · `}
            {isOrg ? 'From your club' : (bill.itemName ?? bill.category ?? 'Uncategorised')}
            {/* What has landed on this piece — without it, a $200 row under a $450 plan reads as a
                typo rather than as progress. */}
            {piece.applied > 0 && !piece.settled && ` · ${fmt(piece.applied)} of ${fmt(piece.faceAmount)} paid`}
          </span>
        </td>
        <td className={`${styles.td} ${styles.tdNum}`} data-label="Owing">{fmt(piece.owing)}</td>
        <td className={styles.td} data-label="Status">
          {payStatusText(piece.badge, piece.daysUntilDue, piece.partlyPaid)}
        </td>
        {/* ⚠⚠ `.cardActionCell`, NOT `.cardActionCorner` — and that is the 2026-09-03 ruling being
            FOLLOWED rather than departed from. The corner pin is for an *icon-only* trailing cell:
            it lifts a lone chevron out of the card's flow so it costs no height. This cell also
            holds **Record**, a worded button the owner kept here (2026-09-04), and the same ruling
            says in as many words that every other trailing action cell keeps its full-width worded
            button. Pinned, the corner dragged "Record" up beside the due date and crowded it.
            ⚠ Which is also why the chevron takes `.cardActionLabel` here: at card width it is no
            longer alone at the right edge, so it says "Open" beside its glyph. */}
        <td className={`${styles.td} ${styles.cardActionCell}`}>
          <span className={styles.listRowActions}>
            {/* ⚠ OFFERED ON EVERY UNSETTLED PIECE, part-paid included, with the piece's REMAINDER as
                the suggested figure — which the retired full-half door structurally could not do. */}
            {!piece.settled && !isOrg && canWriteMoney && bill.expense && (
              <button
                className={`${styles.btnSecondary} ${styles.compactAction}`}
                onClick={ev => {
                  ev.stopPropagation();
                  openRecordPayment(bill.expense!, {
                    installmentId: piece.installmentId, amount: piece.owing,
                  });
                }}
              >
                Record
              </button>
            )}
            {/* The same door the bill header carries — the row is a `<tr onClick>` and needs one
                real control, whichever arrangement drew it. */}
            {payRowDoor(bill)}
          </span>
        </td>
      </tr>
    );
  }

  /**
   * ONE ROW OF THE REGISTER.
   *
   * ⚖⚖ EVERY ROW OPENS, AND THE LAST COLUMN IS ONE CHEVRON (Ledger Parity D3, owner 2026-10-02). The
   * pencil (a second door to what the row already opened) and the worded "Player dues →" / "Club →"
   * buttons are GONE from the cell — the written standard allows neither (K-08), and the club's Ledger,
   * built to it, already read this way. The one control a cell keeps is **Record** beside the chevron on
   * an unpaid installment (ruled 2026-09-04).
   *
   * ⚠ THE ROW STILL DECIDES ITS OWN DOOR, and there are three. A RECORDED row (a cost, a commitment
   * piece, income, money back) opens the money form, as before. A DERIVED row — dues, fundraising, the
   * club — is changed where it was MADE, so it opens a READ window naming that place, with one door
   * there (`LedgerLineWindow`, the club's read shape): the register is a view, and "one row, one source"
   * holds precisely because it cannot write. A recorded row a READ-ONLY money assistant opens takes the
   * same read window (its facts, and who can change it) — before, it did not open at all.
   *
   * ⚠ THE NAME IS THE ROW'S KEYBOARD DOOR (a real button, standard §3.6) AT THE COACH'S REGULAR WEIGHT
   * — the look both Ledgers took (owner 2026-10-02: the club dropped its bold). A row is a `<tr onClick>`
   * no keyboard can reach; the button is. A phone card sets it bold as the card's title (K-25).
   *
   * ⚠ `movesCash` IS NOT COSMETIC. On an out-of-pocket cost the balance stands still, and the row
   * has to say so in words rather than leaving a coach to notice a column that did not add up.
   *
   * ⚠ THE ROW IS PIECES, SHARED WITH A PAYEE'S ENTRY ROW (Ledger Parity round 3): the door (`rowDoor`), the
   * date and What and Category cells, and the chevron cell with Record are drawn once, here; `registerRow` and
   * `payeeEntryRow` are the two small renderers that assemble them — never one row with a mode switch.
   */
  function rowDoor(r: RegisterBookRow) {
    const record = r.open?.kind === 'expense' ? expenseById.get(r.open.id) : undefined;
    const arrival = r.open?.kind === 'money-in' ? moneyInById.get(r.open.id) : undefined;
    /**
     * ⚖⚖ **A COMMITMENT'S ROW OPENS THE COMMITMENT, NOT THE FORM** (Part B call 1, owner ruling
     * 2026-08-26 — the blocking question of the phase).
     *
     * Part B moves six fields — name, filing, payee, tags, how, notes — onto the commitment's own
     * page. This row edited the very same fields through the shared form, so shipping B without
     * this line would give one record **two editors**, which is exactly the disease money
     * centralization exists to cure arriving through the back door.
     *
     * ⚠⚠ AND IT IS NEVER ONE ROW. A commitment appears on this book as one row per PAYMENT plus one
     * per installment still OWING (see `coach-register-book`), so a five-piece bill with two
     * payments recorded is five rows here — five doors onto the same six fields, not one. That is
     * why (b) "keep both, deliberately" was refused rather than written down.
     *
     * ⚠ A PLAIN COST AND AN ARRIVAL KEEP THE FORM, and must: neither has a page of its own, and the
     * form remains the only editor they have ever had. The test is the record's own type, never the
     * row's `open.kind` — both kinds of money-out row carry `kind: 'expense'`.
     *
     * ⚠ THE CREATE DOOR IS UNTOUCHED. `Add a commitment` is a setup form of the same standing as
     * New Fundraiser (standing owner ruling, P2) and still opens the full form with every field.
     */
    const commitment = record?.expenseType === 'tournament_payable' ? record : undefined;
    const openRecord = commitment ? () => openBillById(commitment.id)
      : record ? () => openEdit(record)
        : arrival ? () => openEditMoneyIn(arrival) : null;
    /**
     * ⚖ **A COMMITMENT ROW IS TAPPABLE FOR EVERYONE** (Part B call 2, owner ruling 2026-08-26).
     *
     * Every other row here opens an EDITOR, so the write gate is the right gate for them. A
     * commitment row now opens a PAGE that is deliberately readable without a write door — it is
     * the only place in the product a read-only money assistant can see a bill's payee or its tags
     * at all. Gating the way in on a capability the destination does not require would leave them
     * reading a figure on the book with no way to reach the bill behind it.
     *
     * ⚠ NOTHING ON THAT PAGE BECOMES A CONTROL FOR THEM — `CommitmentView` renders values, not
     * editors, on exactly this capability. The row is a door, not a permission.
     */
    const opensForm = !!openRecord && (canWriteMoney || !!commitment);
    /* Every row opens: its form when the coach may edit it here, else the read window (D3). */
    const openRow = opensForm ? openRecord! : () => setReadRow(r);
    /* The payment door needs the RECORD, for its description and standing. A row whose commitment
       is not in this panel's list shows no button rather than opening a modal with blanks in it. */
    const settle = r.recordPayment && record && canWriteMoney ? r.recordPayment : null;
    return { record, openRow, settle };
  }

  /* ⚠ ONE OF THREE, ALWAYS — the same taxonomy the Status dropdown filters by (`registerStatusOf`), reused
     here rather than re-deriving the same three mutually exclusive states by hand a second time. */
  function rowClass(r: RegisterBookRow, tappable: boolean) {
    const rowStatus = registerStatusOf(r);
    return [
      styles.tr, styles.registerRowCompact, tappable ? styles.rowTappable : '',
      r.scheduled ? styles.registerRowScheduled : '',
      rowStatus === 'actual' ? styles.registerRowActual : '',
      rowStatus === 'overdue' ? styles.registerRowOverdue : '',
    ].filter(Boolean).join(' ');
  }

  function rowDateCell(r: RegisterBookRow) {
    return (
      <td className={`${styles.td} ${styles.registerDateCell}`} data-label="Date">
        {/* ⚖ THE DAY, NOT THE YEAR (Ledger Parity D1): the year is said once, on the balance lines.
            `ledgerRowDate` is `formatStoredDate` — never a hand-roll; this column mixes bare dates
            with paid stamps held at org noon, and both hand-rolls have printed the wrong day. */}
        {r.date ? ledgerRowDate(r.date) : <span className={styles.mutedInline}>No date</span>}
      </td>
    );
  }

  /** The What cell: the name (the row's keyboard door, or plain text where the row does not open) and its chips.
   *  No `data-label` — a card's lead cell is its TITLE and takes no caption (owner + /design, §134 walk). */
  function rowWhat(r: RegisterBookRow, record: RepTeamExpense | undefined, openRow: (() => void) | null) {
    const overdue = r.overdueDays != null;
    return (
      <td className={`${styles.td} ${ledgerKit.whatCell}`}>
        {openRow ? (
          <button type="button" className={ledgerKit.name} aria-haspopup="dialog"
            onClick={e => { e.stopPropagation(); openRow(); }}>
            {r.description}
          </button>
        ) : <span>{r.description}</span>}
        {/* ⚠⚠ OVERDUE IS A FACT, NOT A LOCATION (reading-order ruling, follow-up to P3). This row
            sits at its own true date rather than being bucketed next to Today, so the chip is what
            tells a coach how stale it is — never "Scheduled", which reads as merely upcoming. */}
        {overdue && <> <span className={`${styles.registerChip} ${styles.registerChipOverdue}`}>Overdue · {r.overdueDays}d</span></>}
        {r.scheduled && !overdue && <> <span className={styles.registerChip}>Scheduled</span></>}
        {/* ⚖ A payment the team SENT and the club has not confirmed (Club Tier Stage 3a, ruled 2026-09-30):
            money out on its sent day, Cash on hand follows, and this chip says the club still has to
            confirm it. The bill's Paid / Left keep meaning "the club has it". */}
        {r.waitingOnClub && <> <span className={styles.registerChip}>{CLUB_SENT_WAITING_WORD}</span></>}
        {/* ⚠⚠ INCOME AND A REFUND SHARE THE MONEY-IN COLUMN AND ARE OPPOSITES, so the two of them
            — and only the two of them — carry their kind on the row. A $325 grant and a $325
            vendor credit are otherwise identical here, and telling them apart is the one thing
            only the coach can do. Every other kind is already named: an expense by the column it
            sits in, a derived row by the destination link beside it.
            ⚠ This is a LIST labelling its rows, which the report still may not do — a refund nets
            into the row it repaid there, leaving nothing to tag (owner ruling 2026-08-15). */}
        {(r.kind === 'income' || r.kind === 'refund') && (
          <> <span className={styles.registerChip}>{REGISTER_KIND_LABEL[r.kind]}</span></>
        )}
        {!r.movesCash && <> <span className={styles.registerChip}>No team cash</span></>}
        {/* ⚠ THE SOURCE BADGE IS GONE (reading-order ruling) — the destination link in the action
            cell already names where a derived row is from; repeating it here was the row's second
            wasted line. `detail` folds inline instead of its own line, for the same reason —
            "Recorded on this date" cost a whole row of height to say almost nothing, but a few of
            these ("Awaiting the club — they may still decline it") are real information, so the
            text survives, just compacted onto the one line the row now has. */}
        {r.detail && <span className={ledgerKit.detail}><span className={ledgerKit.detailSep}> · </span>{r.detail}</span>}
        {record && tagChips(record.id)}
      </td>
    );
  }

  function rowCategoryCell(r: RegisterBookRow) {
    /* A desk's dash says "nobody filed this"; a phone card draws no line for it (`data-card-empty`). */
    return (
      <td className={styles.td} data-label="Category" data-card-empty={r.categoryName ? undefined : ''} style={{ color: 'var(--home-dim, rgba(255,255,255,0.5))' }}>
        {r.categoryName ?? '—'}
      </td>
    );
  }

  /* ⚖ ONE CHEVRON — and Record beside it on an unpaid installment, the one control a ledger cell keeps (D3; ruled
     2026-09-04). On a phone card the chevron sits in the corner and Record is the card's full-width foot (K-25). */
  function rowGo(record: RepTeamExpense | undefined, settle: ReturnType<typeof rowDoor>['settle']) {
    return (
      <td className={`${styles.td} ${ledgerKit.goCell}${settle ? ` ${ledgerKit.goCellAction}` : ''}`}>
        <span className={ledgerKit.goInner}>
          {settle && (
            <button
              type="button"
              className={`${styles.btnSecondary} ${styles.block640} ${styles.compactAction}`}
              onClick={ev => { ev.stopPropagation(); openRecordPayment(record!, { installmentId: settle.installmentId, amount: settle.amount }); }}
            >
              Record
            </button>
          )}
          <span className={ledgerKit.goMark} aria-hidden><ChevronRight size={16} /></span>
        </span>
      </td>
    );
  }

  function registerRow(r: RegisterBookRow) {
    const { record, openRow, settle } = rowDoor(r);
    const overdue = r.overdueDays != null;
    return (
      <tr
        key={r.id}
        className={rowClass(r, true)}
        onClick={() => { if (window.getSelection()?.toString()) return; openRow(); }}
      >
        {rowDateCell(r)}
        {rowWhat(r, record, openRow)}
        {rowCategoryCell(r)}
        <td className={styles.td} data-label="Item" data-card-empty={r.itemName ? undefined : ''} style={{ color: 'var(--home-dim, rgba(255,255,255,0.5))' }}>
          {r.itemName ?? '—'}
        </td>
        <td className={`${styles.td} ${styles.tdNum} ${styles.registerAmt}`} data-label={r.moneyOut ? 'Money out' : undefined}>
          {r.moneyOut ? fmt(r.moneyOut) : ''}
        </td>
        <td className={`${styles.td} ${styles.tdNum} ${styles.registerAmt} ${r.moneyIn ? styles.registerAmtIn : ''}`} data-label={r.moneyIn ? 'Money in' : undefined}>
          {r.moneyIn ? fmt(r.moneyIn) : ''}
        </td>
        {showBalance && (
          <td
            className={`${styles.td} ${styles.tdNum} ${styles.registerAmt} ${r.movesCash && !overdue ? '' : styles.registerBalanceUnmoved}`}
            data-label="Balance"
            /* The chip in the What column says it in words; this says it to a screen reader
               standing on the figure itself, which is where the question actually occurs. */
            title={overdue ? 'Not yet paid — the balance is carried forward, unchanged'
              : r.movesCash ? undefined : 'A family paid this directly — the team’s cash did not move'}
          >
            {fmt(r.balance)}
          </td>
        )}
        {rowGo(record, settle)}
      </tr>
    );
  }

  /**
   * A payee's entry in the Payees window (round 3, D9): the Ledger's row, without Item or Balance, and one Amount
   * (only a bill names a payee, so its rows are money out). `interactive: false` while the window stands over an open form — read there, never opened (it would
   * open a record under, or over, the form being filled in).
   */
  function payeeEntryRow(r: RegisterBookRow, interactive: boolean) {
    const { record, openRow, settle } = rowDoor(r);
    return (
      <tr
        key={r.id}
        className={rowClass(r, interactive)}
        onClick={interactive ? () => { if (window.getSelection()?.toString()) return; openRow(); } : undefined}
      >
        {rowDateCell(r)}
        {rowWhat(r, record, interactive ? openRow : null)}
        {rowCategoryCell(r)}
        <td className={`${styles.td} ${styles.tdNum} ${styles.registerAmt}`} data-label="Amount">
          {fmt(r.moneyOut)}
        </td>
        {interactive ? rowGo(record, settle) : <td className={`${styles.td} ${ledgerKit.goCell}`} />}
      </tr>
    );
  }

  /**
   * A payee's entries this season, in the Ledger's own frame (round 3, D9): Date · What · Category · Amount, one
   * chevron. A row opens what it opens on the Ledger — drawn AFTER the Payees window, so it lands over it and
   * closing it returns to the payee. While the window stands over an open form (`raised`) the rows are read,
   * never opened. No sticky header: inside a window the Ledger's dock offsets mean nothing.
   */
  function renderPayeeRows(rows: RegisterBookRow[]) {
    const interactive = payeesFrom !== 'picker';
    return (
      <div className={`${styles.tableWrap} ${ledgerKit.cardsFrame} ${styles.registerTableWrap}`}>
        <table className={`${styles.table} ${styles.registerTable}`}>
          <thead>
            <tr>
              <th className={styles.th}>Date</th>
              <th className={styles.th}>What</th>
              <th className={styles.th}>Category</th>
              <th className={`${styles.th} ${styles.thNum}`}>Amount</th>
              <th className={styles.th}><span className={styles.srOnly}>Open</span></th>
            </tr>
          </thead>
          <tbody>{rows.map(r => payeeEntryRow(r, interactive))}</tbody>
        </table>
      </div>
    );
  }

  /** A statement-style "Starting balance" / "Ending balance" line — the true cumulative figure,
   *  not a row of data. Replaces both the old "N rows not shown" gap message (owner call: read
   *  the balance directly, don't make a coach do the arithmetic from a count and a net) and the
   *  Today divider (owner call: unnecessary now that overdue/scheduled rows already carry their
   *  own status tag — a coach doesn't need a second cue for what day it is).
   *
   *  ⚖ IT NAMES ITS FULL DATE (Ledger Parity D2, owner 2026-10-02): "Starting balance · Sep 1, 2026",
   *  "Ending balance · Oct 31, 2026" — the window the Date pill holds. The year lives here and nowhere
   *  else in the table (a row prints the day, D1). The club's book names its lines the same way. */
  function registerBalanceRow(
    key: string, label: string, balance: number,
    /**
     * The one balance line that has somewhere to go: the season's carried opening balance, whose
     * only correction path is Team settings → Money.
     *
     * ⚖ THE LINE IS THE DOOR, ENDING IN ONE CHEVRON (Ledger Parity D3 — a ledger cell holds no
     * control but Record; departure recorded at build, 2026-10-02). It carried a "Change →" button in
     * its last cell; now the whole line opens Team settings → Money, its words are the keyboard's door,
     * and the cell holds the chevron every other row ends in. The explanation stays in the label cell,
     * which spans six columns and has room for it.
     */
    door?: { href: string; note?: string },
  ) {
    return (
      // `.tr .registerRowCompact` too — the same compound selector every data row uses for its
      // font-size/line-height/padding, so this line sits at the identical row height rather than
      // reverting to the shared (taller) `.td` default. `deskRow`: a phone draws it as a plain line.
      <tr key={key}
        className={`${styles.tr} ${styles.registerRowCompact} ${styles.registerBalanceRow} ${ledgerKit.deskRow}${door ? ` ${styles.rowTappable}` : ''}`}
        onClick={door ? () => { if (window.getSelection()?.toString()) return; router.push(door.href); } : undefined}
      >
        <td colSpan={6} className={styles.registerBalanceLabel}>{registerBalanceLabel(label, door)}</td>
        <td className={`${styles.td} ${styles.tdNum} ${styles.registerAmt}`}>{fmt(balance)}</td>
        <td className={`${styles.td} ${ledgerKit.goCell}`}>
          {door && <span className={ledgerKit.goMark} aria-hidden><ChevronRight size={16} /></span>}
        </td>
      </tr>
    );
  }

  /** The same line on a phone: plain, between the cards — never a card (K-25, D4). */
  function registerBalancePhoneLine(label: string, balance: number, end: boolean, door?: { href: string; note?: string }) {
    return (
      <div className={`${ledgerKit.phoneBal}${end ? ` ${ledgerKit.phoneBalEnd}` : ''}`}>
        <span>{registerBalanceLabel(label, door)}</span>
        <span>{fmt(balance)}</span>
      </div>
    );
  }

  /** A balance line's words — the Opening line's are its door (Team settings → Money), desk and phone alike. */
  function registerBalanceLabel(label: string, door?: { href: string; note?: string }) {
    if (!door) return label;
    return (
      <Link href={door.href} className={styles.registerBalanceDoor} onClick={e => e.stopPropagation()}>
        {label}{door.note ? ` · ${door.note}` : ''}
      </Link>
    );
  }

  /* The season's carried opening balance opens the one place it is corrected (Team settings → Money). */
  const openingDoor = bookOpensSeason
    ? {
      href: `${base}/settings#money`,
      note: book?.openingFrom ? `carried from ${book.openingFrom}` : 'money the team was already holding',
    }
    : null;

  const summaryHasOrgRows = (schedule ?? []).some(r => r.source === 'org');

  // Page-level action ruling 2026-08-13. The creates and the tag library act on THIS LIST, and
  // the nearest chrome that names the list is the list's own toolbar — not the Money hub header
  // above the tabs, which names the container. So they all come down here.
  //
  // Rule 5, one name one weight: both creates were made the FILLED LIME button (they were
  // outlined while New Fundraiser one tab away was filled), and "Import payables" is just
  // "Import" — one idea, one name. ⚖ Add a bill has since gone back to outlined — see its note.
  //
  // ⚠ Every affordance here stays write-gated (Chunk A probe): a read-only money assistant could
  // otherwise open a sheet only the server would refuse.
  const expenseToolbarActions = canWriteMoney ? (
    <>
      {/* ⚖⚖ "Add a bill" RENDERS IN ALL THREE VIEWS (fold decision 2, owner 2026-08-28) — it is
          the ONLY door to a payment schedule in the product, and a door that appears only in some
          arrangements is a door a coach can't find.

          It is NOT a duplicate of Record, and the asymmetry is a ruling rather than an oversight
          (B2, 2026-08-23): Record is for money that MOVED; a bill is a PLAN — nothing moves when
          one is saved. This button's standing is New Fundraiser's and Set dues for all players': a
          setup form for an expectation, on the screen that expectation lives on. ⚠ Do not "finish
          the job" by retiring it; there would then be no door to a payment schedule anywhere.

          ⚠ DELIBERATE DEVIATION FROM THE FOLD MOCKUP, with the reason: the mockup drew this in
          the PAGE TITLE row beside Import/Record, but the 2026-08-13 page-actions ruling says a
          hub header carries only hub-wide doors and a tab-scoped action lives in its tab's own
          toolbar — and a header placement would also render it on Dues/Fundraising/BvA, which is
          wrong. A standing ruling outranks a mockup detail (the Insights precedent). One row
          lower than drawn, visible in every view, exactly as decision 2 asks.

          ⚠ Named "bill", not "commitment" (fold decision 6A): the object carries the future-ness
          the verb can't, and it heals the bill/commitment split the Record picker already
          straddled ("Bills you owe").
          ⚠ Empty states keep their own doors — standing rule, untouched.

          ⚖⚖ OUTLINED, NOT LIME (owner, 2026-10-16). The Ledger's one lime is RECORD: recording
          money that moved is what a coach comes to this book to do, and adding a bill is setup
          they do now and then. The club's Ledger already ends its toolbar on its record-the-money
          lime (Add entry). The same day, the header's Record started riding in this row once it
          pins (see `toolbarPinned`), which would otherwise have put two limes side by side.
          ⚠ This reverses Rule 5 above FOR THE LEDGER ONLY. New Fundraiser and Set dues stay lime,
          because each is its own tab's main act; here the main act is Record. */}
      <button className={styles.btnSecondary} onClick={() => openAdd({ kind: 'expense', timing: 'payable' })}>
        <Plus size={14} aria-hidden /> Add a bill
      </button>
    </>
  ) : null;

  // ⚠ IMPORT IS HEADER-LEVEL ONLY WHEN THIS PANEL IS ITS OWN PAGE. Inside the hub the constant
  // `Import ▾` menu above the tabs owns it and lists this dataset by name; a second Import here
  // would be the same door twice, one line apart. On the standalone route there is no such menu,
  // so the button stays (rule 8: single-dataset screens keep plain buttons).
  /**
   * ⚖⚖ ONE TAG PILL, DRAWN ONCE, USED ON BOTH FACES (money centralization P3, 2026-08-25). This
   * used to be two hand-written copies of a chip row — one in the Payables toolbar, one down in
   * the register's control row — and "seen twice" is the defect this screen keeps producing
   * (the Manage-tags button did the same thing). It is now the same `MultiSelectDropdown` as
   * Show / Status / Item, built here and rendered in each face's own filter row.
   *
   * ⚠ MONEY TAGS NARROW THE PAYABLES LIST TOO. They were once hidden on the by-due-date view,
   * because it mixed two sources and a tag could only ever describe one. The one list still mixes
   * them — but narrowing it to the team's own tagged bills is a real answer, and a club allocation
   * simply carries no tag, which is a match of zero rather than a match of all (the same rule the
   * register applies to its own derived rows).
   *
   * ⚠ BLUE STILL MEANS ORG-SHARED. The chips carried that in their border and needed a colour
   * legend underneath to say so — a legend that only ever rendered on Payables, so half the
   * product explained itself and half didn't. The swatch in each option says it in place, on both
   * faces, and the legend is gone. ⚠ It is the SAME swatch the tag picker draws
   * (`.tagComboDot*`), reached through a named role rather than a colour — the first build passed
   * fresh `rgba()` literals in and gave the org/team distinction a second, drifting encoding
   * (`/simplify`, reuse + altitude lenses, 2026-08-25).
   *
   * ⚠ The options themselves are built in `tagFacts` — they walk every expense to count tags, and
   * this panel re-renders on every keystroke in the money form it also hosts.
   */
  const showTagFilter = tagFacts.used.length > 0;
  const tagFilterPill = showTagFilter ? (
    <MultiSelectDropdown
      restQuiet
      label="Tags"
      options={tagFacts.options}
      selected={filterTagIds}
      onChange={setFilterTagIds}
      allLabel="Every tag"
    />
  ) : null;

  /* ⚖⚖ THE VIEW PILL — the fold's one new control (owner-approved mockups, 2026-08-28). It is
     Payables' old `Group by` widened by one option and promoted to the page: Timeline (the dated
     register), By bill (grouped), By due date (the payment schedule). FIRST in the strip on every
     view, labelled as an arrangement — the same slot and reasoning `Group by` held (plan §7: an
     arrangement is not a filter, and it never reads as one). The other controls SWAP with the
     view rather than stacking, so the phone toolbar's row count never grows. */
  const viewPill = (
    <SingleSelectDropdown
      label="View"
      lead
      value={view}
      options={(['timeline', 'bills', 'due', 'bank'] as const).map(id => ({ id, label: LEDGER_VIEW_LABEL[id] }))}
      onChange={next => {
        setView(next as LedgerView);
        /* ⚖ THE CHOSEN VIEW RIDES THE ADDRESS (bank check S2, ask A16): reload it or share the link and you land on it.
           Written from the PRESS only, and only while the Ledger is the tab on screen — this panel stays mounted when
           hidden, and the effects above set the view themselves (the filter / scheduled links force the timeline), so a
           write from a state change would loop. `view` is already read above; this is its one writer. */
        if (tabActive && isLedgerView(next)) setViewInAddress(next);
      }}
    />
  );

  return (
    <div className={`${styles.page} ${styles.pageWide}`}>
      {/* ⚰ The "Back to Money" row that stood here is GONE (back-in-header ruling, 2026-08-26).
          It rendered only on the legacy standalone route, and every legacy money route is a
          permanent redirect into the hub — so no coach has seen it since that sweep. Deleted as
          dead code rather than migrated to the header arrow, which is for live drill-ins. */}
      {/* ⚰ This panel's own CoachPageHeader is GONE (cleanup tranche 6, 2026-09-01), and the
          comment that stood here had already worked out why: inside the hub the prop was INERT.
          The header's `embedded` shape renders actions and nothing else — no title, no icon, no
          "?" — and its one action was an Import button that duplicated the hub's `Import ▾` menu
          one line apart, so it was gated `!embedded` and never drew. With no actions left the
          whole header rendered null. The live "?" for this tab is the HUB page's, which is
          tab-aware (`HELP_SUBTOPIC_BY_SECTION` in accounting/page.tsx); the importer's live doors
          are that menu and this list's empty state. Reasoning at the hub's mount. */}
      {importMessage && (
        <p className={styles.moneyTagSummary} role="status" style={{ marginBottom: '1rem' }}>{importMessage}</p>
      )}

      {/* Saved, but the re-read that follows it didn't land. The figures below are the ones from
          BEFORE the save — say so, and offer the way out. */}
      {staleAfterWrite && (
        <CoachLoadError
          message="Your change was saved, but these figures could not be refreshed — what you see below may be out of date."
          onRetry={() => { void load(); }}
          label="Refresh"
        />
      )}

      {/* ⚰⚰ THE `{!focusBillId && …}` GATE STOOD HERE AND IS DELETED (List · Room · Question
          Phase C). It said: *the list and its chrome do not exist on a commitment's own page*
          (owner, 2026-08-26) — true of a PAGE, and the whole thing Phase C reverses. **The Ledger
          stays mounted behind the room**, so a coach who filtered to Overdue, scrolled to the
          bottom and opened a bill finds that exact screen again when the room closes. Rebuilding
          the list on close was the cost the page shape charged, and nothing now pays it.
          ⚠ Do not re-add a gate here to "hide the list behind the overlay" — the overlay is what
          hides it, and unmounting the list is what loses the coach's place. */}
      {/* ⚠ SUB-TABS AND ACTIONS SHARE ONE ROW (owner review 2026-08-15, Q2). They used to be two
          stacked bands, so a coach crossed THREE strips of chrome — hub tabs, sub-tabs, then a
          full-width toolbar — before the first row of money. That third strip carried nothing on
          its left whenever the team had no money tags, spending a whole band on three right-aligned
          buttons. Merging them is the whole fix: `.panelToolbarActions` already pins itself right
          with `margin-left: auto`, so the sub-tabs simply become the row's left-hand content.

          The tag filter joins the SAME row rather than reclaiming its own — `.panelToolbar` wraps,
          so it shares the line when it fits and drops below when it doesn't. It self-hides when the
          current tab has no tagged rows; the row itself always renders, because the ACTIONS are
          what must survive every empty state (rule 7), not the filter.
          ⚠ IT NO LONGER RECLAIMS A BAND EVEN WHEN IT IS SHOWN (money centralization P3): it is a
          pill in each face's own filter row now, not a chip row that needed one. */}
      {/* Export lives here on every sub-tab, so the row can no longer disappear with the filter
          or the write gate. */}
      {/* ⚠ STICKY ON THE REGISTER ONLY (reading-order ruling, follow-up to P3) — the one tab whose
          list can run to a season's worth of rows. Docks directly under the top strip + team
          masthead (`registerStickyBase`) — nothing else pins above it any more. */}
      <CoachListToolbar ref={toolbarRef} sticky={!onPayables} stickyTop={registerStickyBase}>
        {/* `.panelToolbarTabs` lets the sub-tab group shrink and wrap instead of sizing to its
            content — see the note on that class. */}
        {/* ⚠ FOUR SUB-TABS BECAME TWO AND ONE (Money split P1 then P3). P1 divided the old strip's
            happened-lists from its owed-lists along the tab boundary; P3 collapsed the happened side
            into a single book, so Payables keeps a pair and Transactions has none.

            ⚖ AND THE NAME "MONEY IN" IS RETIRED HERE, which is the rename P1 deliberately deferred
            (owner call, 2026-08-16, against the plan's own §6). That list held income AND money
            back, and this screen's own empty state teaches in bold that a refund is not income — so
            calling it "Income" one phase early would have put two of every four rows under a heading
            the product contradicts. The register's separate **Income** and **Refunds** filters make
            the word true of the rows beneath it, so the compromise has nothing left to protect. */}
        {/* ⚖ OPTION B — TWO DECKS, ON PURPOSE (owner-ruled 2026-09-02, "Ledger Toolbar
            Rows" mockup): the TOP deck is what stays put whichever face you are on — the View
            arrangement, the figure, Export, the create; the STRIP below is the narrowing, which
            CHANGES with the view. The owner's own reasoning, recorded: the first row's items are
            static while the filters differ per view, so the split is by volatility, not by
            control type. Nothing here may wrap between decks — each row has a fixed cast. */}
        <div className={styles.panelDeck}>
          {viewPill}
        {/* ⚖ ON THE BANK VIEW THE TOOLBAR IS THE VIEW PILL ALONE (drawing tab 2, coach phone frame): Export, Tools and
            the create are the book's, and the bank view writes nothing to it (ask 1). */}
        {!onBank && (<div className={kit.toolbarActions}>
          {/* ⚠ EXPORTS THE SUB-TAB YOU ARE ON, honouring the tag filter beside it — which is
              the whole argument for Export living down here. A hub-wide menu could only ever
              have offered "expenses and payables" as one undifferentiated lump. */}
          <MoneyExportButton
            label={onPayables
              ? (groupBy === 'due' ? 'Payment schedule' : 'Bills')
              : registerExportLabel}
            formats={['xlsx', 'csv']}
            build={() => (!onPayables
              ? {
                  /* ⚠ THE FILE IS WHATEVER THE STRIP IS SHOWING, and that is how the two retired
                     datasets survive: `Expenses` is the register on its Expenses filter, and the old
                     `Money in` file becomes Income and Refunds separately — two files that finally
                     mean what their headings say. The filename segment follows the filter, so a
                     coach's downloads folder keeps `…-expenses-…` where it always had one. */
                  dataset: registerExportDataset,
                  title: registerExportLabel,
                  columns: REGISTER_COLUMNS,
                  /* Oldest to newest, exactly the order on screen — a file that re-sorted the rows
                     would put a projection in the middle of the settled book with a balance that
                     belongs to neither. */
                  rows: registerExportRows(bookRows, showBalance),
                  scopeLabel: assignment?.programYearName ?? '',
                  teamName: assignment?.teamName ?? '',
                  emptyMessage: 'Nothing has been recorded on this book yet.',
                }
              : groupBy === 'due'
              ? {
                  dataset: 'payment-schedule',
                  title: 'Payment Schedule',
                  columns: SCHEDULE_COLUMNS,
                  rows: scheduleExportRows(payScheduleExport),
                  scopeLabel: assignment?.programYearName ?? '',
                  teamName: assignment?.teamName ?? '',
                  emptyMessage: 'There is nothing on the payment schedule yet.',
                }
              : {
                  /* ⚠ THE DATASET NAME STAYS `payables` even though nothing on screen says the
                     word any more (fold, 2026-08-28 — the tab retired and the export TITLE became
                     "Bills" with it). The dataset is the filename segment a coach's downloads
                     folder already holds a season of, and the export catalog lists it under that
                     word — a renamed file segment breaks a folder's continuity for the sake of a
                     label, the trade this comment has refused once already. One deliberate break
                     per surface: the title moved with the word sweep, the filename did not. */
                  dataset: 'payables',
                  title: 'Bills',
                  columns: EXPENSE_COLUMNS,
                  rows: expenseRows(filteredActive, tagsByExpenseId, tagById, standings),
                  scopeLabel: assignment?.programYearName ?? '',
                  teamName: assignment?.teamName ?? '',
                  emptyMessage: 'No bills have been recorded yet.',
                })}
            // Matches every sibling tab. Without it, an Export with nothing behind it reads as
            // available right up until you press it — the dialog would still explain itself,
            // but the button should not have invited the click.
            disabled={onPayables
              ? (groupBy === 'due' ? payScheduleExport.length === 0 : filteredActive.length === 0)
              : bookEmpty}
          />
          {/* ⚖ TOOLS (Ledger Parity D6, owner 2026-10-02): a rare tool goes behind one menu, never a
              toolbar button and never a tab — a tab is a view of the book you work in; Payees is a list
              you tidy. The club's Ledger ends the same way. A sheet on a phone, its trigger the bare ⋯.
              ⚖ AND IT HOLDS THE THREE LISTS A LEDGER ENTRY IS FILED BY (round 3, D10, owner 2026-10-02 —
              "if the payees is the only thing in the tools dropdown then do we need a tools dropdown?"):
              each opens its own window OVER the Ledger. Categories & items and Money tags are editors, so
              they are the money-writer's; Payees reads for everyone. ⚖ NO HEADING (owner 2026-10-09): a
              group heading earns its place only when there are two or more groups to tell apart — one group
              under one heading only repeats what the Tools button says. */}
          <CoachToolbarMenu label="Tools" icon={<MoreHorizontal size={15} aria-hidden />} collapseOnPhone bareOnPhone drawerOnPhone drawerTitle="Tools">
            <CoachToolbarMenuItem label="Payees"
              hint="Who the team pays, and what each has been paid" onSelect={() => { setListOpen(null); setPayeesFrom('tools'); }} />
            {canWriteMoney && (
              <>
                {/* One of the team's lists at a time — opening one closes another (/review 2026-10-02). */}
                <CoachToolbarMenuItem label="Categories & items"
                  hint="What the team’s money is filed under" onSelect={() => { setPayeesFrom(null); setListOpen('categories'); }} />
                <CoachToolbarMenuItem label="Money tags"
                  hint="Rename, merge or remove the team’s tags" onSelect={() => { setPayeesFrom(null); setListOpen('tags'); }} />
              </>
            )}
          </CoachToolbarMenu>
          {expenseToolbarActions}
          {/* The header's Record, come down with the coach (see `toolbarPinned`). LAST, because both
              Ledgers end their toolbar on the one lime (D6) and Record is this one's (owner,
              2026-10-16 — Add a bill went outlined to make it so). The cost is accepted: Export,
              Tools and Add a bill step left one button-width as it arrives, which happens while
              the coach is scrolling rather than aiming. The header's own face: lime, and the bare
              "+" on a phone (Export leaves a phone's row, so it fits there). It presses the
              header's door itself, so the tab guess and the bill on screen come along. */}
          {recordSignal && canWriteMoney && toolbarPinned && tabActive && !onPayables && (
            <button
              type="button"
              className={`${styles.btnPrimary} ${styles.headerPrimaryBtn}`}
              aria-label="Record money"
              onClick={recordSignal.pressHeaderRecord}
            >
              <Plus size={14} aria-hidden />
              <span className={styles.headerBtnLabel}>Record</span>
            </button>
          )}
        </div>)}
        </div>
        {!onBank && (<div className={styles.panelFilterStrip}>
        {onPayables ? (
          /* ⚠⚠ THE `Schedule | Commitments` TOGGLE IS GONE (Payables Rebuild P3, plan §3.1). It
             presented a parent and its children as two reports — the framing defect underneath all
             four of the rebuild's findings — and what replaces it is not a third tab but an
             ARRANGEMENT of one list.

             ⚠ `Group by` SITS FIRST AND IS LABELLED AS AN ARRANGEMENT (plan §7), so it can never
             read as another narrowing. Status and Item are the narrowings, and they wear the same
             pill as their Transactions siblings — one control shape across the reports.

             ⚖ ON A PHONE THE NARROWINGS GO BEHIND ONE FILTER BUTTON (Ledger Phone Filter D1, owner
             2026-10-02) — the same button on every view, so switching views never moves it. Open all /
             Fold all is a verb, not a filter, so it stays beside the button. */
          <>
            {/* ⚠ `Group by` became two of the View pill's three options (fold, 2026-08-28) — same
                first slot, same arrangement framing, one option wider. */}
            <FilterGroup key="bills">
              {/* ⚠⚠ COUNTS ARE OF WHAT IS THERE, taken BEFORE this selection narrows further — the
                  rule the old Overdue chip followed. Otherwise the numbers report themselves back
                  once picked and every unticked option reads zero.
                  ⚠ THEY OVERLAP, and that is correct: a late part-paid piece is counted under both
                  Overdue and Partly paid (`installmentStatuses`, owner ruling 2026-08-20), so the
                  four numbers sum to more than the rows on screen. */}
              <MultiSelectDropdown
                restQuiet restSelection={PAY_STATUS_REST}
                label="Status"
                options={PAYABLE_STATUS_ORDER.map(id => ({
                  id, label: PAYABLE_STATUS_LABEL[id], count: payStatusCounts[id],
                }))}
                selected={payStatus}
                onChange={next => setPayStatus(next as Set<PayableRowStatus>)}
              />
              {payItemNames.length > 0 && (
                <MultiSelectDropdown
                  restQuiet
                  label="Item"
                  options={payItemNames.map(n => ({ id: n, label: n }))}
                  selected={payItems}
                  onChange={setPayItems}
                  allLabel="Every budget item"
                />
              )}
              {/* ⚠ A NARROWING, so it sits with Status and Item — never before `Group by`, which is
                  the arrangement (plan §7) and keeps the first slot on both faces. */}
              {tagFilterPill}
            </FilterGroup>
            {/* ⚠ ONE TOGGLE, TWO LABELS — it reads "Open all" only because bills arrive folded, and
                the identical button reads "Fold all" the moment anything is open (and always, on
                the due-date arrangement, whose periods arrive open). Removing the one you happen to
                be looking at removes the other.
                ⚠⚠ IT MAY NOT HIDE ITSELF ON THE *FILTERED* GROUP COUNT (owner ruling 2026-08-26).
                A `foldKeys.length > 1` gate was built here and taken back out: a control that
                vanishes because a coach ticked a tag is the screen changing shape in response to a
                filter, which is the same objection that settled the fold default above. If this
                button is ever to hide on a one-bill team, the test has to be the TEAM's list, not
                the narrowed view — an open question, not a thing to re-derive here. */}
            {payBills.length > 0 && (
              <button
                type="button"
                className={styles.moneyFilterChip}
                /* Wants-shut is the opposite of what we have; flip exactly the keys that need it,
                   which is "none" or "all" depending on the arrangement's own default. */
                onClick={() => setFlippedFolds(
                  (allFolded ? !foldDefaultShut : foldDefaultShut)
                    ? new Set()
                    : new Set(foldKeys))}
              >
                {allFolded ? 'Open all' : 'Fold all'}
              </button>
            )}
          </>
        ) : (
          /* ⚠⚠ FILTERS, NOT SUB-TABS (plan §4.3, ruled 2026-08-16). Transactions carried Expenses
             and Money in as a second tab row; the register is ONE book, so the strip narrows what
             is on it instead of choosing between two lists. That is what lets a running balance
             exist at all — neither of the old lists could carry one, because half the money was
             always on the other.

             ⚖ ON A PHONE ALL SIX GO BEHIND ONE FILTER BUTTON (Ledger Phone Filter D1–D7, owner
             2026-10-02): this toolbar is sticky, and at 390px two lines of pills plus Cash on hand pinned
             207px of every screen. A desk keeps the pills — they fit one line there. */
          <FilterGroup key="timeline">
            {/* ⚠ A DROPDOWN, NOT SEVEN PILLS (owner call — "fit like QuickBooks/Excel"; seven type
                chips plus Overdue plus the item picker plus a date range no longer fit one line as
                pills). Multi-select: pick more than one kind at once (Expenses + Refunds, say). */}
            <MultiSelectDropdown
              restQuiet
              label="Type"
              options={registerFilters.filter(f => f.id !== 'all').map(f => ({ id: f.id, label: f.label }))}
              selected={selectedKinds}
              onChange={next => setSelectedKinds(next as Set<RegisterKind>)}
              /* The word every other filter on both Ledgers uses at rest (Filter Counts D6, 2026-10-05). */
              allLabel="Every type"
            />
            {/* ⚠⚠ A STATUS DROPDOWN, NOT TWO SEPARATE PILLS (owner call, 2026-08-19 — folds the old
                "Overdue" chip and "Include scheduled" toggle into one control, matching the same
                multi-select shape as Show and Item: three dropdowns, one date range). Counts are
                of what's THERE, computed before this selection narrows further — same rule the
                old Overdue chip's count followed, so the numbers never chase their own tail.
                ⚠⚠ DEFAULTS TO Actual + Overdue, NOT EMPTY (owner call, reversing plan §4.4's
                "on by default" for Scheduled a second time). `MultiSelectDropdown`'s own rule is
                "empty means all," but that would flip Scheduled back on by default — a call this
                project already made deliberately once. Seeding two of three keeps that default
                intact; the dropdown names "Actual, Overdue" rather than "All" until a coach changes it,
                which is an honest description of a real, considered starting narrowing. */}
            <MultiSelectDropdown
              restQuiet restSelection={REGISTER_STATUS_REST}
              label="Status"
              options={REGISTER_STATUS_ORDER.map(id => ({
                id, label: REGISTER_STATUS_LABEL[id], count: statusCounts[id],
              }))}
              selected={selectedStatus}
              onChange={next => setSelectedStatus(next as Set<RegisterStatus>)}
            />
            {/* ⚠ MERGED IN (reversed 2026-08-19, reading-order ruling follow-up) — Item, Date and Tags were
                a second sticky row of their own. Two rows of filters never needed to be two ROWS OF STICKY
                CHROME; they share this one, wrapping onto a second line on a narrow desk. */}
            {/* ⚖ CATEGORY, LEFT OF ITEM (owner 2026-10-07) — both Ledgers now read Type · Status · Category ·
                Item · Date. The categories on the book; a row with none is in no category. */}
            {registerCategoryNames.length > 0 && (
              <MultiSelectDropdown
                restQuiet
                label="Category"
                options={registerCategoryNames.map(n => ({ id: n, label: n }))}
                selected={selectedCategories}
                onChange={setSelectedCategories}
                allLabel="Every category"
              />
            )}
            {/* ⚠ MULTI-SELECT, DEFAULT "ALL" (owner call, matching the type filter). Narrow to
                one or several budget words at once rather than one at a time. */}
            {registerItemNames.length > 0 && (
              <MultiSelectDropdown
                restQuiet
                label="Item"
                options={registerItemNames.map(n => ({ id: n, label: n }))}
                selected={selectedItems}
                onChange={setSelectedItems}
                allLabel="Every budget item"
              />
            )}
            {/* ⚠⚠ THE FOURTH PILL (owner-approved mockup, 2026-08-19) — the date range wearing the
                same pill shape as Show/Status/Item, replacing the two bare date pickers that sat
                here. Presets and the custom from/to fields share ONE panel; the pill names the
                window in words. An OVERDUE row ignores the window whatever it is (the memo's own
                rule — the window trims routine history, never an open obligation); Actual and
                Scheduled rows are windowed normally. Preset choice is remembered per team, custom
                dates never are — the state block's comment carries the full argument. */}
            <DateRangeDropdown
              restQuiet restSelectionId="around"
              selection={datePreset}
              from={dateRange.from}
              to={dateRange.to}
              todayKey={dateRange.today}
              seasonBounds={dateRange.seasonBounds}
              onChange={onDateRangeChange}
            />
            {/* ⚠ THE LAST PILL, and the last of the chip rows this strip used to carry. Show,
                Status, Category, Item, Date and Tags: six controls of one shape, which is the whole
                reason the chips went — a tag row beside four dropdowns read as a different KIND
                of control for what is the same act of narrowing. */}
            {tagFilterPill}
          </FilterGroup>
        )}
        {/* ⚖ THE KEYWORD SEARCH (owner 2026-11-24, both Ledgers): on the Ledger face only. At a desk it sits after the
            pills; on a phone it is NOT in this strip (its own full-width row would push Cash on hand to a third line of
            a sticky toolbar) — it has its own row under the strip, below. */}
        <div className={tb.stripEnd}>
          {/* ⚖ CASH ON HAND rides the FILTER STRIP's right edge (owner amendment 2026-09-02,
              second look on the 08-19 "next to Add" call now taken): the figure answers the same
              question the filters shape — what am I looking at — so it sits with them, right-
              aligned by its own auto-margin, and the top deck stays pure verbs. Same
              disappearing rule as the Balance column — a narrowed TYPE filter takes it away; the
              date range never does. ⚠ THE PROJECTED-BALANCE SENTENCE remains GONE (owner,
              2026-08-19); `book.projectedBalance` stays computed and used elsewhere. */}
          {!onPayables && showBalance && book && (
            <span className={styles.registerInlineCash}>
              Cash on hand <b>{fmt(book.cashOnHand)}</b>
            </span>
          )}
          {/* The search closes the strip at its right end, under the Add button (owner 2026-12-15, both Ledgers). */}
          {!onPayables && <div className={tb.deskFilters}><SearchField room="coach" value={ledgerQuery} onChange={setLedgerQuery} label="Search entries" /></div>}
        </div>
        </div>)}
        {!onBank && !onPayables && (
          <div className={tb.phoneSearchRow}><SearchField room="coach" layout="fill" value={ledgerQuery} onChange={setLedgerQuery} label="Search entries" /></div>
        )}
      </CoachListToolbar>
      {/* ⚠ THE ORG/TEAM COLOUR LEGEND IS GONE, and nothing was lost with it: the swatch now sits in
          each option of the tag pill, where the distinction is actually being used. The legend
          rendered on Payables only, so the register showed blue-bordered chips and never said
          why. */}
      {/* ⚖⚖ THE ANSWER, ON BOTH FACES (owner ruling, plan §5.3 — "a filtered view must always show
          its TOTAL"). Transactions had NO total at all until now; a coach could narrow the book to
          one occasion and still had to add the column up by hand, which is the exact complaint
          tags were kept to answer.

          ⚠ GATED ON THE FILTER, NOT ON THE FACE. The old caption was gated on a tag merely being
          CHOSEN, and nothing clears that choice on a tab change — so filtering Payables and
          switching to Transactions left a payables count captioning a list it had nothing to do
          with (/review, regression lens). It cannot happen now: `tagFilterSummary` is derived from
          whichever face is rendering, so switching tabs restates the figure rather than stranding
          it. `showTagFilter` still hides the whole thing where no tag is in use.

          ⚠ THE MONEY LEADS. This read "vs {tag}: 3 commitments, $900.00 total" — figure last,
          and "vs" was left over from the game-tag report it was copied from. The dollars are the
          answer to the question a coach came here with. */}
      {!onBank && tagFilterSummary && showTagFilter && (
        <div className={styles.moneyTagSummary}>
          <span className={styles.moneyTagSummaryFigure}>{fmt(tagFilterSummary.total)}</span>
          {' '}across {tagFilterSummary.count}{' '}
          {tagFilterSummary.noun}{tagFilterSummary.count !== 1 ? 's' : ''} tagged{' '}
          <strong>{tagFacts.phrase}</strong>
        </div>
      )}

      {/* ⚖ THE TEAM'S LISTS, OVER THE LEDGER (round 3, D8 + D10). ⚠ DRAWN BEFORE EVERY OTHER WINDOW ON
          PURPOSE: a bill opened from a payee's entries must open OVER the Payees window, so closing it
          returns to the payee. Opened from a picker INSIDE an open form, it is `raised` above that form.
          ⚠ FROM RECORD MONEY IT FOLLOWS THAT FORM'S PORTAL (/review, One Window 2d): the hub's Record button opens the
          form over ANY tab, and "Manage payees…" did nothing there — this window lived in the hidden panel and was gated
          on the Ledger being on screen. Its rows are not doors in picker mode, so no bill has to open over it. */}
      {(() => {
        const overForm = payeesFrom === 'picker' && formOpen;
        const payees = (
          <PayeesWindow
            orgSlug={orgSlug}
            teamId={teamId}
            open={!!payeesFrom && (!!tabActive || overForm)}
            raised={payeesFrom === 'picker'}
            canWrite={canWriteMoney}
            money={payeeMoney}
            renderRows={renderPayeeRows}
            onClose={() => setPayeesFrom(null)}
            onChanged={onPayeeChange}
          />
        );
        return overForm ? createPortal(payees, document.querySelector('[data-coach-warm-enabled]') ?? document.body) : payees;
      })()}
      {listOpen === 'categories' && tabActive && (
        <BudgetItemManagerModal orgSlug={orgSlug} teamId={teamId} categories={categories}
          onClose={() => setListOpen(null)} onChanged={bumpMoneyRevision} />
      )}
      {listOpen === 'tags' && tabActive && (
        <TagManagerDrawer
          teamId={teamId}
          tags={expenseTags}
          basePath={`/api/coaches/${orgSlug}/teams/${teamId}/expense-tags`}
          title={MONEY_TAG_MANAGE.title}
          itemNoun={MONEY_TAG_MANAGE.itemNoun}
          onClose={() => setListOpen(null)}
          onChanged={refreshTagLibrary}
        />
      )}
      {readRow && (
        <LedgerLineWindow row={readRow} base={base} open={readVisible} onClose={() => setReadRow(null)} />
      )}
      {onBank ? (
        /* ── THE BANK VIEW (Bank balance check BC7a, plan §6 tab 2) ── the team's one bank account checked against this
           book. Its own reads and writes (the coach bank routes); "Record the missing amount" opens THIS Ledger's own
           Record money window, filled with the gap (§6 tab 3: the ordinary coach add), and "+ Record" (WD2) opens it
           blank but for the check's date (both date fields: the coach picks the way it went), so the line is written by
           the Ledger's routes, never by bank code; its save bumps the money revision, which the view reads again on. */
        <CoachBankView orgSlug={orgSlug} teamId={teamId} active={tabActive}
          onAddLine={canWriteMoney ? line => {
            /* S3 (A5): "Record a bank fee" / "Record interest" add the description, the platform word and the door. */
            const fill = line.door ? { ...doorFill('coach', line.door), bankDoor: line.door } : {};
            openConversationFrom(line.direction === 'in'
              ? { branch: 'other-in', amount: line.amount, prefill: { receivedDate: line.date, ...fill } }
              : { branch: 'spend', amount: line.amount, prefill: { paidDate: line.date, ...fill } });
          } : undefined}
          onRecord={canWriteMoney ? date => openConversationFrom({ prefill: { receivedDate: date, paidDate: date } }) : undefined} />
      ) : loading ? (
        <LoadingState label={onPayables ? 'Loading the bills…' : 'Loading the register…'} />
      ) : error ? (
        <CoachLoadError message={error} onRetry={() => { void load(); }} />
      ) : !onPayables ? (
        /* ── THE REGISTER (money redesign P3, plan §4) ──────────────────────────────────────
           One dated book of every dollar the season moved, with the balance beside it. The two
           lists this replaces — Expenses and Money in — could never carry a running balance
           between them, because each held half the money.

           ⚠⚠ THE CLOSING BALANCE IS CASH ON HAND. Not "about the same as"; the same number, from
           the same records, and the reason this screen reaches past what the coach typed here into
           dues, fundraising and the club. If the two ever disagree, the register is wrong by
           construction — see the header on /api/coaches/.../register. */
        <>
          {bookEmpty ? (
            <>
              <CoachEmptyState
                icon={<Receipt size={22} aria-hidden />}
                headline={noNarrowing
                  ? 'Nothing on the books yet'
                  : 'Nothing matches that'}
                description={noNarrowing
                  ? 'Money shows up here two ways — as it moves, and as it comes due. Every dollar this season lands in date order: what you spend, what arrives, dues, fundraising and anything settled with the club.'
                  : 'Try a wider filter, or turn on what is scheduled.'}
                /* ⚖ THE TWO DOORS, WITH A SENTENCE EACH (fold mockup, 2026-08-28): the empty book
                   is the one moment both doors face a coach with room to explain themselves —
                   Record for money that moved (the conversation, opened cold), Add a bill for
                   money they'll owe. The old Add Expense / Add Income pair collapsed into Record
                   the day the conversation became the one recording door. */
                primaryAction={canWriteMoney && noNarrowing ? {
                  label: 'Record',
                  icon: <Plus size={15} aria-hidden />,
                  onClick: () => openConversationFrom(null),
                } : undefined}
                secondaryAction={canWriteMoney && noNarrowing ? {
                  label: 'Add a bill',
                  icon: <Plus size={15} aria-hidden />,
                  onClick: () => openAdd({ kind: 'expense', timing: 'payable' }),
                } : undefined}
              />
              {/* ⚠ THE TEACHING LIVES ON THE EMPTY STATE, NOT ON THE FORM (owner ruling 2026-08-16,
                  P2 §5). Both comparisons belong here now that one book holds both directions: which
                  tab a commitment goes on, and the three-way distinction a coach describes with one
                  sentence — income, money back, and a family paying the vendor direct. */}
              {noNarrowing && (
                <>
                  <KindCompare
                    otherHref={moneySectionHref(base, 'ledger', { view: 'bills' })}
                    onPayables={false}
                  />
                  <MoneyInCompare />
                </>
              )}
            </>
          ) : (
            <>
            {/* The phone's Starting / Opening line, plain above the cards (K-25, D4). */}
            {showBalance && bookStartingBalance !== null && registerBalancePhoneLine(
              ledgerBalanceLabel(bookOpensSeason ? 'Opening balance' : 'Starting balance', dateRange.from),
              bookStartingBalance, false, openingDoor ?? undefined,
            )}
            <div className={`${styles.tableWrap} ${ledgerKit.cardsFrame} ${styles.registerTableWrap}`}>
              <table className={`${styles.table} ${styles.registerTable}`}>
                {/* ⚠ STICKY, DESKTOP ONLY (see the CSS rule's own note on why phone is excluded) —
                    each `<th>` carries its own `position: sticky`, not the `<thead>`, since a
                    `<thead>`'s default `display: table-header-group` doesn't reliably honour
                    sticky in every engine (the standard workaround, not a first guess). Docks
                    directly under the one merged toolbar above (`registerStickyBase + toolbarH`)
                    — two sticky layers total now, not the four this stack once stood on. */}
                <thead
                  className={styles.registerTheadSticky}
                  style={{ ['--register-thead-top' as string]: `calc(${registerStickyBase} + ${toolbarH}px)` }}
                >
                  <tr>
                    <th className={styles.th}>Date</th>
                    <th className={styles.th}>What</th>
                    <th className={styles.th}>Category</th>
                    <th className={styles.th}>Item</th>
                    {/* ⚠ TWO COLUMNS, EACH POSITIVE — never one signed column (plan §2, superseded
                        draft 2). The column a figure sits in IS its direction, which is what lets
                        one book mix them without a minus sign or a per-row label. */}
                    <th className={`${styles.th} ${styles.thNum}`}>Money out</th>
                    <th className={`${styles.th} ${styles.thNum}`}>Money in</th>
                    {showBalance && <th className={`${styles.th} ${styles.thNum}`}>Balance</th>}
                    <th className={styles.th}></th>
                  </tr>
                </thead>
                <tbody>
                  {/* ⚠⚠ ONE CHRONOLOGICAL BOOK, OLDEST AT THE TOP (reading-order ruling, follow-up
                      to P3). `bookRows` is already in that order. A statement-style opening/closing
                      balance brackets it when a real date window is in effect (`bookStartingBalance`
                      is null during the Overdue audit view, which isn't a slice of the timeline).
                      No Today divider — a scheduled/overdue row already carries its own tag. */}
                  {/* ⚠ THE SEASON'S CARRY IS THE BOOK'S FIRST LINE, NOT A SECOND LINE ABOVE ONE
                      (mig 262). This row already meant "the real cash before the first row you can
                      see"; on a season that carried money forward that IS the opening balance, so
                      it takes those words and a link to where it is corrected rather than growing a
                      twin that says nearly the same thing one row higher. */}
                  {showBalance && bookStartingBalance !== null
                    && registerBalanceRow(
                      'starting',
                      ledgerBalanceLabel(bookOpensSeason ? 'Opening balance' : 'Starting balance', dateRange.from),
                      bookStartingBalance,
                      openingDoor ?? undefined,
                    )}
                  {bookRows.map(r => registerRow(r))}
                  {showBalance && bookStartingBalance !== null && bookRows.length > 0
                    && registerBalanceRow('ending', ledgerBalanceLabel('Ending balance', dateRange.to), bookRows[bookRows.length - 1].balance)}
                </tbody>
              </table>
            </div>
            {showBalance && bookStartingBalance !== null && bookRows.length > 0 && registerBalancePhoneLine(
              ledgerBalanceLabel('Ending balance', dateRange.to), bookRows[bookRows.length - 1].balance, true,
            )}
            </>
          )}
        </>
      ) : (
        /* ══ THE ONE PAYABLES LIST (Payables Rebuild P3, plan §3.1 — mockup Option B) ═══════════
           `Schedule | Commitments` is gone. One set of rows — every dated piece of everything the
           team owes — laid out either under the bill it belongs to or in one dated run. Same rows,
           same filters, both ways: that is the claim `Group by` makes out loud, and §64 Part C
           walks exactly it by counting rows across the switch.

           ⚠⚠ EVERY ROW OPENS THE DRAWER, SETTLED OR NOT. Defect 3 was that a paid row on the old
           Schedule did nothing at all while the very same record stayed fully editable one tab over
           — the screen communicating a lock the server does not enforce. There is no dead end here.

           ⚠ A BILL AND A CLUB ALLOCATION ARE BOTH BILLS, and only one of them is the team's record
           to edit. A club allocation is settled through Club, so its door is that tab rather than a
           drawer that could only show figures the coach cannot change. */
        payBillsEmpty ? (
          <>
            {scheduleError && <p className={styles.errorText}>{scheduleError}</p>}
            {/* ⚠ THE SECONDARY ACTION IS THE MANDATORY PHONE MITIGATION (ruling 2026-08-13,
                decision 4), carried across the rebuild unchanged. Import left the page header on
                phones, and the importer's paste-a-block mode exists precisely because phones have
                no file picker — so an empty state that can accept an import must keep offering one
                AT EVERY WIDTH. Do not remove it without reopening the rule. */}
            <CoachEmptyState
              icon={<Receipt size={22} aria-hidden />}
              headline={payNarrowed ? 'Nothing matches that' : 'Nothing owed yet'}
              description={payNarrowed
                ? 'Try a wider Status — the list opens on what is still owed, so anything already paid is hidden until you ask for it.'
                : "Add a bill for something you've agreed to pay — or bring a whole season's bills in from a schedule your club already keeps."}
              primaryAction={canWriteMoney && !payNarrowed ? {
                label: 'Add a bill',
                icon: <Plus size={15} aria-hidden />,
                onClick: () => openAdd({ kind: 'expense', timing: 'payable' }),
              } : undefined}
              secondaryAction={canWriteMoney && !payNarrowed ? {
                label: 'Import a schedule',
                icon: <Upload size={15} aria-hidden />,
                onClick: () => setImportOpen(true),
              } : undefined}
            />
            {!payNarrowed && (
              <KindCompare
                otherHref={moneySectionHref(base, 'ledger', { view: 'timeline' })}
                onPayables
              />
            )}
          </>
        ) : (
          <>
            {scheduleError && <p className={styles.errorText}>{scheduleError}</p>}
            <div className={`${styles.tableWrap} ${styles.tableAsCards} ${styles.payTableWrap}`}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>Due</th>
                    <th className={styles.th}>What</th>
                    {/* ⚠ "Owing", NOT "Amount" (owner ruling 2026-08-20). The column carries what is
                        STILL OWED on a piece, not its face value — a $450 installment with $250
                        against it reads $200 — so a heading saying "Amount" would be describing a
                        different number from the one underneath it. A SETTLED piece keeps its face
                        value, because nothing is owed and that is the only honest figure left. */}
                    <th className={`${styles.th} ${styles.thNum}`}>Owing</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.th}></th>
                  </tr>
                </thead>
                <tbody>
                  {groupBy === 'commitment'
                    ? payBills.map(bill => (
                        <Fragment key={bill.key}>
                          {payBillHeader(bill)}
                          {!isShut(bill.key) && bill.pieces.map(piece => payPieceRow(bill, piece, false))}
                        </Fragment>
                      ))
                    : payPeriods.map(band => (
                        <Fragment key={band.key}>
                          {/* A period band, not a bill — it carries what that period still owes and
                              nothing else, because a month is not a record you can open. */}
                          <tr className={`${styles.tr} ${styles.payBandRow}`}>
                            {/* ⚠ THE FLEX LIVES ON AN INNER DIV, NOT ON THE `<td>`. `display: flex`
                                on a table cell takes it out of the table box model, and this one
                                spans every column — the row would lose its cell and collapse. */}
                            <td className={styles.payBandCell} colSpan={5}>
                              <div className={styles.payBandInner}>
                                <button
                                  type="button"
                                  className={styles.payFoldBtn}
                                  aria-expanded={!isShut(band.key)}
                                  aria-label={`${isShut(band.key) ? 'Show' : 'Hide'} ${band.label}`}
                                  onClick={() => toggleFold(band.key)}
                                >
                                  {isShut(band.key) ? <ChevronRight size={13} aria-hidden /> : <ChevronDown size={13} aria-hidden />}
                                </button>
                                <span className={styles.payBandLabel}>{band.label}</span>
                                {band.owing > 0 && (
                                  <span className={`${styles.payBandOwing} ${band.key === '!overdue' ? styles.payOwingHot : ''}`}>
                                    {fmt(band.owing)}
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                          {!isShut(band.key) && band.rows.map(({ bill, piece }) =>
                            payPieceRow(bill, piece, true))}
                        </Fragment>
                      ))}
                </tbody>
              </table>
            </div>
            <p className={styles.mutedInline} style={{ fontSize: '0.78rem', marginTop: '0.75rem' }}>
              Money going out only — each bill’s installments{summaryHasOrgRows ? ', plus what your club has allocated to this team' : ''}.
              Player dues are money coming in and live on{' '}
              <Link href={moneySectionHref(base, 'dues', undefined)} className={styles.linkBtn}>Player dues</Link>.
            </p>
          </>
        )
      )}

      {/* ══ THE DRAWER — the whole commitment in one panel (Payables Rebuild P3, mockup Option C) ══
          ⚠⚠ EVERY ROW OPENS IT, SETTLED OR NOT. That is defect 3 closing: on the old Schedule a paid
          row had no pencil and did not open, so the screen communicated a lock the server does not
          enforce — the record was fully editable the whole time, just only from the other tab. Edit
          and Delete are live here on a fully-paid bill, which is the no-read-only ruling of
          2026-08-16 being honoured rather than quietly re-broken.

          ⚠ ITS CONTENTS ARE P2's, MOVED. The Scheduled pieces, the Payments recorded with their
          two-tap Undo, and the Still owing figure were built as the Commitments row's "Payment
          details" expansion; nothing about the money changed in this phase, only where a coach
          finds it. */}
      {/* ⚖⚖ ONE BILL, AS A ROOM OVER THE LEDGER (List · Room · Question Phase C, owner-ruled
          2026-09-02 D4 on the mockup at `claude.ai/code/artifact/11607f0a-e0c1-4bb4-bbd5-b6f81d834fbc`).

          ⚠ IT WAS A MODAL, THEN A PAGE, AND IS NOW A ROOM — and the history matters because the
          reason for each move is still true. The modal was wrong: a fixed ~90vh box pushed a long
          schedule's tail off the bottom, and §64 Part E found content past the fold that was not
          merely below the line but UNREACHABLE. The page fixed that by giving the schedule the
          page's own scroll — and paid for it by unmounting the Ledger. `RoomShell` fixes it
          structurally instead (guard rule G3: a room is full-height with its own scroll), so the
          overflow cannot come back and the list does not have to go away.

          ⚠⚠ AND THE ORDER FLIPS BACK WITH IT. On the page, the short fixed things sat ABOVE and the
          unbounded schedule took the scroll, under the rule that *the thing that can grow without
          limit never sits above the things that cannot*. In the room the four TILES answer "where
          does this stand?" before anything scrolls at all, so the schedule — what the room is FOR —
          leads the body and Details follows it. The rule is unbroken: what cannot grow is still
          above what can.

          ⚠ EVERY WRITE FLOW IS UNCHANGED. Add an installment, Record, the per-row Change / Remove /
          Record and the payment's own confirmation all still open the panel's own surfaces. The
          three-way scope sheet and the Record conversation now stack ONCE over the room, which is
          exactly what the grammar allows, and the floor's last-opened rule makes a bare Escape peel
          one layer at a time.

          ⚠ ORG ALLOCATIONS NEVER REACH HERE. A club bill is not the team's record to edit — its
          door is the Club tab (see `PayBill.kind`), and its key is not an expense id, so the
          address below cannot name one. */}
      {drawerExpense && billRoom && tabActive && (
        /* ⚖⚖ THE ROOM EDITS ITSELF (Part B, owner approval 2026-08-26, re-homed by Phase C).
           `CommitmentView` owns the room shell, its title — which IS the bill's name field — and
           the six live controls under Details. What stays HERE is everything that asks a question
           or moves money: the four figures, the schedule with its scoped Change/Remove, Record,
           Add an installment, and the recorded payments with their Remove. That split IS the
           phase's principle: **a modal is for a question, not for a field.**

           ⚠⚠ NO `key` — AND THAT IS DELIBERATE (Phase C, reversing Part B's call site). A key
           remounted the subtree per bill, which was free while this was a page and is not now that
           it is a room: it would tear down `RoomShell` on every step of Prev/Next and fire the
           accessibility floor's focus RESTORE, scrolling the Ledger behind the room to the row the
           coach opened. The draft follows the bill through the view's own change guard instead —
           read its docblock before adding a key back.

           ⚖ `Edit details` IS GONE, and with it every action in the old page header. It opened a
           window onto the fields the room renders in place. The other two moved in Part A rather
           than vanishing: Record to the rows that name a payment, `Add an installment` under the
           schedule it adds to. */
        <CommitmentView
          orgSlug={orgSlug}
          teamId={teamId}
          expense={drawerExpense}
          standing={drawerStanding}
          canWrite={canWriteMoney}
          categories={categories}
          tagLibrary={expenseTags}
          initialTagIds={tagsByExpenseId[drawerExpense.id] ?? []}
          onCreateTag={createMoneyTag}
          onManagePayees={() => setPayeesFrom('picker')}
          payeeChange={payeeChange}
          room={{
            onClose: () => setFocusBillId(null),
            status: billRoom.status,
            tiles: billRoom.tiles,
            /* ⚠ THE SWEEP WAITS ON THE STANDING, NOT ON THE FRAME — and this is the same signal
               `data-commitment="loaded"` used to carry, moved onto the shell's `data-room` pair so
               there is ONE sweep convention for every room. The header draws as soon as the bill's
               record is in hand; the schedule waits on a second read, so a sweep that unblocked on
               the frame would measure "Loading payment details…" and report the room green — the
               green-check-over-an-empty-state trap this repo has hit more than once. See
               `coach-commitment` in `scripts/layout-screens.mjs`. */
            loaded: !!drawerStanding,
            /* ⚠ BUSY BY VALUE, from every writer the room holds: adding a piece, removing a
               payment, deleting the bill. `CommitmentView` ORs its own autosave in. */
            busy: addRowBusy || undoBusy !== null,
            nav: { ...billRoom.walk, noun: 'bills', onSelect: openBillById },
            actions: canWriteMoney ? (
              /* ⚖ THE ONE RECORD DOOR, pre-answered to this bill (owner ruling A, 2026-08-23): a
                 door that names one RECORD locks, so "what happened?" is stated rather than
                 offered. What stays editable is WHICH INSTALLMENT the money lands on — allocation,
                 not identity. ⚠ Nothing else lives here: an Edit door would open a window onto the
                 fields three inches below it, which is the whole thing Part B removed. */
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={() => openRecordPayment(drawerExpense)}
              >
                Record
              </button>
            ) : undefined,
            history: drawerStanding && drawerStanding.payments.length > 0 ? {
              meta: `${fmt(drawerStanding.paid)} recorded · ${drawerStanding.payments.length} ${drawerStanding.payments.length === 1 ? 'payment' : 'payments'}`,
              /* ⚖ IT OPENS ITSELF WHEN A PAYMENT LANDS THIS SESSION (plan §4) and is closed
                 otherwise — the schedule is the room's one open view. Stamped with the bill, so
                 recording on one does not throw the next one's history open on the way past. */
              defaultOpen: paidThisSession === drawerExpense.id,
              children: billHistoryRows,
            } : undefined,
          }}
          /* ⚖⚖ THE PAYMENT'S QUESTION DOCKS IN THE FOOT, NEVER IN THE SCROLLING BODY (owner, §134
             walk 2026-09-03; plan §10). Rendered inline under its row, a confirmation on a bill
             with a dozen pieces lands below the fold — pressing Remove looks like it did nothing.
             The foot is the one band that is always visible, and the question REPLACES the doors it
             suspends rather than sitting under disabled ones. */
          footQuestion={billFootQuestion}
          /* ⚠ The room can be unmounted out from under an in-flight save (a Money tab switch), and
             a refusal must not die with it. `setImportMessage` is this panel's home for a write
             refusal that has to outlive its surface — the same channel `undoPayment` uses, and for
             the same reason: it says its piece above the book without taking the book down. */
          onRefusedAfterClose={setImportMessage}
          onSaved={refreshAfterWrite}
          onDeleted={leaveBillPage}
          tabActive={tabActive}
          playerNameById={playerNameById}
        >
          <>
          {drawerStanding ? (
            /* ⚰ `data-commitment="loaded"` STOOD ON THIS DIV AND IS RETIRED (Phase C). It was the
               layout sweep's ready signal, and its reasoning survives whole — it just moved onto
               the shell's `data-room` / `data-room-state` pair, so every room in the portal has ONE
               sweep convention instead of this screen having a second. The `loaded` prop at the
               mount above carries the same condition (`!!drawerStanding`) and its comment carries
               the same warning. */
            <div className={styles.payDrawer}>
              {/* ⚖⚖ THE STANDING FIGURE IS GONE FROM THE BODY (Phase C) — it is the room's TILES
                  now, four of them, above everything that scrolls. "The answer first, and it never
                  scrolls away" is not weakened by that; it is finally structural. */}

              {/* ⚖⚖ THE READ-ONLY FACTS BLOCK IS GONE, REPLACED BY LIVE FIELDS ABOVE (Part B).
                  It shipped one day earlier for a good reason that survives — before it, a bill's
                  payee and tags were readable only through Edit, the one door a read-only money
                  assistant is refused, so they could not see them anywhere in the product. That
                  reason is honoured, not dropped: `CommitmentView` renders VALUES for a read-only
                  coach and CONTROLS for a writing one, from the same rows.
                  ⚠ ITS ONE RULE IS DELIBERATELY REVERSED. This block omitted an unset row ("a stack
                  of — would be chrome"), which meant a coach could not tell a bill HAS no note from
                  the product not offering one. Every row is drawn now, and an empty one is an
                  invitation: "Add a note". */}

                {/* ── The plan, piece by piece ─────────────────────────────────────────────── */}
                <p className={styles.payDrawerLabel}>
                  Scheduled{drawerStanding.installments.length > 1 ? ` — ${drawerStanding.installments.length} installments` : ''}
                </p>
                {/* ⚠⚠ ONE GRID FOR THE WHOLE SCHEDULE, NOT ONE PER ROW (owner-approved mockup
                    2026-08-28, `claude.ai/code/artifact/ca583ce4-1dbc-47e1-b7c4-e2f8e1887a37`).
                    Each row used to be its own flex line with the trailing group packed right, so a
                    SETTLED piece — which carries no Record button — sized its own columns
                    differently and pushed its figure out of line with the rows above it. The one
                    row with nothing left to pay was the one row that did not line up, on a screen
                    whose figures already ask for tabular numerals.
                    ⚠ THE ROWS ARE `display:contents`, SO EVERY CELL MUST BE RENDERED. A row that
                    omits a cell shifts every later cell into the wrong column — which is why the
                    absent Record is an EMPTY SLOT rather than a missing element. That slot is doing
                    work: it reads as "nothing owed on this piece" and holds Change and Remove where
                    the eye already found them.
                    ⚠ The write cells are row-INVARIANT (`canWriteMoney`, `drawerExpense` and the
                    piece count are the same for every row of one bill), so the column count cannot
                    differ between rows; only the Record BUTTON varies, and it keeps its slot. */}
                <div className={`${styles.paySched} ${canWriteMoney && drawerExpense ? styles.paySchedWrite : ''}`}>
                {drawerStanding.installments.map(inst => {
                  const today = tournamentToday();
                  const st = installmentStatus(inst, today);
                  return (
                    <div key={inst.id} className={styles.paySchedRow}>
                      <span className={styles.payDrawerDate}>{fmtDate(inst.dueDate)}</span>
                      {/* ⚠ THE VARIABLE-LENGTH HALF, KEPT TOGETHER ON THE LEFT. A status phrase
                          wedged between the figure and the buttons pushed both around; beside the
                          piece it describes it pushes nothing, and the two dollar values on a
                          part-paid row (its face amount and what is left) end up at opposite ends
                          of the row instead of side by side with a dot between them. */}
                      <span className={styles.paySchedMain}>
                        <span className={styles.paySchedLabel}>
                          {drawerStanding.installments.length > 1
                            ? `Installment ${inst.installmentNumber}`
                            : 'One payment'}
                        </span>
                        {/* ⚠⚠ THE LIST'S OWN RENDERER, NOT A SECOND VOCABULARY. This row used to
                            hand-write "Settled" / "Scheduled" / "$X still owing" with its own icons,
                            while the bill list one click away said "Paid" / "In 5 days" and the
                            Status filter that found the bill said "Paid" / "Outstanding". A coach
                            filtered to Paid, opened a result, and read "Settled". Three vocabularies
                            for four states is now one. */}
                        {payStatusText(
                          st,
                          daysBetweenDateStrings(today, inst.dueDate),
                          inst.state === 'partly_paid',
                          inst.remaining,
                        )}
                      </span>
                      <span className={styles.payDrawerAmt}>{fmt(inst.amount)}</span>
                      {canWriteMoney && drawerExpense && (
                        <span className={styles.paySchedCell}>
                          {st !== 'paid' && (
                            <button
                              className={`${styles.btnSecondary} ${styles.compactAction}`}
                              onClick={() => openRecordPayment(drawerExpense, {
                                installmentId: inst.id, amount: inst.remaining,
                              })}
                            >
                              Record
                            </button>
                          )}
                        </span>
                      )}
                      {/* ⚠⚠ THE SCOPED DOOR (P4, S1–S7). Changing or removing ONE payment in a
                          series is where the three-way question belongs — the form states the whole
                          plan and has nothing to ask.

                          ⚠⚠ OFFERED ON A SETTLED PIECE TOO, and nothing here is greyed out. "This
                          payment only" still edits one and the books follow — the standing owner
                          ruling of 2026-08-16, tested by QA §27 Part C. A disabled control on a
                          paid row would reverse it silently. */}
                      {canWriteMoney && drawerExpense && (
                        <>
                          <span className={styles.paySchedCell}>
                            <button
                              className={`${styles.btnGhost} ${styles.compactAction}`}
                              aria-label={`Change installment ${inst.installmentNumber}`}
                              onClick={() => setScopeEdit({
                                expense: drawerExpense, installmentId: inst.id, mode: 'edit',
                              })}
                            >
                              Change
                            </button>
                          </span>
                          {/* R1 — a bill always has a schedule, so the last row cannot be removed.
                              Deleting the whole bill is the other action, and it gives money back.
                              ⚠ The CELL is always rendered so the grid keeps its column count; on a
                              one-piece bill the column collapses to nothing, and there is exactly
                              one row for it to collapse on. */}
                          <span className={styles.paySchedCell}>
                            {drawerStanding.installments.length > 1 && (
                              <button
                                className={`${styles.btnGhost} ${styles.compactAction}`}
                                aria-label={`Remove installment ${inst.installmentNumber}`}
                                onClick={() => setScopeEdit({
                                  expense: drawerExpense, installmentId: inst.id, mode: 'remove',
                                })}
                              >
                                Remove
                              </button>
                            )}
                          </span>
                        </>
                      )}
                    </div>
                  );
                })}
                </div>

                {/* ⚖ THE SCHEDULE'S OWN ACTION, under the schedule (owner ruling 2026-08-26). It sat
                    in the page header until the door count showed why that felt wrong: the
                    page-level action ruling's test is "a button belongs to the nearest chrome that
                    NAMES what it acts on", and this one adds a row to the list directly above it.
                    ⚠ OFFERED ON ANY BILL (P4) — it used to appear only on a one-piece one, because
                    the plan was capped at two and the editor behind it could hold no more; a button
                    that gets refused is worse than one that is not there. */}
                {/* ⚖⚖ AND IT ADDS THE ROW IN PLACE NOW — the last modal on this page that was not
                    asking a question (owner, §114 walk 2026-08-27).

                    It used to open the whole record form with a blank plan row appended: a window
                    over six fields the page already edits, so a coach could type a date and an
                    amount. That is Part B's own objection arriving one section lower down.

                    ⚠⚠ THE LINE HOLDS, AND THIS IS WHICH SIDE OF IT ADDING FALLS ON. `Change` and
                    `Remove` keep their sheet because they ask a real question — *this payment, this
                    and the later ones, or all unpaid?* — and a new row has no such question: there
                    is nothing before it to reach backwards to and nothing already paid against it.
                    Adding asks nothing, so it gets no window.

                    ⚠ IT SENDS THE WHOLE PLAN, EACH ROW CARRYING ITS STORED ID, and that is not
                    optional: the server matches rows by id and treats an unrecognised one as new,
                    so a plan sent without ids would be read as "delete all six and create six
                    fresh" — which is exactly how a POSITIONAL row key once re-pointed a recorded
                    payment at the wrong piece. The plan is rebuilt from the LIVE standing at the
                    moment of submit, never from a copy held while the coach was typing. */}
                {canWriteMoney && drawerExpense && (
                  addingRow ? (
                    <div className={styles.payAddRow}>
                      {/* ⚠ THE WRAPPER IS DOING REAL WORK. `DateField` is `width: 100%` of its
                          parent — right in the Budget Plan form where it fills a column, wrong in a
                          flex row, where it took the whole line, pushed the amount and the buttons
                          onto a second one and left its calendar button stranded at the far right of
                          the page. Constraining the PARENT is what brings the button back beside the
                          date; the control itself is shared with two other screens and is not this
                          row's to re-shape. */}
                      <span className={styles.payAddDate}>
                        <DateField
                          value={addRowDate}
                          onChange={setAddRowDate}
                          ariaLabel="Due date for the new installment"
                        />
                      </span>
                      <input
                        className={styles.input}
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        placeholder="Amount"
                        aria-label="Amount for the new installment"
                        value={addRowAmount}
                        onChange={e => { setAddRowAmount(e.target.value); setAddRowError(''); }}
                      />
                      <button
                        className={styles.btnPrimary}
                        disabled={addRowBusy}
                        onClick={() => void addInstallmentInline(drawerExpense)}
                      >
                        {addRowBusy ? 'Adding…' : 'Add'}
                      </button>
                      <button className={styles.btnGhost} disabled={addRowBusy} onClick={closeAddRow}>
                        Cancel
                      </button>
                      {addRowError && <p className={styles.errorText}>{addRowError}</p>}
                    </div>
                  ) : (
                    <div className={styles.payDrawerAdd}>
                      <button className={styles.btnGhost} onClick={() => setAddingRow(true)}>
                        <Plus size={13} aria-hidden /> Add an installment
                      </button>
                    </div>
                  )
                )}


              </div>
            ) : (
              <LoadingState label="Loading payment details…" inline />
            )}
          </>
        </CommitmentView>
      )}

      {/* ── Changing or removing ONE scheduled payment, with a scope (P4, S1–S7) ──────────────
          ⚠ It stands OVER the drawer rather than replacing it: the coach came from a specific row
          and goes back to the same bill, with the drawer's own figures re-read behind it. The
          standing is looked up live so the sheet cannot reason about a plan a write has moved on
          from — the same rule the drawer itself follows. */}
      {scopeEdit && (() => {
        const standing = standings[scopeEdit.expense.id];
        const inst = standing?.installments.find(i => i.id === scopeEdit.installmentId);
        if (!standing || !inst) return null;
        return (
          <InstallmentScopeSheet
            orgSlug={orgSlug}
            teamId={teamId}
            expenseId={scopeEdit.expense.id}
            description={scopeEdit.expense.description}
            standing={standing}
            installment={inst}
            mode={scopeEdit.mode}
            onClose={() => setScopeEdit(null)}
            onSaved={refreshAfterWrite}
          />
        );
      })()}

      {/* ── The record form — one modal for both kinds, add and edit (Q4 + Q8) ─────────────────
          Replaces the two "Add Expense" / "Add Payable" modals that used to sit here. The type is
          a control at the top when ADDING, and a stated fact when EDITING (owner ruling: type is
          set at creation — see the note beside the switch). */}
      {/* ⚠ PORTALED — because the hub's Record button opens this form while the panel itself may
          be mounted display:none under another tab; rendered inline, the modal would exist and be
          invisible. ⚠⚠ INTO THE WARM MARKER, NEVER <body> (/review, 2026-08-23 — Critical): the
          coach palette's custom properties hang off `[data-coach-warm-enabled]` (CoachPortalShell's
          root) and inherit through the DOM, not the React tree — a body portal exits that scope
          and the whole money form renders in the WRONG THEME inside a warm portal. globals.css's
          own note about the help drawer documents exactly this trap. Body is only the fallback for
          a mount with no shell around it. */}
      {/* ⚖ THE ONE WINDOW (One Window 2d, 2026-10-20): Tab stays inside, Escape and the phone's Back close only this
          window, a tap outside does nothing, and with something typed every way out asks in the foot. A write in flight
          (a save or a delete) holds it. The portal stays — see above. */}
      {formOpen && createPortal(
        <QuestionShell
          open
          onClose={dismissForm}
          dirty={formDirty}
          busy={saving || deleting}
          /* The window's own ask covers closing it; this covers walking away from it — a tap on the sidebar, the
             bottom nav, or a browser refresh mid-form. Links are intercepted only while this tab is on screen. */
          leaveGuard={{ message: "You haven't saved what you entered on this form. Leave without saving it?", tabActive }}
          ariaLabel={formMode === 'edit' ? copy.editTitle : isPayableForm ? 'Add a bill' : 'Record money'}
          /* Three doors, three names. "Record money" is the conversation; "Add a bill" is the
             Ledger's setup form, which this modal also is (B2); an edit says what it is
             editing. A bill door titled "Record money" would be the product contradicting the
             ruling in its own header. ⚠ The bill subtitle carries the whole teaching now —
             the intro paragraph that restated it a third time is gone (fold form redesign,
             finding 1: three tellings before the first field). */
          title={formMode === 'edit' ? copy.editTitle
            : isPayableForm ? 'Add a bill'
            : 'Record money'}
          subtitle={formMode !== 'add' ? undefined
            : isPayableForm ? 'Money the team owes but hasn’t paid — nothing moves today'
            : convBranch ? CONV_BRANCH[convBranch].name
            : 'Write down money that moved — it gets filed for you.'}
          /* ── Delete, in front of a confirmation that states the money consequence ────────
             ⚠ THE DIALOG NAMES DOLLARS, never a bare "Are you sure?". Deleting something
             already paid reverses what it posted, and a coach must be told the size of that
             before they can consent to it. `ledgerReversalPreview` is the SAME function the
             server reverses with, so the sentence and the outcome cannot drift apart.
             ⚠ MONEY IN REVERSES THE OTHER WAY, so it gets its own sentence rather than the
             expense one with a word flipped: deleting an arrival LOWERS cash on hand. And
             nothing here can change what a family is owed, on either kind — see
             `moneyInReversalPreview`, which deliberately has no `owesFamily`.
             ⚠⚠ THE CONFIRMATIONS ARE THE FOOT’S OTHER STATE — they stood ABOVE the buttons, in
             the scrolling body, which on a long form put them BELOW THE FOLD (owner, §134 walk,
             found on the Club tab’s twin of this block). Pressing Delete looked like it did
             nothing at all. Now the question REPLACES the row of buttons it suspends, in the one
             band that is always visible: whole (its sentence and its own Keep it · Delete) at the
             foot's left, with the window's buttons gone while it shows (One Window 2d — the one
             window's foot takes a docked confirm across its full width, KitDialog.module.css).
             Do not move a confirm back into a window's scrolling body.
             ⚠ Both dock in the SAME slot and are mutually exclusive by their own guards: a
             money-in entry and a commitment are never the same record. */
          footerStart={confirmDelete ? (
            <>
            {editingMoneyIn && moneyInDeletePreview && (
              <div className={styles.dangerConfirm} role="alertdialog" aria-label="Confirm delete">
                <p className={styles.dangerConfirmTitle}>
                  Delete this {entryKind === 'income' ? 'income entry' : 'money-back entry'}?
                </p>
                <p className={styles.dangerConfirmBody}>
                  {moneyInDeletePreview.posted ? (
                    <>
                      <strong>{fmt(moneyInDeletePreview.amount)}</strong> is on the team’s books as money
                      that came in. Deleting it takes that back off, so cash on hand goes{' '}
                      <strong>down</strong> by {fmt(moneyInDeletePreview.amount)}.
                      {entryKind === 'refund' && ' The item it was reducing goes back up by the same amount.'}
                    </>
                  ) : (
                    'Nothing was posted for this, so no money moves.'
                  )}
                </p>
                <p className={styles.dangerConfirmBody}>Nobody’s dues change either way.</p>
                <div className={styles.dangerConfirmActions}>
                  <button type="button" className={styles.btnGhost} disabled={deleting} onClick={() => setConfirmDelete(false)}>Keep it</button>
                  <button type="button" className={styles.btnDanger} disabled={deleting} onClick={deleteRecord}>
                    {deleting ? 'Deleting…' : moneyInDeletePreview.posted ? 'Delete and reverse' : 'Delete'}
                  </button>
                </div>
              </div>
            )}

            {editing && (
              <div className={styles.dangerConfirm} role="alertdialog" aria-label="Confirm delete">
                <p className={styles.dangerConfirmTitle}>
                  Delete “{editing.description}”?
                </p>
                {deletePreview.amount > 0 && (
                  <p className={styles.dangerConfirmBody}>
                    This has already posted <strong>{fmt(deletePreview.amount)}</strong> out of the team’s
                    books{deletePreview.legs > 1 ? ` across ${deletePreview.legs} payments` : ''}. Deleting it will
                    reverse that, so cash on hand goes back up by {fmt(deletePreview.amount)}.
                  </p>
                )}
                {/* ⚠⚠ IT NAMES THE HOUSEHOLD AND THE FIGURE (owner ruling 2026-08-27). "A family
                    paid this out of pocket" was true and unactionable: a coach deleting a mistyped
                    cost could not tell WHO was about to lose WHAT, and the credit goes by cascade
                    the instant they confirm. The ruling settles an asymmetry — removing a PLAYER
                    who carries credits is refused outright, while deleting the COST they are owed
                    against went through in silence. The delete still goes through; it just stops
                    being silent. */}
                {deletePreview.owesFamily && (
                  <p className={styles.dangerConfirmBody}>
                    {deletePreview.owedByFamily.length > 0 ? (
                      <>
                        <strong>The credit the team owes will be removed too:</strong>{' '}
                        {deletePreview.owedByFamily.map((o, at) => {
                          const who = formatPlayerFirstLast(roster.find(r => r.id === o.playerId));
                          return (
                            <Fragment key={o.playerId}>
                              {at > 0 ? ', ' : ''}
                              {who ? <>{possessive(who)} family</> : <>a family</>} <strong>{fmt(o.amount)}</strong>
                            </Fragment>
                          );
                        })}
                        . No team cash moves either way.
                      </>
                    ) : (
                      <>A family paid this out of pocket. <strong>The credit the team owes them will
                      be removed too</strong> — no team cash moves either way.</>
                    )}
                  </p>
                )}
                {deletePreview.amount === 0 && !deletePreview.owesFamily && (
                  <p className={styles.dangerConfirmBody}>Nothing has been paid against it, so no money moves.</p>
                )}
                <div className={styles.dangerConfirmActions}>
                  <button type="button" className={styles.btnGhost} disabled={deleting} onClick={() => setConfirmDelete(false)}>Keep it</button>
                  <button type="button" className={styles.btnDanger} disabled={deleting} onClick={deleteRecord}>
                    {deleting ? 'Deleting…' : deletePreview.amount > 0 ? 'Delete and reverse' : 'Delete'}
                  </button>
                </div>
              </div>
            )}
            </>
          ) : (isPayableForm || formOffersDelete) ? (
            <>
            {/* The bill form's consequence rides IN THE FOOT, its own row above the buttons (the foot wraps a long
                sentence onto its own line), so it is readable at the moment of saving however long the schedule
                grows — see the in-grid site's note. */}
            {isPayableForm && <div style={{ flexBasis: '100%' }}>{consequenceLine()}</div>}
            {/* Delete lives in the FORM's foot, not on the row — the pattern Budget Plan set,
                and the reason a row needs only one control (owner ruling 2026-08-15).
                ⚠⚠ EXCEPT ON A COMMITMENT, WHOSE DELETE MOVED TO THE FOOT OF ITS PAGE (Part B).
                After the register re-point the only way this form opens on a saved commitment is
                `Add an installment`, launched FROM that page — so a Delete here would be a second,
                quieter door to the same destructive act, sitting inside a schedule editor and one
                scroll from the real one. The phase's rule is one delete path, not a softer
                spare. ⚠ The test is the RECORD's type, not the form's door: `isPayableForm` is
                also true while ADDING, where there is nothing to delete and this branch is
                already shut by `formMode`. */}
            {formOffersDelete && (
              <button
                type="button"
                className={styles.deleteRecordBtn}
                onClick={() => setConfirmDelete(true)}
                disabled={saving || deleting}
              >
                <Trash2 size={13} aria-hidden /> Delete
              </button>
            )}
            </>
          ) : undefined}
          /* ⚠ HELD WHILE SAVING (/review, 2026-08-23): the window's `busy` holds Cancel, ×, Escape and Back while a
             save or a delete is in flight — every save path through this foot moves money, and a form that closed
             mid-POST would read as nothing happened while the payment landed a moment later. */
          /* The bank view's fee / interest door (S3, D3): "Check your banking app first…" right above Save. */
          footerAbove={bankDoor && !confirmDelete ? doorFootLine(bankDoor) : undefined}
          footer={confirmDelete ? undefined : (
            <>
              <QuestionCancel className={styles.btnGhost} />
              <button type="button" className={styles.btnPrimary} disabled={saving || deleting} onClick={saveRecord}>
                {/* ⚠ ONE WORD FOR ADD AND EDIT (owner ruling 2026-08-16). It used to name the
                    outcome — "Add Expense", "Add Money Back", "Save changes" — which was right while
                    the button was the only thing that knew what the form had become. The consequence
                    line above it says that now, in dollars, so the button can go back to being a
                    button. (The settle mode that kept "Mark Paid" is gone — recording money is the
                    Record-a-payment modal below, whose button names its own outcome.) */}
                {saving ? 'Saving…' : 'Save'}
              </button>
            </>
          )}
        >
            <div className={styles.formGrid}>
              {/* ── What kind of entry is this? ───────────────────────────────────────────────
                  THREE ANSWERS, BECAUSE ACCOUNTING HAS THREE (plan §3.1, mockup ee76cc79).

                  ⚠ ONLY WHEN ADDING. A saved record never switches kind: converting an expense to
                  a payable would materialise due-date fields on an existing row and converting
                  back would drop a schedule it may already appear on; converting income to money
                  back would move a figure from one section of the report to a reduction somewhere
                  else while one posted ledger entry tried to describe both. With Delete available
                  and stating its own consequence, the wrong kind is cheap to fix honestly. */}
              {/* ⚠⚠ THE COMMITMENT DOOR ASKS NO KIND QUESTION AT ALL (Money split P1, 2026-08-16).
                  Payables holds exactly one kind of record, so the answer is already known by the
                  time the form opens — and a commitment is ALWAYS money out, which is why income
                  never appears here. A scheduled income is a budget line; the plan side models it. */}
              {/* ⚖ THE PILLS AND THE REFUND TICK ARE GONE (money centralization P1, 2026-08-22).
                  The Expense/Income pills + "This is a refund" tick asked the coach to hold a
                  direction and a flag; the conversation asks the ONE question in coach words —
                  "What happened?" — and refund is a first-class answer ("Money back on something
                  we paid"). What the tick's design protected survives in `selectBranch`: the data
                  still has three ledger kinds, an item still cannot survive a side switch
                  (mig 246), and typed work still carries across a switch (frame C).
                  ⚠ EDIT MODE IS UNTOUCHED: a saved record never switches kind. */}
              {/* ⚠⚠ THE COMMITMENT DOOR ASKS NO "WHAT HAPPENED?" EITHER (owner ruling B2,
                  2026-08-23). Payables' "Add a commitment" is a SETUP form for a plan — the same
                  standing as New Fundraiser or Set dues for all players — and the conversation is for
                  money that MOVED. Offering the eight sentences here would put the seven answers
                  that record real money on a door that records none of them, and would re-open the
                  paid/owed fork through the back way. So it states its kind, exactly as an edit
                  does, and the modal titles itself accordingly. */}
              {formMode === 'edit' ? (
                <p className={`${styles.formHint} ${styles.formGridFull}`} style={{ marginTop: 0 }}>
                  {copy.statedFact} Wrong kind? Delete this and add it again.
                </p>
              ) : pledgeHandOff ? (
                /* ⚖ A handed-off PLEDGE keeps the question for the same reason a handed-off bill
                   does: the coach reached here by answering it. Opened from the "+ Pledge" door it
                   arrives LOCKED instead — that door named what it is for, so the answer is stated
                   and there is nothing to select away to (owner, §135). */
                renderWhatField()
              ) : isPayableForm ? (
                /* ⚠ NO INTRO PARAGRAPH ON A NEW BILL (fold form redesign, 2026-08-28 — finding 1).
                   The subtitle says what a bill is; the consequence line pinned by the footer says
                   what saving does and where the payments get recorded. A third telling here stood
                   between the coach and the first field.
                   ⚖ A HANDED-OFF bill keeps the question (owner, 2026-08-29): the coach reached
                   here by ANSWERING "What happened?", and that answer must stay as revisable as
                   every other — the field stands on the bill row and any other choice hands back.
                   The bill's own doors (the toolbar's Add a bill) still show no question: none
                   was asked (ruling B2, which this deliberately does not reopen). */
                billHandOff ? renderWhatField() : null
              ) : (
                renderWhatField()
              )}

              {/* ⚠ `!isPayableForm` — the commitment door has no unanswered question to promise an
                  answer to, and "choose above" over a form with no chooser above it would be the
                  screen describing a control that is not there (B2). */}
              {formMode === 'add' && convBranch === null && !isPayableForm && !pledgeHandOff ? (
                /* Frame A's quiet promise — the cold open shows the question, not a form. */
                <p className={`${styles.formGridFull} ${styles.convGhostNote}`}>
                  Choose above — the rest of the form fills in from your answer.
                </p>
              ) : pledgeHandOff ? (
                /* The promise writes through the Fundraising route, so it never reaches the ledger
                   fields below — the same shape every direct branch already has. */
                renderConvBody()
              ) : formMode === 'add' && convBranch !== null && CONV_DIRECT.has(convBranch) ? (
                renderConvBody()
              ) : (
              <>

              {/* ⚠ THE BUDGET LINE IS ASKED BEFORE THE DESCRIPTION (owner ruling 2026-08-15), and
                  the order is the feature. Choosing a line NAMES the record — the description
                  arrives pre-filled with the line's own name, ready to be typed over — so the
                  question that used to be the first thing a coach typed is usually already
                  answered by the time they reach it. Asked the other way round, the pre-fill would
                  land on a field they had just finished filling in.

                  ⚠ ONE CALL SITE, BOTH KINDS, ADD AND EDIT. The two Add modals merged into this one
                  form on 2026-08-15, which is why the budget-line field only has to be placed once
                  to reach an expense, a payable, and every edit of either. */}
              {budgetItemField()}

              {/* ⚠ A BILL ALREADY HAS A DESCRIPTION, so paying one down does not ask for another
                  (owner ruling C2, 2026-08-23). This is the second of the three signals that the
                  coach picked the other kind of answer — the field they were about to type into
                  disappears, the installment row below arrives, and the consequence line names the
                  bill's new balance. Anything they had typed is kept in state, so changing their
                  mind back to an item restores it rather than starting them over. */}
              {!payingBill && (
              <div className={`${styles.field} ${styles.formGridFull}`}>
                <label className={styles.label}>Description{isMoneyInForm ? '' : ' *'}</label>
                <input
                  className={styles.input}
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder={isMoneyInForm
                    ? 'Optional note — the item names the row'
                    : isPayableForm ? 'e.g. Spring tournament entry, summer dome block' : 'e.g. Diamond rental'}
                />
                {/* ⚠ OPTIONAL ON AN ARRIVAL, REQUIRED ON A COST, AND THE ASYMMETRY IS REAL. An
                    expense's description IS the record: it is written onto the team's books as the
                    ledger entry, and it is how a delete finds the entry to reverse on anything paid
                    before 2026-08-15. A money-in row stores its ledger link from birth and describes
                    the entry from the ITEM, so nothing depends on these words — making them
                    mandatory would be asking for typing that changes nothing. */}
                {/* ⚠ STILL REQUIRED ON A COST, AND IT IS NOT THE NOTE (that field is optional, under Details).
                    This text IS the record: it is written onto the team's books as the ledger entry
                    when the cost is marked paid, it is how a delete finds the entry to reverse on
                    anything paid before 2026-08-15 (those rows store no entry id and are matched by
                    description), and it is the only thing naming the row in the lists, the Payment
                    schedule, the exports and the delete confirmation. Blank, a record is nameless in
                    five places and a paid one can become impossible to reverse cleanly. Pre-filling
                    it from the budget line is the answer to the typing, not making it optional. */}
              </div>
              )}

              {/* ⚖⚖ THE PAID / OWED FORK IS GONE, AND SO IS THE SCHEDULE EDITOR BEHIND IT (owner
                  ruling B2, 2026-08-23 — money centralization P2). It stood here as mockup 02 drew
                  it: "Has it been paid?", with "Not yet — we owe it" opening the plan editor inside
                  this modal. **RECORD IS FOR MONEY THAT MOVED.** A commitment is a PLAN, and this
                  plan's own §2 puts "commitment schedules" on its list of expectations that stay on
                  their own screens — beside budgets, dues schedules and drive definitions, none of
                  which the conversation ever absorbed. The fork was the single exception, and
                  exceptions are how one vocabulary becomes two again.

                  ⚠ THREE DOORS TO ONE OUTCOME BECAME ONE. This form could produce an unpaid thing
                  three ways — this fork, clearing Date paid, and typing a future date (refused,
                  with a hop). Date paid is REQUIRED now and the hint that invited the blank is
                  gone, so the only door to a commitment is Payables' own "Add a commitment", which
                  KEEPS ITS BUTTON for exactly that reason. Only Transactions' plain "Add" retired.

                  ⚠ WHAT REPLACED IT is not a smaller fork but no fork at all: the picker above
                  offers the bills the team owes as its first group (C2), so "we paid for something"
                  covers paying one down — which this modal could not do at all before.

                  ⚠ THE FORM STILL HAS A COMMITMENT MODE. Payables' Add opens it, and the
                  future-date refusal hands a coach into it with their typing intact. What was
                  deleted is the CONVERSATION's route into a plan, not the plan's own form. */}

              {/* Which piece the money lands on — the coach's override for where the pour STARTS
                  (R3), offered exactly as the bill's own payment door offers it. Most payments
                  leave it alone and the money fills the earliest unpaid piece, spilling forward.
                  ⚠ ALLOCATION, NOT IDENTITY: this stays editable even at a door that locks the
                  answers around it (owner ruling A, 2026-08-23) — the coach may have clicked one
                  installment and be paying a different one. */}
              {payingBill && payingBill.standing.installments.length > 1 && (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <label className={styles.label} htmlFor="record-money-installment">For installment</label>
                  <SublinedChoice id="record-money-installment" label="For installment" variant="select" showClosedSub
                    value={conv.spendInstallmentId}
                    onChange={id => setConv(c => ({ ...c, spendInstallmentId: id }))}
                    options={[
                      { value: '', name: 'Wherever it’s owed', sub: 'Oldest first', closedSub: 'oldest first' },
                      ...payingBill.standing.installments.map(inst => ({
                        value: inst.id, name: `Installment ${inst.installmentNumber}`, sub: `${fmt(inst.amount)} due ${fmtDate(inst.dueDate)}`,
                        trail: inst.state === 'settled' ? { text: 'Settled', tone: 'quiet' as const }
                          : inst.applied > 0 ? { text: `${fmt(inst.remaining)} left` } : undefined,
                      })),
                    ]} />
                </div>
              )}

              {/* ⚖ THE LOCK IS GONE (owner ruling 2026-08-16). A posted figure used to render
                  read-only with "delete this and enter it again", because nothing could carry a
                  correction through to the team's books. The server does that now, so the field is
                  simply a field — and a coach who mistyped an amount fixes it the obvious way
                  instead of reversing real money to correct a typo. What replaced the lock is the
                  sentence below the figure, which says what saving will DO. */}
              {/* ⚠⚠ A COMMITMENT HAS NO TOTAL FIELD (R2, Payables Rebuild P4). Its total IS the sum
                  of its scheduled pieces — derived by the server, typed nowhere — and while the plan
                  could only be two pieces this box was a second way of stating the same fact that
                  the two halves already stated, drifting out of step with them the moment either
                  was typed. The schedule editor's reconcile line says what the bill comes to. */}
              {!isPayableForm && (
              <div className={styles.field}>
                <label className={styles.label}>Amount *</label>
                <input
                  className={styles.input}
                  type="number" inputMode="decimal"
                  min={0}
                  step="0.01"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="0.00"
                />
                {/* ⚠ THE "THIS MOVES THE BOOKS" SENTENCE LIVES IN THE CONSEQUENCE LINE NOW (ruling
                    2026-08-16, §3: one line, above the buttons, every state). It sat here as a
                    fourth copy of the same idea, worded differently from the other three — which is
                    how one of them ended up contradicting the screen it was on. */}
                {/* ⚠ R6 — MORE THAN WHAT IS OWED SAVES, and says so instead of refusing: the money
                    genuinely left, and a book that refuses reality stops matching the bank
                    statement. Word for word the sentence the bill's own payment door gives, because
                    it is now the same act through a different door. */}
                {(() => {
                  if (!payingBill) return null;
                  const typed = parseFloat(form.amount);
                  if (isNaN(typed)) return null;
                  const overBy = Math.round((payingBill.standing.paid + typed - payingBill.standing.total) * 100) / 100;
                  return overBy > 0 ? (
                    <p className={styles.formHint}>
                      That&rsquo;s {fmt(overBy)} more than what&rsquo;s owed. It still saves — the record will read &ldquo;{fmt(overBy)} over&rdquo;.
                    </p>
                  ) : null;
                })()}
              </div>
              )}

              {/* ── A cost's own date, the money-OUT twin of "Date received" (2026-08-16) ─────
                  ⚠⚠ THE DEFECT THIS CLOSES. "Already paid" used to record no date at all, so the
                  cost arrived UNPAID: $0 on Budget vs. Actual, absent from every month, no cash
                  moved — until a separate Mark paid stamped TODAY, putting last month's diamond
                  rental in this month's column with no way back. The month grid exists to say when
                  money moved; this is the field that lets a coach say it.

                  ⚖ CORRECTABLE AFTER THE FACT TOO (owner ruling 2026-08-16). It was add-only while
                  a posted figure was frozen; the entry on the books now moves to the day you pick,
                  which is what puts the cost in the right month on the report. A record that has
                  NOT posted has no date to correct — Mark Paid is where that one gets its date, so
                  the field is offered on a new cost and on a settled one, and not in between.

                  ⚠ NOT ON A COMMITMENT'S OWN FORM. Its money moves payment by payment, each with
                  its own date — a paid date on the commitment itself would claim the whole thing
                  settled while pieces still think they are owed. The server refuses it.

                  ⚠ AND NOT ON A COST PAID IN PIECES (P2): several payments have no single date to
                  correct, so the field shows only on a new cost or one settled by exactly one
                  payment — the route refuses the rest, and each payment's own date is corrected by
                  undoing it and recording it again. */}
              {!isMoneyInForm && !isPayableForm
                && (!editing || (editingStanding?.payments.length ?? 0) === 1) && (
                <div className={styles.field}>
                  {/* ⚖ THE ASTERISK IS BACK, AND IT MEANS IT (owner ruling B2, 2026-08-23). It was
                      dropped on 2026-08-16 because clearing the field was "the documented way to
                      record something not settled yet" — a second, invisible door to a commitment,
                      which is exactly what this ruling closes. Record is for money that moved, so
                      it has a date; anything not paid is a commitment, and commitments are made on
                      Payables. An EDIT of a saved record is unchanged. */}
                  {/* ⚠ A PLAIN LITERAL ASTERISK, in the label's own ink — and that is now the
                      PORTAL-WIDE rule, not this form's local habit (owner ruling 2026-08-25,
                      `memory/design_decisions.md`). The dedicated red marker this comment used to
                      weigh itself against is RETIRED: red in this portal means something has gone
                      wrong — money owed, overdue, a refused save — and a field is not in error for
                      being required, so the colour was only spending a signal real failures need.
                      The question this comment left open ("a question for the money-forms review")
                      was taken in P3's sweep; there is no marker left to reach for. */}
                  <label className={styles.label}>Date paid{formMode === 'add' ? ' *' : ''}</label>
                  <DateInput
                    className={styles.input}
                    max={moneyMovedMaxDate()}
                    value={form.paidDate}
                    onChange={v => setForm(f => ({ ...f, paidDate: v }))}
                  />
                  {/* ⚠ THE HINT DEPENDS ON WHO PAID (/review, 2026-08-16). "The day the family paid
                      it" is the out-of-pocket case: the server always creates such a cost paid, so
                      the field dates their credit rather than deciding whether one is owed.
                      ⚖ THE "clear this and it waits as an unpaid cost" HALF IS DELETED (owner
                      ruling B2, 2026-08-23) — it was the invisible third door to a commitment, and
                      the field is required now. */}
                  {/* ⚠ P4: the bill's OWN payer counts too, so paying down a commitment a family
                      fronted reads the same sentence as fronting a whole cost. `effectivePayerId`
                      is the server's name for this same either-or. */}
                  <p className={styles.formHint}>
                    {effectivePayerId({ paidByPlayerId: form.paidByPlayerId || null }, payingBill?.expense.paidByPlayerId)
                      ? 'The day the family paid it. The team owes them from that date.'
                      : 'The day the money actually left.'}
                  </p>
                  {/* ⚠⚠ THE REFUSAL CARRIES THE DOOR, which is the whole reason it is a rendered
                      element rather than a thrown sentence. Telling a coach "that hasn't happened
                      yet" and leaving them to find Payables themselves is a dead end wearing a
                      polite face — the link takes the amount and the item they already typed
                      straight into the commitment form.
                      ⚠ AND IT IS THE ONLY WAY INTO A PLAN FROM HERE (owner ruling B2, 2026-08-23).
                      With the paid/owed fork deleted this is not a shortcut past a question the
                      form asks — it is the form telling a coach they are at the wrong door and
                      opening the right one without making them retype anything. The record still
                      lands on Payables, which is the whole point; what it no longer does is let a
                      coach reach a schedule editor without being told they have changed act. */}
                  {futureDateRefused && (
                    /* ⚠ The sentence is fold decision 5's, approved 2026-08-28 with decision 6A:
                       the wrong-door moment names the right door by its new name. */
                    <p className={`${styles.formHint} ${styles.formHintConsequence}`} role="alert">
                      <strong>That hasn’t happened yet</strong> — Record is for money that has
                      already moved. Money you’ve agreed to pay later is a bill.{' '}
                      <button
                        type="button"
                        className={styles.linkBtn}
                        /* The shared hand-off — see `handOffToBillForm`, whose header carries the
                           full account (what travels, and why this is a hand-off, never a fork). */
                        onClick={handOffToBillForm}
                      >
                        Make it a bill instead
                      </button>
                      {' '}— your amount, item and description come with you. It joins your payment
                      schedule, and nothing moves until you record a payment against it.
                    </p>
                  )}
                </div>
              )}

              {/* ── Money-in only: when it landed, and (on a refund) who sent it ─────────────
                  ⚠ THE DATE IS THE FACT, not the day it was typed. A refund is dated when it
                  ARRIVED — $600 of permits across July and August with $325 back in September
                  reads 300 / 300 / (325) — because back-dating the credit into July would rewrite
                  a month already reported on and reconciled (money-back plan §4.3). */}
              {isMoneyInForm && (
                <div className={styles.field}>
                  <label className={styles.label}>Date received *</label>
                  <DateInput
                    className={styles.input}
                    max={moneyMovedMaxDate()}
                    value={form.receivedDate}
                    onChange={v => setForm(f => ({ ...f, receivedDate: v }))}
                  />
                </div>
              )}
              {/* ⚖⚖ "WHO PAID IT BACK" IS GONE (money centralization P2 §2.4, built 2026-08-23).
                  A dropdown offering club / vendor / sponsor / a family, whose own hint had to say
                  "just a note on the record — it changes nothing about anyone's dues". Two fields
                  wore one sentence and only the other one moved money: "A family" here created,
                  settled and touched nothing, while the cost form's "Paid by" a fold away mints a
                  real reimbursement credit. A coach reading them as the same question filed money
                  against a family that never learned of it.

                  ⚠ THE COLUMN AND THE ROUTE ARE UNTOUCHED. Existing values still load, still save
                  on an edit and still export — this removes a way to SET the label, not the label.
                  Nothing else in the product renders it. */}

              {/* ── A commitment's schedule — 1..n dated pieces (Payables Rebuild P4) ─────────
                  ⚠⚠ THIS REPLACED THE DEPOSIT/BALANCE PAIR AND THE LONE "Due date" BESIDE IT, and
                  the three had to go together. The two-field editor was the ONLY reason a plan was
                  capped at two pieces — a longer one created through the API would be silently
                  truncated the first time a coach saved an unrelated rename — so lifting the cap
                  while leaving this editor in place would have re-created exactly the defect the cap
                  was added to prevent.

                  ⚠ NO 'Split into a deposit and a balance' TOGGLE, and none is needed: a one-payment
                  bill is a one-row schedule and "+ Add" makes it a two-row one. The disclosure
                  existed to hide four fields a simple bill did not want; a single row hides nothing.

                  ⚠ THE TOTAL FIELD IS GONE FOR A COMMITMENT (R2) — its total is the sum of its
                  pieces, derived by the server and typed nowhere. The reconcile line inside the
                  editor states it. */}
              {isPayableForm && (
                <div className={styles.formGridFull}>
                  <InstallmentPlanEditor
                    rows={formPlan}
                    onChange={setFormPlan}
                    /* ⚠ BY POSITION, from the record's own pieces in installment-number order — the
                       order the plan is WRITTEN in. Row 1 of this list becomes the piece currently
                       numbered 1, so 'position 1 is settled' is a true statement about what saving
                       will do, where 'this row is the settled one' stops being true the moment a
                       row above it is removed. */
                    positionStates={piecesByNumber(editingStanding).map(p => p.state)}
                  />
                </div>
              )}

              {/* ── An arrival's note, in the open ───────────────────────────────────────────
                  ⚠ NOT BEHIND THE DETAILS DISCLOSURE, because on this branch it would be a
                  disclosure hiding exactly one field. Payment method, payee and money tags are
                  deliberately absent: they describe money going OUT to somebody, and inventing
                  money-in equivalents in this release would be three new fields nothing reads. */}
              {isMoneyInForm && (
                <div className={`${styles.field} ${styles.formGridFull}`}>
                  <label className={styles.label}>Notes</label>
                  <textarea
                    className={styles.textarea}
                    rows={2}
                    value={form.notes}
                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  />
                </div>
              )}

              {/* ── Shared bookkeeping detail, folded away on both money-out kinds (Q1) ────── */}
              {!isMoneyInForm && (
              <div className={styles.formGridFull}>
                {/* ⚠⚠ THE LABEL LISTS WHAT IS INSIDE, and that is half the ruling that folded
                    `Paid by` in here. "Add details (optional)" promised nothing worth opening for,
                    which is survivable for a payment method and not for the field that decides
                    whether a family is owed money. The other half is the consequence line above the
                    buttons, which states the credit whether this is open or shut.
                    ⚠ THE BILL FORM'S "(optional)" IS GONE TOO (fold form redesign, finding 3 —
                    the 08-26 marker ruling: required wears the plain asterisk, nothing is ever
                    labelled optional). Its fold now names its contents like its sibling's does;
                    no "paid by" listed because the bill form deliberately never asks it. */}
                <CoachFormDisclosure
                  label={isPayableForm ? 'More — payee, tags, notes' : 'More — paid by, payee, tags, notes'}
                  title="More"
                  meta={detailsSet ? 'Set' : undefined}
                  defaultOpen={detailsSet}
                >
                  {/* ── Who actually paid ──────────────────────────────────────────────────
                      ⚠ FIRST INSIDE THE FOLD, above the bookkeeping fields. It is the only one here
                      that changes what the record MEANS rather than describing it, so a coach who
                      opens this for any reason meets it before the payment method. */}
                  {renderPaidBy()}
                  <div className={styles.formSectionGrid}>
                    <div className={styles.field}>
                      <label className={styles.label}>Payment method</label>
                      <PaymentMethodCombobox
                        methodsApiUrl={`/api/coaches/${orgSlug}/teams/${teamId}/payment-methods`}
                        value={form.paymentMethod}
                        onChange={v => setForm(f => ({ ...f, paymentMethod: v }))}
                      />
                    </div>
                    <div className={styles.field}>
                      <label className={styles.label}>Payee</label>
                      <PayeeCombobox
                        payeesApiUrl={`/api/coaches/${orgSlug}/teams/${teamId}/payees`}
                        value={formPayee}
                        onChange={setFormPayee}
                        saveScope="team"
                        onManage={() => setPayeesFrom('picker')}
                      />
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Notes</label>
                    <textarea className={styles.textarea} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Tags</label>
                    <TagSearchCombobox library={expenseTags} selectedIds={formTags} onChange={setFormTags} onCreate={createMoneyTag} placeholder="Type to find or create a money tag…" manage={{ ...MONEY_TAG_MANAGE, teamId, basePath: `/api/coaches/${orgSlug}/teams/${teamId}/expense-tags` }} onManageChanged={refreshTagLibrary} />
                  </div>
                </CoachFormDisclosure>
              </div>
              )}

              {/* ── What saving will DO — one line, every state (ruling 2026-08-16 §3) ────────
                  ⚠ LAST IN THE GRID, DIRECTLY ABOVE THE BUTTONS, and that placement is the ruling
                  rather than a layout preference: it is the sentence a coach reads in the instant
                  before they commit, and it is what makes folding `Paid by` away safe.
                  (The conversation's four home-tab branches state their own consequence inside
                  `renderConvBody`, same class, same position — one grammar, two renderers.)
                  ⚠ EXCEPT THE BILL FORM, whose consequence PINS WITH THE STICKY FOOTER (fold form
                  redesign, finding 7): its body is the one long enough to scroll the sentence out
                  of reach at the moment of saving — the 08-16 ruling's own intent, held harder. */}
              {!isPayableForm && consequenceLine()}
              </>
              )}
            </div>

            {/* A refused save (or delete) says why beside the button, in the foot, at any scroll (One Window 2b). */}
            <QuestionReason className={styles.errorText}>{saveError}</QuestionReason>
        </QuestionShell>,
        document.querySelector('[data-coach-warm-enabled]') ?? document.body,
      )}

      {/* ⚖⚖ THE RECORD-A-PAYMENT MODAL IS GONE (money centralization P2, 2026-08-23). It stood
          here from the Payables Rebuild as its own small window — date, amount, method, note, which
          installment — and it was the last of the five money forms this project set out to merge.
          Every one of those fields is a field the ONE conversation already asks, in the same order
          and the same words, and the act is the same act: "we paid for something", against a bill
          the team already owes (owner ruling C2). Its doors open that form now, locked to the bill
          (ruling A) with the installment override still editable, and it writes through the very
          same payments route this modal did — see `openRecordPayment` and `saveBillPayment`.
          ⚠ NOTHING ABOUT UNDO CHANGED: a recorded payment is still reversed from the bill's own
          payment details, which is where a coach reads what has been paid. */}

      {/* ── Chunk H2 — the payables importer (write-gated, like every other write door) ── */}
      {importOpen && canWriteMoney && (
        <BudgetImportSheet
          orgSlug={orgSlug}
          teamId={teamId}
          categories={toKnownCategories(categories)}
          existingLines={[]}
          existingPayableDescriptions={expenses.map(e => e.description)}
          seasonYear={seasonYear}
          seasonOpened={seasonOpened}
          gridMonths={[]}
          todayMonth={new Date().toISOString().slice(0, 7)}
          initialShape="payables"
          onClose={() => setImportOpen(false)}
          onImported={message => {
            setImportOpen(false);
            setImportMessage(message);
            void load(true);
            void loadSchedule();
          }}
        />
      )}
      {/* ⚰ The form's route guard stood here: it rides with the window now (`leaveGuard`, the shell's), mounted while the
          form is open — one way to guard a window, as Set dues for all players does. */}
    </div>
  );
}
