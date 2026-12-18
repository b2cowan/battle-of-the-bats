/**
 * WHERE A COACH LANDS when they open their club's portal (`/{org}/coaches`) (owner call, Batch 3 QA 2026-07-29): the LAST
 * team they were in, if it is still theirs → their first live team → their first closed team's Season's End. A returning coach
 * is sent on by the request gate (`rememberedTeamPath`, Lighter page loads 4a, owner (a) 2026-12-18); the first visit picks
 * in the browser (`coachLandingPath`).
 *
 * The last team is remembered per club in a first-party cookie scoped to that club's `/coaches` path, holding the team id and
 * nothing else (the privacy policy's "remembering a choice" line, `lib/legal-documents/privacy/2026-12-16.md:65`), beside the
 * browser's own copy that came first. Only a team that is this coach's is ever remembered (`ownsTeam`). ⚠ The request gate
 * follows the cookie WITHOUT checking it (it reads no session), so it only ever picks an address: the coaches layout, the
 * team's pages and its season gate decide access, and the overview forgets a remembered team that is no longer theirs.
 *
 * Plain module: no client or server marker, so both sides import it.
 */
import { isUuid } from './uuid'; // not './utils': the request gate imports this module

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

/** The cookie as this page sees it (the browser sends only this club's, by its path). */
function lastTeamCookie(): string | undefined {
  try {
    return document.cookie.split('; ').find(c => c.startsWith(`${COACH_LAST_TEAM_COOKIE}=`))?.slice(COACH_LAST_TEAM_COOKIE.length + 1);
  } catch {
    return undefined;
  }
}

/** Whether this browser remembers `teamId` for this club — in the cookie the request gate follows, or the browser's own copy. */
export function remembersTeam(orgSlug: string, teamId: string): boolean {
  return lastTeamCookie() === teamId || readStoredLastTeam(orgSlug) === teamId;
}

/** Forget `teamId` (no longer this coach's) wherever it is remembered — only there, so a good copy in the other store stays. */
export function forgetLastTeam(orgSlug: string, teamId: string): void {
  try {
    if (localStorage.getItem(lastTeamStorageKey(orgSlug)) === teamId) localStorage.removeItem(lastTeamStorageKey(orgSlug));
  } catch { /* ignore */ }
  try {
    if (lastTeamCookie() === teamId) document.cookie = `${COACH_LAST_TEAM_COOKIE}=; Path=/${encodeURIComponent(orgSlug)}/coaches; Max-Age=0; SameSite=Lax; Secure`;
  } catch { /* ignore */ }
}

/**
 * Where the request gate sends `/{org}/coaches` when the browser remembers a team (Lighter page loads 4a, owner (a)
 * 2026-12-18): straight to it, before anything renders — the server-side send-on waited for the whole portal home and
 * saved nothing. The id is NOT checked here (the gate reads no session): the team's own pages decide access, and the
 * overview forgets a remembered team that is not this coach's and sends them on (`forgetLastTeam`). The gate carries the
 * query (`?success=1` after checkout). Null when nothing usable is remembered: the home picks, as before.
 */
export function rememberedTeamPath(orgPathSegment: string, remembered: string | undefined): string | null {
  return isUuid(remembered) ? `/${orgPathSegment}/coaches/teams/${remembered}` : null;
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
