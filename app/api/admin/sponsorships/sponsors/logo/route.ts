import { requireSponsorList } from '@/lib/club-sponsorships-auth';
import { discardSponsorLogo, uploadSponsorLogo } from '@/lib/sponsor-logo-route';
import { withObservability } from '@/lib/observability';

/**
 * A sponsor's logo (Board Ready Stage 6, Part 1 — moved here from the site editor's route with the list, ask 12). Anyone
 * who opens Sponsorships, or a tournament-only organization's Sponsors page (Part 3). The upload and the throw-away are lib/sponsor-logo-route.ts, shared with a tournament's
 * Sponsors section.
 */
export const POST = withObservability(async (req: Request) => {
  const gate = await requireSponsorList(req);
  if ('failure' in gate) return gate.failure;
  return uploadSponsorLogo(req, gate.ctx.org.id);
}, { route: '/api/admin/sponsorships/sponsors/logo' });

export const DELETE = withObservability(async (req: Request) => {
  const gate = await requireSponsorList(req);
  if ('failure' in gate) return gate.failure;
  return discardSponsorLogo(req, gate.ctx.org.id);
}, { route: '/api/admin/sponsorships/sponsors/logo' });
