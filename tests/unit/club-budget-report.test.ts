import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildBoardSummary, buildClubPlan, buildClubReport, withPeriodViews, fileClubLine, loopIndex,
  statementExportRows, boardTeamsExportRows, allocationInYear,
  FROM_THE_TEAMS_ID, NOT_FILED_ID, ON_REQUEST_ID, TEAM_SUPPORT_WORD_IDS,
  type ClubAllocationFacts, type ClubBook, type ClubBookLineFacts, type ClubPlanLineFacts, type ClubRequestFacts,
  type ClubReport,
} from '../../lib/club-budget-report.ts';
import { fileLine, ledgerCategory, ledgerFiling } from '../../lib/club-ledger.ts';
import { FROM_THE_TEAMS_WORD, NOT_FILED_WORD } from '../../lib/club-money-words.ts';
import {
  lineAllocated, notAllocated, openingBalance, clubCashOnHand, waitingOnYou, headroom, otherBooksMovement,
} from '../../lib/club-money-figures.ts';
import { fiscalYearOf, fiscalYearOptions, type FiscalSetting } from '../../lib/club-fiscal-year.ts';

/**
 * Club Tier Stage 3b — the club's year, assembled (lib/club-budget-report.ts) over the definitions
 * (lib/club-money-figures.ts). Each `it` names the ruling it pins (owner, 2026-10-06, Asks 1–5).
 */

const TODAY = '2026-09-30';
/** A January club with no fiscal-year rows: every year is the calendar year, exactly as before Stage 3c. */
const JAN: FiscalSetting = { firstMonth: 1, rows: [] };
const YEAR = fiscalYearOf('2026-06-01', JAN);
const yearOf = (n: number) => fiscalYearOf(`${n}-06-01`, JAN);
const DIAMOND = { categoryId: 'cat-fields', categoryName: 'Field & facilities', itemId: 'item-diamond', itemName: 'Diamond permits' };
const INSURANCE = { categoryId: 'cat-ins', categoryName: 'Insurance', itemId: 'item-ins', itemName: 'Club insurance' };
const EVENTS = { categoryId: 'cat-events', categoryName: 'Events', itemId: 'item-banquet', itemName: 'Year-end banquet deposit' };
const SPONSOR = { categoryId: 'cat-sponsor', categoryName: 'Sponsorship', itemId: 'item-sponsor', itemName: 'Club sponsors' };

function planLine(id: string, word: typeof DIAMOND, total: number, over: Partial<ClubPlanLineFacts> = {}): ClubPlanLineFacts {
  return {
    id, ...word, direction: 'out', totalAmount: total, description: word.itemName, notes: null,
    sortOrder: 0, updatedAt: '2026-01-05T12:00:00Z', periods: [], ...over,
  };
}

let n = 0;
function line(over: Partial<ClubBookLineFacts>): ClubBookLineFacts {
  n++;
  return {
    id: `line-${n}`, ledgerId: 'general', bookKind: 'org', bookName: 'General', entryDate: '2026-05-01',
    description: 'A line', amount: 100, entryType: 'expense', status: 'posted', category: null,
    sourceModule: null, sourceEntityId: null, linkedEntryId: null, partnerKind: null,
    budgetCategoryId: null, budgetCategoryName: null, budgetItemId: null, budgetItemName: null, ...over,
  };
}
const filed = (w: typeof DIAMOND) => ({ budgetCategoryId: w.categoryId, budgetCategoryName: w.categoryName, budgetItemId: w.itemId, budgetItemName: w.itemName });

function allocation(id: string, over: Partial<ClubAllocationFacts> & { shares?: number[]; due?: string; paid?: boolean[] } = {}): ClubAllocationFacts {
  const shares = over.shares ?? [600, 600];
  return {
    id, description: `Allocation ${id}`, createdOn: '2026-03-01', sourceBudgetLineId: 'line-diamond', lineYearKey: YEAR.key,
    splits: shares.map((amount, i) => ({
      id: `${id}-s${i}`, teamId: `team-${i}`, teamName: `Team ${i}`, amount, credited: 0,
      installments: [{
        id: `${id}-i${i}`, installmentNumber: 1, amount, credited: 0, dueDate: over.due ?? '2026-05-15',
        paidAt: over.paid?.[i] ? '2026-05-10T12:00:00Z' : null, paidOn: over.paid?.[i] ? '2026-05-10' : null,
        sentAt: null, sentOn: null, accountingEntryId: over.paid?.[i] ? `${id}-team-half-${i}` : null,
      }],
    })),
    ...over,
  };
}

const books: ClubBook[] = [
  { id: 'general', kind: 'org', name: 'General', balance: 5000 },
  { id: 'harvest', kind: 'tournament', name: 'Harvest Classic', balance: 1440 },
];

function report(over: Partial<Parameters<typeof buildClubReport>[0]> = {}): ClubReport {
  // The pending caption reads every date; by default, the pending lines among the year's.
  const pendingLines = (over.bookLines ?? []).filter(l => l.status === 'pending');
  return buildClubReport({
    year: YEAR, setting: JAN, today: TODAY,
    lines: [planLine('line-diamond', DIAMOND, 14000)],
    allocations: [], requests: [], bookLines: [], pendingLines, books, openingBalance: 4000,
    categoryOrder: { 'cat-fields': 2, 'cat-ins': 7, 'cat-events': 6, 'cat-sponsor': 10, [TEAM_SUPPORT_WORD_IDS.categoryId]: 11 },
    ...over,
  });
}

