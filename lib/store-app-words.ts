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

/**
 * The words for alerts on a phone, inside the store app (One App, Android session 2). The alert-permission screen is ours,
 * shown before Android's own box; the two group names are what the phone's settings list; the rest are what the switch and
 * "Test this device" say. None names a plan, a price or a link (the plan-out rule above). Wording settled by /marketing
 * 2026-12-15; a change here is a change to the store listing's privacy answers only if it adds a promise.
 */
export const STORE_APP_ALERT_WORDS = {
  /** The permission screen. */
  askTitle: 'Get alerts on this phone',
  askBody: 'FieldLogicHQ can alert this phone when a score comes in for a team you follow, and when something really changes for your team or club. Alerts are optional; stop them any time from Account or this phone’s settings.',
  /** What the alert carries: its text passes through Google's service to reach the phone (legal review 2026-12-15). */
  askGoogle: 'Each alert’s text passes through Google’s service on its way to this phone.',
  askContinue: 'Continue',
  askNotNow: 'Not now',
  /** One plain line for a person who also installed FieldLogicHQ from their browser (they get each alert twice). */
  alsoInBrowser: 'Also installed from your browser? Turn its alerts off there, or you’ll get each alert twice.',
  /** After "Not now" or a refusal: the switch stays off and this says how to turn alerts on later. */
  turnedOff: 'Alerts are off on this phone. You can turn them on any time in Account, under Notifications.',
  /** Android will not ask again (two refusals): say so and offer the phone's settings, never loop. */
  blockedTitle: 'Alerts are turned off in this phone’s settings',
  blockedBody: 'Android won’t ask again. To get alerts, open this phone’s settings, choose Notifications, and turn them on for FieldLogicHQ.',
  openSettings: 'Open phone settings',
  /** Turning alerts on did not work (owner-approved 2026-12-16): the phone's own words, never "open it in your browser". */
  turnOnFailed: 'Couldn’t turn on alerts on this phone. Check you’re online, then try again.',
  saveFailed: 'Couldn’t save this phone. Please try again in a minute.',
  signedOut: 'You’re signed out. Sign in again, then turn alerts on.',
  /** The switch's states (follow star, Account, Notifications). */
  switchOn: 'Alerts on',
  switchOff: 'Alerts off',
  /** The phone's two alert groups (Android channels), as its settings list them. */
  channelScores: 'Scores',
  channelScoresAbout: 'Scores and results for teams you follow.',
  channelTeamClub: 'Your team and club',
  channelTeamClubAbout: 'Changes and notices from your team or club, like a moved game.',
  /** "Test this device" as it reads for a phone. */
  testBody: 'If you can see this, alerts are reaching this phone.',
  testDelivered: 'Test alert sent. It should appear on this phone within a few seconds. If it doesn’t, check FieldLogicHQ’s notification settings on the phone.',
  testNotConfigured: 'Phone alerts aren’t set up on our side yet. Nothing was sent.',
  testGone: 'This phone had stopped receiving alerts, so we removed it. Turn alerts off and on again to add it back.',
  testRefused: 'The alert service turned the request down. That’s a problem on our side, and it’s logged for review.',
  testFailed: 'The test alert couldn’t be sent. Please try again. If it keeps failing, it’s logged for review.',
  /** A phone in the "your devices" list. */
  // dot-join-ok: the device and that it is the app (two items)
  deviceLabel: (model: string | null) => (model ? `${model} · app` : 'This phone · app'),
} as const;
