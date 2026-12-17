/**
 * BACK FROM "YOU'RE SIGNED UP" GOES TO THE EVENT PAGE (owner 2026-12-16, One app Android session 3 walk, call 1).
 *
 * Paying leaves the sign-up form for Stripe, and Stripe returns to a new page, so Back would load the form again, emptied
 * (or "This event is full", when the payment took the last spot): a family could think they must sign up again. The page
 * that says they paid leaves a note in this tab, keyed by the event page's address; the sign-up page, reached by Back with
 * that note, steps on to the event page. The note is used once: any other visit to the sign-up page just clears it.
 *
 * ⚠ The note lives in this tab, for one web address. On a club's own domain Stripe returns to our main address, so there the
 * note doesn't reach the form and Back behaves as the browser does.
 */
export const paidNoteKey = (eventHref: string) => `flhq:event-paid:${eventHref}`;

/**
 * What the sign-up page does when it is shown: `back` (the entry before is the event page, so one step leaves no second copy
 * of it in history), `replace` (there is no event page behind: a shared sign-up link), or nothing.
 */
export function spentFormMove(p: { noted: boolean; byBack: boolean; previousPath: string | null; eventPath: string }): 'back' | 'replace' | null {
  if (!p.noted || !p.byBack) return null;
  return p.previousPath === p.eventPath ? 'back' : 'replace';
}
