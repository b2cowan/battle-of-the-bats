import { NextResponse } from 'next/server';
import { getAuthContext, unauthorized, forbidden } from '@/lib/api-auth';
import { getRepTeam, getCoachingAssignmentsForUser } from '@/lib/db';
import { refuseWithoutLiveSeat } from '@/lib/coach-season-refusal';
import { denyUnless } from '@/lib/coach-capabilities';
import { withObservability } from '@/lib/observability';
import { shareKitResponse, tryoutShareKit } from '@/lib/share-kit-server';

export const dynamic = 'force-dynamic';

/**
 * A TEAM'S TRYOUT POSTER AND PICTURE, from the coach's Tryouts › Set up (Club Website Stage 9, Session 9C; q8 = A: a club
 * team's coach gets it too; q2: a standalone team's too, where its public tryout page exists — the page's own rule decides).
 *
 *   GET              — the words for the window, or the reason there are none.
 *   GET ?format=pdf  — the letter poster.
 * Behind the tryouts capability, exactly as every tryout setup route: the head coach, or an assistant the head coach has
 * given tryouts to.
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ orgSlug: string; teamId: string }> }) => {
  const { orgSlug, teamId } = await params;
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.org.slug !== orgSlug) return forbidden();
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const assignment = (await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id)).find(a => a.teamId === teamId);
  if (!assignment) return refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId);
  const denied = denyUnless(assignment.capabilities.tryouts, 'Only the head coach manages tryouts.');
  if (denied) return denied;
  return shareKitResponse(req, ctx.user.id, () => tryoutShareKit(ctx.org, team));
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/share-kit' });
