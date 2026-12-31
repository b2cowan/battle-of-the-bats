/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CLOSE MY ACCOUNT — THE IN-APP WORDS (Stage 4; drawing CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html frames 1b, 2 to 8, 9 and email 13a,
 * all ruled 2026-12-14; the Stage 4 asks of 2026-12-15 in plan §16). One home for the close card, the close screen, the
 * re-confirm window, the "closed" screen, the close route's refusals, the reopen page and the closed email. Client-safe:
 * pure strings and builders, no server import. The /marketing and /legal pass runs over this file once (plan §15).
 *
 * Corrected from the drawing, on purpose:
 *   - 6b's hand-over row: never "…and billing owner" or "The plan carries on with them" (§13 ⚠): the billing owner does not
 *     move (S3-1); the plan runs to its date and won't renew, and the new owner takes it up then with their own card.
 *   - 6b case (i)'s "keep using it… it becomes a free team" was drawn before Stage 3 C: the longest-serving head coach becomes
 *     the owner, and is emailed the closer's name (/legal, §16 Stage 3 B/C review).
 *   - No pronoun for a child ("her teams"): the child's name, or "their".
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { possessive } from './utils';
import type { PlanStanding } from './account-close';

export const UNDO_DAYS_WORD = '14 days';

/** The last card on Sign-in & security (frame 1b, D2). */
export const CLOSE_CARD_WORDS = {
  title: 'Close account',
  body: 'Ends your sign-in and removes you from every team and club. You can undo it for 14 days.',
  button: 'Close my account',
} as const;

/** One row of "What ends". */
/** One What-ends row; `icon` names its leading icon (the drawing's olive row icons). */
export type EndsRow = { icon: 'signIn' | 'child' | 'seat' | 'alerts'; label: string; sub: string };
/** A warning band (frames 4 to 6): a bold first line, then the rest (the drawing's callouts). */
export type Band = { lead: string; text: string };

/** A list of names, as a sentence says it: "Sam", "Sam and Priya", "Sam, Priya and Chris". */
export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** A team's or club's name with a possessive, or a quiet fallback. */
const of = (name: string) => possessive(name);

/** What a stopped plan has left. One on a free trial or with a payment being retried never reads as paid (/legal 2026-12-16). */
const timeLeft = (date: string | null, standing?: PlanStanding) => standing === 'trial'
  ? `Its free trial runs to ${date ?? 'its end date'}, and you won’t be charged.`
  : standing === 'retrying'
    ? 'A payment that hasn’t gone through may still be taken.'
    : `It stays paid${date ? ` through ${date}` : ' to its renewal date'}.`;
/** /legal 2026-12-16: "before then" over-promised on a long plan; the undo link lasts 14 days. */
const renewsOnReopen = (standing?: PlanStanding) =>
  `If you reopen your account within 14 days, and before ${standing === 'retrying' ? 'the plan ends' : 'that date'}, it renews again.`;

