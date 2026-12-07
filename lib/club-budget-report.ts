/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB'S YEAR, ASSEMBLED — the Budget, Budget vs. Actual (Statement + Months) and the board
 * summary, from rows (Club Tier Stage 3b; owner rulings 2026-10-06, Asks 1–5; hub → Mockups →
 * Stage 3b).
 *
 * ⚖ THIS MODULE DECIDES WHICH ROWS FEED WHICH FIGURE, AND NEVER WHAT A FIGURE MEANS. Every figure is
 * one function in lib/club-money-figures.ts, with the hub's sentence as its comment; what a line is
 * FILED under is one function in lib/club-ledger.ts (`fileLine`, shared with the Ledger). This file asks
 * those and the coach's own builders:
 *   · the Statement is the coach's `rollupMoneyReport` (one row per budget WORD, inPlan derived,
 *     variance good-news-positive) fed the club's plan and the club's books;
 *   · Months is the coach's `buildMonthGrid` and `buildCashFlow`, fed the club's figures, never a
 *     second grid (Ask 5) — the coach's `MonthGridPayload`, plus the club's one addition: the other
 *     books' row, and the balance rows already worked out over every book;
 *   · To date is the coach's `budgetedOn`.
 *
 * ⚖ THE MONEY LOOP'S OWN LINES ARE NEVER MATCHED BY A WORD (Ask 4a). An allocation received, money
 * received on request and a request paid to a team are SOURCED lines (3a): they file themselves by
 * where they came from and are counted ONCE, as the ledger lines they are, so Spent and the band's
 * Collected are exactly "every posted line on the Club books" (the hub's definitions) and the Cash
 * grid's closing ties to Cash on hand by construction. Each still names the allocation or request
 * behind it (`lineSources`), so a figure opens what it adds up.
 *
 * Pure and client-safe: no database, no server imports, no Date. Money in cents through the figures.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import {
  rollupMoneyReport, categoryKey, categoryIdOfKey, displayCategoryName,
  type RollupLine, type RollupSpend, type MoneyReport, type ReportSection, type CategoryRow,
} from './coach-budget-rollup';
import {
  buildMonthGrid, buildCashFlow, monthKeyOf, UNDATED_CELL,
  type CategoryEvent, type GridLine, type MonthGrid, type MonthKey, type CashFlowResult,
} from './coach-budget-months';
import { budgetedOn } from './coach-budget-basis';
import { buildPeriodView, type PeriodGranularity, type PeriodView } from './coach-budget-periods-view';
import { PLAN_LADDER_LABEL, isFundingKind } from './coach-budget-totals';
import type { CellDetailItem, MonthGridPayload } from '@/components/coaches/MoneyMonthGrid';
import {
  FROM_THE_TEAMS_ID, NOT_FILED_FILING, NOT_FILED_ID, ON_REQUEST_FILING, SOURCE_MODULE, TEAM_SUPPORT_FILING,
  allocationFiling, fileLine, findLoopRecord, lineType, type Filing, type FilingFacts,
} from './club-ledger';
import { CLUB_SENT_WAITING_WORD, HELD_BY_THE_TEAM_WORD, OUTSIDE_YOUR_GROUPS_WORD, REQUEST_STATUS_WORD, TEAMS_CASH_TOTAL_WORD, lastYearsBillsWord, netForYearWord } from './club-money-words';
import { formatStoredDate } from './timezone';
import {
  allocationYear, bandCollected, collectedByBook, clubBillFigures, clubCashOnHand, clubMovement, clubYearOf, clubYearSpan,
  clubActualMovement, closingBalance, countsAsActual, headroom, isClubBook, isPassedOnTax, lineAllocated, netForYear, notAllocated, offPlan,
  otherBooksMovement, owedByTheTeams, planned, spent, sumMoney, teamsCashTotal, teamsWithMoneyLate, teamsWithRequestWaiting,
  waitingOnYou, clubInstallmentDue, requestWaitsOnClub,
  type ClubBookMovementFacts, type ClubInstallmentFacts, type CountAndAmount, type LineMoneyBack, type TeamCashHeld,
} from './club-money-figures';
import { fiscalQuarters, fiscalYearMonths, fiscalYearOf, type FiscalSetting, type FiscalYear } from './club-fiscal-year';
import { carriedIn, earlierYearLines, type CarriedIn, type EarlierYearLine, type YearBill } from './club-team-needs';
import { orderTeams, placeByName, type PlaceLevel, type TeamPlace } from './team-order';
import { TEAM_STRUCTURE_WORDS } from './team-structure-words';
import { TEAM_LIST_WORDS } from './team-list-words';

/* The ids the rest of the club reads from here (they live with the filing rule, lib/club-ledger.ts). */
export { FROM_THE_TEAMS_ID, NOT_FILED_ID, ON_REQUEST_ID, TEAM_SUPPORT_WORD_IDS } from './club-ledger';

/** The item key of "2025–26's bills, paid this year" under From the teams (Stage 3c, Ask 4): the prefix, then
 *  the earlier year's key. A key, never a word. */
export const EARLIER_BILLS_PREFIX = 'club:earlier-bills:';

// ── Inputs (rows, as the server reads them) ───────────────────────────────────────────────────

export interface ClubPlanPeriod { id?: string; label: string; date: string | null; amount: number; sortOrder: number }

export interface ClubPlanLineFacts {
  id: string;
  categoryId: string | null;
  categoryName: string | null;
  itemId: string | null;
  itemName: string | null;
  /** The word's side. A line with no word is a cost: every club line written before 3b was one. */
  direction: 'in' | 'out';
  totalAmount: number;
  description: string;
  notes: string | null;
  sortOrder: number;
  updatedAt: string;
  periods: ClubPlanPeriod[];
}

export interface ClubInstallment extends ClubInstallmentFacts {
  id: string;
  installmentNumber: number;
  /** The payer's ledger line the club recorded it with (mig 315) — how an old line finds its source. */
  accountingEntryId?: string | null;
}

export interface ClubAllocationFacts {
  id: string;
  description: string;
  /** The club day it was made. */
  createdOn: string;
  sourceBudgetLineId: string | null;
  /** The KEY (first day) of the fiscal year of the line it was drawn from (null for one made without a line). */
  lineYearKey: string | null;
  /** `credited` (Stage 11d): what credits took off the team's share — Σ its installments' `credited`. */
  splits: { id: string; teamId: string; teamName: string; amount: number; credited: number; installments: ClubInstallment[] }[];
}

export interface ClubRequestFacts {
  id: string;
  teamId: string;
  teamName: string;
  requestType: 'payment_to_org' | 'charge_to_org';
  status: string;
  amount: number;
  description: string;
  createdOn: string;
  accountingEntryId: string | null;
  /** The hand-back ask it carries (Stage 11d): a waiting one is a decision, not scheduled money. */
  clubHandBackId?: string | null;
}

/** A line on a book the club owns (never a team's), as the year's report reads it. */
export interface ClubBookLineFacts extends ClubBookMovementFacts, FilingFacts {
  id: string;
  ledgerId: string;
  bookKind: string;
  bookName: string;
  entryDate: string;
  description: string;
  sourceEntityId: string | null;
  linkedEntryId: string | null;
}

export interface ClubBook { id: string; kind: string; entityId?: string | null; name: string; balance: number }

// ── Filing a Club-book line, and the loop record behind it ────────────────────────────────────

export type LineSource =
  | { kind: 'allocation'; allocationId: string; installmentId: string; teamName: string }
  | { kind: 'request'; requestId: string; teamName: string };

interface InstallmentRef { allocationId: string; allocationDescription: string; installmentId: string; teamName: string }

export interface LoopIndex {
  installmentById: Map<string, InstallmentRef>;
  installmentByEntry: Map<string, InstallmentRef>;
  requestById: Map<string, ClubRequestFacts>;
  requestByEntry: Map<string, ClubRequestFacts>;
}

export function loopIndex(allocations: readonly ClubAllocationFacts[], requests: readonly ClubRequestFacts[]): LoopIndex {
  const installmentById = new Map<string, InstallmentRef>();
  const installmentByEntry = new Map<string, InstallmentRef>();
  for (const a of allocations) {
    for (const s of a.splits) {
      for (const i of s.installments) {
        const ref = { allocationId: a.id, allocationDescription: a.description, installmentId: i.id, teamName: s.teamName };
        installmentById.set(i.id, ref);
        if (i.accountingEntryId) installmentByEntry.set(i.accountingEntryId, ref);
      }
    }
  }
  const requestById = new Map(requests.map(r => [r.id, r] as const));
  const requestByEntry = new Map(requests.filter(r => r.accountingEntryId).map(r => [r.accountingEntryId!, r] as const));
  return { installmentById, installmentByEntry, requestById, requestByEntry };
}

/** A Club-book line's filing (the one rule, `fileLine`) and, for a loop line, the record behind it. */
export function fileClubLine(l: ClubBookLineFacts, loop: LoopIndex): { filing: Filing; source: LineSource | null } {
  const type = lineType(l);
  const inst = type === 'team_allocations' ? findLoopRecord(l, SOURCE_MODULE.installment, loop.installmentById, loop.installmentByEntry) : undefined;
  const req = type === 'team_support' ? findLoopRecord(l, SOURCE_MODULE.request, loop.requestById, loop.requestByEntry) : undefined;
  const filing = fileLine(l, () => inst ? { id: inst.allocationId, description: inst.allocationDescription } : null) ?? NOT_FILED_FILING;
  const source: LineSource | null = inst
    ? { kind: 'allocation', allocationId: inst.allocationId, installmentId: inst.installmentId, teamName: inst.teamName }
    : req ? { kind: 'request', requestId: req.id, teamName: req.teamName } : null;
  return { filing, source };
}

// ── Order and keys: the plan's own order, never the order money arrived in ────────────────────

/** From the teams first, then the library's order (sort, then name), "Not filed" last — the coach's revenue
 *  rule (2026-09-09), one rank for the Budget, the Statement and Months. */
function categoryRank(id: string | null, name: string, order: Readonly<Record<string, number>>): [number, number, string] {
  if (id === FROM_THE_TEAMS_ID) return [0, 0, ''];
  if (id === NOT_FILED_ID) return [2, 0, ''];
  return [1, id != null ? order[id] ?? 999 : 999, name];
}
function sortByPlanOrder<T>(xs: readonly T[], idOf: (x: T) => string | null, nameOf: (x: T) => string, order: Readonly<Record<string, number>>): T[] {
  return [...xs].sort((a, b) => {
    const ra = categoryRank(idOf(a), nameOf(a), order), rb = categoryRank(idOf(b), nameOf(b), order);
    return (ra[0] - rb[0]) || (ra[1] - rb[1]) || ra[2].localeCompare(rb[2]);
  });
}

/** A grid row's key — `buildMonthGrid`'s own shape (`<categoryKey>|<itemId>`): the row, its money and the
 *  records behind a cell must key identically or a panel goes silently empty. */
function rowKey(f: { categoryId?: string | null; categoryName?: string | null; itemId?: string | null }): string {
  return `${categoryKey(f.categoryId ?? null, f.categoryName ?? null)}|${f.itemId ?? 'no-item'}`;
}

/** The fields of a filing a grid event carries. */
const eventOf = (f: Filing) => ({ categoryId: f.categoryId, categoryName: f.categoryName, itemId: f.itemId });

// ── The year's allocations ────────────────────────────────────────────────────────────────────

function firstDue(a: ClubAllocationFacts): string | null {
  let d: string | null = null;
  for (const s of a.splits) for (const i of s.installments) if (!d || i.dueDate < d) d = i.dueDate;
  return d;
}

/** The year rule applied: the KEY of the fiscal year this allocation counts in. */
export function allocationYearKey(a: ClubAllocationFacts, setting: FiscalSetting): string {
  return allocationYear({ lineYearKey: a.lineYearKey, firstDueDate: firstDue(a), createdOn: a.createdOn }, setting);
}

/** The year rule applied: does this allocation belong to `year`? */
export function allocationInYear(a: ClubAllocationFacts, year: Pick<FiscalYear, 'key'>, setting: FiscalSetting): boolean {
  return allocationYearKey(a, setting) === year.key;
}

const installmentsOf = (a: ClubAllocationFacts) => a.splits.flatMap(s => s.installments);
const installmentWord = (n: number) => `Installment ${n}`;

/**
 * The allocations drawn from the year's COST lines. Only a cost line bills teams (`club_allocation_create`
 * refuses a money-in line), and reading From the teams off a cost line ONLY is what keeps a line re-filed
 * under a money-in word from counting the same money twice (once as its own revenue, again as From the
 * teams) — the write refuses that re-filing too (`club_budget_line_save`, `allocated_line_is_a_cost`), this is the floor under it.
 */
function drawnFrom(lines: readonly ClubPlanLineFacts[], allocations: readonly ClubAllocationFacts[]): ClubAllocationFacts[] {
  const costIds = new Set(lines.filter(l => l.direction === 'out').map(l => l.id));
  return allocations.filter(a => a.sourceBudgetLineId != null && costIds.has(a.sourceBudgetLineId));
}

const installmentPeriods = (a: ClubAllocationFacts): ClubPlanPeriod[] =>
  installmentsOf(a).map((i, n) => ({ label: installmentWord(i.installmentNumber), date: i.dueDate, amount: clubInstallmentDue(i), sortOrder: n }));

/** "From the teams" as plan: one row per allocation drawn from the year's cost lines, dated by its
 *  installments' due dates. Never stored — read from the allocations (Ask 4b). */
function fromTheTeamsPlanLines(drawn: readonly ClubAllocationFacts[]): RollupLine[] {
  return drawn.map(a => {
    const f = allocationFiling(a);
    return {
      id: `allocation:${a.id}`, ...eventOf(f), itemName: f.itemName, totalAmount: sumMoney(a.splits),
      description: a.description, notes: null, periods: installmentPeriods(a), direction: 'in' as const,
    };
  });
}

function planRollupLines(lines: readonly ClubPlanLineFacts[]): RollupLine[] {
  return lines.map(l => ({
    id: l.id, categoryId: l.categoryId, categoryName: l.categoryName, itemId: l.itemId, itemName: l.itemName,
    totalAmount: l.totalAmount, description: l.description, notes: l.notes,
    periods: l.periods.map(p => ({ label: p.label, date: p.date, amount: p.amount, sortOrder: p.sortOrder })),
    direction: l.direction,
  }));
}

/** The fiscal year's months, from its first day: twelve, or a short year's own (the Months window, By
 *  period's columns, the line window's One month list). */
export function clubYearMonths(year: Pick<FiscalYear, 'firstDay' | 'lastDay'>): MonthKey[] {
  return fiscalYearMonths(year);
}
/* The years the Year pill offers are `fiscalYearOptions` (lib/club-fiscal-year.ts) since Stage 3c. */

// ══ THE BUDGET (the plan's List and By period) ═════════════════════════════════════════════════

export interface PlanAllocationRow {
  id: string;
  description: string;
  /** The teams billed, in the reader's groups (B11). */
  teamNames: string[];
  /** How many more teams it bills, outside the reader's groups — counted, never named. */
  otherTeams: number;
  allocated: number;
  /** The loop's Collected (3a's, unchanged): received against this allocation, every year. */
  collected: number;
  outstanding: number;
}

export interface PlanLineRow {
  id: string;
  description: string;
  notes: string | null;
  categoryId: string | null;
  categoryName: string | null;
  itemId: string | null;
  itemName: string | null;
  direction: 'in' | 'out';
  sortOrder: number;
  updatedAt: string;
  periods: ClubPlanPeriod[];
  planned: number;
  /** Cost lines only (null on a money-in line: a revenue line bills nobody). */
  allocated: number | null;
  collected: number | null;
  /** The loop's Outstanding over the line's allocations (3a's, unchanged). */
  outstanding: number | null;
  notAllocated: number | null;
  allocations: PlanAllocationRow[];
}

export interface PlanCategory {
  categoryId: string | null;
  categoryName: string;
  direction: 'in' | 'out';
  planned: number;
  allocated: number | null;
  collected: number | null;
  lines: PlanLineRow[];
}

export interface ClubPlan {
  /** The fiscal year the plan is for (its key, name, span, close, and whether it is locked). */
  year: FiscalYear;
  revenue: {
    /** The row nobody types: the year's allocations as billed, read as income. Not the Allocated column's total, which
     *  takes off credits and money back. */
    fromTheTeams: { planned: number; allocations: PlanAllocationRow[]; periods: ClubPlanPeriod[] };
    categories: PlanCategory[];
    total: number;
  };
  expenses: { categories: PlanCategory[]; total: number; allocated: number; collected: number; notAllocated: number };
  openingBalance: number;
  net: number;
  closingBalance: number;
}

/** The Budget's By period, both granularities (switching between them never re-reads). */
export interface ClubPeriodViews { months: PeriodView; quarters: PeriodView }
export type ClubPlanWithPeriods = ClubPlan & { periodView: ClubPeriodViews };

/** The reader's team groups (B11): `null` = every team. The club's figures are the club's whatever the
 *  scope; only a team's NAME (and a request's own words) stay inside the reader's groups, as 3a's reads. */
export type TeamScope = ReadonlySet<string> | null;
const inScope = (scope: TeamScope | undefined, teamId: string) => !scope || scope.has(teamId);

function allocationRow(a: ClubAllocationFacts, today: string, scope: TeamScope | undefined): PlanAllocationRow {
  const f = clubBillFigures(installmentsOf(a), today);
  const seen = a.splits.filter(s => inScope(scope, s.teamId));
  return {
    id: a.id, description: a.description, teamNames: seen.map(s => s.teamName), otherTeams: a.splits.length - seen.length,
    allocated: sumMoney(a.splits), collected: f.collected, outstanding: f.outstanding,
  };
}

export function buildClubPlan(input: {
  year: FiscalYear;
  today: string;
  lines: readonly ClubPlanLineFacts[];
  /** Every allocation the club has made (those drawn from the year's cost lines are read). */
  allocations: readonly ClubAllocationFacts[];
  /** What the club owes teams back, or has paid back, on its lines (comes off each line's Allocated). */
  moneyBack: readonly LineMoneyBack[];
  categoryOrder: Readonly<Record<string, number>>;
  openingBalance: number;
  scope?: TeamScope;
}): ClubPlan {
  const { year, today, lines, allocations, categoryOrder } = input;
  const drawn = drawnFrom(lines, allocations);
  const rowOf = new Map(drawn.map(a => [a.id, allocationRow(a, today, input.scope)] as const));
  const drawnBy = new Map<string, ClubAllocationFacts[]>();
  for (const a of drawn) drawnBy.set(a.sourceBudgetLineId!, [...(drawnBy.get(a.sourceBudgetLineId!) ?? []), a]);

  const lineRow = (l: ClubPlanLineFacts): PlanLineRow => {
    const isCost = l.direction === 'out';
    const mine = drawnBy.get(l.id) ?? [];
    const allocated = isCost ? lineAllocated(l.id, mine, input.moneyBack) : null;
    const billed = isCost ? clubBillFigures(mine.flatMap(installmentsOf), today) : null;
    return {
      id: l.id, description: l.description, notes: l.notes,
      categoryId: l.categoryId, categoryName: l.categoryName, itemId: l.itemId, itemName: l.itemName,
      direction: l.direction, sortOrder: l.sortOrder, updatedAt: l.updatedAt, periods: l.periods,
      planned: l.totalAmount,
      allocated, collected: billed?.collected ?? null, outstanding: billed?.outstanding ?? null,
      notAllocated: isCost ? notAllocated(l.totalAmount, allocated ?? 0) : null,
      allocations: mine.map(a => rowOf.get(a.id)!),
    };
  };

  const byCategory = (direction: 'in' | 'out'): PlanCategory[] => {
    const groups = new Map<string, PlanCategory>();
    for (const l of lines.filter(x => x.direction === direction)) {
      const key = categoryKey(l.categoryId, l.categoryName);
      let g = groups.get(key);
      if (!g) {
        g = { categoryId: l.categoryId, categoryName: displayCategoryName(l.categoryName), direction, planned: 0, allocated: null, collected: null, lines: [] };
        groups.set(key, g);
      }
      g.lines.push(lineRow(l));
    }
    for (const g of groups.values()) {
      g.lines.sort((a, b) => a.sortOrder - b.sortOrder || (a.itemName ?? a.description).localeCompare(b.itemName ?? b.description));
      g.planned = planned(g.lines.map(x => ({ totalAmount: x.planned })));
      if (direction === 'out') {
        g.allocated = sumMoney(g.lines.map(x => ({ amount: x.allocated ?? 0 })));
        g.collected = sumMoney(g.lines.map(x => ({ amount: x.collected ?? 0 })));
      }
    }
    return sortByPlanOrder([...groups.values()], c => c.categoryId, c => c.categoryName, categoryOrder);
  };

  const revenueCats = byCategory('in');
  const expenseCats = byCategory('out');
  const fromAllocations = drawn.map(a => rowOf.get(a.id)!);
  const fromTheTeamsPlanned = sumMoney(fromAllocations.map(a => ({ amount: a.allocated })));
  const fromTheTeamsPeriods = drawn.flatMap(installmentPeriods).map((p, n) => ({ ...p, sortOrder: n }));

  const revenueTotal = planned([{ totalAmount: fromTheTeamsPlanned }, ...revenueCats.map(c => ({ totalAmount: c.planned }))]);
  const expenseTotal = planned(expenseCats.map(c => ({ totalAmount: c.planned })));
  const expenseLines = expenseCats.flatMap(c => c.lines);
  const net = netForYear(revenueTotal, expenseTotal);

  return {
    year,
    revenue: {
      fromTheTeams: { planned: fromTheTeamsPlanned, allocations: fromAllocations, periods: fromTheTeamsPeriods },
      categories: revenueCats,
      total: revenueTotal,
    },
    expenses: {
      categories: expenseCats, total: expenseTotal,
      allocated: sumMoney(expenseLines.map(x => ({ amount: x.allocated ?? 0 }))),
      collected: sumMoney(expenseLines.map(x => ({ amount: x.collected ?? 0 }))),
      notAllocated: sumMoney(expenseLines.map(x => ({ amount: x.notAllocated ?? 0 }))),
    },
    openingBalance: input.openingBalance,
    net,
    closingBalance: closingBalance(input.openingBalance, net),
  };
}

/**
 * By period: the coach's OWN period view (`buildPeriodView`, the builder the coach's Budget › By period
 * renders) fed the club's plan — the year's twelve months (or its four quarters), From the teams as the
 * lead revenue row by its installments' due dates, the balance walked from the year's worked-out opening.
 * Built here, once, so the screen formats and never re-adds, and `check:club-money-arithmetic` proves
 * what is on screen (session 2 replaced the month-grid-shaped feed: the coach's period grid reads this
 * shape, and Quarters needs the builder's own grouping). Only the Budget's read builds it: Budget vs.
 * Actual reads the plan too and never shows By period.
 */
export function withPeriodViews(
  plan: ClubPlan, lines: readonly ClubPlanLineFacts[], categoryOrder: Readonly<Record<string, number>>,
): ClubPlanWithPeriods {
  const { year, openingBalance } = plan;
  const { planned, periods } = plan.revenue.fromTheTeams;
  const view = (g: PeriodGranularity) => clubPeriodView(year, lines, planned, periods, categoryOrder, openingBalance, g);
  return { ...plan, periodView: { months: view('months'), quarters: view('quarters') } };
}

/**
 * The club's plan as the coach's period view: each plan line a `PeriodViewLine` (a cost, or money in —
 * `other_income`, the kind whose actual is typed, as a club's own income is), From the teams as the
 * builder's lead revenue row (its `dues` input: the shares billed, spread by their installments' due
 * dates), the year's twelve months fixed, the balance from the year's worked-out opening. Then the groups
 * and their rows are put in the PLAN's order — the library's, as the List reads them — where the coach's
 * builder sorts cost categories by name.
 */
function clubPeriodView(
  year: FiscalYear, lines: readonly ClubPlanLineFacts[], fromTheTeams: number, fromTheTeamsPeriods: readonly ClubPlanPeriod[],
  order: Readonly<Record<string, number>>, opening: number, granularity: PeriodGranularity,
): PeriodView {
  const view = buildPeriodView(
    lines.map(l => ({
      // A line with no word keeps a row of its own (the List shows each line), never the builder's "Not itemized" bucket.
      id: l.id, description: l.description, itemId: l.itemId ?? `line:${l.id}`, itemName: l.description,
      categoryId: l.categoryId, categoryName: l.categoryName, totalAmount: l.totalAmount,
      lineKind: l.direction === 'in' ? 'other_income' : 'cost',
      periods: l.periods.map(p => ({ periodDate: p.date, amount: p.amount })),
    })),
    granularity,
    {
      categoryOrder: new Map(Object.entries(order)),
      dues: fromTheTeams > 0.005 || fromTheTeamsPeriods.length > 0
        ? { assessed: fromTheTeams, installments: fromTheTeamsPeriods.map(p => ({ date: p.date, amount: p.amount })) }
        : null,
      openingBalance: opening,
      months: clubYearMonths(year),
      // The club's quarters start at its first month and are named by their months (S3C-02); the coach's are
      // calendar quarters, untouched.
      quarters: fiscalQuarters(year),
    },
  );
  const sortOrder = new Map(lines.map(l => [l.id, l.sortOrder] as const));
  const groups = sortByPlanOrder(view.groups, g => categoryIdOfKey(g.key.replace(/^in:/, '')), g => g.name, order)
    .sort((a, b) => Number(!isFundingKind(a.lineKind)) - Number(!isFundingKind(b.lineKind)))
    .map(g => ({
      ...g,
      rows: [...g.rows].sort((a, b) => ((a.lineId ? sortOrder.get(a.lineId) : undefined) ?? 0) - ((b.lineId ? sortOrder.get(b.lineId) : undefined) ?? 0)
        || a.description.localeCompare(b.description)),
    }));
  return { ...view, groups };
}

// ══ BUDGET VS. ACTUAL ═════════════════════════════════════════════════════════════════════════

export interface ClubReportInput {
  year: FiscalYear;
  /** The club's fiscal years (the year rule reads them: which year a bill counts in, which year today is). */
  setting: FiscalSetting;
  /** The club's day, `YYYY-MM-DD`. */
  today: string;
  /** The year's plan. */
  lines: readonly ClubPlanLineFacts[];
  /** Every allocation the club has made (the year rule picks; old lines find their source). */
  allocations: readonly ClubAllocationFacts[];
  /** Every request (waiting ones are Scheduled; decided ones name their lines' source). */
  requests: readonly ClubRequestFacts[];
  /** Every line, any status, dated in the year, on a book the club owns (never a team's). */
  bookLines: readonly ClubBookLineFacts[];
  /** Every line still PENDING on the Club books, whatever its date — Cash on hand's caption is today's,
   *  not the year's (Scheduled reads the ones dated in the year). */
  pendingLines: readonly ClubBookLineFacts[];
  /** The books the club owns, with their all-time Balance. */
  books: readonly ClubBook[];
  openingBalance: number;
  categoryOrder: Readonly<Record<string, number>>;
  scope?: TeamScope;
}

/** One lens's money in and out for the other books' row, by month. */
export interface OtherBooksMonth { month: MonthKey; moneyIn: number; moneyOut: number; net: number }

/**
 * Months (Ask 5): the coach's `MonthGridPayload`, so the screens session renders the coach's MoneyMonthGrid
 * fed the club's figures — plus the club's one addition, the other books' row, and the three balance
 * readings already worked out over every book (the grid's own balance helper knows only the coach's
 * bands; the club's balance must include the other books to tie to Cash on hand).
 *   · monthGrid      = the EXPENSES band (Club books); spendingGrid = the same grid (Season spending is
 *                      dropped on the club, so Difference compares the plan with what moved);
 *   · revenueGrid    = the REVENUE band (Club books), From the teams first;
 *   · returnedGrid   = empty (the club hands no money back to families);
 *   · cashOnHand     = the club's (every book it owns) — where Scheduled starts;
 *   · openingBalance = the year's, worked out from the books (never null on the club).
 */
export interface ClubMonthsFeed extends MonthGridPayload {
  months: MonthKey[];
  openingBalance: number;
  openingBalanceFrom: null;
  otherBooks: { budget: OtherBooksMonth[]; scheduled: OtherBooksMonth[]; actual: OtherBooksMonth[] };
  balances: { budget: CashFlowResult; scheduled: CashFlowResult; actual: CashFlowResult };
}

export interface ClubReport {
  year: FiscalYear;
  today: string;
  /** The coach's statement shape: Revenue → categories → lines; Expenses → the same; Net. */
  statement: MoneyReport;
  /** Behind a sourced Actual: the allocation or request each loop line came from, by ledger line id. */
  lineSources: Record<string, LineSource>;
  /** Where each counted line sits on the book (the panel's door to the Ledger). */
  lineBooks: Record<string, { ledgerId: string; bookName: string }>;
  /** Total revenue's Actual by the book it landed on (`collectedByBook`, Stage 13d-5) — what Revenue includes. */
  revenueByBook: { ledgerId: string; kind: string; name: string; amount: number }[];
  band: {
    /** The band's Collected (Total revenue's Actual), of the revenue planned. */
    collected: { amount: number; planned: number };
    /** Spent (Total expenses' Actual), of the expenses planned. */
    spent: { amount: number; planned: number };
    offPlan: number;
    /** The club's Cash on hand — today's; on a CLOSED year, its closing (Cash on hand at its last day). */
    cashOnHand: number;
    /** True when `cashOnHand` is a closed year's closing, read as of its last day. */
    atClose: boolean;
  };
  /** The one Headroom: planned expenses − Spent (said on the summary). */
  headroom: number;
  /** Revenue and Expenses under Compare › To date (the coach's `budgetedOn`), for the summary. */
  toDate: { revenuePlanned: number; expensesPlanned: number };
  /** Lines waiting to post on the Club books, whatever their date — the caption under Cash on hand. */
  pending: { count: number; moneyIn: number; moneyOut: number };
  months: ClubMonthsFeed;
}

/** One grid row per (category, item) the statement shows. */
function gridLinesOf(section: ReportSection, planLines: readonly ClubPlanLineFacts[]): GridLine[] {
  const byId = new Map(planLines.map(l => [l.id, l]));
  return section.categories.flatMap(c => c.items.map(it => ({
    id: rowKey({ categoryId: c.categoryId, categoryName: c.categoryName, itemId: it.itemId }),
    description: it.itemName,
    categoryName: c.categoryName,
    categoryId: c.categoryId,
    itemId: it.itemId,
    totalAmount: it.budgeted,
    inPlan: it.inPlan,
    periods: it.periods.map(p => ({ date: p.date, amount: p.amount })),
    planLines: it.lines.flatMap(l => {
      const real = byId.get(l.id);
      return real ? [{ id: real.id, description: real.description, amount: real.totalAmount, dates: real.periods.flatMap(p => p.date ? [p.date] : []) }] : [];
    }),
  })));
}

/** A row for every (category, item) only the Scheduled lens knows about, so its money has a row. */
function withScheduledRows(rows: GridLine[], scheduled: readonly Filing[]): GridLine[] {
  const have = new Set(rows.map(r => r.id));
  const out = [...rows];
  for (const f of scheduled) {
    const id = rowKey(f);
    if (have.has(id)) continue;
    have.add(id);
    out.push({ id, description: f.itemName ?? '', categoryName: f.categoryName, categoryId: f.categoryId, itemId: f.itemId, totalAmount: 0, inPlan: false, periods: [], planLines: [] });
  }
  return out;
}

function sortGrid(grid: MonthGrid, order: Readonly<Record<string, number>>): MonthGrid {
  return { ...grid, categories: sortByPlanOrder(grid.categories, c => categoryIdOfKey(c.categoryKey), c => c.categoryName, order) };
}

/**
 * The balance rows, over EVERY book the club owns: opening, each month's net (the two bands plus the
 * other books), each month's closing — the coach's `buildCashFlow`, one arithmetic.
 * Budget and Cash open on the year's worked-out opening; Scheduled on today's cash (the coach's rule:
 * a forward view projected from zero would be fiction).
 */
function clubCashFlow(
  months: MonthKey[], revenue: MonthGrid, expenses: MonthGrid, other: readonly OtherBooksMonth[] | null,
  lens: 'budget' | 'scheduled' | 'actual', opening: number, cashOnHand: number,
): CashFlowResult {
  const moneyIn: Record<string, number> = {};
  const moneyOut: Record<string, number> = {};
  months.forEach((m, i) => {
    moneyIn[m] = revenue.totals.cells[i][lens] + (other?.[i]?.moneyIn ?? 0);
    moneyOut[m] = expenses.totals.cells[i][lens] + (other?.[i]?.moneyOut ?? 0);
  });
  return buildCashFlow(months, moneyIn, moneyOut, lens === 'scheduled' ? cashOnHand : opening, {
    moneyIn: revenue.totals.undated[lens],
    moneyOut: expenses.totals.undated[lens],
  });
}

function emptyGrid(months: MonthKey[]): MonthGrid {
  const blank = () => ({ budget: 0, scheduled: 0, actual: 0 });
  return { months, truncated: false, categories: [], totals: { cells: months.map(blank), undated: blank(), total: blank() } };
}

export function buildClubReport(input: ClubReportInput): ClubReport {
  const { year, today, lines, allocations, requests, bookLines, books, categoryOrder, scope } = input;
  const loop = loopIndex(allocations, requests);
  const months = clubYearMonths(year);
  const span = clubYearSpan(year);
  const inYear = (day: string | null) => day !== null && day >= span.first && day <= span.last;
  const todayMonth = monthKeyOf(today) ?? months[0];
  const cellDetails: Record<string, CellDetailItem[]> = {};
  const pushDetail = (kind: 'actual' | 'scheduled', f: Filing, date: string | null, d: Omit<CellDetailItem, 'date' | 'row'>) => {
    const m = monthKeyOf(date) ?? (date === null ? UNDATED_CELL : null);
    if (!m) return;
    (cellDetails[`${kind}|${categoryKey(f.categoryId, f.categoryName)}|${m}`] ??= []).push({ ...d, date, row: rowKey(f) });
  };

  // ── The Statement and the Cash lens: every counted line on the Club books, filed once ─────
  const counted = bookLines.filter(l => countsAsActual(l));
  const lineSources: Record<string, LineSource> = {};
  const lineBooks: Record<string, { ledgerId: string; bookName: string }> = {};
  const spend: RollupSpend[] = [];
  const actualIn: CategoryEvent[] = [], actualOut: CategoryEvent[] = [];
  /* ⚖ LAST YEAR'S BILLS, PAID THIS YEAR (Ask 4). Money lands in the year it arrives; a payment against a bill
     that counts in an EARLIER fiscal year is this year's money in, on a line of its own under From the teams
     ("2025–26's bills, paid this year"), its Budgeted blank — it was planned, in its own year. One line per
     earlier year (in practice, last year). */
  const allocationById = new Map(allocations.map(a => [a.id, a] as const));
  const earlierYearOf = (source: LineSource | null): FiscalYear | null => {
    if (source?.kind !== 'allocation') return null;
    const a = allocationById.get(source.allocationId);
    if (!a) return null;
    const key = allocationYearKey(a, input.setting);
    return key < year.key ? fiscalYearOf(key, input.setting) : null;
  };
  const plannedInByItem = new Map<string, string>();
  for (const l of counted) {
    const filed = fileClubLine(l, loop);
    const source = filed.source;
    const earlier = earlierYearOf(source);
    const f: Filing = earlier
      ? { ...filed.filing, itemId: `${EARLIER_BILLS_PREFIX}${earlier.key}`, itemName: lastYearsBillsWord(earlier.name) }
      : filed.filing;
    if (earlier) plannedInByItem.set(f.itemId!, earlier.name);
    // The one actual-movement rule (a house-league refund nets its season's fees row, 9b-2) — the band's too.
    const { side: direction, amount } = clubActualMovement(l)!;
    if (source) lineSources[l.id] = source;
    lineBooks[l.id] = { ledgerId: l.ledgerId, bookName: l.bookName };
    spend.push({ id: l.id, description: l.description, ...eventOf(f), itemName: f.itemName, amount, paidDate: l.entryDate, direction });
    (direction === 'in' ? actualIn : actualOut).push({ ...eventOf(f), date: l.entryDate, amount });
    pushDetail('actual', f, l.entryDate, { id: l.id, description: l.description, amount, note: source?.teamName ?? l.bookName });
  }
  const report = rollupMoneyReport({ lines: [...planRollupLines(lines), ...fromTheTeamsPlanLines(drawnFrom(lines, allocations))], spend });
  const markEarlier = (s: ReportSection): ReportSection => (plannedInByItem.size === 0 ? s : {
    ...s,
    categories: s.categories.map(c => ({
      ...c,
      items: c.items.map(i => (i.itemId && plannedInByItem.has(i.itemId) ? { ...i, plannedIn: plannedInByItem.get(i.itemId)! } : i)),
    })),
  });
  const statement = {
    revenue: markEarlier({ ...report.revenue, categories: sortByPlanOrder(report.revenue.categories, c => c.categoryId, c => c.categoryName, categoryOrder) }),
    expenses: { ...report.expenses, categories: sortByPlanOrder(report.expenses.categories, c => c.categoryId, c => c.categoryName, categoryOrder) },
    activities: sortByPlanOrder(report.activities, a => a.categoryId, a => a.categoryName, categoryOrder),
    net: report.net,
  };

  // ── The band ──────────────────────────────────────────────────────────────────────────────
  // A CLOSED year reads its closing — Cash on hand at its last day, locked — never today's (Ask 1).
  const cashOnHand = year.closed ? year.closed.closingBalance : clubCashOnHand(books);
  const band = {
    collected: { amount: bandCollected(counted), planned: report.revenue.budgeted },
    spent: { amount: spent(counted), planned: report.expenses.budgeted },
    offPlan: offPlan(report.expenses.categories.flatMap(c => c.items)),
    cashOnHand,
    atClose: !!year.closed,
  };
  // A pending transfer between the club's own books moves nothing, so it is not "waiting" money.
  const waiting = input.pendingLines.filter(l => l.status === 'pending' && isClubBook(l.bookKind)
    && (clubMovement(l) === 'in' || clubMovement(l) === 'out'));
  const pending = {
    count: waiting.length,
    moneyIn: sumMoney(waiting.filter(l => clubMovement(l) === 'in')),
    moneyOut: sumMoney(waiting.filter(l => clubMovement(l) === 'out')),
  };

  // ── Scheduled: still to come from today (Ask 5) ────────────────────────────────────────────
  // The teams' installments not yet received, by DUE DATE in the year — whichever year's line the allocation
  // was drawn from (last year's bill still owed this spring is this spring's money, as its receipt would be
  // this spring's Cash). An overdue one STAYS in its due month and still counts (the coach's rule:
  // "currently obligated" includes what should already have been paid); a payment a coach says is sent is
  // still to come for the club until it confirms it. Pending lines by their date. Waiting requests have no
  // date (counted as possible), and only this year has a "today" to wait from.
  const scheduledIn: CategoryEvent[] = [], scheduledOut: CategoryEvent[] = [];
  const scheduledFilings: Filing[] = [];
  const schedule = (side: 'in' | 'out', f: Filing, date: string | null, amount: number) => {
    (side === 'in' ? scheduledIn : scheduledOut).push({ ...eventOf(f), date, amount });
    scheduledFilings.push(f);
  };
  for (const a of allocations) {
    const f = allocationFiling(a);
    for (const s of a.splits) {
      for (const i of s.installments) {
        // What is still to come is each payment's DUE (Stage 11d: its amount less any credit); one a credit covers
        // whole brings nothing in.
        const due = clubInstallmentDue(i);
        if (i.paidAt || !inYear(i.dueDate) || due <= 0) continue;
        schedule('in', f, i.dueDate, due);
        pushDetail('scheduled', f, i.dueDate, {
          id: i.id, description: `${a.description} · ${inScope(scope, s.teamId) ? s.teamName : OUTSIDE_YOUR_GROUPS_WORD}`,
          kind: installmentWord(i.installmentNumber),
          amount: due, datePrefix: 'Due ', note: i.sentAt ? CLUB_SENT_WAITING_WORD : null,
        });
      }
    }
  }
  for (const l of waiting) {
    // GST/HST collected or remitted is never a budget figure: a pending one rides the other-books row on Scheduled
    // (otherBooksMovement), so scheduling it here too would count it twice and show the tax as planned spending (/review 2026-11-23).
    if (!inYear(l.entryDate) || isPassedOnTax(l)) continue;
    const side = clubMovement(l) as 'in' | 'out';
    const { filing: f } = fileClubLine(l, loop);
    schedule(side, f, l.entryDate, l.amount);
    pushDetail('scheduled', f, l.entryDate, { id: l.id, description: l.description, amount: l.amount, note: 'pending' });
  }
  if (clubYearOf(today, input.setting).key === year.key) {
    for (const r of requests) {
      // Stage 11d: a WAITING hand-back is a decision, not money — accepted, it may come off what the team owes (no money
      // moves) or be paid; only once accepted does the club owe it ("Accepted · to pay": it is paid out when recorded).
      const accepted = r.status === 'accepted';
      if (!accepted && (r.status !== 'pending' || r.clubHandBackId)) continue;
      const toClub = r.requestType === 'payment_to_org';
      const f = toClub ? ON_REQUEST_FILING : TEAM_SUPPORT_FILING;
      schedule(toClub ? 'in' : 'out', f, null, r.amount);
      pushDetail('scheduled', f, null, {
        // A request's words are its team's: outside the reader's groups, only that a team asked.
        id: r.id, description: inScope(scope, r.teamId) ? `${r.description} · ${r.teamName}` : OUTSIDE_YOUR_GROUPS_WORD, amount: r.amount,
        note: accepted ? REQUEST_STATUS_WORD.accepted : `Asked ${formatStoredDate(r.createdOn, { withYear: false })} · waiting for your answer`,
      });
    }
  }

  // ── Months ────────────────────────────────────────────────────────────────────────────────
  const revenueLines = withScheduledRows(gridLinesOf(statement.revenue, lines), scheduledFilings);
  const expenseLines = withScheduledRows(gridLinesOf(statement.expenses, lines), scheduledFilings);
  const revenueGrid = sortGrid(buildMonthGrid({ lines: revenueLines, actuals: actualIn, scheduled: scheduledIn, todayMonth, months, truncated: false }), categoryOrder);
  const monthGrid = sortGrid(buildMonthGrid({ lines: expenseLines, actuals: actualOut, scheduled: scheduledOut, todayMonth, months, truncated: false }), categoryOrder);

  const linesByMonth = new Map<string, ClubBookLineFacts[]>();
  for (const l of bookLines) {
    const m = monthKeyOf(l.entryDate);
    if (m) linesByMonth.set(m, [...(linesByMonth.get(m) ?? []), l]);
  }
  const otherFor = (lens: 'actual' | 'scheduled'): OtherBooksMonth[] => months.map(m => {
    const mv = otherBooksMovement(linesByMonth.get(m) ?? [], lens);
    return { month: m, ...mv, net: netForYear(mv.moneyIn, mv.moneyOut) };
  });
  const otherBooks = {
    budget: months.map(m => ({ month: m, moneyIn: 0, moneyOut: 0, net: 0 })),
    scheduled: otherFor('scheduled'),
    actual: otherFor('actual'),
  };
  const flow = (lens: 'budget' | 'scheduled' | 'actual') =>
    clubCashFlow(months, revenueGrid, monthGrid, otherBooks[lens], lens, input.openingBalance, cashOnHand);

  const bookOf = new Map(counted.map(l => [l.ledgerId, { kind: l.bookKind, name: l.bookName }]));
  const revenueByBook = [...collectedByBook(counted)].map(([ledgerId, amount]) => ({ ledgerId, ...bookOf.get(ledgerId)!, amount }));

  return {
    year, today, statement, lineSources, lineBooks, revenueByBook, band,
    headroom: headroom(report.expenses.budgeted, band.spent.amount),
    toDate: { revenuePlanned: sumBudgetedOn(report.revenue, today), expensesPlanned: sumBudgetedOn(report.expenses, today) },
    pending,
    months: {
      months, todayMonth,
      monthGrid, revenueGrid, returnedGrid: emptyGrid(months), spendingGrid: monthGrid,
      cellDetails, cashOnHand, openingBalance: input.openingBalance, openingBalanceFrom: null,
      otherBooks, balances: { budget: flow('budget'), scheduled: flow('scheduled'), actual: flow('actual') },
    },
  };
}

function sumBudgetedOn(section: ReportSection, today: string): number {
  return sumMoney(section.categories.flatMap(c => c.items).map(it => ({ amount: budgetedOn('todate', it.budgeted, it.periods, today) })));
}

// ══ THE BOARD SUMMARY (the Overview tab, Ask 1) ════════════════════════════════════════════════

export interface SummaryTeamInput {
  teamId: string;
  teamName: string;
  groupName: string | null;
  isArchived: boolean;
  /** Where the team sits in the one order (Team Structure Stage 3b, `readTeamPlaces`). Absent: by its name alone. */
  place?: TeamPlace;
}

/** A summary team's place; one read without the server's (a test, the sample file) sits by its name alone. */
export function summaryPlaceOf(t: Pick<SummaryTeamInput, 'teamName' | 'place'>): TeamPlace {
  return t.place ?? placeByName(t.teamName);
}

/** What the summary reads of a request: whose, whether it waits, how much, and whether it holds a payout. */
export interface SummaryRequest { teamId: string; status: string; amount: number; holdingPayout?: boolean }

export interface SummaryTeamRow extends SummaryTeamInput {
  /** The year's (the year rule): its allocations' shares, collected and outstanding. */
  allocated: number;
  collected: number;
  outstanding: number;
  overdue: CountAndAmount;
  sent: CountAndAmount;
  requestsWaiting: CountAndAmount;
  holdingPayout: boolean;
  /** The coach's own Cash on hand — read, labelled, never added into a club figure (D1, Ask 4e). */
  cash: TeamCashHeld;
  /** What each EARLIER year still owes (Club Accounting · Teams, Ask 8 — any earlier year, closed or not): a line under the
   *  row's Outstanding, never added into it. */
  earlier: EarlierYearLine[];
}

export interface BoardSummary {
  year: FiscalYear;
  today: string;
  /** Where the club stands today (none of the three depends on the year). */
  position: {
    cashOnHand: number;
    pending: { count: number; moneyIn: number; moneyOut: number };
    /** `lateTeams`: how many teams have money late, counted over the same installments (every year) — the Overview's
     *  teams card (Club Accounting · Teams, correction C1). */
    owedByTheTeams: {
      amount: number; overdue: CountAndAmount; sent: CountAndAmount; lateTeams: number;
      /** Of `amount` (every year), what is from a year before TODAY's (13e B5) — the caption's "$1,200.00 of it from
       *  2025–26". Today's year, not the year on screen: the figure is today's, whatever year is picked. */
      carried: CarriedIn | null;
    };
    /** `teams`: how many teams have a request waiting (the teams card). */
    waitingOnYou: CountAndAmount & { holdingPayout: number; teams: number };
  };
  /** The year against the budget — READ from Budget vs. Actual's report, never computed again. */
  againstBudget: {
    revenue: { planned: number; plannedToDate: number; actual: number };
    /** What Revenue's Actual includes from the books beside the General ledger (Stage 13d-5): house league's fees (every
     *  season's book, summed) and each tournament's book — the report's own `revenueByBook`, never typed. */
    revenueIncludes: { leagueFees: number; tournaments: { name: string; amount: number }[] };
    /** From the teams, split: what the allocations brought in and what came on request — and its plan (the allocations). */
    fromTheTeams: { planned: number; allocations: number; onRequest: number };
    expenses: { planned: number; plannedToDate: number; actual: number };
    paidToTeamsOnRequest: number;
    /** What the year's plan sets aside for requests paid to teams (Team support › Paid to teams on request). */
    paidToTeamsOnRequestPlanned: number;
    offPlan: number;
    net: { planned: number; actual: number };
    headroom: number;
  };
  /** In the one order (Team Structure Stage 3b, ruling ag: Accounting's A to Z went, and the export follows the screen). */
  teams: SummaryTeamRow[];
  /** The order ran its age and label steps (the club checked its age groups and the read answered). */
  ordered?: boolean;
  /** The club's levels in its order (the reader's own when limited): the Level pill's choices and "No level". */
  levels?: PlaceLevel[];
  /** The teams' cash, in its own band — never the club's money. */
  teamsCash: { total: number; teamCount: number };
  books: ClubBook[];
}

/** The Actual (or the plan, `of: 'budgeted'`) of one statement row — or, with `itemId: null`, of a category's
 *  rows other than On request. READ from the statement, never worked out again. */
function itemActual(section: ReportSection, categoryId: string, itemId: string | null, of: 'actual' | 'budgeted' = 'actual'): number {
  const cat: CategoryRow | undefined = section.categories.find(c => c.categoryId === categoryId);
  if (!cat) return 0;
  return sumMoney(cat.items.filter(i => (itemId === null ? i.itemId !== ON_REQUEST_FILING.itemId : i.itemId === itemId))
    .map(i => ({ amount: of === 'actual' ? i.actual : (i.inPlan ? i.budgeted : 0) })));
}

/** Each team's bill with the year it counts in (the year rule) — what `earlierYearLines` reads. */
function billsByYear(allocations: readonly ClubAllocationFacts[], setting: FiscalSetting): YearBill[] {
  return allocations.flatMap(a => {
    const y = fiscalYearOf(allocationYearKey(a, setting), setting);
    return a.splits.map(sp => ({ year: { key: y.key, name: y.name }, teamId: sp.teamId, installments: sp.installments }));
  });
}

/** What a year's Revenue includes from the books beside the General ledger — house league's fees (every season's book,
 *  summed) and each tournament's book. ONE definition for the Overview's year line and the closed year's year-end file
 *  (13e-6 A), read from the report's own `revenueByBook`, never typed. */
export function revenueIncludesOf(report: Pick<ClubReport, 'revenueByBook'>): { leagueFees: number; tournaments: { name: string; amount: number }[] } {
  return {
    leagueFees: sumMoney(report.revenueByBook.filter(b => b.kind === 'league_season')),
    tournaments: report.revenueByBook.filter(b => b.kind === 'tournament' && Math.abs(b.amount) > 0.005)
      .map(b => ({ name: b.name, amount: b.amount })),
  };
}

export function buildBoardSummary(input: {
  report: ClubReport;
  /** The club's fiscal years (which year each team's allocations count in). */
  setting: FiscalSetting;
  /** Every allocation the club has made, limited to the reader's teams — Owed by the teams is across every year. */
  allocations: readonly ClubAllocationFacts[];
  requests: readonly SummaryRequest[];
  books: readonly ClubBook[];
  teams: readonly SummaryTeamInput[];
  teamCash: readonly TeamCashHeld[];
  /** The one order's age and label steps run (Team Structure Stage 3b). */
  ordered?: boolean;
  levels?: readonly PlaceLevel[];
}): BoardSummary {
  const { report, allocations, requests, books, teams, teamCash } = input;
  const { year, today, statement } = report;
  const bills = billsByYear(allocations, input.setting);
  const todayYearKey = fiscalYearOf(today, input.setting).key;

  // "Where the club stands · today" is TODAY, whatever year is picked (3b, Ask 1): the club's books now, never
  // Budget vs. Actual's band, which on a CLOSED year reads the year's locked closing (3c, Ask 1).
  const position = {
    cashOnHand: clubCashOnHand(books),
    pending: report.pending,
    owedByTheTeams: {
      ...owedByTheTeams(allocations.flatMap(installmentsOf), today),
      lateTeams: teamsWithMoneyLate(allocations.flatMap(a => a.splits), today),
      // 13e B5: of the every-year figure, what is from a year before TODAY's — Accounting › Teams' own split, all teams.
      carried: carriedIn([...earlierYearLines(bills, todayYearKey, today).values()].flat()),
    },
    waitingOnYou: {
      ...waitingOnYou(requests),
      holdingPayout: requests.filter(r => requestWaitsOnClub(r.status) && r.holdingPayout).length,
      teams: teamsWithRequestWaiting(requests),
    },
  };

  const againstBudget = {
    revenue: { planned: statement.revenue.budgeted, plannedToDate: report.toDate.revenuePlanned, actual: statement.revenue.actual },
    revenueIncludes: revenueIncludesOf(report),
    fromTheTeams: {
      planned: itemActual(statement.revenue, FROM_THE_TEAMS_ID, null, 'budgeted'),
      allocations: itemActual(statement.revenue, FROM_THE_TEAMS_ID, null),
      onRequest: itemActual(statement.revenue, FROM_THE_TEAMS_ID, ON_REQUEST_FILING.itemId),
    },
    expenses: { planned: statement.expenses.budgeted, plannedToDate: report.toDate.expensesPlanned, actual: statement.expenses.actual },
    paidToTeamsOnRequest: itemActual(statement.expenses, TEAM_SUPPORT_FILING.categoryId, TEAM_SUPPORT_FILING.itemId),
    paidToTeamsOnRequestPlanned: itemActual(statement.expenses, TEAM_SUPPORT_FILING.categoryId, TEAM_SUPPORT_FILING.itemId, 'budgeted'),
    offPlan: report.band.offPlan,
    net: { planned: statement.net.budgeted, actual: statement.net.actual },
    headroom: report.headroom,
  };

  // Each team's share of the year's allocations, and its requests — grouped once, not per team.
  const yearSplits = new Map<string, ClubAllocationFacts['splits']>();
  for (const a of allocations) {
    if (!allocationInYear(a, year, input.setting)) continue;
    for (const s of a.splits) yearSplits.set(s.teamId, [...(yearSplits.get(s.teamId) ?? []), s]);
  }
  const requestsBy = new Map<string, SummaryRequest[]>();
  for (const r of requests) requestsBy.set(r.teamId, [...(requestsBy.get(r.teamId) ?? []), r]);
  const cashByTeam = new Map(teamCash.map(t => [t.teamId, t]));
  const earlier = earlierYearLines(bills, year.key, today);

  const rows: SummaryTeamRow[] = teams.map(t => {
    const mine = yearSplits.get(t.teamId) ?? [];
    const f = clubBillFigures(mine.flatMap(s => s.installments), today);
    const theirs = requestsBy.get(t.teamId) ?? [];
    return {
      ...t,
      // A team's Allocated reads billed less credited (Stage 11d). Money the club owes or paid back comes off the
      // LINE's figure only (`lineAllocated`), never a team's.
      allocated: sumMoney(mine.flatMap(x => [{ amount: x.amount }, { amount: -x.credited }])),
      collected: f.collected,
      outstanding: f.outstanding,
      overdue: f.overdue,
      sent: f.sent,
      requestsWaiting: waitingOnYou(theirs),
      holdingPayout: theirs.some(r => requestWaitsOnClub(r.status) && r.holdingPayout),
      cash: cashByTeam.get(t.teamId) ?? { teamId: t.teamId, cash: null, season: null },
      earlier: earlier.get(t.teamId) ?? [],
    };
  });
  // The one order (Team Structure Stage 3b, rulings ag and al): the screen's order, and the files', replacing "late first".
  const ordered = input.ordered === true;

  return {
    year, today, position, againstBudget,
    teams: orderTeams(rows, summaryPlaceOf, ordered),
    ordered,
    levels: [...(input.levels ?? [])],
    teamsCash: teamsCashOf(rows),
    books: [...books],
  };
}

/** The teams' cash band over some teams' rows — the summary's, and the Teams tab's over the teams a Group filter shows:
 *  their total, and how many of them have a figure to read. */
export function teamsCashOf(rows: readonly Pick<SummaryTeamRow, 'cash'>[]): BoardSummary['teamsCash'] {
  return { total: teamsCashTotal(rows.map(r => r.cash)), teamCount: rows.filter(r => r.cash.cash != null).length };
}

// ══ EXPORTS — the shape on screen, the notes carried (the coach's rule; session 2 writes the files) ══

export const STATEMENT_EXPORT_COLUMNS = [
  { label: 'Section', key: 'section', format: 'text' as const },
  { label: 'Category', key: 'category', format: 'text' as const },
  { label: 'Line', key: 'line', format: 'text' as const },
  { label: 'Budgeted', key: 'budgeted', format: 'currency' as const },
  { label: 'Actual', key: 'actual', format: 'currency' as const },
  { label: 'Variance', key: 'variance', format: 'currency' as const },
];

/**
 * The Statement as rows, in reading order: each category then its lines, each band closed by its
 * total, the year's net last. `budgeted` is blank on an off-plan line (the screen's amber dash).
 */
export function statementExportRows(report: Pick<ClubReport, 'statement' | 'year'>): Record<string, string | number | null>[] {
  const rows: Record<string, string | number | null>[] = [];
  const band = (name: string, s: ReportSection, totalWord: string) => {
    for (const c of s.categories) {
      rows.push({ section: name, category: c.categoryName, line: '', budgeted: c.inPlan ? c.budgeted : null, actual: c.actual, variance: c.variance });
      for (const i of c.items) {
        rows.push({ section: name, category: c.categoryName, line: i.itemName, budgeted: i.inPlan ? i.budgeted : null, actual: i.actual, variance: i.variance });
      }
    }
    rows.push({ section: name, category: totalWord, line: '', budgeted: s.budgeted, actual: s.actual, variance: s.variance });
  };
  band('Revenue', report.statement.revenue, PLAN_LADDER_LABEL.totalRevenue);
  band('Expenses', report.statement.expenses, PLAN_LADDER_LABEL.totalExpenses);
  const n = report.statement.net;
  rows.push({ section: '', category: netForYearWord(report.year.name), line: '', budgeted: n.budgeted, actual: n.actual, variance: n.variance });
  return rows;
}

/** The Teams export's and the board report's columns (Team Structure Stage 3b, ruling al and build call 3b-2): the team's
 *  full name, its Level and Age group, the figures, and Overdue beside Outstanding. */
export const BOARD_TEAMS_EXPORT_COLUMNS = [
  { label: TEAM_LIST_WORDS.thTeam, key: 'team', format: 'text' as const },
  { label: TEAM_LIST_WORDS.thLevel, key: 'level', format: 'text' as const },
  { label: TEAM_LIST_WORDS.thAgeGroup, key: 'ageGroup', format: 'text' as const },
  { label: 'Allocated', key: 'allocated', format: 'currency' as const },
  { label: 'Collected', key: 'collected', format: 'currency' as const },
  { label: 'Outstanding', key: 'outstanding', format: 'currency' as const },
  { label: TEAM_LIST_WORDS.thOverdue, key: 'overdue', format: 'currency' as const },
  { label: 'Requests waiting', key: 'requests', format: 'number' as const },
  { label: `Cash on hand · ${HELD_BY_THE_TEAM_WORD.toLowerCase()}`, key: 'cash', format: 'currency' as const },
];

/** Before the club checks its age groups: no Age group column (ruling ah). A CONSTANT, not a fresh filter: the PDF picks its
 *  page shape by the columns' identity (`REPORT_SHAPES`, lib/coach-money-exports.ts), so both lists are registered there. */
export const BOARD_TEAMS_EXPORT_COLUMNS_UNCHECKED = BOARD_TEAMS_EXPORT_COLUMNS.filter(c => c.key !== 'ageGroup');

/** The columns for this summary. */
export function boardTeamsExportColumns(summary: Pick<BoardSummary, 'ordered'>): typeof BOARD_TEAMS_EXPORT_COLUMNS {
  return summary.ordered ? BOARD_TEAMS_EXPORT_COLUMNS : BOARD_TEAMS_EXPORT_COLUMNS_UNCHECKED;
}

/** The board report's teams table, in the screen's order: the team's cash labelled exactly as on screen; its total row says
 *  it is not the club's (D1, Ask 4e) and the club's own totals never include it. */
export function boardTeamsExportRows(summary: Pick<BoardSummary, 'teams' | 'teamsCash' | 'ordered' | 'levels'>): Record<string, string | number | null>[] {
  // "No level" only for a club that has levels (a club with none has no Level to say).
  const hasLevels = (summary.levels?.length ?? 0) > 0;
  const rows: Record<string, string | number | null>[] = summary.teams.map(t => {
    const p = t.place;
    return {
      team: t.teamName,
      level: p ? p.level?.name ?? (hasLevels ? TEAM_STRUCTURE_WORDS.noLevel : '') : t.groupName ?? '',
      ageGroup: summary.ordered ? p?.age?.name ?? TEAM_STRUCTURE_WORDS.ageNotSet : '',
      allocated: t.allocated, collected: t.collected, outstanding: t.outstanding, overdue: t.overdue.amount,
      requests: t.requestsWaiting.count, cash: t.cash.cash,
    };
  });
  const total = (pick: (t: SummaryTeamRow) => number) => sumMoney(summary.teams.map(t => ({ amount: pick(t) })));
  rows.push({
    team: 'The teams', level: '', ageGroup: '',
    allocated: total(t => t.allocated), collected: total(t => t.collected), outstanding: total(t => t.outstanding),
    overdue: total(t => t.overdue.amount),
    requests: summary.teams.reduce((n, t) => n + t.requestsWaiting.count, 0), cash: null,
  });
  rows.push({
    team: TEAMS_CASH_TOTAL_WORD, level: '', ageGroup: '', allocated: null, collected: null, outstanding: null, overdue: null,
    requests: null, cash: summary.teamsCash.total,
  });
  return rows;
}