const statementRow = (r: ClubReport, side: 'revenue' | 'expenses', categoryId: string, itemId: string | null) =>
  r.statement[side].categories.find(c => c.categoryId === categoryId)?.items.find(i => i.itemId === itemId);

describe('an Actual is matched to the plan by WORD (Ask 4a — the coach\'s rule, not a line)', () => {
  it('a line filed under a planned word is that line\'s Actual', () => {
    const r = report({ bookLines: [line({ amount: 5300, ...filed(DIAMOND) }), line({ amount: 5250, ...filed(DIAMOND) })] });
    const row = statementRow(r, 'expenses', DIAMOND.categoryId, DIAMOND.itemId)!;
    assert.equal(row.budgeted, 14000);
    assert.equal(row.actual, 10550);
    assert.equal(row.inPlan, true);
    assert.equal(row.variance, 3450, 'under plan on a cost is good news, positive');
  });
  it('a word the year\'s plan has no line for is off-plan, and so is a line filed to no word ("Not filed")', () => {
    const r = report({ bookLines: [line({ amount: 500, ...filed(EVENTS) }), line({ amount: 180 })] });
    assert.equal(statementRow(r, 'expenses', EVENTS.categoryId, EVENTS.itemId)!.inPlan, false);
    const notFiled = r.statement.expenses.categories.find(c => c.categoryId === NOT_FILED_ID)!;
    assert.equal(notFiled.categoryName, 'Not filed');
    assert.equal(notFiled.actual, 180);
    assert.equal(r.band.offPlan, 680, 'Off-plan = the off-plan words + Not filed');
  });
  it('"Not filed" closes the Expenses band; the library\'s order before it', () => {
    const r = report({ bookLines: [line({ amount: 180 }), line({ amount: 500, ...filed(EVENTS) }), line({ amount: 100, ...filed(INSURANCE) })] });
    const ids = r.statement.expenses.categories.map(c => c.categoryId);
    assert.equal(ids[ids.length - 1], NOT_FILED_ID);
    assert.ok(ids.indexOf(DIAMOND.categoryId) < ids.indexOf(EVENTS.categoryId) && ids.indexOf(EVENTS.categoryId) < ids.indexOf(INSURANCE.categoryId));
  });
});

describe('the money loop\'s own lines file themselves, never by a word (Ask 4a)', () => {
  const alloc = allocation('a1', { shares: [600, 600], paid: [true, false] });
  const toClub: ClubRequestFacts = { id: 'req-in', teamId: 'team-0', teamName: 'Team 0', requestType: 'payment_to_org', status: 'approved', amount: 430, description: 'Gate share', createdOn: '2026-06-01', accountingEntryId: 'req-in-team-half' };
  const toTeam: ClubRequestFacts = { id: 'req-out', teamId: 'team-1', teamName: 'Team 1', requestType: 'charge_to_org', status: 'approved', amount: 420, description: 'Provincials', createdOn: '2026-08-01', accountingEntryId: 'req-out-club-half' };
  const received = line({ id: 'recv', amount: 600, entryType: 'transfer_in', category: 'rep_allocation', sourceModule: 'rep_allocation_installment', sourceEntityId: 'a1-i0', partnerKind: 'team', ...filed(DIAMOND) });
  const oldReceived = line({ id: 'recv-old', amount: 600, entryType: 'transfer_in', category: 'rep_allocation', linkedEntryId: 'a1-team-half-0', partnerKind: 'team' });
  const onRequest = line({ id: 'onreq', amount: 430, entryType: 'transfer_in', category: 'team_payment_to_org', sourceModule: 'rep_payment_request', sourceEntityId: 'req-in', partnerKind: 'team' });
  const paidToTeam = line({ id: 'req-out-club-half', amount: 420, entryType: 'transfer_out', category: 'team_charge_to_org', partnerKind: 'team' });

  it('an allocation received is "From the teams", under its allocation — even if a word rode along', () => {
    const f = fileClubLine(received, loopIndex([alloc], []));
    assert.deepEqual([f.filing.categoryId, f.filing.itemId, f.source?.kind], [FROM_THE_TEAMS_ID, 'a1', 'allocation']);
  });
  it('a line written before 3a finds its installment through the team half it is linked to', () => {
    const f = fileClubLine(oldReceived, loopIndex([alloc], []));
    assert.equal(f.filing.itemId, 'a1');
  });
  it('money received on request is "From the teams › On request"; a request paid to a team is "Team support › Paid to teams on request"', () => {
    const idx = loopIndex([], [toClub, toTeam]);
    const on = fileClubLine(onRequest, idx).filing;
    assert.deepEqual([on.categoryId, on.itemId], [FROM_THE_TEAMS_ID, ON_REQUEST_ID]);
    const out = fileClubLine(paidToTeam, idx);
    assert.deepEqual([out.filing.categoryId, out.filing.itemId, out.source?.kind], [TEAM_SUPPORT_WORD_IDS.categoryId, TEAM_SUPPORT_WORD_IDS.itemId, 'request']);
  });
  it('the Statement counts each loop line once: From the teams = received + on request; Team support = paid to teams', () => {
    const r = report({ allocations: [alloc], requests: [toClub, toTeam], bookLines: [received, onRequest, paidToTeam] });
    const fromTeams = r.statement.revenue.categories.find(c => c.categoryId === FROM_THE_TEAMS_ID)!;
    assert.equal(fromTeams.actual, 1030);
    assert.equal(statementRow(r, 'revenue', FROM_THE_TEAMS_ID, 'a1')!.budgeted, 1200, 'Budgeted = the allocation drawn from the year\'s line');
    assert.equal(statementRow(r, 'expenses', TEAM_SUPPORT_WORD_IDS.categoryId, TEAM_SUPPORT_WORD_IDS.itemId)!.actual, 420);
    assert.equal(r.lineSources.recv.kind, 'allocation');
    assert.equal(r.band.collected.amount, r.statement.revenue.actual, 'the band\'s Collected IS Total revenue\'s Actual');
    assert.equal(r.band.spent.amount, r.statement.expenses.actual, 'Spent IS Total expenses\' Actual');
  });
  it('From the teams is revenue, so it is never off-plan; a request paid to a team with no plan line is', () => {
    const r = report({ allocations: [alloc], requests: [toTeam], bookLines: [received, paidToTeam] });
    assert.equal(r.band.offPlan, 420);
  });
});

