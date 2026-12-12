/**
 * A TEAM'S BILL FOR EVENT TICKETS — its shape, readable on both sides (Board Ready Stage 5 Part 5 Session 3; mig 628, 629, 633).
 * The club's reads and the coach's are in `lib/club-event-team-bill-server.ts`; this file holds only types, so a client screen
 * (the coach's Club tab, the club's bill window) can name them without importing a server module.
 */

/** One line of a bill: "14 adults", $40.00 each, $560.00 (cents). */
export type TeamBillLine = { kind: 'adult' | 'child' | 'person'; count: number; eachCents: number; amountCents: number };

export type TeamBill = {
  id: string; eventId: string | null; eventName: string; eventDay: string;
  teamId: string | null; teamName: string; ref: string;
  /** YYYY-MM-DD the bill is due (fixed when it was sent: ask 73). */
  dueOn: string;
  /** YYYY-MM-DD it was sent (made), and by whom. */
  billedOn: string; billedBy: string | null;
  lines: TeamBillLine[];
  totalCents: number;
  /** The tax INSIDE the total; 0 on an exempt or unregistered bill. */
  taxCents: number; taxName: 'GST' | 'HST' | null; taxRateBp: number | null;
  howToPay: string | null;
  /** What the team said when it pressed We've sent it (part 2b's press). */
  sent: { on: string; how: string | null; method: string | null; reference: string | null; byName: string | null } | null;
  /** The club's Confirm received that stands (none once undone). */
  received: { on: string; how: string | null; method: string | null; reference: string | null; byName: string } | null;
};
