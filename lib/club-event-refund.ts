/**
 * MONEY GOING BACK ON A CLUB EVENT — the pure rules both the club's screens and the server read (Board Ready Stage 5 Part 4
 * Session 4A; rulings 4A-1 to 4A-13; mig 584). No server imports.
 */
import type { SignupMoney } from './club-event-money-server';
import type { Rail } from './club-event-refund-words';

/** A row on an event's Refund by hand card (ruling 4A-10): what the club sends back itself, and the refunds Stripe hasn't finished
 *  (shown as on their way, never with Mark refunded: ruling 4A-1). The payer's name is the record's (ruling 1). */
export type RefundListRow = {
  refundId: string; signupId: string | null; ref: string; name: string; amountCents: number; status: 'by_hand' | 'pending';
  rail: Rail | null; paidMethod: string | null; failureReason: string | null; paidOn: string | null;
  /** Session 4B: a taxable sign-up (Mark refunded emails its credit note: /legal M8), and a refund of only part of what was paid (a withdrawal's). */
  taxable: boolean; part: boolean;
  /** Online payments Stage 1 Session B (O0-1, H1): pending, never asked of Stripe, and the payer's bank is disputing the payment. */
  waitsForDispute: boolean;
  /** Board Ready 5 Part 5 part 3 (mig 638): a team's money given back after people came off its billed list — how many came off
   *  (0 when the list of who is unknown: a take-off said yes to while the money was on its way). Null: a family's refund. */
  teamOff: number | null;
  /** Part 4 (mig 641): a team's money going back because the club cancelled the event (`teamOff` is null then). */
  teamCancel?: boolean;
};

/** What a paid sign-up's money is, for the club's doors (the sign-up window, the cancel window). */
export type RefundStanding =
  | 'none'          // free, or nothing paid (held, released, ended)
  | 'refundable'    // paid and still with the club: Refund and take off the list
  | 'clearing'      // a bank debit still clearing: no refund until it clears
  | 'taken_back'    // a lost dispute or a debit taken back after it cleared: Take off the list (nothing to refund) or Mark received
  | 'refunding';    // a club refund has begun (on its way, on Refund by hand, waiting, or done)

export function refundStanding(m: (Pick<SignupMoney, 'state' | 'reversedAt' | 'receivedAgainAt'> & { refund: object | null }) | null): RefundStanding {
  if (!m) return 'none';
  if (m.refund) return 'refunding';
  if (m.state === 'clearing') return 'clearing';
  if (m.state !== 'paid') return 'none';
  if (m.reversedAt && !m.receivedAgainAt) return 'taken_back';
  return 'refundable';
}

/** The amount a club refund sends back: everything left — the whole charge on card or bank (the family's fee line in, ruling
 *  4A-5), what the club was paid on a recorded payment (or one received again by hand) — less every refund before it, of any kind
 *  (Session 4B, ruling 7, /accounting 4B MUST 5: never the same money twice). The server's `leftCents` (mig 589). */
export const refundAmountCents = (m: Pick<SignupMoney, 'leftCents'>): number => m.leftCents;

/** The cancel window's rows and figures (/legal l, /accounting §6): over the sign-ups still coming. */
export type CancelPreview = {
  online: { n: number; cents: number };   // paid by card or bank, refunded the way they paid
  direct: { n: number; cents: number };   // paid the club directly: Refund by hand
  held: number;                            // held, unpaid: ended
  clearing: { n: number; cents: number }; // bank debits still clearing: refunded when each clears
  disputed: { n: number; cents: number }; // Stage 1 Session B (O0-1): the payer's bank disputes it; its refund waits for the decision
  feesCents: number;                       // Stripe's fee and ours on the online ones, whoever paid it — never returned
  emails: number;                          // every sign-up still coming is told
};

