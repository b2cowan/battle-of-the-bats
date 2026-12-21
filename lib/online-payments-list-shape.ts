/**
 * THE PAYMENTS LIST'S RULES (Online payments, one standard, Stage 4 Session B; drawing tab 2, ruled 2026-12-14). Pure, so the
 * screen, the export and the guard test read the same answers: which one status a payment shows, what the band adds up, and
 * what Search finds. The server read (lib/online-payments-list.ts) hands in the rows; nothing here reads.
 *
 *  · ONE STATUS, SAID ONCE (drawing marker 6; `/marketing` 2026-12-14): the Stage 2 words, in the order a treasurer needs to
 *    know them — a payment our records missed, money the bank took back, a dispute, a refund that failed or is on its way,
 *    refunded, partly refunded, clearing, paid. Never a Paid chip beside a Disputed one.
 *  · THE BAND (drawing marker 2) follows the dates and the program, never Search or Status. Received counts the money the club
 *    got: a debit still clearing hasn't arrived, and one the bank took back after it cleared went back (`reversed`). Refunded is
 *    each received payment's own money given back (a processing fee given back to a payer was never received, so it isn't in
 *    it). Processing fees counts the fees the club carried, a taken-back payment's included (Stripe keeps them); the payers'
 *    share is the caption. Net to the club = Received − Refunded − the club's fees. It is not Cash on hand: that is the books'.
 */

export type PaymentFlow = 'tournament_team' | 'league_signup' | 'sponsorship' | 'event' | 'camp';
export type ListProgram = 'tournaments' | 'house_league' | 'events' | 'camps' | 'sponsorships';

export const PROGRAM_OF: Record<PaymentFlow, ListProgram> = {
  tournament_team: 'tournaments', league_signup: 'house_league', event: 'events', camp: 'camps', sponsorship: 'sponsorships',
};
export const PROGRAMS: readonly ListProgram[] = ['tournaments', 'house_league', 'events', 'camps', 'sponsorships'];

/** The Status pill's order: the order the chips are decided in. */
export const STATUS_ORDER = [
  'not_recorded', 'returned_by_bank', 'taken_back', 'disputed', 'bank_asking', 'refund_failed_card', 'refund_failed_bank',
  'refund_on_its_way', 'refunded', 'partly_refunded', 'clearing', 'paid',
] as const;
export type StatusKey = typeof STATUS_ORDER[number];

/** Why a payment holds no book line: the window's "Not in a book" sentence (`ONLINE_PAYMENTS_WORDS.window.books`). */
export type BooksEmpty = 'clearing' | 'notRecorded' | 'noTournamentBook' | 'noLines';

export type ChipTone = 'good' | 'warn' | 'bad' | 'info' | 'neutral';
export const STATUS_TONE: Record<StatusKey, ChipTone> = {
  not_recorded: 'bad', returned_by_bank: 'bad', taken_back: 'bad', disputed: 'warn', bank_asking: 'warn',
  refund_failed_card: 'bad', refund_failed_bank: 'bad', refund_on_its_way: 'info', refunded: 'neutral',
  partly_refunded: 'warn', clearing: 'info', paid: 'good',
};

/** The listed states: a payment that took money, or is taking it. `open`, `expired` and `returned` (a debit the bank refused
 *  before it cleared: nothing was taken) are no payment. */
export const LISTED_STATES = ['clearing', 'paid', 'partly_refunded', 'refunded', 'reversed'] as const;
const RECEIVED_STATES = new Set(['paid', 'partly_refunded', 'refunded']);

export interface StatusFacts {
  /** `online_payments.status`. */
  state: string;
  rail: 'card' | 'bank_debit';
  /** `landed_at` is set: the club's records were written. */
  landed: boolean;
  landError: string | null;
  /** An open dispute on it: a bank asking (an inquiry) or a dispute. */
  dispute: 'dispute' | 'inquiry' | null;
  /** The newest refund failed (Stripe couldn't deliver it). */
  refundFailed: boolean;
  /** A refund Stripe hasn't finished. */
  refundPending: boolean;
}

/** A late event payment is refunded by FieldLogicHQ, never "not recorded": its landing stamps `late_payment…` (mig 581). */
const isLate = (landError: string | null) => !!landError && landError.startsWith('late_payment');