describe('what counts: posted on the Club books, a transfer between the club\'s own books is not money', () => {
  it('pending and void lines count nowhere in Actual or Spent', () => {
    const r = report({ bookLines: [line({ amount: 640, status: 'pending', ...filed(DIAMOND) }), line({ amount: 99, status: 'void', ...filed(DIAMOND) })] });
    assert.equal(r.band.spent.amount, 0);
    assert.equal(r.pending.moneyOut, 640, 'a pending cheque is the caption under Cash on hand');
  });
  it('a transfer to the tournament\'s book moves nothing; a transfer to a team\'s book is spending (Not filed when made by hand)', () => {
    const own = line({ amount: 300, entryType: 'transfer_out', partnerKind: 'tournament' });
    const toTeam = line({ amount: 250, entryType: 'transfer_out', partnerKind: 'team' });
    const r = report({ bookLines: [own, toTeam] });
    assert.equal(r.band.spent.amount, 250);
  });
  it('a hosted tournament joins the Statement in Stage 7a; a house-league season in Stage 9b-2, its refunds netting the fees', () => {
    const r = report({ bookLines: [line({ amount: 1440, entryType: 'income', bookKind: 'tournament', ledgerId: 'harvest', bookName: 'Harvest' })] });
    assert.equal(r.band.collected.amount, 1440);
    // Mig 371: a house-league line carries its season's word; a refund is its own line out that NETS the fees row.
    const word = { budgetCategoryId: 'hl-fees', budgetCategoryName: 'House league registration fees', budgetItemId: 'hl-2026', budgetItemName: 'Dev House League 2026' };
    const house = report({ bookLines: [
      line({ amount: 150, entryType: 'income', bookKind: 'league_season', ledgerId: 'spring', bookName: 'Spring', sourceModule: 'league_registration', ...word }),
      line({ amount: 150, entryType: 'income', bookKind: 'league_season', ledgerId: 'spring', bookName: 'Spring', sourceModule: 'league_registration', ...word }),
      line({ amount: 150, entryType: 'expense', bookKind: 'league_season', ledgerId: 'spring', bookName: 'Spring', sourceModule: 'league_registration', ...word }),
    ] });
    assert.equal(house.band.collected.amount, 150, 'two fees in, one refunded: Collected is net');
    assert.equal(house.band.spent.amount, 0, 'a fee refund is never spending');
    const fees = house.statement.revenue.categories.find(c => c.categoryId === 'hl-fees');
    assert.equal(fees?.actual, 150);
    assert.equal(fees?.items.find(i => i.itemId === 'hl-2026')?.actual, 150);
    assert.ok(!house.statement.expenses.categories.some(c => c.categoryId === 'hl-fees'), 'the refund is no expense row');
    assert.equal(house.statement.revenue.actual, house.band.collected.amount);
  });
});

