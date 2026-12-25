/**
 * lib/consumer-page-bar.ts — WHAT THE APP'S OWN TOP BAR SAYS ON EACH PAGE (One app Track C, Session C1-A; owner rulings
 * A1, P1 and P2 of 2026-12-19, `docs/projects/active/ONE_APP_PLAN.md` §9; C1-A asks ruled the same day).
 *
 * ⚖ ONE BAR RECIPE (A1): the page's name in the bar, a small line under it only where there is a real fact (Today's date),
 * and one level down a back arrow. At the app's own first level (P1) the bare olive mark stands at the left where the arrow
 * would be, so the corner shows the level. Phone width only (C1-A ask 1: every phone — the app, the installed web app and a
 * phone browser); a computer keeps its top bar.
 *
 * Everything here is read from the ADDRESS (and whether the person is signed in, which the consumer layout already knows on
 * the server), so the server's first paint is the last — the way the coach bar reads `coachDeskTitleAt`. A page under
 * `app/(consumer)/` with no entry here fails `tests/unit/consumer-page-bar.test.ts`.
 *
 * `parent: null` is a page with nowhere to go back to: the app's first level, and the pages a person ARRIVES at from an
 * email or a sign-in (an invitation, a password reset, closing an account by link). They wear the mark, never an arrow.
 *
 * The names are the pages' own words, kept as literals so this module pulls no word file into the bar's bundle; the guard
 * test holds each one equal to the word file the page reads (one spelling, everywhere).
 */
import { safeNextPath } from './safe-redirect';
import { WORKSPACE_KIND_LABEL, PLATFORM_PORTAL_LABEL } from './workspace-labels';
import { formatWeekdayDate, tournamentToday } from './timezone';

/** A place the arrow leads, and the name it is spoken by ("Back to Inbox"). */
export interface BarLink { href: string; label: string }

/**
 * The page's own button at the bar's right end (it moved up out of the page's heading row). ONE copy of each: the bar and
 * the page's heading row, which a computer still shows, both read it here, so the two doors cannot drift.
 */
export const BAR_ACTIONS = {
  find: { href: '/discover', label: 'Find teams, clubs and tournaments', title: 'Find' },
  alerts: { href: `/account/notifications?back=${encodeURIComponent('/inbox')}`, label: 'Alert settings', title: 'Alert settings' },
} as const;
export type BarAction = keyof typeof BAR_ACTIONS;

/** Today's date as Today names it ("Saturday, December 19", the org's day), for the bar's small line and the computer's heading. */
export const todayDateLabel = (): string => formatWeekdayDate(tournamentToday());

export interface ConsumerBar {
  /** The page's name, the bar's first line. */
  name: string;
  /** Where the arrow goes. Null: the app's first level, or a page you arrive at — the mark stands there instead. */
  parent: BarLink | null;
  /** The small line under the name. Only Today has one (its date); another page gets one only for a real fact. */
  line?: 'date';
  action?: BarAction;
  /** 'page': the page keeps its own heading (a record's name, which wraps; a sign-in card's title), so the bar's name is
   *  not the screen's <h1>. Otherwise the page's heading folds away at phone width and the bar's name is the <h1>. */
  heading?: 'page';
  /** 'page': the page draws its own way back (Chat's "Back to your Coaches Portal"), so a recorded `?back=` is left to it. */
  back?: 'page';
}

const TODAY: BarLink = { href: '/today', label: 'Today' };
const ACCOUNT: BarLink = { href: '/account', label: 'Account' };
const FAMILY: BarLink = { href: '/family', label: 'Your family' };
const SIGN_IN: BarLink = { href: '/auth/login', label: 'Sign in' };
const START: BarLink = { href: '/start', label: 'Get started' };
/** The visitor's Home tab is the directory; a signed-in person's front page is Today (One app R1). */
const visitorHome: BarLink = { href: '/discover', label: 'Home' };
const front = (signedIn: boolean): BarLink => (signedIn ? TODAY : visitorHome);

const top = (name: string, more: Partial<ConsumerBar> = {}): ConsumerBar => ({ name, parent: null, ...more });
const down = (name: string, parent: BarLink): ConsumerBar => ({ name, parent });
/** The page keeps its own heading (see `heading`). */
const own = (bar: ConsumerBar): ConsumerBar => ({ ...bar, heading: 'page' });