export const CLOSE_SCREEN_WORDS = {
  title: 'Close my account',
  lead: 'Closing ends your sign-in on every device. You have 14 days to change your mind.',

  endsHeading: 'What ends',
  signIn: (twoStep: boolean): EndsRow => ({
    icon: 'signIn',
    label: 'Your sign-in',
    sub: twoStep ? 'Email, password and two-step on every device' : 'Email and password on every device',
  }),
  childLink: (child: string): EndsRow => ({
    icon: 'child',
    label: `Your link to ${child}`,
    sub: `You stop seeing ${of(child)} teams. Their other guardians are not affected.`,
  }),
  clubSeat: (role: string, club: string): EndsRow => ({
    icon: 'seat',
    label: 'Your club role',
    sub: `${role} at ${club}. You lose access to the club’s screens.`,
  }),
  teamSeat: (team: string, free: boolean): EndsRow => ({ icon: 'seat', label: 'Your team role', sub: free ? `${team}, a free team` : team }),
  alerts: (calendar: boolean): EndsRow => ({
    icon: 'alerts',
    label: 'Alerts and emails',
    sub: calendar ? 'Notification settings, phone alerts and your calendar link' : 'Notification settings and phone alerts',
  }),

  staysHeading: 'What stays, and why',
  childRecords: (child: string, club: string) =>
    `Records the club keeps about ${child}, such as attendance and what is owed, stay with ${club}. To ask for them to be deleted, write to ${club}.`,
  law: 'What the law makes us keep, such as the terms you accepted.',
  recordsLead: (club: string | null) => club
    ? `${of(club)} records show you as the person who did these. They keep only the name the club knew you by.`
    : 'Club records show you as the person who did these. They keep only the name the club knew you by.',
  recordKinds: {
    money: 'Money entries',
    documents: 'Documents',
    emails: 'Emails sent to families',
    other: 'Other club records',
  },

  /** Warnings: a line, never a gate (ruling 3, §9.1). */
  /** A free team has no season (a tournament-only team), so it never says one is live (/design 2026-12-15). */
  onlyCoachFree: (team: string): Band => ({
    lead: `You are the only coach on ${team}.`,
    text: 'When your 14 days end, the team is deleted with its players, events, fees and announcements. Download or print anything you need first.',
  }),
  onlyCoachPaid: (team: string, live: boolean): Band => ({
    lead: `You are the only coach on ${team}, a paid team.${live ? ' Its season is live.' : ''}`,
    text: 'When your 14 days end, the team is deleted with its season, roster, money and families’ records. Download or print anything you need first.',
  }),
  /** The only coach of a team closing keeps (owner 2026-12-16): no card paid by them, so nothing is deleted. A club can add a
   *  coach itself; on a coach's own team nobody is left who can, so we do. */
  onlyCoachKeptOwn: (team: string): Band => ({
    lead: `You are the only coach on ${team}.`,
    text: 'The team is kept, but nobody will be able to open it until we add a coach. Write to us first if someone else should run it.',
  }),
  onlyCoachKeptClub: (team: string, club: string): Band => ({
    lead: `You are the only coach on ${team}.`,
    text: `The team is kept, and ${club} can add another coach. Tell them before you close if someone else should run it.`,
  }),
  carriesOn: (team: string): Band => ({ lead: `${team} carries on.`, text: 'Its other coaches keep the team, its season and its records. Only your role on the team ends.' }),
  unsettled: (team: string, families: number): Band => ({
    lead: `${team} has unsettled money.`,
    text: `${families === 1 ? '1 family still owes' : `${families} families still owe`}. It stays with the team. It doesn’t stop you closing.`,
  }),
  /** A coach team the person alone owns but does not pay for: its head coach steps in (Stage 3 C). */
  stepsInBand: (team: string, headCoach: string): Band => ({
    lead: `${team} gets a new owner.`,
    text: `${headCoach} becomes the team’s owner, and we email them your name.`,
  }),
  /** A club they alone own and asked us to delete: closing stops its plan renewing (owner 2026-12-16). */
  clubPlanBand: (club: string, date: string | null, standing?: PlanStanding): Band => ({
    lead: `Closing stops ${of(club)} plan renewing.`,
    text: standing ? timeLeft(date, standing) : `${timeLeft(date)} The time already paid isn’t refunded.`,
  }),

  /** Owners (frames 6a, 6b). */
  soleOwnerLead: (clubs: string[]): Band => ({
    lead: clubs.length === 1 ? `Hand over ${clubs[0]} before you close.` : 'Hand over each club below before you close.',
    text: 'Make an admin a co-owner, or ask us to delete the club.',
  }),
  clubNeeds: 'You are the only owner.',
  clubFine: 'Has other owners. Nothing to do.',
  clubRequested: 'Deletion request sent. You can close.',
  makeCoOwner: 'Make an admin a co-owner',
  makeCoOwnerSub: (twoStep: boolean) => `They own the club with you.${twoStep ? ' We ask for your two-step code.' : ''}`,
  listFailed: 'We couldn’t load who you can choose. Try again.',
  askToDelete: 'Ask us to delete the club',
  askToDeleteSub: 'We reply within 30 days. Nothing is deleted until you confirm.',
  closeOff: 'Off until each club above has a co-owner or a deletion request.',

  paidTeamLead: (team: string, coaches: string[]) => coaches.length > 0
    ? `You own ${team}, a paid team. ${nameList(coaches)} coach${coaches.length === 1 ? 'es' : ''} it with you.`
    : `You own ${team}, a paid team.`,
  handOver: 'Hand over to a coach',
  handOverSub: (date: string | null, twoStep: boolean) =>
    `Optional. The coach you pick becomes the team’s owner. Your plan runs to ${date ?? 'its renewal date'} and won’t renew; they can take it up then with their own card.${twoStep ? ' We ask for your two-step code.' : ''}`,
  withoutHandOver: 'If you close without handing over',
  planHeading: 'The team’s plan',
  planFacts: { plan: 'Plan', wontRenew: 'Won’t renew', paidThrough: 'Paid through' },
  noRefund: 'The time already paid isn’t refunded.',
  /** The team's plan card when nothing has been paid for the time left (/legal 2026-12-16). */
  trialRunsTo: 'Free trial to',
  noCharge: 'You won’t be charged.',
  stillTaken: 'A payment that hasn’t gone through may still be taken.',
  /** S3-3 and /legal: the head coach becomes the owner and is emailed the closer's name. */
  stepsIn: (headCoach: string) =>
    `${headCoach} becomes the team’s owner, and we email them your name. They can take the plan up with their own card when it ends.`,
  nobodyStepsIn: (coaches: string[]) =>
    `None of its coaches is a head coach who can become its owner. ${nameList(coaches)} keep${coaches.length === 1 ? 's' : ''} using the team; write to us if it needs an owner.`,
  /** Stage 4 words (§16, Stage 2 review): plans a close leaves as they are. */
  planLeft: {
    already_ending: (team: string) => `${of(team)} plan was already set to end, so closing leaves it as it is.`,
    free_time: (team: string) => `${team} is on free time from us, so closing leaves its plan as it is.`,
    not_billed: (team: string) => `Nothing bills ${of(team)} plan, so closing leaves it as it is.`,
    // A real subscription whose payments stopped going through: the close ends it now, and the reopen link does not bring
    // it back (endCoachPlan `ended`; /review 2026-12-15).
    ends_now: (team: string) => `Payments on ${of(team)} plan aren’t going through, so closing ends the plan now. Reopening your account doesn’t bring it back.`,
  },
  /** Stage 4 ask (2026-12-15): plans on the closer's card on teams they don't alone own. */
  paidForHeading: 'Plans you pay for',
  paidForLine: (team: string, date: string | null, standing?: PlanStanding) => standing
    ? `${of(team)} plan won’t renew on your card. ${timeLeft(date, standing)}`
    : `${of(team)} plan won’t renew on your card; paid through ${date ?? 'its renewal date'}.`,
  /** `anyPaid`: at least one of the lines above is time already paid for. */
  paidForNote: (anyPaid: boolean) => `${anyPaid ? 'The time already paid isn’t refunded. ' : ''}The team’s owners are told by email, with your name. Keep your invoice emails from Stripe: after 14 days we can’t find them for you.`,

  /** The undo line, in three parts so the address can be bold (the drawing). */
  undo: (plans: number) => ({
    before: `You can undo this for 14 days${plans === 0 ? '' : plans === 1 ? ', and the plan renews again if you undo before it ends' : ', and the plans renew again if you undo before they end'}. We will email a link to `,
    after: '. After 14 days we delete your sign-in and contact details. Records a club or the law makes us keep stay.',
  }),
  keep: 'Keep my account',
  close: 'Close my account',

  /** §9.2, ruled: a person with no password sets one first (the shipped reset flow). */
  noPassword: 'You haven’t set a password yet. Set one first, then come back here to close your account.',
  setPassword: 'Set a password',

  readFailed: 'We couldn’t read what closing would change. Refresh the page to try again.',
} as const;

