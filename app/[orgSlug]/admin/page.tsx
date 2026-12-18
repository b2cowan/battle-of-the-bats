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
  // Only the two-step facts wait for the role; the other two start at once.
  const twoStep = getAcceptedMember(org.id, user.id).then(member => {
    const role = member?.role;
    // Owners and admins only (the notice's own rule); a failed read is the What's-new line, as a failed fetch was.
    return role === 'owner' || role === 'admin' ? readTwoStepOverview(org.id, role).catch(() => 'none' as const) : 'none' as const;
  });
  const [gating, coachedTeams] = await Promise.all([
    getPlanGatingMap(),
    // Every team they coach here, live or closed; a failed read is the hub's "Couldn't load — Check again".
    readCoachAssignmentsFor(org, user.id).then(
      a => [...a.assignments, ...a.closedAssignments].map(({ teamId, teamName }) => ({ teamId, teamName })),
      () => null,
    ),
  ]);
  return { gating, coachedTeams, twoStep: await twoStep };
}