type Rule = { at: RegExp; bar: (signedIn: boolean, path: string) => ConsumerBar };

/** First match wins; every pattern is anchored. Dynamic segments match one segment (`[^/]+`). */
const RULES: Rule[] = [
  // ── The signed-in bar's own tabs (first level) ──
  { at: /^\/today$/, bar: () => top('Today', { line: 'date', action: 'find' }) },
  { at: /^\/schedule$/, bar: () => top('Schedule') },
  { at: /^\/inbox$/, bar: () => top('Inbox', { action: 'alerts' }) },
  { at: /^\/account$/, bar: () => top('Account') },
  // ── The visitor's tabs; for a signed-in person one level down from Today (Discover from its search, Scores from its row) ──
  // C1-A ask 2 (owner 2026-12-19): the visitor's bar matches the lit tab, "Home"; signed in it is "Discover".
  { at: /^\/(discover|home)$/, bar: (s) => (s ? down('Discover', TODAY) : top('Home')) },
  { at: /^\/scores$/, bar: (s) => (s ? down('Scores', TODAY) : top('Scores')) },
  // Chat is paused and draws no tab; its pages keep their own headings and way back, untouched by this session.
  { at: /^\/chat$/, bar: () => ({ ...own(top('Chat')), back: 'page' }) },
  // ── The account pages ──
  { at: /^\/account\/appearance$/, bar: () => down('Appearance', ACCOUNT) },
  { at: /^\/account\/get-the-app$/, bar: () => down('Get the app', ACCOUNT) },
  { at: /^\/account\/help$/, bar: () => down('Help', ACCOUNT) },
  { at: /^\/account\/notifications$/, bar: () => down('Notification settings', ACCOUNT) },
  { at: /^\/account\/plans$/, bar: () => down('Plans you pay for', ACCOUNT) },
  { at: /^\/account\/security$/, bar: () => down('Sign-in & security', ACCOUNT) },
  { at: /^\/account\/security\/close$/, bar: () => down('Close my account', { href: '/account/security', label: 'Sign-in & security' }) },
  { at: /^\/documents$/, bar: () => down('Your documents', ACCOUNT) },
  { at: /^\/following$/, bar: (s) => down('All following', front(s)) },
  // ── The family pages. A record's own name (a child, a team) stays the page's heading, where it wraps; the bar names the kind ──
  { at: /^\/family$/, bar: (s) => (s ? down('Your family', TODAY) : own(top('Your family'))) },
  { at: /^\/family\/children\/[^/]+$/, bar: () => own(down('Child', FAMILY)) },
  // A team page goes back to Today by default: "Your family" opens the team itself when there is only one, so an arrow to it
  // would loop straight back here (/review 2026-12-19). With several teams the page moves the arrow to "Your family"
  // (ConsumerBarParent), where its own link used to lead; the sign-up page does the same for its team.
  { at: /^\/family\/teams\/[^/]+$/, bar: () => own(down('Team', TODAY)) },
  { at: /^\/family\/teams\/[^/]+\/recap$/, bar: (_s, p) => own(down('Season recap', { href: p.replace(/\/recap$/, ''), label: 'Team' })) },
  { at: /^\/family\/signup\/[^/]+$/, bar: () => down('Your sign-up', FAMILY) },
  { at: /^\/family\/claim\/[^/]+$/, bar: () => own(top('Your family')) },
  // ── The sign-up journey. Its form cards, and the sign-in ones below, keep their titles (an owner call in the C1-A walk) ──
  { at: /^\/start$/, bar: () => own(top('Get started')) },
  { at: /^\/start\/club$/, bar: () => own(down('Explore Club', START)) },
  { at: /^\/start\/league$/, bar: () => own(down('Start a league', START)) },
  { at: /^\/start\/team$/, bar: () => own(down('Start a team', START)) },
  { at: /^\/start\/tournament$/, bar: () => own(down('Start a tournament', START)) },
  { at: /^\/start\/claim\/[^/]+$/, bar: () => own(top('Claim your club')) },
  // ── Signing in, and the pages an email or a sign-in lands on ──
  // Sign in and Create account name themselves once (One app C3, ruling 11, 2026-12-23): at phone width their card's heading
  // leaves sight (StartHead `named`, kept for a screen reader) and this bar is the name you see. The bar stays plain text
  // (`own`) because /auth/login also draws the two-step code step, whose own heading is the screen's one <h1>.
  { at: /^\/auth\/(login|callback|select-org)$/, bar: () => own(top('Sign in')) },
  { at: /^\/auth\/signup$/, bar: () => own(down('Create account', SIGN_IN)) },
  { at: /^\/auth\/(forgot-password|reset-confirm)$/, bar: () => own(down('Reset password', SIGN_IN)) },
  { at: /^\/auth\/reset-password$/, bar: () => own(top('New password')) },
  { at: /^\/auth\/signup-confirm$/, bar: () => own(top('Confirm email')) },
  { at: /^\/auth\/two-step(\/confirm-reset)?$/, bar: () => own(top('Two-step sign-in')) },
  { at: /^\/auth\/accept-(invite|assistant-invite|league-coach|camp-instructor)$/, bar: () => own(top('Invitation')) },
  { at: /^\/auth\/suspended$/, bar: () => own(top('Access paused')) },
  { at: /^\/auth\/reopen$/, bar: () => own(top('Reopen account')) },
  { at: /^\/auth\/close-account(\/open|\/confirm)?$/, bar: () => own(top('Close my account')) },
];

