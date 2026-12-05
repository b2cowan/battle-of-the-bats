/**
 * WHO A REP TEAM'S FAMILIES ARE, FOR ONE CLUB SEND (Scheduling end to end Stage 8, S8·2 to S8·4; /legal
 * REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md). The rule, once, as a pure function over what was read:
 *
 *   · the team's schedule closed to families → nobody is told (a link in the email would lead nowhere; `notifyFamiliesOfGameUpdate`'s gate);
 *   · a CONNECTED family only: a verified link whose child is on the team's live, non-call-up roster (the read already
 *     applied that — `verifiedLinksReachingRepTeam`); never an address typed on a roster;
 *   · ONE notice per person: a parent with two children on the team is one bell and one email;
 *   · a family who unsubscribed from the club's emails gets the bell and NOT the email (Privacy 2026-12-02 §12);
 *   · the children on the roster whose parents have not connected are COUNTED, never named.
 */
import { normalizeGuardianEmail } from './guardian-email';

export interface FamilyLink { userId: string | null; email: string; childId: string }

export interface TeamFamilies {
  /** The team's schedule is closed to families: none is told, and the row says so. */
  closed: boolean;
  /** Each address emailed, once, normalized — never one on the club's unsubscribe list. */
  emails: string[];
  /** Each connected person's bell, once. */
  bellUserIds: string[];
  /** Children on the roster with no connected parent. A count, never a name. */
  unconnected: number;
}

export const NO_FAMILIES: TeamFamilies = { closed: false, emails: [], bellUserIds: [], unconnected: 0 };

export function reachFamilies(p: {
  /** `isVisibleToFamilies` of the team's schedule visibility, read once by the caller. */
  open: boolean;
  /** The team's non-call-up roster, by child. */
  rosterChildIds: readonly string[];
  /** The verified links reaching the team (one per parent per child). */
  links: readonly FamilyLink[];
  /** The club's unsubscribe list, normalized (`getFamilySuppressionList`). */
  suppressed: ReadonlySet<string>;
}): TeamFamilies {
  if (!p.open) return { closed: true, emails: [], bellUserIds: [], unconnected: 0 };
  const emails = new Set<string>();
  const users = new Set<string>();
  const connected = new Set<string>();
  for (const l of p.links) {
    connected.add(l.childId);
    if (l.userId) users.add(l.userId);
    const to = normalizeGuardianEmail(l.email);
    if (to && !p.suppressed.has(to)) emails.add(to);
  }
  const roster = new Set(p.rosterChildIds);
  return {
    closed: false,
    emails: [...emails],
    bellUserIds: [...users],
    unconnected: [...roster].filter(id => !connected.has(id)).length,
  };
}
