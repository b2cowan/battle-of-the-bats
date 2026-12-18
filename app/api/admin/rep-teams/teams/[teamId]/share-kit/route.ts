import { withObservability } from '@/lib/observability';
import { resolveClubTeam } from '@/lib/club-team-route';
import { shareKitResponse, tryoutShareKit } from '@/lib/share-kit-server';

export const dynamic = 'force-dynamic';

/**
 * A CLUB TEAM'S TRYOUT POSTER AND PICTURE, from the club admin's Tryouts tab (Club Website Stage 9, Session 9C).
 *
 *   GET              — the words for the window, or the reason there are none.
 *   GET ?format=pdf  — the letter poster.
 * The team's public tryout page always means its live season, so the kit does too. Behind the team's change right:
 * whoever can open and close its sign-ups (the rep teams module, the caller's level scope) — the club's one team gate.
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ teamId: string }> }) => {
  const { teamId } = await params;
  const gate = await resolveClubTeam(req, teamId, { write: true });
  if ('error' in gate) return gate.error;
  return shareKitResponse(req, gate.ctx.user.id, () => tryoutShareKit(gate.ctx.org, gate.team));
}, { route: '/api/admin/rep-teams/teams/[teamId]/share-kit' });
