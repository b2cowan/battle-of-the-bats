/**
 * THE WORDS OF STAGE 4 SESSION C (Online payments, one standard; drawing tabs 3, 6 and 7, ruled 2026-12-14; `/marketing`
 * 2026-12-14, kept verbatim in the plan's "Stage 4 kept sentences"). Staff read every one of these; no family does.
 *
 * - A hand refund dated in a CLOSED fiscal year (Ask 4 A): the record keeps the real day, the book line goes on today, and
 *   the window says so under the date before saving. One sentence, the record's own word.
 * - The tournament hand refund (Ask 5 A).
 * - The line under Filed under when income typed by hand could be a second copy (Ask 6 A).
 * - The Ledger line's door back to its online payment (Ask 2 A).
 */
import { lockedIn, type FiscalSetting } from './club-fiscal-year';
import { formatStoredDate, tournamentToday } from './timezone';

/** The record a closed-year hand refund keeps its day on. */
export type RefundRecord = 'signup' | 'registration' | 'payment';
const RECORD_WORD: Record<RefundRecord, string> = { signup: 'sign-up', registration: 'registration', payment: 'payment' };

export const CLOSED_YEAR_REFUND_WORDS = {
  /** Under the date, as soon as the date typed falls in a closed fiscal year. Days are formatted with the year. */
  sentence: (fiscalYear: string, record: RefundRecord, sentDay: string, today: string) =>
    `The ${fiscalYear} fiscal year is closed. This ${RECORD_WORD[record]} keeps ${sentDay} as the day it was sent. The refund goes in the book on today’s date, ${today}.`,
  /** The Ledger line's caption part, and its read window's fact label ("Written"'s neighbour). */
  caption: (day: string) => `Sent ${day}`,
  factLabel: 'Sent',
} as const;

/** The sentence under a hand refund's date for this day, or null when the day is open (or not a day yet). One rule
 *  (`lockedIn`), read by every hand-refund window (components/admin/kit/club/money/ClosedYearRefundNote.tsx). */
export function closedYearRefundSentence(day: string, fiscal: FiscalSetting | null, record: RefundRecord, today = tournamentToday()): string | null {
  if (!fiscal || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const hit = lockedIn(day, fiscal, false);
  return hit ? CLOSED_YEAR_REFUND_WORDS.sentence(hit.yearName, record, formatStoredDate(day), formatStoredDate(today)) : null;
}

export const TOURNAMENT_REFUND_WORDS = {
  button: 'Refund…',
  title: 'Refund this payment',
  amount: 'Amount',
  amountHint: (max: string) => `Up to ${max}`,
  /** The pencil's spoken name on a finished tournament, where it can only refund. */
  penAria: (amount: string, day: string) => `Refund the ${amount} payment from ${day}`,
  /** On a finished tournament, where the pencil opens only this (owner ruling 2026-12-15, Stage 4 walk call 1); `/marketing` owed. */
  finishedLine: 'This tournament is finished, so a payment can be refunded here but not changed or removed.',
  sentOn: 'Sent on',
  how: 'How',
  save: 'Save refund',
  saving: 'Saving…',
  /** Only when the club keeps a book for this tournament (the shipped `hintBook` pattern). */
  hintBook: 'Posts one “Refunds” line to the tournament’s book, dated the day you pick.',
  owesAfter: (owes: string) => `After this refund, the team owes ${owes}.`,
  amountError: 'Enter an amount above $0.',
  overError: (max: string) => `That’s more than can go back. The most is ${max}.`,
  dateMissing: 'Choose the date sent.',
  dateFuture: 'A refund can’t be sent after today.',
  /** How is required. (`/marketing` 2026-12-14, Session D.) */
  howMissing: 'Choose how it was sent.',
  dateBeforePayment: (day: string) => `A refund can’t be sent before the payment was received on ${day}.`,
  /** The payment row's caption once refunded. */
  rowRefunded: (amount: string, day: string) => `Refunded ${amount} on ${day}`,
  rowRefundedFull: (day: string) => `Refunded in full on ${day}`,
  rowRefundedMany: (amount: string, n: number, day: string) => `Refunded ${amount} in ${n} refunds, the last on ${day}`,
  saved: 'Refund saved.',
  /** Changing a refunded payment's amount below what went back (refused). */
  changeBelowRefunded: (refunded: string) => `${refunded} of this payment has been refunded, so its amount can’t go below that.`,
  /** Changing a refunded payment's day to after a refund of it was sent (refused; /accounting M2a). (`/marketing`
   *  2026-12-14, Session D.) */
  changeAfterRefund: (day: string) => `A refund of this payment was sent on ${day}, so the payment can’t be dated after that.`,
  /** Remove, on a payment with refunds. */
  removeWithRefunds: (refunded: string) =>
    `Its ${refunded} in refunds comes off too. Remove a payment only if it was typed in by mistake; to give money back, use Refund…`,
  removeBodyKept: (kept: string) => `The team’s total goes down by ${kept}.`,
  removeBodyBookWithRefunds: 'Its ledger line and its refund lines are voided and stay in the book, with your name and the time.',
  failed: 'The refund didn’t save. Try again.',
} as const;

export const TYPED_IN_TWICE_WORDS = {
  tournament: 'Payments recorded on this tournament’s Teams page, and online payments, are already in this book. Add one here only if it isn’t on Teams.',
  league_season: 'Payments marked received on this season’s Registrations page, and online payments, are already in this book. Add one here only if it isn’t on Registrations.',
} as const;

/**
 * ⚖ TYPED IN TWICE (Stage 4 C5; Ask 6 A, flexible): money IN on a tournament's or a season's book, filed under the item that
 * program writes by itself (its stable key, never its name), gets one line under Filed under. No refusal, no confirm, no amount
 * matching — a club may well take cash at the gate and type it in. Null for every other entry.
 */
export function typedInTwiceLine(a: {
  bookKind: string; programItemId: string | null | undefined; entryType: 'income' | 'expense'; itemId: string | null | undefined;
}): string | null {
  if (a.entryType !== 'income' || !a.programItemId || a.itemId !== a.programItemId) return null;
  return a.bookKind === 'tournament' ? TYPED_IN_TWICE_WORDS.tournament : a.bookKind === 'league_season' ? TYPED_IN_TWICE_WORDS.league_season : null;
}

export const LEDGER_ONLINE_WORDS = {
  factLabel: 'Online payment',
  /** The read window's closing line for a line an online payment wrote: the source's own sentence ("marked received", "void
   *  the payment on the deal") is for a payment typed in by hand and is wrong for this one. (Session D.) */
  lineNote: 'This line was written by an online payment, so it isn’t changed here. Open the payment to see who can refund it.',
  receipt: (n: number | null) => (n != null ? `Receipt ${n}` : 'Clearing'),
  /** What the Ledger's search matches a line's payment by ("receipt 1041" and "1041" both find it). */
  searchText: (n: number | null) => (n != null ? `receipt ${n}` : ''),
} as const;