describe('the plan: Allocated, Not allocated, From the teams (C11, Ask 4b)', () => {
  const lines = [planLine('line-diamond', DIAMOND, 14000), planLine('line-sponsor', SPONSOR, 5000, { direction: 'in' })];
  const a1 = allocation('a1', { shares: [6075, 6075], paid: [true, true] });
  const a2 = allocation('a2', { shares: [925, 925] });
  it('a line carries any number of allocations; Allocated is every one\'s shares added up', () => {
    assert.equal(lineAllocated('line-diamond', [a1, a2].map(a => ({ sourceBudgetLineId: a.sourceBudgetLineId, splits: a.splits })), []), 14000);
    const plan = buildClubPlan({ year: YEAR, today: TODAY, lines, allocations: [a1, a2], moneyBack: [], categoryOrder: {}, openingBalance: 0 });
    const row = plan.expenses.categories[0].lines[0];
    assert.deepEqual([row.allocated, row.notAllocated, row.collected, row.allocations.length], [14000, 0, 12150, 2]);
  });
  it('money the club owes back, or has paid back, comes off the line it is filed on (Stage 5 R5, owner 2026-12-01)', () => {
    // A paid-up team gives $150 of time away: the taker's new bill goes on the line, the giver is owed it.
    const take = allocation('take', { shares: [150] });
    const back = (status: string, budgetLineId = 'line-diamond') => ({ budgetLineId, status, amount: 150, owedFrom: '2026-03-01T12:00:00+00:00', lineClosedAt: null as string | null });
    const read = (moneyBack: ReturnType<typeof back>[]) => {
      const plan = buildClubPlan({ year: YEAR, today: TODAY, lines, allocations: [a1, take], moneyBack, categoryOrder: {}, openingBalance: 0 });
      const row = plan.expenses.categories[0].lines[0];
      return [row.allocated, row.notAllocated, plan.expenses.allocated, plan.revenue.fromTheTeams.planned];
    };
    assert.deepEqual(read([]), [12300, 1700, 12300, 12300]);
    // Owed and paid read alike, so recording the payment moves nothing. From the teams stays as billed.
    assert.deepEqual(read([back('accepted')]), [12150, 1850, 12150, 12300]);
    assert.deepEqual(read([back('approved')]), [12150, 1850, 12150, 12300]);
    // An unanswered ask, one a credit settled whole, a declined or reversed one, and another line's: not taken off.
    for (const s of ['pending', 'credited', 'denied', 'reversed']) assert.deepEqual(read([back(s)]), read([]), s);
    assert.deepEqual(read([back('accepted', 'line-other')]), read([]));
    // A closed year reads as it closed (owner 2026-12-01): only money owed by the close comes off.
    const shut = (owedFrom: string) => ({ ...back('accepted'), owedFrom, lineClosedAt: '2027-01-15T09:00:00.5+00:00' });
    assert.deepEqual(read([shut('2027-01-15T09:00:00.4+00:00')]), read([back('accepted')]));
    assert.deepEqual(read([shut('2027-01-15T09:00:00.6+00:00')]), read([]));
    assert.deepEqual(read([{ ...shut('2027-02-01T00:00:00+00:00'), status: 'approved' }]), read([]), 'paid after the close, owed after it');
  });
  it('Not allocated is Planned − Allocated, never below zero (a line billed above its total before the floor reads $0)', () => {
    assert.equal(notAllocated(14000, 12150), 1850);
    assert.equal(notAllocated(6000, 6750), 0);
  });
  it('From the teams is never stored: it is the year\'s allocations, dated by their installments, and a money-in line bills nobody', () => {
    const plan = buildClubPlan({ year: YEAR, today: TODAY, lines, allocations: [a1], moneyBack: [], categoryOrder: {}, openingBalance: 21762 });
    assert.equal(plan.revenue.fromTheTeams.planned, 12150);
    assert.deepEqual(plan.revenue.fromTheTeams.periods.map(p => p.date), ['2026-05-15', '2026-05-15']);
    const sponsor = plan.revenue.categories[0].lines[0];
    assert.equal(sponsor.allocated, null, 'a revenue line has no Allocated');
    assert.equal(plan.revenue.total, 17150);
    assert.equal(plan.closingBalance, 21762 + 17150 - 14000, 'the plan closes on opening + net');
  });
  it('By period: the coach\'s own period view fed the plan; From the teams lands on its due months', () => {
    const plan = buildClubPlan({ year: YEAR, today: TODAY, lines, allocations: [a1], moneyBack: [], categoryOrder: {}, openingBalance: 0 });
    const { months, quarters } = withPeriodViews(plan, lines, {}).periodView;
    // The year's twelve months, always — the club's plan opens on its first day whatever is dated.
    assert.deepEqual(months.columns.filter(c => !c.unscheduled).map(c => c.key)[0], '2026-01');
    assert.equal(months.columns.filter(c => !c.unscheduled).length, 12);
    assert.equal(quarters.columns.filter(c => !c.unscheduled).length, 4);
    // From the teams is the lead revenue row, in the month its installments fall due.
    assert.equal(months.installments?.cells['2026-05'], 12150);
    assert.equal(months.installments?.total, plan.revenue.fromTheTeams.planned);
    // Both granularities close where the List closes.
    assert.equal(months.balance.seasonClosing, plan.closingBalance);
    assert.equal(quarters.balance.seasonClosing, plan.closingBalance);
    assert.equal(months.revenueTotals?.total, plan.revenue.total);
    assert.equal(months.expenseTotals.total, plan.expenses.total);
  });
});

