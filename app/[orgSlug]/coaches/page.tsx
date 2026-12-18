import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  getCoachPortalAuth,
  getCoachPortalAssignments,
  getCoachPortalClosedAssignments,
} from '@/lib/coach-portal-request';
import { closedTeamsWithoutLive } from '@/lib/coach-assignments-answer';
import { COACH_LAST_TEAM_COOKIE, coachLandingPath, isTeamIdShape } from '@/lib/coach-last-team';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-kind';
import { isOrgBillingSuspended } from '@/lib/org-billing-access';
import { orgPlanCarriesCoachesPortal } from '@/lib/coach-portal-plan';
import CoachesHomeRedirector from '@/components/coaches/CoachesHomeRedirector';

/**
 * The /coaches entry point is a REDIRECTOR (owner call, Batch 3 QA 2026-07-29 — replaces the old My Teams card grid): a coach
 * lands in a team, never on a landing page, by one rule (`coachLandingPath`): the LAST team they were in → their first active
 * team → their first closed team's Season's End. Team switching lives in the sidebar dropdown and the More sheet.
 *
 * ⚖ SENT ON FROM THE SERVER (Lighter page loads 4a, Ask 5 — owner 2026-12-18): with the last-team cookie set, this page
 * redirects before anything is drawn, so the team's own reads start ~1.3 s sooner than when the page loaded, read the
 * browser's memory and moved. It reads the SAME request-cached assignments the coaches layout reads (no second lookup), and
 * a cookie naming a team that is not this coach's is ignored. With no cookie yet it renders the browser fallback, which
 * reads the browser's own memory and writes the cookie, so nobody loses their last team.
 *
 * ⚠ It picks an address only. The coaches layout (its walls) and the team's season gate still decide access: layouts and
 * pages render in parallel, so this mirrors the layout's walls that would keep a coach on this address (a cancelled club, a
 * plan without the portal) and otherwise leaves the wall to the layout. Any address it picks renders under the same layout.
 */
export default async function CoachesHome({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { orgSlug } = await params;
  const lastTeam = (await cookies()).get(COACH_LAST_TEAM_COOKIE)?.value ?? null;
  if (isTeamIdShape(lastTeam)) {
    const target = await serverLanding(orgSlug, lastTeam, (await searchParams).success === '1');
    if (target) redirect(target);
  }
  return <CoachesHomeRedirector orgSlug={orgSlug} />;
}

async function serverLanding(orgSlug: string, lastTeam: string, checkoutSucceeded: boolean): Promise<string | null> {
  const auth = await getCoachPortalAuth(orgSlug);
  if (!auth || auth.org.slug !== orgSlug || isOrgBillingSuspended(auth.org) || !orgPlanCarriesCoachesPortal(auth.org)) return null;
  const isTeamWorkspace = isTeamWorkspaceOrg(auth.org);
  const [assignments, closedAll] = await Promise.all([
    getCoachPortalAssignments(auth.org.id, auth.user.id, isTeamWorkspace),
    getCoachPortalClosedAssignments(auth.org.id, auth.user.id, isTeamWorkspace),
  ]);
  return coachLandingPath(orgSlug, lastTeam, assignments, closedTeamsWithoutLive(assignments, closedAll), checkoutSucceeded);
}
