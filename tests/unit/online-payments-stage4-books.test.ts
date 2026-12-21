import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bandCollected, bookBalance, isFeeRefund, spent, TOURNAMENT_REFUND_KEYS } from '../../lib/club-money-figures.ts';
import { LINE_TYPE_WORD, PROGRAM_LINE_TYPES, SOURCE_MODULE, lineType, type LineType } from '../../lib/club-ledger.ts';
import { categoryWord } from '../../lib/club-money-words.ts';
import { UNRECORDED_WORDS } from '../../lib/online-payment-words.ts';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONLINE PAYMENTS, ONE STANDARD — STAGE 4 SESSION A, THE BOOKS (plan ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 4, ruled
 * 2026-12-14 all A; /accounting docs/agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_A_REVIEW.md).
 *   A2 (A4, D25) — every refund lowers Collected: a refund line nets only the income that was booked. Cash on hand and the
 *                  year's net never move.
 *   A3 (D26)     — a program's Type holds everything its money writes; Event tickets and Sponsorships are new.
 *   A1           — mig 646 (S1, L5, the tournament refund's marker); the SQL fixture is
 *                  scripts/online-payments-stage4-books-check.sql (dev).
 *   A4           — the late event fee-return door records "kept" (tests/unit/fee-return-by-hand-guard.test.ts).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

type Line = {
  amount: number; entryType: 'income' | 'expense'; status: 'posted'; bookKind: string;
  sourceModule: string | null; category: string | null; budgetItemId: string | null;
};
const line = (over: Partial<Line>): Line => ({
  amount: 0, entryType: 'income', status: 'posted', bookKind: 'org', sourceModule: null, category: null, budgetItemId: null, ...over,
});
const out = (over: Partial<Line>) => line({ entryType: 'expense', ...over });

describe('A2 · the figure rule, per path (a refund nets only the income that was booked)', () => {
  it('house league and sponsorship refunds net, as before', () => {
    assert.equal(isFeeRefund(out({ sourceModule: 'league_registration', category: 'registration_refund' })), true);
    assert.equal(isFeeRefund(out({ sourceModule: 'league_registration', category: 'registration_returned' })), true);
    assert.equal(isFeeRefund(out({ sourceModule: 'sponsorship_deal', category: 'club_sponsorship' })), true);
    assert.equal(isFeeRefund(out({ sourceModule: 'sponsorship_deal', category: null })), false, 'the sponsor fee cost is spending');
  });

  it('an event refund nets: every club_event line out filed Event tickets (tickets, a booked fee back, a team bill, a reversal)', () => {
    assert.equal(isFeeRefund(out({ sourceModule: 'club_event', category: 'event_tickets' })), true);
    assert.equal(isFeeRefund(out({ sourceModule: 'club_event', category: null })), false, 'Payment processing stays spending');
    assert.equal(isFeeRefund(out({ sourceModule: 'club_event', category: 'gst_hst_collected' })), false, 'tax back is never netted (counted nowhere)');
    assert.equal(isFeeRefund(line({ sourceModule: 'club_event', category: 'event_tickets' })), false, 'income is never a refund');
  });

  it('a camp refund nets: every club_camp line out filed Camp and clinic fees (a refund part, a passed-on fee back, a reversal); its tax back and processing do not', () => {
    assert.equal(isFeeRefund(out({ sourceModule: 'club_camp', category: 'camp_fees' })), true);
    assert.equal(isFeeRefund(out({ sourceModule: 'club_camp', category: null })), false, 'Payment processing stays spending');
    assert.equal(isFeeRefund(out({ sourceModule: 'club_camp', category: 'gst_hst_collected' })), false, 'tax back is never netted (counted nowhere)');
    assert.equal(isFeeRefund(line({ sourceModule: 'club_camp', category: 'camp_fees' })), false, 'income is never a refund');
  });

  it('a tournament refund nets by its marker (mig 646); its processing and fee-back lines stay spending', () => {
    assert.deepEqual([...TOURNAMENT_REFUND_KEYS], ['tournament_refund', 'tournament_returned']);
    for (const k of TOURNAMENT_REFUND_KEYS) assert.equal(isFeeRefund(out({ sourceModule: 'online_payment', bookKind: 'tournament', category: k })), true, k);
    // "Payment processing", Stripe's extras, and "Processing fee refunded" to a family who paid it: category NULL, spending.
    assert.equal(isFeeRefund(out({ sourceModule: 'online_payment', bookKind: 'tournament', category: null })), false);
    assert.equal(isFeeRefund(out({ sourceModule: 'online_payment', bookKind: 'league_season', category: null })), false,
      'a house league fee given back to a family stays spending too');
    // A club's own typed line that happens to use the word is still the club's own spending.
    assert.equal(isFeeRefund(out({ sourceModule: null, category: 'tournament_refund' })), false);
  });

  it('the marker is written by the one tournament money-out writer, for exactly the two words', () => {
    const sql = readCode('supabase/migrations/646_a_refund_lowers_collected_and_a_fee_follows_its_payment.sql');
    assert.match(sql, /CASE p_word WHEN 'Refunds' THEN 'tournament_refund' WHEN 'Returned by the bank' THEN 'tournament_returned' END/);
    assert.equal(categoryWord('tournament_refund'), 'Refunds');
    assert.equal(categoryWord('tournament_returned'), 'Returned by the bank');
  });
});

describe('A2 · over a fixture year, Collected and Spent move by the refunds; Cash on hand and the net do not', () => {
  // A tournament: $1,000 entry fees in, $250 refunded, $30 processing. An event: $400 tickets, $52 tax, $100 refunded with $13
  // tax back, $14 processing. House league: $600 fees, $60 refunded. A sponsor: $1,000, $200 refunded. A typed $75 expense.
  const year: Line[] = [
    line({ amount: 1000, sourceModule: 'tournament_fee_receipt', bookKind: 'tournament', category: 'registration_fee' }),
    out({ amount: 250, sourceModule: 'online_payment', bookKind: 'tournament', category: 'tournament_refund' }),
    out({ amount: 30, sourceModule: 'online_payment', bookKind: 'tournament' }),
    line({ amount: 400, sourceModule: 'club_event', category: 'event_tickets' }),
    line({ amount: 52, sourceModule: 'club_event', category: 'gst_hst_collected' }),
    out({ amount: 100, sourceModule: 'club_event', category: 'event_tickets' }),
    out({ amount: 13, sourceModule: 'club_event', category: 'gst_hst_collected' }),
    out({ amount: 14, sourceModule: 'club_event' }),
    line({ amount: 600, sourceModule: 'league_registration', bookKind: 'league_season', category: 'registration_fee' }),
    out({ amount: 60, sourceModule: 'league_registration', bookKind: 'league_season', category: 'registration_refund' }),
    line({ amount: 1000, sourceModule: 'sponsorship_deal', category: 'club_sponsorship' }),
    out({ amount: 200, sourceModule: 'sponsorship_deal', category: 'club_sponsorship' }),
    out({ amount: 75 }),
  ];
  // The same year read the old way (tournament and event refunds as spending), worked out by hand.
  const oldCollected = 1000 + 400 + (600 - 60) + (1000 - 200);
  const oldSpent = 250 + 30 + 100 + 14 + 75;

  it('Collected is net of every refund, Spent is the club\'s own spending', () => {
    assert.equal(bandCollected(year as never), oldCollected - 250 - 100);
    assert.equal(spent(year as never), oldSpent - 250 - 100);
    assert.equal(bandCollected(year as never), 2390);
    assert.equal(spent(year as never), 119);
  });

  it('the year\'s net is unchanged', () => {
    assert.equal(Math.round((bandCollected(year as never) - spent(year as never)) * 100), Math.round((oldCollected - oldSpent) * 100));
  });

  it('Cash on hand (the books\' balance) is unchanged: it reads movements, and the rule moves none', () => {
    // Every line, the tax included, as the balance reads it.
    assert.equal(bookBalance(year), 1000 - 250 - 30 + 400 + 52 - 100 - 13 - 14 + 600 - 60 + 1000 - 200 - 75);
    assert.doesNotMatch(readCode('lib/club-money-figures.ts').slice(
      readCode('lib/club-money-figures.ts').indexOf('export function bookBalance'),
      readCode('lib/club-money-figures.ts').indexOf('export function bookBalance') + 200), /isFeeRefund|clubActualMovement/);
  });

  it('the independent arithmetic check carries the same rule (/accounting S-A2)', () => {
    const chk = readCode('scripts/check-club-money-arithmetic.mjs');
    for (const want of ["l.sourceModule === 'club_event' && l.category === 'event_tickets'", "l.sourceModule === 'club_camp' && l.category === 'camp_fees'", "l.category === 'tournament_refund'", "l.category === 'tournament_returned'", "l.category === 'club_sponsorship'"]) {
      assert.ok(chk.includes(want), want);
    }
  });
});

describe('A3 · the Type rule, per line kind (a program\'s type holds everything its money writes)', () => {
  const t = (over: Partial<Line>, book?: string) => lineType({ entryType: 'expense', category: null, sourceModule: null, ...over }, book ?? over.bookKind);

  it('the two new types have words, and the program types are offered only when they hold lines', () => {
    assert.equal(LINE_TYPE_WORD.event_tickets, 'Event tickets');
    assert.equal(LINE_TYPE_WORD.sponsorships, 'Sponsorships');
    assert.equal(LINE_TYPE_WORD.camp_fees, 'Camp and clinic fees');
    assert.deepEqual([...PROGRAM_LINE_TYPES], ['house_league_fees', 'tournament_fees', 'event_tickets', 'camp_fees', 'sponsorships']);
    const page = readCode('app/[orgSlug]/admin/accounting/ledger/page.tsx');
    assert.match(page, /'event_tickets', 'camp_fees', 'sponsorships'\]/);
    assert.match(page, /\.filter\(t => !PROGRAM_LINE_TYPES\.includes\(t\) \|\| \(view\.typeCensus\[t\] \?\? 0\) > 0\)/);
  });

  it('a tournament: receipt, refund, processing, fee given back, Stripe\'s extras and a reversal are all Tournament fees', () => {
    assert.equal(t({ entryType: 'income', sourceModule: SOURCE_MODULE.tournamentFee }), 'tournament_fees');
    for (const category of [null, 'tournament_refund', 'tournament_returned']) {
      assert.equal(t({ sourceModule: SOURCE_MODULE.onlinePayment, category }, 'tournament'), 'tournament_fees', String(category));
    }
  });

  it('a house-league season: fees, refunds and its online money out are all House league fees', () => {
    assert.equal(t({ entryType: 'income', sourceModule: SOURCE_MODULE.leagueFee }), 'house_league_fees');
    assert.equal(t({ sourceModule: SOURCE_MODULE.leagueFee, category: 'registration_refund' }), 'house_league_fees');
    assert.equal(t({ sourceModule: SOURCE_MODULE.onlinePayment }, 'league_season'), 'house_league_fees');
  });

  it('an event: tickets, a refund, processing and its GST/HST lines are Event tickets', () => {
    for (const [entryType, category] of [['income', 'event_tickets'], ['income', 'gst_hst_collected'], ['expense', 'event_tickets'], ['expense', 'gst_hst_collected'], ['expense', null]] as const) {
      assert.equal(t({ entryType, sourceModule: SOURCE_MODULE.clubEvent, category }), 'event_tickets', `${entryType} ${category}`);
    }
  });

  it('a camp: the fees, a refund, the passed-on fee, processing and its GST/HST lines are Camp and clinic fees', () => {
    for (const [entryType, category] of [['income', 'camp_fees'], ['income', 'gst_hst_collected'], ['expense', 'camp_fees'], ['expense', 'gst_hst_collected'], ['expense', null]] as const) {
      assert.equal(t({ entryType, sourceModule: SOURCE_MODULE.clubCamp, category }), 'camp_fees', `${entryType} ${category}`);
    }
  });

  it('a sponsor: the payment, its fee, its tax and a refund are Sponsorships', () => {
    for (const [entryType, category] of [['income', 'club_sponsorship'], ['income', 'gst_hst_collected'], ['expense', 'club_sponsorship'], ['expense', null]] as const) {
      assert.equal(t({ entryType, sourceModule: SOURCE_MODULE.sponsorshipDeal, category }), 'sponsorships', `${entryType} ${category}`);
    }
  });

  it('the club\'s own typed money is Income or Expenses; a team bill\'s line in a TEAM\'s book stays the team\'s own', () => {
    assert.equal(t({ entryType: 'income' }), 'income');
    assert.equal(t({}), 'expense');
    assert.equal(t({ entryType: 'income', sourceModule: SOURCE_MODULE.clubEventTeamBill, category: 'event_tickets' }, 'team'), 'income');
    // An online money-out line read without its book keeps the old answer (filing and wording never ask the Type).
    assert.equal(t({ sourceModule: SOURCE_MODULE.onlinePayment }), 'expense');
  });

  it('the Ledger\'s Type (and its export\'s column) asks with the book; filing and the line\'s wording never widen with it', () => {
    const read = readCode('lib/club-ledger-read.ts');
    assert.match(read, /type: lineType\(l, book\.kind\),/);
    const ledger = readCode('lib/club-ledger.ts');
    // fileLine and ledgerFiling ask the Type without a book, so an online money-out line is never refiled as a house-league fee.
    assert.match(ledger, /export function fileLine\(l: FilingFacts,[^\n]*\n  const type = lineType\(l\);/);
    assert.match(ledger, /category: lineType\(l\) === 'house_league_fees' && !filing/);
    const types: LineType[] = Object.keys(LINE_TYPE_WORD) as LineType[];
    assert.equal(types.length, 10);
  });
});

describe('A1 · S1, the window says what the book gets', () => {
  it('the club-paid fee on a never-recorded payment is said as one line in the book, under the same book test', () => {
    assert.equal(UNRECORDED_WORDS.bookClubFee('$5.00'), 'The $5.00 processing fee came out of your balance and none of it comes back. In the tournament’s book, it goes in as one “Payment processing” expense line.');
    const win = readCode('app/[orgSlug]/admin/tournaments/registrations/components/OnlinePaymentWindows.tsx');
    assert.match(win, /const clubFee = !p\.feePaidByPayer && p\.feeCents > 0 \? dollars\(p\.feeCents\) : null;/);
    assert.match(win, /\{postsToBook && <p>\{feeBack \? U\.book : clubFee \? U\.bookClubFee\(clubFee\) : U\.bookNoFee\}<\/p>\}/);
  });

  it('mig 646 books S1 only for a payment that never landed, where the book is kept, and L5 uses one test everywhere', () => {
    const sql = readCode('supabase/migrations/646_a_refund_lowers_collected_and_a_fee_follows_its_payment.sql');
    assert.match(sql, /ELSIF v_op\.fee_payer = 'club' AND v_op\.fee_amount > 0 AND NOT v_landed AND v_in_book THEN/);
    assert.match(sql, /IF v_r\.fee_refunded > 0 AND v_in_book THEN/);
    assert.match(sql, /IF NOT online_payment_in_tournament_book\(v_op\.id\) THEN RETURN NULL; END IF;/);
    assert.doesNotMatch(sql.slice(sql.indexOf('-- ── 4.')), /IF NOT tournament_fee_book_on/, 'cost_out no longer asks the book alone');
  });
});
