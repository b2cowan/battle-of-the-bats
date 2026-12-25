import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { functionBody, readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * "THE SAME FIGURE, ONE DEFINITION" (Club Tier Stage 3a; plan §4C "The same figure, computed
 * differently", S3A-05, C06, J4-019, C14).
 *
 * On 2026-09-25 "Collected" had four definitions on the club side, "overdue" two (one of which could
 * never count one), and a book's balance two scopes. Every club surface that shows Collected,
 * Outstanding, Overdue, Next due, Sent or a book's Balance now asks lib/club-money-figures.ts, and this
 * guard holds them to it in two directions:
 *   1. each named surface READS the module (directly, or through lib/club-money-reads.ts which does);
 *   2. nothing on the club side computes one of those figures by hand — no `paid_at` filter summed
 *      into a Collected, no `due_date < today` overdue — except the files named below, each for a
 *      stated reason and an owner who removes it.
 * `scripts/check-club-money-arithmetic.mjs` is the other half: it recomputes the module's figures
 * from rows by an independent walk.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const READS_THE_MODULE: Record<string, RegExp> = {
  'app/api/admin/accounting/allocations/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/allocations/[allocationId]/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/coming-due/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/teams/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/owed/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/teams/[teamId]/account/route.ts': /from '@\/lib\/club-money-reads'/,
  'app/api/admin/accounting/payment-requests/route.ts': /from '@\/lib\/club-money-reads'/,
  // lifted to lib/club-brief.ts unchanged (One app R1, 2026-12-17)
  'lib/club-brief.ts': /briefMoneyCounts/,
  'app/api/admin/rep-teams/teams/[teamId]/route.ts': /withTheClub/,
  'app/api/admin/rep-teams/teams/[teamId]/seasons/route.ts': /seasonOwedToClub/,
  'lib/club-money-reads.ts': /from '\.\/club-money-figures'/,
  'lib/club-ledger-read.ts': /from '\.\/club-money-figures'/,
  'lib/club-money-reminders.ts': /from '\.\/club-money-figures'/,
  // Club Tier Stage 3b: the Budget, Budget vs. Actual and the board summary — every figure through the
  // definitions module, assembled by lib/club-budget-report.ts (it computes nothing itself).
  'app/api/admin/accounting/budget-plan/route.ts': /from '@\/lib\/club-budget-read'/,
  'app/api/admin/accounting/budget-vs-actual/route.ts': /from '@\/lib\/club-budget-read'/,
  'app/api/admin/accounting/summary/route.ts': /from '@\/lib\/club-budget-read'/,
  'lib/club-budget-read.ts': /from '\.\/club-budget-report'/,
  'lib/club-budget-report.ts': /from '\.\/club-money-figures'/,
  'lib/club-team-cash.ts': /seasonClosingCashCents\(/,
};

/**
 * Files on the club side that still compute a figure by hand, each with the stage that removes it.
 * ⚠ THIS LIST ONLY SHRINKS. A new entry is a decision, not a fix.
 */
const NOT_YET: Record<string, string> = {
  /* EMPTY since Club Tier Stage 3b session 1: the budget-plan and Budget vs. Actual routes left it — every
     figure on them is now the definitions module's (the plan's Allocated / Collected / Not allocated, the
     report's Actual / Spent / Off-plan / Headroom; team health left Budget vs. Actual for the summary). */
};

const HAND_ROLLED: [string, RegExp][] = [
  ['a hand-rolled overdue', /\b(due_date|dueDate)\s*<\s*(today|now|todayStr|tournamentToday\(\))/],
  ['a hand-summed Collected / Outstanding', /\.filter\(\(?\w+(?::\s*any)?\)?\s*=>\s*!?\w+\.(paid_at|paidAt)\)\s*\.reduce\(/],
  ['overdue asked of the dues helper instead of the club\'s module', /isInstallmentOverdue\(/],
  // Club Tier Stage 3b: Allocated is the teams' shares of EVERY allocation drawn from a line (`lineAllocated`),
  // never one allocation's total kept in a Map, and never a sum of STORED split rows rolled by hand (`Number(…)`
  // off a row). A form adding up the shares being TYPED (`parseFloat`) is the form's arithmetic, not the figure.
  ['a hand-summed Allocated', /\bsplit\w*\.reduce\(\s*\([^)]*\)\s*=>\s*\w+\s*\+\s*Number\(/i],
  // ONE Headroom (`headroom`: planned expenses − Spent). "Unallocated Budget" and "Org Headroom" were one word,
  // two sums (C05).
  ['a re-derived Headroom', /\b(?:org)?[hH]eadroom\s*[:=]\s*[\w.]+\s*-\s*[\w.]+/],
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : /\.(ts|tsx)$/.test(name) ? [full] : [];
  });
}

describe('every club money surface reads the one definition', () => {
  for (const [file, rule] of Object.entries(READS_THE_MODULE)) {
    it(file, () => assert.match(readCode(file), rule));
  }
  it('a book\'s Balance is ONE SQL sum, wherever a summary prints one (C14, mig 317)', () => {
    // `club_book_totals` is `bookBalance`'s definition summed in SQL (posted in − posted out, all-time);
    // `check:club-money-atomicity` holds it to a naive walk of the same rows on the database.
    // One mapper of its row (getBookTotals), and every summary reads it.
    const db = readCode('lib/db.ts');
    assert.match(functionBody(db, 'getBookTotals'), /rpc\('club_book_totals'/);
    const summary = functionBody(db, 'getLedgerSummaries');
    assert.match(summary, /getBookTotals\(/);
    assert.match(summary, /balance:\s+t\.balance/);
    assert.match(readCode('lib/club-budget-read.ts'), /getBookTotals\(/, 'the year\'s books read the same sum');
    assert.doesNotMatch(readCode('lib/club-budget-read.ts'), /rpc\('club_book_totals'/, 'never a second mapper of the row');
  });
});

describe('nothing on the club side computes a figure by hand', () => {
  const repo = path.join(import.meta.dirname, '..', '..');
  const files = [
    ...walk(path.join(repo, 'app', 'api', 'admin')),
    ...walk(path.join(repo, 'app', '[orgSlug]', 'admin')),
    ...readdirSync(path.join(repo, 'lib')).filter(f => /^club-.*\.ts$/.test(f) && f !== 'club-money-figures.ts').map(f => path.join(repo, 'lib', f)),
    // The coach's club bill reads the same installments (found by /review 2026-10-01: it still said
    // "Overdue" on a payment the team had sent). Only this screen — the portal's dues use the dues rule.
    path.join(repo, 'app', '[orgSlug]', 'coaches', 'teams', '[teamId]', 'accounting', 'club', 'panel.tsx'),
  ].map(f => path.relative(repo, f).split(path.sep).join('/'));

  it('the scan sees the surfaces it guards (it must not go blind)', () => {
    assert.ok(files.includes('app/api/admin/accounting/coming-due/route.ts'));
    assert.ok(files.includes('lib/club-money-reads.ts'));
    assert.ok(files.length > 100);
  });
  for (const [what, pattern] of HAND_ROLLED) {
    it(`no ${what}`, () => {
      const offenders = files.filter(f => !(f in NOT_YET) && pattern.test(readCode(f)));
      assert.deepEqual(offenders, [], `${what} in ${offenders.join(', ')} — ask lib/club-money-figures.ts`);
    });
  }
  it('every not-yet entry still needs its place (the list only shrinks)', () => {
    for (const file of Object.keys(NOT_YET)) {
      const code = readCode(file);
      assert.ok(HAND_ROLLED.some(([, p]) => p.test(code)), `${file} no longer computes by hand — remove it from NOT_YET`);
    }
  });
});

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE DEFINITION OF THE YEAR (Club Tier Stage 3c; S3C-01, S3C-02, S3C-03). The club's year is its FISCAL year
 * (lib/club-fiscal-year.ts — its first month and its rows); every club money read returns the year it read, so no
 * file works a year out by hand: no date's first four characters, no `${year}-01-01` span, no UTC year. The
 * definition module is the one place allowed to take a date apart.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
const YEAR_BY_HAND: [string, RegExp][] = [
  ['a date\'s first four characters read as a year', /\.slice\(\s*0\s*,\s*4\s*\)/],
  ['a calendar-year span written by hand', /\$\{[^}]+\}-(?:01-01|12-31)|['"]-(?:01-01|12-31)['"]/],
  ['a year read on the UTC clock', /getUTCFullYear\(/],
];

/**
 * PAGES that still work a year out by hand, each with its lines and the session that empties it. ⚠ THIS LIST
 * ONLY SHRINKS. (3c session 1 moved the rest onto the server's year: Budget vs. Actual's current-year test and
 * Ledger doors, StatementBehindWindow, the Overview, the Filed-under hint, and both payee pages.)
 * EMPTY since 3c session 2: Allocations' totals line reads each row's fiscal `year` and the read's own year.
 */
const YEAR_NOT_YET: Record<string, string> = {};

describe('one definition of the year — nothing in the club\'s money files works a year out by hand', () => {
  const repo = path.join(import.meta.dirname, '..', '..');
  const MONEY_LIB = /^club-(money|budget|ledger|payee|checklist|fiscal|year|team-cash).*\.ts$/;
  const DEFINITION = 'lib/club-fiscal-year.ts';
  const files = [
    ...walk(path.join(repo, 'app', 'api', 'admin', 'accounting')),
    ...walk(path.join(repo, 'app', '[orgSlug]', 'admin', 'accounting')),
    ...walk(path.join(repo, 'components', 'admin', 'kit', 'club', 'money')),
    ...readdirSync(path.join(repo, 'lib')).filter(f => MONEY_LIB.test(f)).map(f => path.join(repo, 'lib', f)),
  ].map(f => path.relative(repo, f).split(path.sep).join('/')).filter(f => f !== DEFINITION && f !== 'lib/club-money-figures.ts');

  it('the scan sees the surfaces it guards, and never the definition itself', () => {
    assert.ok(files.includes('lib/club-budget-report.ts'));
    assert.ok(files.includes('app/[orgSlug]/admin/accounting/budget-vs-actual/page.tsx'));
    assert.ok(files.includes('components/admin/kit/club/money/LedgerWindows.tsx'));
    assert.ok(!files.includes(DEFINITION));
  });
  for (const [what, pattern] of YEAR_BY_HAND) {
    it(`no ${what}`, () => {
      const offenders = files.filter(f => !(f in YEAR_NOT_YET) && pattern.test(readCode(f)));
      assert.deepEqual(offenders, [], `${what} in ${offenders.join(', ')} — ask lib/club-fiscal-year.ts (fiscalYearOf, or the read's own year)`);
    });
  }
  it('every not-yet page still needs its place (the list only shrinks)', () => {
    for (const file of Object.keys(YEAR_NOT_YET)) {
      const code = readCode(file);
      assert.ok(YEAR_BY_HAND.some(([, p]) => p.test(code)), `${file} no longer works a year out by hand — remove it from YEAR_NOT_YET`);
    }
  });
  it('the three definitions take the club\'s fiscal years (the "until 3c" notes are gone)', () => {
    const figures = readCode('lib/club-money-figures.ts');
    assert.match(functionBody(figures, 'allocationYear'), /fiscalYearOf\(/);
    assert.match(functionBody(figures, 'clubYearOf'), /fiscalYearOf\(day, setting\)/);
    assert.doesNotMatch(figures, /Until 3c/);
  });
});

/**
 * ⚖ CLUB TIER STAGE 11d (Ask 6) — EVERY FIGURE THAT READS A BILL READS BILLED LESS CREDITED. A credit is stored on each
 * payment it lowered (`rep_allocation_installments.credited_amount`, mig 328), and `ClubInstallmentFacts.credited` is
 * REQUIRED so the compiler finds every typed reader. These hold the readers the compiler can't see: a select that reads
 * a payment's amount must read its credit beside it (or `*`), and a payment's money is its DUE, never its amount alone.
 */
describe('a credit reaches every reader of a bill (Stage 11d)', () => {
  const repo = path.join(import.meta.dirname, '..', '..');
  const files = [
    ...walk(path.join(repo, 'lib')),
    ...walk(path.join(repo, 'app', 'api')),
  ].map(f => path.relative(repo, f).split(path.sep).join('/')).filter(f => !f.endsWith('.test.ts'));
  // A select of the installments table, as written in a reader: `.from('rep_allocation_installments').select('…')`, or an
  // embedded `rep_allocation_installments ( … )`.
  const DIRECT = /from\('rep_allocation_installments'\)\s*\.select\('([^']*)'/g;
  const EMBED = /rep_allocation_installments\s*\(\s*([^)]*)\)/g;
  /** Selects that read a payment's AMOUNT but never its money: counts and links, each with its reason. */
  const NO_MONEY: Record<string, string> = {
    'lib/db.ts': 'getCoachingBadges counts overdue payments for a badge nothing renders (census 2026-10-12: its output is unused); getAllocationReminderCandidates is dead code',
  };

  it('the scan sees the readers it guards', () => {
    assert.ok(files.includes('lib/club-money-reads.ts'));
    assert.ok(files.includes('app/api/coaches/[orgSlug]/teams/[teamId]/money-summary/route.ts'));
  });
  it('every select that reads a payment\'s amount reads its credit too (or *)', () => {
    const offenders: string[] = [];
    for (const f of files) {
      if (f in NO_MONEY) continue;
      const code = readCode(f);
      for (const re of [DIRECT, EMBED]) {
        for (const m of code.matchAll(re)) {
          const cols = m[1];
          if (/(^|[\s,])amount([\s,]|$)/.test(cols) && !/credited_amount/.test(cols) && !/(^|[\s,])\*([\s,]|$)/.test(cols)) offenders.push(`${f}: ${cols.trim()}`);
        }
      }
    }
    assert.deepEqual(offenders, [], `a payment's amount read without its credit — ${offenders.join(' | ')}`);
  });
  it('the mapper carries the credit, and the one place amount and credit meet is clubInstallmentDue', () => {
    assert.match(functionBody(readCode('lib/db.ts'), 'mapRepAllocationInstallment'), /credited:\s*Number\(r\.credited_amount/);
    assert.match(readCode('lib/club-money-figures.ts'), /export function clubInstallmentDue\(/);
    assert.match(functionBody(readCode('lib/club-money-figures.ts'), 'clubBillFigures'), /clubInstallmentDue\(i\)/);
  });
  it('the coach\'s cash and Budget vs. Actual count what LEFT the team — a payment\'s due, never its amount', () => {
    const bva = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/budget-vs-actual/route.ts');
    assert.doesNotMatch(bva, /amount:\s*inst\.amount/, 'a club payment on Budget vs. Actual is its due');
    assert.doesNotMatch(bva, /amount:\s*i\.amount,\s*\n\s*place:/, 'the cash band reads the due');
    const summary = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/money-summary/route.ts');
    assert.match(summary, /allocationsPaid \+= clubInstallmentDue\(inst\)/);
    assert.match(summary, /totalAllocated - allocationsCredited - allocationsReceived/);
    assert.match(readCode('lib/coach-register-book.ts'), /amount: clubInstallmentDue\(i\)/);
    assert.match(readCode('lib/coach-season-settlement.ts'), /amount: clubInstallmentDue\(i\)/);
  });
  it('the club\'s ledger is written with what is due — the received payment\'s two lines (mig 328)', () => {
    const mig = readCode('supabase/migrations/328_a_hand_back_may_ask_for_money_back.sql');
    const receive = mig.slice(mig.indexOf('CREATE OR REPLACE FUNCTION public.club_installment_receive('), mig.indexOf('CREATE OR REPLACE FUNCTION public.club_request_approve('));
    assert.match(receive, /v_due := v_inst\.amount - v_inst\.credited_amount;/);
    assert.match(receive, /p_team_words, v_due, 'transfer_out'/);
    assert.match(receive, /p_club_words, v_due, 'transfer_in'/);
  });
  it('Allocated nets the credits, in TypeScript and in the step that checks a line\'s room', () => {
    assert.match(functionBody(readCode('lib/club-money-figures.ts'), 'lineAllocated'), /cents\(s\.amount\) - cents\(s\.credited\)/);
    const mig = readCode('supabase/migrations/328_a_hand_back_may_ask_for_money_back.sql');
    assert.match(mig, /create or replace function public\.club_line_allocated[\s\S]*?from rep_allocation_credits c/i);
  });
  it('Allocated takes off money owed or paid back, in both copies, over the same requests (mig 582)', () => {
    assert.match(functionBody(readCode('lib/club-money-figures.ts'), 'lineAllocated'), /requestPaysBack\(r\.status\) && owedByTheClose\(r\)\) c -= cents\(r\.amount\)/);
    assert.match(functionBody(readCode('lib/club-money-figures.ts'), 'requestPaysBack'), /status === 'accepted' \|\| status === 'approved'/);
    const mig = readCode('supabase/migrations/582_money_owed_back_comes_off_a_lines_allocated.sql');
    assert.match(mig, /r\.status in \('accepted', 'approved'\)/);
    assert.match(mig, /num_nonnulls\(r\.club_hand_back_id, r\.club_schedule_send_id\) > 0/);
    assert.match(mig, /from rep_allocation_credits c/);
    assert.match(mig, /r\.budget_line_id = p_line/);
    assert.match(mig, /- coalesce\(\(select sum\(r\.amount\)/);
    assert.match(readCode('lib/club-budget-read.ts'), /club_hand_back_id\.not\.is\.null,club_schedule_send_id\.not\.is\.null/);
  });
  it('a closed year takes off only what was owed by its close, in both copies (mig 583)', () => {
    const mig = readCode('supabase/migrations/583_money_given_back_stops_at_the_bill_and_the_close.sql');
    assert.match(mig, /y\.closed_at is null or coalesce\(h\.closed_at, r\.created_at\) <= y\.closed_at/);
    assert.match(mig, /r\.status in \('accepted', 'approved'\)/);
    assert.match(mig, /num_nonnulls\(r\.club_hand_back_id, r\.club_schedule_send_id\) > 0/);
    assert.match(mig, /from rep_allocation_credits c/);
    const read = readCode('lib/club-budget-read.ts');
    assert.match(read, /owedFrom: r\.club_schedule_hand_backs\?\.closed_at \?\? r\.created_at/);
    assert.match(read, /lineClosedAt: r\.org_budget_lines\?\.org_fiscal_years\?\.closed_at \?\? null/);
  });
  it('Send the changes gives a team back no more than it was billed, in the preview and in the step (mig 583)', () => {
    const send = readCode('lib/club-schedule-send.ts');
    assert.match(functionBody(send, 'withinTheBill'), /Math\.min\(cents, await handBackRoom\(orgId, scheduleId, teamId, null\)\)/);
    assert.match(send, /losses: await withinTheBill\(c\.orgId, row\.id, money\.correction\.losses\)/);
    const mig = readCode('supabase/migrations/583_money_given_back_stops_at_the_bill_and_the_close.sql');
    assert.match(mig, /v_cents := least\(\(v_loss->>'cents'\)::bigint,\s+club_hand_back_room\(p_org, p_schedule, \(v_loss->>'teamId'\)::uuid, null\)\);/);
    assert.match(mig, /club_credit_apply\(p_org, \(v_loss->>'teamId'\)::uuid, v_pool, v_cents,/);
    assert.match(mig, /v_rest := v_cents - v_credit;/);
  });
  it('the money back reaches every reader of the line\'s figure: the plan, the year, and the send\'s room check', () => {
    const read = readCode('lib/club-budget-read.ts');
    assert.match(functionBody(read, 'readClubPlan'), /loadLineMoneyBack\(orgId\)[\s\S]*?buildClubPlan\(\{[^}]*\bmoneyBack,/);
    assert.match(functionBody(read, 'loadYear'), /loadLineMoneyBack\(orgId\)/);
    assert.match(functionBody(read, 'readClubYear'), /moneyBack: rows\.moneyBack/);
    assert.match(functionBody(readCode('lib/club-schedule-send.ts'), 'lineAllocatedCents'), /loadLineMoneyBack\(orgId, lineId\)[\s\S]*\}\)\), moneyBack\)\)/);
  });
});
