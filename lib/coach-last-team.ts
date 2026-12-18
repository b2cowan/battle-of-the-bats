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

export const COACH_LAST_TEAM_COOKIE = 'flhq_coach_last_team';
const YEAR_SECONDS = 365 * 24 * 60 * 60;
/** A team id is a UUID; anything else is not remembered or read (and can never break the cookie line). */
const TEAM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const lastTeamStorageKey = (orgSlug: string) => `flhq-coach-last-team:${orgSlug}`;

export function isTeamIdShape(value: string | null | undefined): value is string {
  return !!value && TEAM_ID.test(value);
}

/** Remember the team the coach is in, for this club (best effort: a browser that refuses storage simply forgets). */
export function rememberLastTeam(orgSlug: string, teamId: string): void {
  if (!isTeamIdShape(teamId) || !orgSlug) return;
  try { localStorage.setItem(lastTeamStorageKey(orgSlug), teamId); } catch { /* ignore */ }
  try {
    document.cookie = `${COACH_LAST_TEAM_COOKIE}=${teamId}; Path=/${encodeURIComponent(orgSlug)}/coaches; Max-Age=${YEAR_SECONDS}; SameSite=Lax; Secure`;
  } catch { /* ignore */ }
}

/** The browser's own copy (before the cookie existed). */
export function readStoredLastTeam(orgSlug: string): string | null {
  try {
    const id = localStorage.getItem(lastTeamStorageKey(orgSlug));
    return isTeamIdShape(id) ? id : null;
  } catch {
    return null;
  }
}

/** The address to land on, or null when the coach has no team here (the home's empty state). */
export function coachLandingPath(
  orgSlug: string,
  lastTeamId: string | null,
  assignments: readonly { teamId: string }[],
  closedAssignments: readonly { teamId: string }[],
  checkoutSucceeded: boolean,
): string | null {
  const isActive = (id: string | null) => !!id && assignments.some(a => a.teamId === id);
  const isClosed = (id: string | null) => !!id && closedAssignments.some(a => a.teamId === id);
  const targetId = (isActive(lastTeamId) || isClosed(lastTeamId) ? lastTeamId : null)
    ?? assignments[0]?.teamId
    ?? closedAssignments[0]?.teamId;
  if (!targetId) return null;
  if (isClosed(targetId)) return `/${orgSlug}/coaches/teams/${targetId}/season-end`;
  // Post-checkout arrival (`?success=1`) — carried through to the team landing so its welcome reads correctly.
  return `/${orgSlug}/coaches/teams/${targetId}${checkoutSucceeded ? '?success=1' : ''}`;
}