/** The bar for an address, or null for an address this map does not know (the guard keeps that from happening). */
export function consumerBarAt(pathname: string, signedIn: boolean): ConsumerBar | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const rule = RULES.find(r => r.at.test(path));
  return rule ? rule.bar(signedIn, path) : null;
}

/**
 * The workspace a recorded `?back=` names, in the one label vocabulary, or null. Moved here from the account pages' old
 * "Back to your …" bar so that bar (still drawn on a computer) and the phone's arrow cannot disagree. The bare-prefix checks
 * cannot collide with an org slug: 'coaches', 'admin' and 'platform-admin' are reserved slugs.
 */
export function workspaceReturnLabel(path: string): string | null {
  const seg = path.split(/[?#]/)[0].split('/').filter(Boolean);
  if (seg[0] === 'platform-admin') return PLATFORM_PORTAL_LABEL.toLowerCase();
  if (seg[1] === 'admin') return WORKSPACE_KIND_LABEL.organization;
  if (seg[1] === 'coaches') return WORKSPACE_KIND_LABEL.coaches_premium;
  if (seg[0] === 'coaches') return WORKSPACE_KIND_LABEL.coaches_basic;
  return null;
}

/** The app's own pages a `?back=` may name: the first level (the bottom bars' tabs), and All following, whose Score alerts row
 *  opens Notification settings (One app C3, ruling 8). Their names come from the map. */
const BACK_PAGES = new Set(['/today', '/schedule', '/inbox', '/account', '/discover', '/scores', '/following']);
const backPageName = (path: string, signedIn: boolean): string | null =>
  BACK_PAGES.has(path) ? consumerBarAt(path, signedIn)!.name : null;

/**
 * Where the arrow goes. A safe `?back=` (the one recorded-origin pattern, `safeNextPath`) wins when it names one of the
 * app's own pages above — alert settings opened from the Inbox gear go back to Inbox — or a workspace, where the
 * account pages' "Back to your Coaches Portal" used to be words and is now this same arrow with the same target. A `?back=`
 * naming anything else, or this page itself, is ignored, so the arrow cannot be aimed off the app.
 */
export function consumerBarBack(bar: ConsumerBar, rawBack: string | null, pathname: string, signedIn: boolean): BarLink | null {
  // A page that draws its own way back keeps it (Chat), so it never has two.
  const safe = rawBack && bar.back !== 'page' ? safeNextPath(rawBack, null) : null;
  if (safe) {
    const path = safe.split(/[?#]/)[0];
    if (path !== pathname) {
      const first = backPageName(path, signedIn);
      if (first) return { href: safe, label: first };
      const workspace = workspaceReturnLabel(path);
      if (workspace) return { href: safe, label: `your ${workspace}` };
    }
  }
  return bar.parent;
}
