/**
 * ⚖ THE PORTAL'S THREE OFF-TEAM PAGES NAME THEMSELVES IN THE STRIP (owner 2026-11-23, reversing navigation Phase 4's "the hub,
 * notifications, Plan & billing keep today's strip"). Notifications, Plan & billing and Join a club live at
 * `/{org}/coaches/{page}`, not under a team, yet the sidebar beside them still stands on the coach's last team — so a full-width
 * "Coaches Portal" strip over a team sidebar read as a half-converted screen. They now wear the team pages' split strip: "Coach"
 * over the sidebar, the PAGE's name over the page, and NO team facts (the page is the workspace's, not the team's).
 *
 * ⚖ A PHONE NAMES THEM IN ITS BAR (Staff on a phone P4, owner 2026-12-24; it was "a phone has no bar on these pages"): at 900 and
 * under `CoachesChrome` draws `CoachOffTeamBar` on exactly these addresses, with the "?" as its last control.
 *
 * One list, one rule: the strip and the phone's bar read it to name the page; the page header reads the same answer to drop its
 * paper title at every width. The words are the pages' own constants, so the three cannot disagree.
 *
 * Pure (no React), so it is unit-testable and safe on the server's first paint. The team hub is NOT on this list: it names no
 * single page and keeps today's strip.
 */
import { PLAN_BILLING_TITLE } from './plan-billing-title.ts';
import { JOIN_A_CLUB_TITLE } from './join-a-club-title.ts';

export const COACH_NOTIFICATIONS_TITLE = 'Notifications';

/** These pages publish their help topic once their data has loaded (Join a club shows "Loading…" first), so the strip and the
 *  phone's bar hold the "?"'s width until it lands, up to a few seconds. */
export const OFF_TEAM_HOLD_MS = 4000;

const OFF_TEAM_PAGE = /\/coaches\/(billing|notifications|link-org)\/?$/;

const NAMES: Record<string, string> = {
  billing: PLAN_BILLING_TITLE,
  notifications: COACH_NOTIFICATIONS_TITLE,
  'link-org': JOIN_A_CLUB_TITLE,
};

/** The strip's name for an off-team page, from the address alone; null on every other address. */
export function coachOffTeamPageName(pathname: string): string | null {
  const m = OFF_TEAM_PAGE.exec(pathname);
  return m ? NAMES[m[1]] ?? null : null;
}
