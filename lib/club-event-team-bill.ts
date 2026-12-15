/**
 * A TEAM'S BILL FOR EVENT TICKETS — its shape, readable on both sides (Board Ready Stage 5 Part 5 Session 3; mig 628, 629, 633, 638).
 * The club's reads and the coach's are in `lib/club-event-team-bill-server.ts`; this file holds only types, so a client screen
 * (the coach's Club tab, the club's bill window) can name them without importing a server module.
 *
 * Part 3 (mig 638): a bill has VERSIONS (an add reissues it; an exempt take-off reissues it lower), CREDIT NOTES (a taxable
 * take-off lowers the version in force), and PAY LINES (each We've sent it / Confirm received covers what was not yet covered).
 * The money figures are the database's rules (`club_event_team_bill_money`), worked here from the same rows:
 *   owed = total − credited · paid = received less given back · waiting = sent, not yet received · uncovered = left to send.
 */

import type { EventMove } from './club-event-move';

/** One line of a bill: "14 adults", $40.00 each, $560.00 (cents). */
export type TeamBillLine = { kind: 'adult' | 'child' | 'person'; count: number; eachCents: number; amountCents: number };

/** A version of the bill (version 1 is the bill as sent). */
export type TeamBillVersion = {
  version: number; issuedOn: string; change: 'first' | 'add' | 'lower' | 'cancel' | 'again';
  totalCents: number; taxCents: number; adults: number; children: number;
  addedAdults: number; addedChildren: number; offAdults: number; offChildren: number; byName: string | null;
};

/** A credit note on the bill (a taxable take-off said yes to, or the club's Remove a name). */
export type TeamBillNote = {
  id: string; number: string; issuedOn: string; amountCents: number; taxCents: number;
  offAdults: number; offChildren: number; version: number;
  /** Left to pay, and paid, as they stood after it. */
  leftCents: number; paidCents: number;
  /** Part 4: the note a cancel issued (its words say why). */
  cancel: boolean;
};

/** One amount that left the team: what the team said it sent, and/or what the club confirmed. */
export type TeamBillPay = {
  id: string; amountCents: number; backCents: number;
  sent: { on: string; how: string | null; method: string | null; reference: string | null; byName: string | null } | null;
  received: { on: string; how: string | null; method: string | null; reference: string | null; byName: string | null } | null;
};

/** The team's take-off request: the open one, else the last one answered (shown until the list next changes). */
export type TeamBillRequest = {
  id: string; state: 'open' | 'yes' | 'no'; whole: boolean;
  askedAt: string; askedBy: string;
  answeredAt: string | null; answeredBy: string | null;
  /** The people on it, "Leo Martin" (a child typed by name keeps first name and initial). Never on a document. */
  names: string[];
  adults: number; children: number;
  /** What a yes lowers the bill by (open), or what it did (yes). */
  loweredCents: number;
  creditNumber: string | null;
};

export type TeamBill = {
  id: string; eventId: string | null; eventName: string; eventDay: string;
  teamId: string | null; teamName: string; ref: string;
  /** YYYY-MM-DD the bill is due (fixed when it was sent: ask 73; a version 2 keeps it, M2). */
  dueOn: string;
  /** YYYY-MM-DD it was sent (made), and by whom. */
  billedOn: string; billedBy: string | null;
  /** The version in force: its lines, total and tax. */
  lines: TeamBillLine[];
  totalCents: number;
  /** The tax INSIDE the total; 0 on an exempt or unregistered bill. */
  taxCents: number; taxName: 'GST' | 'HST' | null; taxRateBp: number | null;
  howToPay: string | null;
  /** The refund words the bill keeps (the answer window and the "said no" callout quote them). */
  policy: string | null;
  /** The number the next credit note takes ("3F8A20C7-C2"); null on an exempt or unregistered bill (/accounting M1: none issued). */
  nextNoteNumber: string | null;
  version: number; reissuedOn: string | null;
  versions: TeamBillVersion[];
  /** Credit notes on the version in force (they lower it), and every note ever issued (the document prints them all). */
  creditedCents: number;
  notes: TeamBillNote[];
  pays: TeamBillPay[];
  /** total − credited. */
  owedCents: number;
  /** Received less given back. */
  paidCents: number;
  /** Sent by the team, not yet confirmed. */
  waitingCents: number;
  /** Left to send (never below 0). */
  uncoveredCents: number;
  /** On Refund by hand, not yet given back; and given back so far. */
  backOwedCents: number; backGivenCents: number;
  /** The latest amount the team said it sent that still waits for the club (part 2b's one press; "You told … was sent"). */
  sent: { on: string; how: string | null; method: string | null; reference: string | null; byName: string | null; amountCents: number; payId: string } | null;
  /** The latest Confirm received (none once undone). */
  received: { on: string; how: string | null; method: string | null; reference: string | null; byName: string; amountCents: number } | null;
  /** Nothing left to send, nothing waits, the club holds it: the document reads Receipt (S4). */
  paidOff: boolean;
  request: TeamBillRequest | null;
  /** Part 4: the day (YYYY-MM-DD) the club cancelled the event and ended this bill; null while it stands. */
  cancelledOn: string | null;
  /** Part 4: the last day the club gave money back by hand (YYYY-MM-DD), or null. */
  backGivenOn: string | null;
  /** Part 4, part 5 (mig 648): the club moved the event after this list was sent and the bill still stands: those moves (oldest
   *  first; the room says what moved from the first's start to the last's end, §673 call 4), and whether one promised a full refund
   *  (a ticked move, or the bill keeps the old "cancels or moves" line). Null otherwise. */
  moved: { moves: EventMove[]; promised: boolean } | null;
};

/**
 * Part 4: where a CANCELLED bill stands, the one rule both portals read (the coach's row and room, the club's cancelled list):
 * money on the club's Pending refunds (owed), said sent and waiting for Confirm received (waiting), all given back (given), or
 * nothing paid. Owed comes first: a bill with some on the list and some waiting is owed, and the waiting part is said beside it.
 */
export type CancelStanding = { kind: 'owed' | 'waiting' | 'given' | 'nothing'; cents: number };
export function cancelStanding(b: Pick<TeamBill, 'backOwedCents' | 'backGivenCents' | 'waitingCents'>): CancelStanding {
  if (b.backOwedCents > 0) return { kind: 'owed', cents: b.backOwedCents };
  if (b.waitingCents > 0) return { kind: 'waiting', cents: b.waitingCents };
  if (b.backGivenCents > 0) return { kind: 'given', cents: b.backGivenCents };
  return { kind: 'nothing', cents: 0 };
}
