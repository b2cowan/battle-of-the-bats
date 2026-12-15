import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { FiscalSetting } from '../../lib/club-fiscal-year.ts';
import { isFeeRefund } from '../../lib/club-money-figures.ts';
import { SOURCE_MODULE, lineType } from '../../lib/club-ledger.ts';
import {
  CLOSED_YEAR_REFUND_WORDS, LEDGER_ONLINE_WORDS, TYPED_IN_TWICE_WORDS, closedYearRefundSentence, typedInTwiceLine,
} from '../../lib/hand-refund-words.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONLINE PAYMENTS, ONE STANDARD — STAGE 4 SESSION C, THE LEDGER AND THE REFUND WINDOWS (plan
 * ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 4, drawing tabs 3, 5, 6 and 7, ruled 2026-12-14 all A; /accounting
 * docs/agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_C_REVIEW.md).
 *   C2 — a line an online payment wrote opens that payment; the Ledger search finds its receipt number.
 *   C3 — a hand refund in a CLOSED fiscal year: the record keeps the real day, the book line goes on today with "Sent
 *        {day}", and the window says so under the date. The Ledger's Add an entry keeps refusing a closed day.
 *   C4 — the tournament hand refund writes ONE "Refunds" line (Tournament fees type) under C3's rule.
 *   C5 — the typed-in-twice line under Filed under, and only in its own conditions.
 * The database half is the dev fixture scripts/online-payments-stage4-hand-refund-check.sql (mig 647).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const row = (over: Partial<FiscalSetting['rows'][number]>) => ({
  id: 'y', name: '2025', firstDay: '2025-01-01', lastDay: '2025-12-31', closedAt: null, closedBy: null, closingBalance: null, ...over,
});
const CLOSED_2025: FiscalSetting = {
  firstMonth: 1,
  rows: [row({ closedAt: '2026-02-01T00:00:00Z' }), row({ id: 'z', name: '2026', firstDay: '2026-01-01', lastDay: '2026-12-31' })],
};
const NONE_CLOSED: FiscalSetting = { firstMonth: 1, rows: [row({})] };

describe('C3 · the closed-year sentence (one rule, three records)', () => {
  it('names the year, the record, the real day and today, with the years', () => {
    const s = closedYearRefundSentence('2025-11-03', CLOSED_2025, 'payment', '2026-12-14');
    assert.ok(s);
    assert.match(s, /^The 2025 fiscal year is closed\. This payment keeps /);
    assert.match(s, /2025/);
    assert.match(s, /2026\.$/);
  });

  it('carries each path’s own record word', () => {
    for (const [record, word] of [['signup', 'sign-up'], ['registration', 'registration'], ['payment', 'payment']] as const) {
      assert.match(closedYearRefundSentence('2025-06-01', CLOSED_2025, record, '2026-12-14') ?? '', new RegExp(`This ${word} keeps`));
    }
  });

  it('says nothing on an open day, before any close, without a setting, or before a whole day is typed', () => {
    assert.equal(closedYearRefundSentence('2026-03-01', CLOSED_2025, 'payment', '2026-12-14'), null);
    assert.equal(closedYearRefundSentence('2025-03-01', NONE_CLOSED, 'payment', '2026-12-14'), null);
    assert.equal(closedYearRefundSentence('2025-03-01', null, 'payment', '2026-12-14'), null);
    assert.equal(closedYearRefundSentence('2025-03', CLOSED_2025, 'payment', '2026-12-14'), null);
  });

  it('the line’s caption is "Sent {day}"', () => {
    assert.equal(CLOSED_YEAR_REFUND_WORDS.caption('November 3, 2025'), 'Sent November 3, 2025');
  });
});