describe('a team outside the reader\'s groups is counted, never named (B11, as 3a\'s reads; found by /review)', () => {
  const lines = [planLine('line-diamond', DIAMOND, 14000)];
  const a1 = allocation('a1', { shares: [600, 600] });
  const scope = new Set(['team-0']);
  it('the plan: an allocation names only the reader\'s teams and counts the rest; its figures stay the club\'s', () => {
    const plan = buildClubPlan({ year: YEAR, today: TODAY, lines, allocations: [a1], moneyBack: [], categoryOrder: {}, openingBalance: 0, scope });
    const row = plan.expenses.categories[0].lines[0];
    assert.deepEqual([row.allocations[0].teamNames, row.allocations[0].otherTeams, row.allocated], [['Team 0'], 1, 1200]);
  });
  it('Scheduled: the other team\'s installment and request are there in the figures, without its name or its words', () => {
    const asked: ClubRequestFacts = { id: 'w9', teamId: 'team-1', teamName: 'Team 1', requestType: 'charge_to_org', status: 'pending', amount: 80, description: 'Hotel in Barrie', createdOn: TODAY, accountingEntryId: null };
    const r2 = report({ lines, allocations: [a1], requests: [asked], scope });
    const items = Object.values(r2.months.cellDetails).flat();
    assert.ok(items.some(d => d.description === 'Allocation a1 · Team 0'));
    assert.ok(items.some(d => d.description === 'Allocation a1 · A team outside your groups'));
    assert.ok(!items.some(d => /Team 1|Hotel in Barrie/.test(d.description)), 'never the name, never the request\'s own words');
    assert.equal(r2.months.revenueGrid.totals.total.scheduled, 1200, 'the figures are the club\'s');
  });
});

describe('the year rule', () => {
  it('an allocation belongs to its line\'s year; one with no line to the year its first installment falls due', () => {
    assert.equal(allocationInYear(allocation('x', { lineYearKey: yearOf(2025).key }), yearOf(2025), JAN), true);
    assert.equal(allocationInYear(allocation('y', { sourceBudgetLineId: null, lineYearKey: null, due: '2027-02-01' }), yearOf(2027), JAN), true);
  });
  it('on a September fiscal year, a bill with no line counts in the fiscal year its first payment falls due in (Stage 3c)', () => {
    const SEP: FiscalSetting = { firstMonth: 9, rows: [] };
    const y = fiscalYearOf('2026-10-01', SEP);
    assert.equal(y.name, '2026–27');
    assert.equal(allocationInYear(allocation('z', { sourceBudgetLineId: null, lineYearKey: null, due: '2027-02-01' }), y, SEP), true);
    assert.equal(allocationInYear(allocation('w', { sourceBudgetLineId: null, lineYearKey: null, due: '2026-08-31' }), y, SEP), false);
  });
  it('the Year pill offers every year with a line, this year, and always the next — never two ahead', () => {
    assert.deepEqual(fiscalYearOptions(JAN, TODAY, { '2025-01-01': 3 }).map(o => o.name), ['2027', '2026', '2025']);
    assert.deepEqual(fiscalYearOptions(JAN, '2026-01-02', {}).map(o => o.name), ['2027', '2026']);
  });
});

