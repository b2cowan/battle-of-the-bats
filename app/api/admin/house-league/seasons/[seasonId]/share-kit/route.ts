import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { seasonShareKit, shareKitResponse } from '@/lib/share-kit-server';

export const dynamic = 'force-dynamic';

/**
 * A HOUSE LEAGUE SEASON'S POSTER AND PICTURE (Club Website Stage 9, Session 9C; drawing tabs 2 and 3).
 *
 *   GET              — the words the window shows and the browser draws the picture from, or the reason there are none.
 *   GET ?format=pdf  — the letter poster.
 * Behind the season's run right: whoever can already change the season (q8's "who sees it"). The season page's own rules
 * decide the rest (lib/share-kit-server.ts).
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> }) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const first = houseLeagueRefusal(ctx, 'run');
  if (first) return first;
  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  const err = houseLeagueRefusal(ctx, 'run', season);
  if (err) return err;
  return shareKitResponse(req, ctx!.user.id, () => seasonShareKit(ctx!.org, season));
}, { route: '/api/admin/house-league/seasons/[seasonId]/share-kit' });
