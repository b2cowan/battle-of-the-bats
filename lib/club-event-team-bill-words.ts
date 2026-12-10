/**
 * WHAT A HEAD COACH READS WHEN SENDING A PRICED TEAM LIST IS REFUSED (Board Ready Stage 5 Part 5 Session 3, part 1; mig 628).
 * Plain words, the club named; no figure or database term. (not drawn) /marketing to read before release.
 */
export const TEAM_BILL_WORDS = {
  /** ES067: the list was sent and billed; changing it comes with part 3, so until then the club is the one to ask. */
  billed: (club: string) => `This list has been sent and ${club} has made the bill for it. To change it, ask ${club}.`,
  /** ES013: the event has no refund words, no way to pay, or no tax rate yet. */
  notReady: (club: string) => `${club} hasn’t finished setting up this event’s price, so the list can’t be sent yet. Ask ${club} to finish it.`,
  /** ES014: the price or tax moved between the page and the send. */
  priceMoved: 'The price changed while you were sending. Look the list over and send it again.',
  /** What the CLUB reads when it cancels an event a team has been billed for (cancel for teams is part 4; until then it says so). */
  cancelBilled: 'A team has been billed for this event, so it can’t be cancelled here yet. Cancelling an event that teams have paid for is coming.',
} as const;