/** The re-confirm window (frames 7a, 7b; D5: the red confirm). */
export const CLOSE_CONFIRM_WORDS = {
  title: 'Close your account?',
  passwordLead: 'Type your password to close your account. You will be signed out everywhere.',
  codeLead: 'Type the 6-digit code from your authenticator app. You will be signed out everywhere.',
  confirm: 'Close my account',
} as const;

/** The "closed" screen (frame 8, D4). */
export const CLOSED_WORDS = {
  title: 'Your account is closed',
  until: (date: string) => `You have until ${date} to change your mind.`,
  emailed: (email: string) => `We emailed an undo link to ${email}. Open it before then and your account comes back with its teams and clubs.`,
  plan: (team: string, date: string | null, standing?: PlanStanding) => `${of(team)} plan won’t renew. ${timeLeft(date, standing)}`,
  paidFor: (team: string, date: string | null, standing?: PlanStanding) => `${of(team)} plan won’t renew on your card. ${timeLeft(date, standing)}`,
  endedNow: (team: string) => `${of(team)} plan ended today because its payments weren’t going through. Reopening doesn’t bring it back.`,
  back: 'Back to sign in',
} as const;

/** The close route's refusals: a code the screen reads, and the words it shows. */
export type CloseRefusal = 'not_signed_in' | 'no_password' | 'wrong_password' | 'too_many_tries' | 'sole_owner' | 'in_progress' | 'failed' | 'no_answer'
  | 'link_spent' | 'not_by_link' | 'banned';
