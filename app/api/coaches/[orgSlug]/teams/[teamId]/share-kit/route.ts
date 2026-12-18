import { resolveCoachTeamAssignment } from '@/lib/coach-route-context';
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
  const gate = await resolveCoachTeamAssignment(orgSlug, teamId);
  if ('error' in gate) return gate.error;
  const denied = denyUnless(gate.assignment.capabilities.tryouts, 'Only the head coach manages tryouts.');
  if (denied) return denied;
  return shareKitResponse(req, gate.ctx.user.id, () => tryoutShareKit(gate.ctx.org, gate.team));
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/share-kit' });