export function paymentStatusKey(f: StatusFacts): StatusKey {
  const holding = f.state === 'paid' || f.state === 'partly_refunded';
  // A late event payment never lands (mig 581): its refund is FieldLogicHQ's, so it reads as that refund, never "not recorded".
  if (holding && !isLate(f.landError) && (!f.landed || f.landError !== null)) return 'not_recorded';
  if (f.state === 'reversed') return f.rail === 'bank_debit' ? 'returned_by_bank' : 'taken_back';
  if (f.dispute === 'dispute') return 'disputed';
  if (f.dispute === 'inquiry') return 'bank_asking';
  if (f.refundFailed) return f.rail === 'bank_debit' ? 'refund_failed_bank' : 'refund_failed_card';
  if (f.refundPending) return 'refund_on_its_way';
  if (f.state === 'refunded') return 'refunded';
  if (f.state === 'partly_refunded') return 'partly_refunded';
  if (f.state === 'clearing') return 'clearing';
  return 'paid';
}

/** One row of the Payments list (and of its export). */
export interface OnlinePaymentRow {
  id: string;
  program: ListProgram;
  /** When it was paid (`paid_at`); a debit still clearing, when it started (`clearing_at`). An instant. */
  at: string;
  /** The club day of `at`, which the dates filter on. */
  day: string;
  payer: string;
  forName: string;
  rail: 'card' | 'bank_debit';
  /** What the payment was for (`base_amount`): what reached the club before any fee it carried. */
  amount: number;
  /** The payment's own money given back (never a fee given back), refunds Stripe finished. */
  refunded: number;
  refunds: number;
  /** The processing fee, whoever paid it. */
  fee: number;
  feePayer: 'club' | 'family';
  /** The payer's fee the club gave back with a finished refund: Stripe kept its fee, so that share is the club's now. */
  feeBack: number;
  state: string;
  status: StatusKey;
  receiptNo: number | null;
}

export interface Band {
  received: number; payments: number;
  refunded: number; refunds: number;
  clubFees: number; payerFees: number;
  net: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The band over the rows the Date and Program pills let through (never Search or Status). */
export function bandOf(rows: readonly OnlinePaymentRow[]): Band {
  let received = 0, payments = 0, refunded = 0, refunds = 0, clubFees = 0, payerFees = 0;
  for (const r of rows) {
    const got = RECEIVED_STATES.has(r.state);
    if (got) { received += r.amount; payments += 1; refunded += r.refunded; refunds += r.refunds; }
    if (got || r.state === 'reversed') {
      // A payer's fee given back with a refund is the club's from then on (Stripe kept it), as the books post it.
      if (r.feePayer === 'club') clubFees += r.fee;
      else { const back = Math.min(r.feeBack, r.fee); clubFees += back; payerFees += r.fee - back; }
    }
  }
  return {
    received: round2(received), payments, refunded: round2(refunded), refunds,
    clubFees: round2(clubFees), payerFees: round2(payerFees), net: round2(received - refunded - clubFees),
  };
}

/** Search (drawing marker 4): a payer, what it was for, a receipt number (whole: "1084" never finds 10840) or an amount. */
export function paymentMatches(r: Pick<OnlinePaymentRow, 'payer' | 'forName' | 'receiptNo' | 'amount' | 'refunded'>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const asAmount = q.replace(/[$,\s]/g, '');
  if (/^\d+(\.\d{1,2})?$/.test(asAmount)) {
    const n = Number(asAmount);
    if (Math.abs(r.amount - n) < 0.005 || (r.refunded > 0 && Math.abs(r.refunded - n) < 0.005)) return true;
    if (r.receiptNo != null && String(r.receiptNo) === asAmount) return true;
  }
  return r.payer.toLowerCase().includes(q) || r.forName.toLowerCase().includes(q);
}

/** The payment's refunded money, a fee given back left out, and never more than the payment itself. */
export function refundedOf(amount: number, refundsBase: readonly number[]): number {
  return round2(Math.min(amount, refundsBase.reduce((s, n) => s + Math.max(0, n), 0)));
}
