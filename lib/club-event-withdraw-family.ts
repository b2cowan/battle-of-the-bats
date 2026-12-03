/**
 * THE FAMILY'S ASK TO WITHDRAW, the pure rules (Board Ready Stage 5 Part 4 Session 4B, Session 1; drawing tab 2; /legal 4B M2.1,
 * M3, S2; /accounting SHOULD 8). Which people get a tick, who a request named, what stands after each refund, and whether the
 * door shows. No server imports: the page reads these and a unit test pins them. The words are WITHDRAW_WORDS.mine.
 */

export type WithdrawPerson = { id: string; firstName: string; coming: boolean; withdrawn: boolean; refused: boolean };

/** Who gets a tick: still coming, not already taken off, and not named by a no (the door stays closed for them; /legal S2). */
export const withdrawTicks = <P extends WithdrawPerson>(people: readonly P[]): P[] =>
  people.filter(x => x.coming && !x.withdrawn && !x.refused);

/** First names of the ticked people, in the sign-up's order. */
export const tickedNames = (ticks: readonly WithdrawPerson[], ticked: readonly string[]): string[] =>
  ticks.filter(x => ticked.includes(x.id)).map(x => x.firstName);

/** Everyone who can be ticked is ticked (and there is someone). */
export const everyoneTicked = (ticks: readonly WithdrawPerson[], ticked: readonly string[]): boolean =>
  ticks.length > 0 && ticks.every(x => ticked.includes(x.id));

/** The Everyone tick: all when not all are ticked, none when they are. */
export const toggleEveryone = (ticks: readonly WithdrawPerson[], ticked: readonly string[]): string[] =>
  (everyoneTicked(ticks, ticked) ? [] : ticks.map(x => x.id));

/** One person's tick, in the sign-up's order. */
export const toggleOne = (ticks: readonly WithdrawPerson[], ticked: readonly string[], id: string): string[] =>
  ticks.filter(x => (x.id === id ? !ticked.includes(id) : ticked.includes(x.id))).map(x => x.id);

/** First names of the people a request named (its ids), in the sign-up's order. */
export const askedNames = (people: readonly { id: string; firstName: string }[], requested: readonly string[]): string[] =>
  people.filter(x => requested.includes(x.id)).map(x => x.firstName);

export type PartRefund = { status: 'waiting' | 'pending' | 'succeeded' | 'by_hand'; amountCents: number; refundedOn: string | null };
export type PartLine = { kind: 'refunded' | 'pending' | 'by_hand'; amountCents: number; day: string | null; standsCents: number };

/**
 * The money card's part refunds, oldest first: what each was and what still stands after it. What stands is worked running from
 * what was charged; the LAST line takes what the books say is left (`leftCents`), so the card never drifts from the engine. A
 * refund waiting on a bank debit that is still clearing has moved no money and says nothing.
 */
export function partLines(parts: readonly PartRefund[], chargeCents: number, leftCents: number): PartLine[] {
  const shown = parts.filter(p => p.status !== 'waiting');
  let gone = 0;
  return shown.map((p, i) => {
    gone += p.amountCents;
    return {
      // "Refunded on {day}" needs its day; a refund Stripe accepted with none recorded reads as on its way, never invented.
      kind: p.status === 'succeeded' && p.refundedOn ? 'refunded' : p.status === 'by_hand' ? 'by_hand' : 'pending',
      amountCents: p.amountCents, day: p.refundedOn,
      standsCents: i === shown.length - 1 ? leftCents : Math.max(0, chargeCents - gone),
    };
  });
}

/**
 * Does the family see Ask to withdraw? A paid sign-up (not a bank debit still clearing, not a payment taken back) that is
 * still coming, before the event starts, with no request open and someone left to tick, while paid events are open.
 */
export function withdrawDoorShows(o: {
  open: boolean; coming: boolean; canEnd: boolean; moneyState: string | undefined; takenBack: boolean; requestOpen: boolean; tickable: number;
}): boolean {
  return o.open && o.coming && o.canEnd && o.moneyState === 'paid' && !o.takenBack && !o.requestOpen && o.tickable > 0;
}