export const CLOSE_REFUSALS: Record<CloseRefusal, string> = {
  not_signed_in: 'Sign in again to close your account.',
  no_password: 'Set a password first, then close your account.',
  wrong_password: 'That password didn’t work.',
  too_many_tries: 'Too many tries. Wait 15 minutes, then try again.',
  sole_owner: 'Hand over every club you are the only owner of first. Nothing changed.',
  // A second press while the first close is still running (/review 2026-12-15): it is not told "closed" before it is.
  in_progress: 'Your account is already being closed. An email confirms it when it’s done.',
  // A failed close is put back, but this device may have been signed out on the way: say what to do if it was.
  failed: 'Your account wasn’t closed. Try again, signing in first if you’re asked to.',
  // The request went but no answer came back (a dropped connection): the email is the only sure sign.
  no_answer: 'We didn’t hear back. If an email says your account is closed, it is. If none comes, sign in and try again.',
  // Stage 5, the emailed confirm page's route (S5-1).
  link_spent: 'That link has expired or was already used. Ask for a new one.',
  not_by_link: 'Close your account from Account › Sign-in & security. It asks for your password or code first.',
  banned: 'This account can’t be closed here. Write to our support team.',
};

/** The undo landing page (frame 9): three states. */
export const REOPEN_WORDS = {
  askTitle: 'Reopen your account?',
  askSub: (closedOn: string, until: string) => `Your account was closed on ${closedOn}. You can reopen it until ${until}.`,
  askPlans: (plans: number) => plans === 1
    ? 'Reopening also keeps the plan renewing, if it hasn’t ended yet.'
    : 'Reopening also keeps the plans renewing, each one that hasn’t ended yet.',
  reopen: 'Reopen my account',
  reopening: 'Reopening…',
  doneTitle: 'Welcome back',
  doneSub: 'Your account is open again. Sign in, then turn phone alerts and any calendar link back on.',
  donePlanPassed: 'A plan whose date passed while your account was closed has ended.',
  spentTitle: 'This link can’t be used',
  /** Frame 9 spent: a bold first sentence, then the rest (/design 2026-12-15). */
  spentLead: 'That link has expired or was already used.',
  spentSub: (contact: string) =>
    `If your account was closed more than 14 days ago, its sign-in and contact details have been deleted. Write to ${contact} if you need help.`,
  failed: 'Your account couldn’t be reopened just now. Try the button again.',
  signIn: 'Sign in',
  back: 'Back to sign in',
} as const;