describe('Months (Ask 5): every column opens + nets = closes; Cash closes this month on Cash on hand', () => {
  const lines = [planLine('line-diamond', DIAMOND, 14000, { periods: [{ label: 'Apr', date: '2026-04-15', amount: 7000, sortOrder: 0 }, { label: 'Jun', date: '2026-06-15', amount: 7000, sortOrder: 1 }] })];
  const a1 = allocation('a1', { shares: [600, 600], paid: [true, false], due: '2026-03-15' });
  const bookLines = [
    line({ amount: 5300, entryDate: '2026-04-14', ...filed(DIAMOND) }),
    line({ id: 'recv', amount: 600, entryDate: '2026-05-10', entryType: 'transfer_in', category: 'rep_allocation', sourceModule: 'rep_allocation_installment', sourceEntityId: 'a1-i0', partnerKind: 'team' }),
    line({ amount: 1440, entryDate: '2026-08-20', entryType: 'income', bookKind: 'tournament', ledgerId: 'harvest', bookName: 'Harvest' }),
    line({ amount: 200, entryDate: '2026-08-21', entryType: 'transfer_out', bookKind: 'tournament', ledgerId: 'harvest', partnerKind: 'org' }),
    line({ amount: 200, entryDate: '2026-08-21', entryType: 'transfer_in', partnerKind: 'tournament' }),
    line({ amount: 640, entryDate: '2026-09-30', status: 'pending', ...filed(DIAMOND) }),
  ];
  // Every book the club owns, today: 4000 opening − 5300 + 600 + 1440 = 740 (the transfer moved nothing in total).
  const cash = [{ id: 'general', kind: 'org', name: 'General', balance: -700 }, { id: 'harvest', kind: 'tournament', name: 'Harvest', balance: 1440 }];
  const r = report({ lines, allocations: [a1], bookLines, books: cash, openingBalance: 4000 });

  for (const lens of ['budget', 'scheduled', 'actual'] as const) {
    it(`${lens}: opening + net = closing in every month, and each month opens on the last one's close`, () => {
      const rows = r.months.balances[lens].rows;
      rows.forEach((row, i) => {
        assert.equal(Math.round((row.opening + row.net) * 100), Math.round(row.running * 100), `${lens} ${row.month}`);
        if (i > 0) assert.equal(row.opening, rows[i - 1].running);
      });
    });
  }
  it('Cash: this month\'s closing equals Cash on hand to the cent, with the other books\' row in the balance', () => {
    const sept = r.months.balances.actual.rows.find(x => x.month === '2026-09')!;
    assert.equal(r.months.cashOnHand, 740);
    assert.equal(sept.running, r.months.cashOnHand);
    const aug = r.months.otherBooks.actual.find(x => x.month === '2026-08')!;
    assert.deepEqual([aug.moneyIn, aug.moneyOut], [0, 0], 'the tournament is now a club book, so it is absent from Other books');
  });
  it('Scheduled: an overdue installment stays in its due month and still counts (the coach\'s rule); a pending cheque by its date; it opens on today\'s cash', () => {
    const march = r.months.months.indexOf('2026-03');
    assert.equal(r.months.revenueGrid.totals.cells[march].scheduled, 600, 'Team 1\'s unpaid March installment');
    const sept = r.months.months.indexOf('2026-09');
    assert.equal(r.months.monthGrid.totals.cells[sept].scheduled, 640);
    assert.equal(r.months.balances.scheduled.opening, r.months.cashOnHand);
  });
  it('Scheduled is by DUE DATE in the year: last year\'s bill still owed this spring is this spring\'s money (found by /review)', () => {
    const old = allocation('old', { shares: [300], lineYearKey: yearOf(2025).key, sourceBudgetLineId: 'line-2025', due: '2026-04-01' });
    const done = allocation('done', { shares: [400], due: '2025-11-01' });
    const r2 = report({ allocations: [old, done] });
    const april = r2.months.months.indexOf('2026-04');
    assert.equal(r2.months.revenueGrid.totals.cells[april].scheduled, 300, 'a 2025 allocation\'s April 2026 installment');
    assert.equal(r2.months.revenueGrid.totals.total.scheduled, 300, 'an installment due last year stays in its own month, outside this year');
  });
  it('the pending caption is TODAY\'s — any date — and a pending transfer between the club\'s own books is not waiting money (found by /review)', () => {
    const r2 = report({
      pendingLines: [
        line({ amount: 75, entryDate: '2025-12-20', status: 'pending', ...filed(DIAMOND) }),
        line({ amount: 30, entryDate: '2026-02-02', status: 'pending', entryType: 'transfer_out', partnerKind: 'tournament' }),
      ],
    });
    assert.deepEqual([r2.pending.count, r2.pending.moneyOut], [1, 75]);
    assert.equal(r2.months.monthGrid.totals.total.scheduled, 0, 'Scheduled still reads only the year\'s dates');
  });
  it('the opening balance is worked out from the books — every club-owned book\'s posted lines before Jan 1 — never a team\'s', () => {
    assert.equal(openingBalance([
      { kind: 'org', postedIn: 30000, postedOut: 9000 },
      { kind: 'tournament', postedIn: 800, postedOut: 38 },
      { kind: 'team', postedIn: 99999, postedOut: 0 },
    ]), 21762);
  });
  it('the other books\' row reads posted lines on Pending under Scheduled, and never a Club book or a transfer between books', () => {
    const lines2 = [
      { amount: 50, entryType: 'income' as const, status: 'pending' as const, bookKind: 'league_season', partnerKind: null },
      { amount: 70, entryType: 'expense' as const, status: 'posted' as const, bookKind: 'org', partnerKind: null },
      { amount: 90, entryType: 'transfer_in' as const, status: 'posted' as const, bookKind: 'tournament', partnerKind: 'org' },
    ];
    // Since Stage 9b-2 a house-league season's book is a Club book too (its fees file on the Statement), so every book the
    // club owns is one: the other books' row reads nothing, even pending.
    assert.deepEqual(otherBooksMovement(lines2, 'actual'), { moneyIn: 0, moneyOut: 0 });
    assert.deepEqual(otherBooksMovement(lines2, 'scheduled'), { moneyIn: 0, moneyOut: 0 });
  });
});

