import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/api-auth';
import { isTeamWorkspaceOrg } from '@/lib/team-workspace-entitlements';
import { readCoachAssignmentsAnswer } from '@/lib/coach-assignments-answer';
import { withObservability } from '@/lib/observability';

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ orgSlug: string }> },) => {
  const { orgSlug } = await params;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (ctx.org.slug !== orgSlug) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  // `assignments` = rep (paid) coaching in THIS org; `hasBasicCoachTeam` = the user coaches a
  // free (Basic) team anywhere — powers the admin shell's coach-view door for a free-tier owner
  // who also coaches (P3-2), whose coach home is the global launchpad, not this org's portal.
  // `closedAssignments` = coaching on completed/archived seasons (Batch 3, P0 #1) — kept as a
  // SEPARATE array so no existing consumer of `assignments` silently starts seeing closed years;
  // one entry per team with no live season (`closedTeamsWithoutLive`).
  // ⚖ ONE READER (Lighter page loads 4a): the admin layout, the admin hub and the coaches home hand the same answer down from
  // the server through `readCoachAssignmentsAnswer`, so a page and this route can never answer differently.
  //
  // ⚠ The third array — `seasons`, every season of every team — is GONE (P2, 2026-08-16). It fed
  // the season switcher and nothing else, and the switcher is deleted with the archive-as-a-place.
  // Between them the two arrays above already answer the only season question left: the team's
  // WORKING one is its live assignment, or its newest finished season when it has no live one.
  return NextResponse.json(await readCoachAssignmentsAnswer(ctx.org.id, ctx.user.id, isTeamWorkspaceOrg(ctx.org)));
}, { route: '/api/coaches/[orgSlug]/assignments' });
