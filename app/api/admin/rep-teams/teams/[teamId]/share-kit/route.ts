import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepTeam } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { refuseUnlessMayChangeTeam } from '@/lib/club-team-route';
import { shareKitResponse, tryoutShareKit } from '@/lib/share-kit-server';

export const dynamic = 'force-dynamic';

/**
 * A CLUB TEAM'S TRYOUT POSTER AND PICTURE, from the club admin's Tryouts tab (Club Website Stage 9, Session 9C).
 *
 *   GET              — the words for the window, or the reason there are none.
 *   GET ?format=pdf  — the letter poster.
 * The team's public tryout page always means its live season, so the kit does too. Behind the team's change right:
 * whoever can open and close its sign-ups (the rep teams module, the caller's level scope).
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string }> }) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  const { teamId } = await params;
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const scope = repGroupScopeGuard(ctx, team.groupId);
  if (scope) return scope;
  const mayNot = refuseUnlessMayChangeTeam(ctx, team);
  if (mayNot) return mayNot;
  return shareKitResponse(req, ctx.user.id, () => tryoutShareKit(ctx.org, team));
}, { route: '/api/admin/rep-teams/teams/[teamId]/share-kit' });