/** Email 13a (the closed email, with the undo link). */
export const CLOSED_EMAIL_WORDS = {
  subject: (shortDate: string) => `Your account is closed. You can undo it until ${shortDate}.`,
  heading: 'Your account is closed',
  lead: 'You closed your FieldLogicHQ account today. Your sign-in has ended on every device.',
  plan: (team: string, date: string | null, standing?: PlanStanding) => `${of(team)} plan won’t renew. ${timeLeft(date, standing)} ${renewsOnReopen(standing)}`,
  paidFor: (team: string, date: string | null, standing?: PlanStanding) =>
    `${of(team)} plan won’t renew on your card. ${timeLeft(date, standing)} ${renewsOnReopen(standing)}`,
  endedNow: (team: string) => `${of(team)} plan ended today because its payments weren’t going through. Reopening your account doesn’t bring it back.`,
  changed: 'Changed your mind? Use the button within 14 days and your account comes back with its teams and clubs. Phone alerts, calendar links and invitations you had sent are not restored.',
  /** /accounting 2026-12-15: after the wipe nobody can find the person's invoices for them. */
  invoices: 'Keep your invoice emails from Stripe. After 14 days we can’t find them for you.',
  button: 'Reopen my account',
  fine: (until: string) =>
    `The link works until ${until}, and once. After that we delete your sign-in and contact details. Records the law makes us keep, such as what you agreed to and what you paid, stay. A club’s records that show who did something keep only a name.`,
  notYou: (contact: string) => `If this wasn’t you, use the button now, then change your password. You can reach us at ${contact}.`,
} as const;

/**
 * Email 13b (the day-14 email, Stage 6 S6-1, ruled 2026-12-15 as /marketing drafted it and /legal checked it). It goes BEFORE
 * the wipe, so it says "deleting today", never "deleted", "for good" or "bare name" (/legal Stage 4 review). No button, no
 * offer, no price: a CASL service message. What stays names the records kept by choice as well as by law (/legal SHOULD,
 * ruled by the owner 2026-12-15): our security records and, for someone who had unsubscribed, the do-not-email list.
 */
export const CLOSED_FINAL_EMAIL_WORDS = {
  subject: 'Your 14 days are over. We’re deleting your sign-in today.',
  heading: 'Your 14 days are over',
  lead: 'You closed your FieldLogicHQ account 14 days ago, and the undo link has ended. Today we’re deleting your sign-in and contact details.',
  stays: 'Some records stay: what you agreed to and what you paid, our own security records, and, if you had unsubscribed from our promotional email, your address on our do-not-email list.',
  /** /accounting 2026-12-15 (13a's reason): after the wipe nobody can find the person's invoices for them. */
  invoices: 'Keep your invoice emails from Stripe. We can’t find them for you now.',
  again: 'You can sign up again at any time with a new account. It starts empty.',
  /** /legal: "about this account", not "to this address" (a club invite or a new signup may write to it later). */
  last: 'This is the last email we’ll send you about this account.',
  contact: (contact: string) => `Questions? You can reach us at ${contact}.`,
} as const;

/* ── Stage 5: the public page, its email and the emailed confirm page (frames 10, 11, 12a to 12c; S5-1 to S5-3) ───────── */

/** The request email (S5-2, ruled 2026-12-15 as /marketing drafted it). */
export const CLOSE_REQUEST_EMAIL_WORDS = {
  subject: 'Close your FieldLogicHQ account?',
  heading: 'Close your account?',
  // /legal 2026-12-15 (S1): "closes", not "changes": opening the link signs that browser in and uses the link up.
  lead: 'We got a request to close your FieldLogicHQ account. The button opens a page that shows what closing does. Nothing closes until you press Close there.',
  button: 'Review and close my account',
  fine: 'The link works for 1 hour, and once.',
  notYou: (contact: string) =>
    `If this wasn’t you, ignore this email. Nothing happens unless you press the button, and your account stays as it is. You can reach us at ${contact}.`,
} as const;