describe('the board summary reads Budget vs. Actual, never computes it again (Ask 1)', () => {
  const a1 = allocation('a1', { shares: [600, 600], paid: [true, false], due: '2026-03-15' });
  const r = report({ allocations: [a1], bookLines: [line({ amount: 5000, ...filed(DIAMOND) })] });
  const waiting: ClubRequestFacts[] = [
    { id: 'w1', teamId: 'team-0', teamName: 'Team 0', requestType: 'payment_to_org', status: 'pending', amount: 100, description: 'x', createdOn: TODAY, accountingEntryId: null },
    { id: 'w2', teamId: 'team-1', teamName: 'Team 1', requestType: 'charge_to_org', status: 'pending', amount: 455, description: 'y', createdOn: TODAY, accountingEntryId: null },
  ];
  const s = buildBoardSummary({
    report: r, setting: JAN, allocations: [a1], requests: waiting.map((w, i) => ({ ...w, holdingPayout: i === 1 })), books,
    teams: [{ teamId: 'team-0', teamName: 'Team 0', groupName: null, isArchived: false }, { teamId: 'team-1', teamName: 'Team 1', groupName: null, isArchived: false }],
    teamCash: [{ teamId: 'team-0', cash: 1200, season: null }, { teamId: 'team-1', cash: -80, season: null }],
  });
  it('the year against the budget is the report\'s own figures', () => {
    assert.equal(s.againstBudget.expenses.actual, r.statement.expenses.actual);
    assert.equal(s.againstBudget.headroom, headroom(r.statement.expenses.budgeted, r.band.spent.amount));
    assert.equal(s.againstBudget.offPlan, r.band.offPlan);
  });
  it('position: Cash on hand is every book the club owns; Owed by the teams is Outstanding with the overdue; Waiting on you is both directions', () => {
    assert.equal(s.position.cashOnHand, clubCashOnHand(books));
    assert.deepEqual([s.position.owedByTheTeams.amount, s.position.owedByTheTeams.overdue.count], [600, 1]);
    assert.deepEqual(s.position.waitingOnYou, { ...waitingOnYou(waiting), holdingPayout: 1, teams: 2 });
  });
  it('on a CLOSED year, Where the club stands is still today: Budget vs. Actual\'s band reads the closing, the summary never does', () => {
    const closedYear = { ...YEAR, closed: { at: '2027-01-05T15:00:00Z', by: null, closingBalance: 999 }, locked: true };
    const closed = buildBoardSummary({
      report: report({ year: closedYear }), setting: JAN, allocations: [], requests: [], books, teams: [], teamCash: [],
    });
    assert.equal(report({ year: closedYear }).band.cashOnHand, 999, 'the band reads the locked closing');
    assert.equal(closed.position.cashOnHand, clubCashOnHand(books), 'the position reads the books today');
  });
  it('the teams\' cash is its own total, never in a club figure; the teams in the one order, not late first', () => {
    assert.equal(s.teamsCash.total, 1120);
    assert.equal(s.position.cashOnHand, 6440, 'the teams\' cash is not in Cash on hand');
    // Team Structure Stage 3b (ruling ag): the one order (no places here: by name), the late team marked by its Overdue column.
    assert.deepEqual(s.teams.map(t => t.teamId), ['team-0', 'team-1']);
    assert.ok(s.teams[1].overdue.count > 0, 'team 1 is the late one, shown in place');
    const exported = boardTeamsExportRows(s);
    assert.equal(exported[exported.length - 2].cash, null, 'the closing row leaves the teams\' cash blank');
    assert.equal(exported[exported.length - 1].cash, 1120);
  });
});

describe('the Overview\'s teams card counts TEAMS, every year, from the band\'s own read (Club Accounting · Teams, Ask 3, C1)', () => {
  // Team 0 owes on this year's bill AND a closed year's; team 1's only late money is the earlier year's (14U AA on dev);
  // team 2 has paid; team 3's payment is sent, not late; team 4's is covered whole by a credit.
  const thisYear = allocation('now', { shares: [300, 300, 300, 300, 300], paid: [false, true, true, false, false], due: '2026-08-01' });
  const earlier = allocation('then', { shares: [600, 600], due: '2025-07-15', lineYearKey: yearOf(2025).key });
  thisYear.splits[3].installments[0] = { ...thisYear.splits[3].installments[0], sentAt: '2026-08-02T12:00:00Z', sentOn: '2026-08-02' };
  thisYear.splits[4].installments[0] = { ...thisYear.splits[4].installments[0], credited: 300 };
  const teams = [0, 1, 2, 3, 4].map(i => ({ teamId: `team-${i}`, teamName: `Team ${i}`, groupName: null, isArchived: false }));
  const asks = [
    { teamId: 'team-0', status: 'pending', amount: 50 }, { teamId: 'team-0', status: 'accepted', amount: 20 },
    { teamId: 'team-3', status: 'pending', amount: 75 }, { teamId: 'team-2', status: 'approved', amount: 90 },
    { teamId: 'team-4', status: 'denied', amount: 10 },
  ];
  const s = buildBoardSummary({
    report: report(), setting: JAN, allocations: [thisYear, earlier], requests: asks, books, teams,
    teamCash: teams.map(t => ({ teamId: t.teamId, cash: null, season: null })),
  });
  it('a team with any overdue installment, on ANY year\'s bill, counts once — the band\'s scope, not the year\'s', () => {
    assert.equal(s.position.owedByTheTeams.lateTeams, 2, 'team 0 (two late bills, once) and team 1 (the closed year\'s only)');
    assert.equal(s.position.owedByTheTeams.overdue.count, 3, 'the band counts the installments; the card counts the teams');
    const yearRow = s.teams.find(t => t.teamId === 'team-1')!;
    assert.equal(yearRow.overdue.count, 0, 'the year\'s row for team 1 shows nothing late — the earlier year\'s line says it (C2)');
    assert.deepEqual(yearRow.earlier, [{ yearKey: yearOf(2025).key, yearName: yearOf(2025).name, amount: 600, late: true }],
      'its row carries the earlier year\'s line, red: 2025 is not closed in this club, and it still shows (owner 2026-10-16)');
  });
  it('sent is not late, received is not late, a whole credit is not late', () => {
    const only = (i: number) => buildBoardSummary({
      report: report(), setting: JAN, allocations: [{ ...thisYear, splits: [thisYear.splits[i]] }], requests: [], books, teams, teamCash: [],
    }).position.owedByTheTeams.lateTeams;
    assert.deepEqual([only(2), only(3), only(4)], [0, 0, 0]);
  });
  it('a team with a request waiting counts once; a decided request never counts', () => {
    assert.equal(s.position.waitingOnYou.teams, 2, 'team 0 (pending + accepted, once) and team 3');
    assert.equal(s.position.waitingOnYou.count, 3);
  });
  it('the counts are over what the summary is GIVEN — the server hands it the reader\'s groups only (B11)', () => {
    const scoped = buildBoardSummary({
      report: report(), setting: JAN,
      allocations: [thisYear, earlier].map(a => ({ ...a, splits: a.splits.filter(x => x.teamId !== 'team-1') })),
      requests: asks.filter(r => r.teamId !== 'team-3'), books, teams: teams.filter(t => t.teamId !== 'team-1'), teamCash: [],
    });
    assert.deepEqual([scoped.position.owedByTheTeams.lateTeams, scoped.position.waitingOnYou.teams], [1, 1]);
  });
});

