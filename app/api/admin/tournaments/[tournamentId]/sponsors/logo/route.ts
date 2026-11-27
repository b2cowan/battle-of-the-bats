import { requireTournamentSponsors } from '@/lib/tournament-sponsors-auth';
import { discardSponsorLogo, uploadSponsorLogo } from '@/lib/sponsor-logo-route';
import { withObservability } from '@/lib/observability';

/**
 * A sponsor's logo from a tournament's Sponsors section (Public tournament pages Part 2): the tournament's own gate, then
 * the one upload and throw-away the Sponsors tab uses (lib/sponsor-logo-route.ts), into the same organization folder.
 */
type Params = { params: Promise<{ tournamentId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireTournamentSponsors(req, (await params).tournamentId);
  if ('failure' in gate) return gate.failure;
  return uploadSponsorLogo(req, gate.ctx.org.id);
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors/logo' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireTournamentSponsors(req, (await params).tournamentId);
  if ('failure' in gate) return gate.failure;
  return discardSponsorLogo(req, gate.ctx.org.id);
}, { route: '/api/admin/tournaments/[tournamentId]/sponsors/logo' });