/** Frame 10 (the request page) and frame 11 (check your email). The sent words are forgot-password's no-tell sentence. */
export const CLOSE_REQUEST_WORDS = {
  title: 'Close your account',
  // /legal 2026-12-15 (S2): Google asks the page to name the app.
  sub: 'Can’t sign in to FieldLogicHQ, or would rather not open the app? Enter your email and we will send you a link.',
  send: 'Send me a link',
  sending: 'Sending…',
  nextHeading: 'What happens next',
  /** /marketing 2026-12-15: "if an account uses it" keeps the no-tell; the deletion words are the close screen's undo line. */
  next: 'We email a link to that address if an account uses it. Opening it shows what closing does and asks you to confirm. Closing ends your sign-in at once. You have 14 days to change your mind, then we delete your sign-in and contact details.',
  /** /legal 2026-12-15 (S2): Google asks the page to say any step needed first. */
  firstStep: 'If you are the only owner of a club, hand it over or ask us to delete it first. A paid team plan won’t renew, nor will the plan of a club you alone own and have asked us to delete.',
  /** /legal (f): what is kept, one line, then the Privacy link on its own line (a 44px tap target; /design 2026-12-15). */
  // /legal 2026-12-15 (M3): what stays, as the closed email says it (a kept name is the club's own record).
  kept: { text: 'Some records stay: what the law makes us keep, such as what you agreed to and what you paid, and a club’s records that show you did something, which keep only your name.', link: 'Read more in our Privacy Policy' },
  /** The drawn foot, corrected to the real door (ruling 5, D2). */
  signedIn: 'Signed in? Close it from ',
  signedInPath: 'Account › Sign-in & security › Close account',
  expiredLead: 'That link has expired or was already used.',
  expiredText: 'Ask for a new one below.',
  failedLead: 'We couldn’t send the link.',
  failedText: 'Check your connection and try again.',
  limitedLead: 'Too many tries.',
  limitedText: 'Wait a while, then try again. Check your inbox and spam folder for a link you already asked for.',
  sentTitle: 'Check your email',
  sent: { before: 'If an account exists for ', after: ', a link is on its way. It works for 1 hour. Check your spam folder too.' },
  /** /legal 2026-12-15 (S3): the same line for every address (no-tell), so nobody is left at a dead end. */
  sentHelp: (contact: string) => `Nothing after a few minutes, or you closed your account in the last 14 days? Write to ${contact}.`,
  differentEmail: 'Use a different email',
  home: 'Back to home',
} as const;

/** The emailed link's own pages: the scanner-safe tap page, then the confirm page (frame 12) and its states. */
export const CLOSE_LINK_WORDS = {
  openTitle: 'Close your account?',
  openSub: 'Next you will see what closing does. Nothing closes until you confirm.',
  openButton: 'Continue',
  loading: 'Loading…',

  title: 'Close your account?',
  sub: 'Check this is what you want. Nothing happens until you press the button.',
  /** 12b: the code comes first, so nothing about the account shows to someone who has only the email. */
  /** The shipped code step under it carries "Lost your phone?" (support's 24-hour reset), so no second lost-codes line. */
  codeSub: 'Type your two-step code to see what closing does. Nothing closes yet.',
  /** The code step's one button after a backup code (it would say "Continue to your new password", the reset's words). */
  codeContinue: 'See what closing does',
  closing: 'Closing…',

  /** 12c: a club this person alone owns. Handing over needs the account's close screen. */
  soleOwnerLead: (clubs: string[]) => `You are the only owner of ${nameList(clubs)}.`,
  soleOwnerText: 'Hand each club over, or ask us to delete it, before you close your account. Both are on the close screen in your account.',
  soleOwnerButton: 'Go to Close account',

  /** The link has run out, or this browser holds no session it opened. */
  spentTitle: 'This link can’t be used',
  spentLead: 'That link has expired or was already used.',
  spentText: 'Ask for a new one. It works for 1 hour.',
  spentButton: 'Send me a new link',

  /** Signed in with a password, not by the link: the in-app close asks for it again (S5-1). */
  passwordTitle: 'You are already signed in',
  /** The same sentence as CLOSE_REFUSALS.not_by_link. */
  passwordText: 'Close your account from Account › Sign-in & security. It asks for your password or code first.',
  passwordButton: 'Go to Close account',
} as const;