describe('the Ledger\'s filing and the exports', () => {
  const base = {
    category: null, sourceModule: null, partnerKind: null,
    budgetCategoryId: null, budgetCategoryName: null, budgetItemId: null, budgetItemName: null,
  };
  const insured = { budgetCategoryId: 'c', budgetCategoryName: 'Insurance', budgetItemId: 'i', budgetItemName: 'Club insurance' };
  it('fileLine — ONE rule: the loop by its source, a typed line by its word or "Not filed", a transfer between the club\'s own books and a fee nowhere', () => {
    assert.equal(fileLine({ ...base, entryType: 'transfer_in', category: 'rep_allocation' })!.categoryId, FROM_THE_TEAMS_ID);
    assert.equal(fileLine({ ...base, entryType: 'transfer_out', category: 'team_charge_to_org' })!.categoryId, TEAM_SUPPORT_WORD_IDS.categoryId);
    assert.equal(fileLine({ ...base, entryType: 'expense' })!.categoryId, NOT_FILED_ID);
    assert.equal(fileLine({ ...base, entryType: 'expense', ...insured })!.categoryName, 'Insurance');
    assert.equal(fileLine({ ...base, entryType: 'transfer_out', partnerKind: 'tournament' }), null, 'between the club\'s own books: filed nowhere');
    assert.equal(fileLine({ ...base, entryType: 'transfer_out', partnerKind: 'team' })!.categoryId, NOT_FILED_ID, 'a hand transfer to a team\'s book is Not filed');
    assert.equal(fileLine({ ...base, entryType: 'income', sourceModule: 'league_registration' }), null, 'a house-league fee is filed nowhere');
  });
  it('ledgerCategory: the Ledger\'s column and its filter read that rule — a team\'s book keeps the coaches\' words', () => {
    assert.equal(ledgerCategory({ ...base, entryType: 'expense', ...insured }, 'org'), 'Insurance');
    assert.equal(ledgerCategory({ ...base, entryType: 'transfer_out', partnerKind: 'org' }, 'tournament'), null);
    assert.equal(ledgerCategory({ ...base, entryType: 'expense', category: 'Jerseys', ...insured }, 'team'), 'Jerseys', 'never the club\'s to file');
  });
  it('ledgerFiling: the Item is the filing\'s second half — an allocation by its name, nothing when not filed, a transfer or a team\'s book (owner 2026-10-07)', () => {
    const typed = ledgerFiling({ ...base, entryType: 'expense', ...insured }, 'org');
    assert.deepEqual([typed.category, typed.item], ['Insurance', 'Club insurance']);
    const received = ledgerFiling({ ...base, entryType: 'transfer_in', category: 'rep_allocation' }, 'org', () => ({ id: 'a1', description: 'Diamond fees 2026' }));
    assert.deepEqual([received.category, received.item], [FROM_THE_TEAMS_WORD, 'Diamond fees 2026']);
    const notFiled = ledgerFiling({ ...base, entryType: 'expense' }, 'org');
    assert.deepEqual([notFiled.category, notFiled.item], [NOT_FILED_WORD, null], 'Category says Not filed; Item says nothing');
    assert.equal(ledgerFiling({ ...base, entryType: 'transfer_out', partnerKind: 'org' }, 'tournament').item, null);
    const team = ledgerFiling({ ...base, entryType: 'expense', category: 'Jerseys', ...insured }, 'team');
    assert.deepEqual([team.filing, team.item], [null, null], 'never the club\'s to file');
  });
  it('the Statement export: an off-plan line\'s Budgeted is blank, each band closes on its total, the net last', () => {
    const r = report({ bookLines: [line({ amount: 500, ...filed(EVENTS) })] });
    const rows = statementExportRows(r);
    assert.equal(rows.find(x => x.line === EVENTS.itemName)!.budgeted, null);
    assert.equal(rows[rows.length - 1].category, 'Net for 2026');
    assert.ok(rows.some(x => x.category === 'Total expenses'));
  });
});
