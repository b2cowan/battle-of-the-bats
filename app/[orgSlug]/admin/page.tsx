import AdminHub from './AdminHub';

import { getCoachPortalAuth, redirectStandaloneWorkspace } from '@/lib/coach-portal-request';
import { getAcceptedMember } from '@/lib/api-auth';
import { readCoachAssignmentsFor } from '@/lib/coach-assignments-answer';
import { getPlanGatingMap } from '@/lib/plan-gating-server';
import { readTwoStepOverview } from '@/lib/two-step-overview';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import { isOrgBillingSuspended } from '@/lib/org-billing-access';
import type { HubSeed } from '@/components/admin/kit/club/ClubHubKit';

/**
 * The admin hub. ⚖ HUB-ONLY DATA IS READ HERE, NOT IN THE LAYOUT (Lighter page loads 4a, 2026-12-18): the plan-gating map (the
 * locked-programs line), the two-step notice's facts and the teams this person coaches ("You also coach…", the upgrade's team
 * list) are handed to the hub with the page, where the hub asked for each after its first paint. Other admin pages pay nothing.
 * Each is read fresh for this request (per request only — a gating answer and a person's access are never kept between
 * requests), and again on every return to the hub, as the hub's own fetches were.
 *
 * The admin layout has already turned away anyone who may not open this club's admin (`getAuthContextWithRole`); this page
 * resolves the same person through the portal's request-cached read (no second sign-in check on a full load).
 */
export default async function AdminHubPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  await redirectStandaloneWorkspace(orgSlug);
  return <AdminHub seed={await readHubSeed(orgSlug)} />;
}

async function readHubSeed(orgSlug: string): Promise<HubSeed | null> {
  const auth = await getCoachPortalAuth(orgSlug);
  // A tournament-only workspace has no club hub, and a cancelled club's one page is Plan & billing: neither draws the hub.
  if (!auth || auth.org.slug !== orgSlug || isTournamentOnlyWorkspace(auth.org) || isOrgBillingSuspended(auth.org)) return null;
  const { org, user } = auth;
  // All three start at once; only the two-step facts wait for the role. Each read that fails degrades as its browser fetch did.
  const [member, gating, teams] = await Promise.all([
    getAcceptedMember(org.id, user.id).catch(() => null),
    getPlanGatingMap(),
    readCoachAssignmentsFor(org, user.id).catch(() => null),
  ]);
  // Not an accepted member: the layout turns them away (it requires the same accepted membership), so the hub draws nothing.
  if (!member) return null;
  const role = member.role;
  // Owners and admins only (the notice's own rule); a failed read is the What's-new line, as a failed fetch was.
  const twoStep = role === 'owner' || role === 'admin'
    ? await readTwoStepOverview(org.id, role).catch(() => 'none' as const)
    : 'none' as const;
  // Every team they coach here, live or closed; a failed read is the hub's "Couldn't load — Check again".
  const coachedTeams = teams && [...teams.assignments, ...teams.closedAssignments].map(({ teamId, teamName }) => ({ teamId, teamName }));
  return { gating, coachedTeams, twoStep };
}