describe('C3 · every hand-refund window shows the sentence under its date', () => {
  const windows: [string, string][] = [
    ['components/admin/kit/club/league/registrations/EndWindow.tsx', 'registration'],
    ['components/admin/kit/club/league/registrations/PriceWindow.tsx', 'registration'],
    ['app/[orgSlug]/admin/tournaments/registrations/components/HandRefundWindow.tsx', 'payment'],
  ];
  for (const [file, record] of windows) {
    it(`${file.split('/').pop()} mounts the note with record "${record}"`, () => {
      const code = readCode(file);
      assert.match(code, /useClubFiscalYears\(|fiscal=\{/, 'the window reads the club’s fiscal years');
      assert.match(code, new RegExp(`<ClosedYearRefundNote[^>]*record="${record}"`));
    });
  }

  it('the events window says sign-up for a family and payment for a team’s billed list', () => {
    const code = readCode('components/admin/kit/club/events/RefundByHand.tsx');
    assert.match(code, /useClubFiscalYears\(/);
    assert.match(code, /<ClosedYearRefundNote[^>]*record=\{team \? 'payment' : 'signup'\}/);
    assert.match(code, /team=\{!!open\.teamCancel \|\| open\.teamOff != null\}/);
  });

  it('the note reads the one sentence rule, not its own copy', () => {
    const code = readCode('components/admin/kit/club/money/ClosedYearRefundNote.tsx');
    assert.match(code, /closedYearRefundSentence\(/);
    assert.doesNotMatch(code, /fiscal year is closed/);
  });
});

describe('C3 · the book line lands on today; the record keeps the real day (mig 647)', () => {
  const sql = readCode('supabase/migrations/647_a_hand_refund_in_a_closed_year_and_a_tournament_hand_refund.sql');

  it('the line carries sent_on, never later than it is dated', () => {
    assert.match(sql, /add column if not exists sent_on date/i);
    assert.match(sql, /check \(sent_on is null or sent_on < entry_date\)/i);
  });

  it('house league: a refund dated in a closed year is written on today with sent_on', () => {
    assert.match(sql, /create or replace function public\.club_league_money/i);
    assert.match(sql, /v_line_day/);
    assert.match(sql, /club_books_closed_through/);
  });

  it('events: the record and its lines keep the real day', () => {
    assert.match(sql, /create or replace function public\.club_event_refund_done/i);
    assert.match(sql, /create or replace function public\.club_event_team_refund_marked/i);
    assert.match(sql, /club_book_lines_sent_on\(/);
  });

  it('house league code no longer refuses a closed day for a refund or a price change (receive and undo still do)', () => {
    const code = readCode('lib/league-fee-paid.ts');
    assert.match(code, /refuseIfClosed/);
    assert.match(code, /const refundDay = move\.kind === 'refund' \|\| move\.kind === 'price';/);
    assert.match(code, /refundDay \? null : refuseIfClosed\(setting, \[day\]/);
  });

  it('the house league history reads the real day', () => {
    assert.match(readCode('lib/league-money-read.ts'), /sent_on as string \| null\) \?\? r\.entry_date/);
  });
});

describe('C3 · the Ledger’s Add an entry keeps refusing a closed day', () => {
  const code = readCode('components/admin/kit/club/money/LedgerWindows.tsx');
  it('the add window reads the closed-day refusal and will not send under it', () => {
    assert.match(code, /const dateRefusal = closedDayWords\(date, fiscal, canMove\);\s+async function add\(\) \{\s+if \(busy \|\| dateRefusal\) return;/);
    assert.match(code, /<ClosedDayField id="ae-date"[^>]*refusal=\{dateRefusal\}/);
  });
});

describe('C4 · the tournament hand refund writes one book line', () => {
  const sql = readCode('supabase/migrations/647_a_hand_refund_in_a_closed_year_and_a_tournament_hand_refund.sql');
  const fn = sql.slice(sql.search(/create or replace function public\.tournament_team_payment_hand_refund/i));
  const body = fn.slice(0, fn.search(/\$\$;/));

  it('one insert into the book, filed tournament_refund from tournament_hand_refund', () => {
    assert.equal((body.match(/insert into (public\.)?accounting_entries/gi) ?? []).length, 1);
    assert.match(body, /'tournament_hand_refund'/);
    assert.match(body, /'tournament_refund'/);
  });

  it('a line only when the payment itself is in the book (posted)', () => {
    assert.match(body, /status = 'posted'/i);
  });

  it('refuses an amount over what is left, and a day before the payment or in the future', () => {
    for (const k of ['hand_refund_over', 'hand_refund_before', 'hand_refund_future']) assert.match(body, new RegExp(k));
  });

  it('the line nets Collected and reads as Tournament fees', () => {
    const l = { entryType: 'expense', sourceModule: SOURCE_MODULE.tournamentHandRefund, category: 'tournament_refund' };
    assert.equal(isFeeRefund(l), true);
    assert.equal(lineType({ ...l, amount: 10, budgetItemId: null } as never, 'tournament'), 'tournament_fees');
    assert.equal(isFeeRefund({ ...l, category: 'something_else' }), false);
  });

  it('the edit form offers Refund… beside Save, and Remove stays', () => {
    const code = readCode('app/[orgSlug]/admin/tournaments/registrations/components/TeamPayments.tsx');
    assert.match(code, /<HandRefundWindow/);
    assert.match(code, /HR\.button/);
  });
});

describe('C5 · typed in twice: one line, only in its conditions', () => {
  const base = { bookKind: 'tournament', programItemId: 'item-fees', entryType: 'income' as const, itemId: 'item-fees' };

  it('shows for money in on a tournament or season book filed under the program’s own item', () => {
    assert.equal(typedInTwiceLine(base), TYPED_IN_TWICE_WORDS.tournament);
    assert.equal(typedInTwiceLine({ ...base, bookKind: 'league_season' }), TYPED_IN_TWICE_WORDS.league_season);
  });

  it('stays quiet for money out, another item, no program item, or any other book', () => {
    assert.equal(typedInTwiceLine({ ...base, entryType: 'expense' }), null);
    assert.equal(typedInTwiceLine({ ...base, itemId: 'item-other' }), null);
    assert.equal(typedInTwiceLine({ ...base, itemId: null }), null);
    assert.equal(typedInTwiceLine({ ...base, programItemId: null }), null);
    assert.equal(typedInTwiceLine({ ...base, bookKind: 'org' }), null);
    assert.equal(typedInTwiceLine({ ...base, bookKind: 'club_event' }), null);
  });

  it('is a hint under Filed under, never a refusal or a confirm', () => {
    const code = readCode('components/admin/kit/club/money/LedgerWindows.tsx');
    assert.match(code, /hint=\{typedInTwiceLine\(/);
    assert.doesNotMatch(code, /typedInTwiceLine\([^)]*\)\s*\)\s*return/);
  });
});

describe('C2 · the Ledger line’s door back to its online payment', () => {
  it('the search text carries the receipt number', () => {
    assert.equal(LEDGER_ONLINE_WORDS.searchText(1042), 'receipt 1042');
    assert.match(readCode('lib/club-ledger-read.ts'), /LEDGER_ONLINE_WORDS\.searchText\(/);
  });

  it('the read window opens the payment window in place', () => {
    const code = readCode('components/admin/kit/club/money/LedgerWindows.tsx');
    assert.match(code, /row\.onlinePayment/);
    assert.match(code, /<PaymentWindow/);
  });
});