export function cancelPreview(signups: readonly { state: string; money: SignupMoney | null }[]): CancelPreview {
  const p: CancelPreview = { online: { n: 0, cents: 0 }, direct: { n: 0, cents: 0 }, held: 0, clearing: { n: 0, cents: 0 }, disputed: { n: 0, cents: 0 }, feesCents: 0, emails: 0 };
  for (const s of signups) {
    if (s.state !== 'coming') continue;
    p.emails++;
    const m = s.money;
    if (!m) continue;
    const st = refundStanding(m);
    if (m.state === 'held' && !m.rail) p.held++;
    else if (st === 'clearing') { p.clearing.n++; p.clearing.cents += m.chargeCents; }
    else if (st === 'refundable' && m.leftCents <= 0) continue; // everything already went back (Session 4B): it ends, nothing moves
    // Not sent now, and not counted in the press's figure or the balance line: it goes out only if the club wins.
    else if (st === 'refundable' && m.rail && !m.receivedAgainAt && m.disputed) { p.disputed.n++; p.disputed.cents += m.leftCents; }
    else if (st === 'refundable' && m.rail && !m.receivedAgainAt) { p.online.n++; p.online.cents += m.leftCents; p.feesCents += m.feeCents; }
    else if (st === 'refundable') { p.direct.n++; p.direct.cents += m.leftCents; }
  }
  return p;
}

/**
 * The cancel window's Teams rows (Board Ready Stage 5 Part 5 Session 3 part 4, drawing tab 4; asks 83 and 84): over the team lists
 * still coming. Every list ends; a bill is credited for what is still billed (a credit note on a taxable bill, the $0.00 version on
 * an exempt one) and what the club holds goes on Pending refunds, by hand (`club_event_team_cancel`, mig 641). A team can sit in two
 * rows (paid part, said it sent the rest): each row is its own money.
 */
export type TeamCancelPreview = {
  n: number;                                              // team lists still coming: each ends and is told
  paid: { n: number; cents: number; givenCents: number }; // the club holds money: it goes on Pending refunds (already given back is not counted)
  sent: { n: number; cents: number };                     // said it sent, not confirmed: on Pending refunds once confirmed
  billed: number;                                         // billed, nothing sent or held: the bill is cancelled
  noBill: number;                                         // a list with no bill: it ends
  notes: { n: number; cents: number; unsentCents: number }; // taxable bills with something still billed: one credit note each
  exempt: number;                                         // exempt bills with something still billed: reissued at $0.00
};

type TeamForCancel = {
  answer: string;
  bill: { owedCents: number; paidCents: number; waitingCents: number; uncoveredCents: number; backGivenCents: number;
    taxName: string | null; cancelledOn: string | null } | null;
};

export function teamCancelPreview(teams: readonly TeamForCancel[]): TeamCancelPreview {
  const p: TeamCancelPreview = { n: 0, paid: { n: 0, cents: 0, givenCents: 0 }, sent: { n: 0, cents: 0 }, billed: 0, noBill: 0,
    notes: { n: 0, cents: 0, unsentCents: 0 }, exempt: 0 };
  for (const t of teams) {
    if (t.answer !== 'sent') continue;
    p.n++;
    const b = t.bill && !t.bill.cancelledOn ? t.bill : null;
    if (!b) { p.noBill++; continue; }
    if (b.paidCents > 0) { p.paid.n++; p.paid.cents += b.paidCents; p.paid.givenCents += b.backGivenCents; }
    if (b.waitingCents > 0) { p.sent.n++; p.sent.cents += b.waitingCents; }
    if (b.paidCents <= 0 && b.waitingCents <= 0) p.billed++;
    if (b.owedCents > 0 && b.taxName) { p.notes.n++; p.notes.cents += b.owedCents; p.notes.unsentCents += b.uncoveredCents; }
    else if (b.owedCents > 0) p.exempt++;
  }
  return p;
}

/** The event's day has passed (the window's one extra line, /legal a): its last day is before today. */
export const eventDayPassed = (endsOn: string, today: string): boolean => endsOn < today;
