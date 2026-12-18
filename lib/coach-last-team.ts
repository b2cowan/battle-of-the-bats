/**
 * WHERE A COACH LANDS when they open their club's portal (`/{org}/coaches`) — ONE rule for the server page and its browser
 * fallback (owner call, Batch 3 QA 2026-07-29; sent from the server since Lighter page loads 4a, Ask 5, 2026-12-18):
 * the LAST team they were in, if it is still theirs → their first live team → their first closed team's Season's End.
 *
 * The last team is remembered per club in a first-party cookie scoped to that club's `/coaches` path, holding the team id and
 * nothing else (the privacy policy's "remembering a choice" line, `lib/legal-documents/privacy/2026-12-16.md:65`), beside the
 * browser's own copy that came first. A remembered id is a HINT, never trusted: it is used only when it names one of this
 * coach's own teams. The coaches layout and the team's season gate still decide access; this only picks the address.
 *
 * Plain module: no client or server marker, so both sides import it.
 */
import { isUuid } from './utils';

export const COACH_LAST_TEAM_COOKIE = 'flhq_coach_last_team';
const YEAR_SECONDS = 365 * 24 * 60 * 60;
const lastTeamStorageKey = (orgSlug: string) => `flhq-coach-last-team:${orgSlug}`;

type Team = { teamId: string };
/** Whether a remembered id names one of this coach's own teams, live or closed — the only way it is ever used. */
export function ownsTeam(id: string | null, assignments: readonly Team[], closedAssignments: readonly Team[]): id is string {
  return !!id && (assignments.some(a => a.teamId === id) || closedAssignments.some(a => a.teamId === id));
}

/** Remember the team the coach is in, for this club (best effort: a browser that refuses storage simply forgets). */
export function rememberLastTeam(orgSlug: string, teamId: string): void {
  // A team id is a UUID; anything else is not remembered (and can never break the cookie line).
  if (!isUuid(teamId) || !orgSlug) return;
  try { localStorage.setItem(lastTeamStorageKey(orgSlug), teamId); } catch { /* ignore */ }
  try {
    document.cookie = `${COACH_LAST_TEAM_COOKIE}=${teamId}; Path=/${encodeURIComponent(orgSlug)}/coaches; Max-Age=${YEAR_SECONDS}; SameSite=Lax; Secure`;
  } catch { /* ignore */ }
}

/** The browser's own copy (before the cookie existed). */
export function readStoredLastTeam(orgSlug: string): string | null {
  try {
    const id = localStorage.getItem(lastTeamStorageKey(orgSlug));
    return isUuid(id) ? id : null;
  } catch {
    return null;
  }
}

/** The address to land on, or null when the coach has no team here (the home's empty state). */
export function coachLandingPath(
  orgSlug: string,
  lastTeamId: string | null,
  assignments: readonly Team[],
  closedAssignments: readonly Team[],
  checkoutSucceeded: boolean,
): string | null {
  const targetId = (ownsTeam(lastTeamId, assignments, closedAssignments) ? lastTeamId : null)
    ?? assignments[0]?.teamId
    ?? closedAssignments[0]?.teamId;
  if (!targetId) return null;
  if (closedAssignments.some(a => a.teamId === targetId)) return `/${orgSlug}/coaches/teams/${targetId}/season-end`;
  // Post-checkout arrival (`?success=1`) — carried through to the team landing so its welcome reads correctly.
  return `/${orgSlug}/coaches/teams/${targetId}${checkoutSucceeded ? '?success=1' : ''}`;
}
