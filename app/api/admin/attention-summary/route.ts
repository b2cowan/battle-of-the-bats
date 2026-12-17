import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { withObservability } from '@/lib/observability';
import { readAttentionSummary } from '@/lib/attention-summary';

/** GET /api/admin/attention-summary — the club hub's registration counts. The read is lib/attention-summary.ts (lifted
 *  there unchanged on 2026-12-17 so Today's "Needs you" reads the same counts, One app R1). */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const { pendingTournamentCount, pendingLeagueCount, openLeagueSeasonId, pendingTryoutCount } = await readAttentionSummary(ctx);
  return NextResponse.json({ pendingTournamentCount, pendingLeagueCount, openLeagueSeasonId, pendingTryoutCount });
}, { route: '/api/admin/attention-summary' });
