/**
 * lib/store-app-words.ts — the words the store app shows where a browser shows a plan, a price or an upgrade
 * (One app, Stage A2; owner ruling 2026-12-14: "plan as a fact, no link"). Apple 3.1.3(f) and Google Play's payments
 * policy allow a free companion app to a paid web tool only with no purchase and no call to action, so these words
 * name no plan to buy, no price, no address and no link. The plan a club or coach HAS is a fact and may be named.
 *
 * One home, so every screen says it the same way (AGENCY_RULES "one spelling"). Wording settled by /marketing 2026-12-14.
 */
import { formatStoredDate } from './timezone';
import { requiresPlanCopy, type PlanFeature } from './plan-features';

const day = (iso: string) => formatStoredDate(iso, { longMonth: true });

export const STORE_APP_WORDS = {
  /** The plan fact's date line. "Paid through" stays true whether or not a cancel is waiting, so it never says "Renews"
   *  about a plan that is ending (the browser's page reads that from the billing snapshot, which the app never loads). */
  paidThrough: (iso: string) => `Paid through ${day(iso)}`,
  trialEnds: (iso: string) => `Trial ends ${day(iso)}`,
  /** Where a lock line or a locked tool names a plan in a browser. */
  notInPlan: 'Not included in your current plan',
  /** A toast's title where a browser says "X is on Tournament Plus". */
  notInPlanTitle: (what: string) => `${what} isn’t included in your current plan`,
  /** A seat-limit refusal, where the server's sentence says "Upgrade to add more". */
  seatsFull: 'Every seat on your current plan is in use. Free a seat first. Your plan and billing are managed on the web.',
  /** Under the plan fact on Plan & billing, and wherever a plan screen is replaced. */
  managedOnWeb: 'Your plan and billing are managed on the web.',
  /** Where a browser offers a plan step or a plan choice (admin onboarding). */
  planStepOnWeb: 'Choosing your plan is done on the web. Your organization is saved, and everything you set up here stays.',
  /** The schedule's sentences that name Tournament Plus in a browser (`lib/schedule-words.ts`): the same facts, no plan. */
  seesMoves: 'After this, a moved game updates those schedules. Phone alerts to followers aren’t included in your current plan.',
  publishedNoAlerts: (division: string) => `${division} is published: a change shows on the public site and in the app straight away. Phone alerts to followers aren’t included in your current plan, so nobody gets a notification.`,
  moveNoAlerts: 'The new time shows on the public site and in the app straight away, and a team linked to a Coaches Portal sees it on its own schedule. Phone alerts aren’t included in your current plan, so nobody gets a notification.',
  noGamesPlayoffsOnly: 'This tournament is playoffs only. Build the bracket by hand. The playoff generator isn’t included in your current plan.',
  noGamesNoPlayoffs: 'Add your games by hand — a day of scrimmages is a handful of rows. The round-robin generator isn’t included in your current plan.',
  noGamesBoth: 'Add games by hand, or build the playoff bracket by hand. The round-robin and playoff generators aren’t included in your current plan.',
} as const;

/**
 * A plan lock said as a toast. A browser gets its own words ("Export is on Tournament Plus"); the store app gets what is
 * not included and where plans are managed, naming no plan. Call with `isAppShell()` at the moment of the tap.
 */
export function planLockToast(inApp: boolean, what: string, browser: { title: string; message: string }): { title: string; message: string } {
  return inApp ? { title: STORE_APP_WORDS.notInPlanTitle(what), message: STORE_APP_WORDS.managedOnWeb } : browser;
}

/**
 * The sentence a locked row or button shows where a browser says which plans include a feature ("…included with
 * Tournament Plus, League Plus, and Club"). The store app gets the plain words and names no plan. Screens call this
 * instead of `requiresPlanCopy`, with `useInStoreApp()` as `inApp` (the build check pins it).
 */
export function planGateCopy(inApp: boolean, feature: PlanFeature): string {
  return inApp ? STORE_APP_WORDS.notInPlan : requiresPlanCopy(feature);
}
