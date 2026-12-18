import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { saveSeasonPosterChoices, seasonShareKit, shareKitResponse } from '@/lib/share-kit-server';
import { posterChoicesFromBody, posterChoicesFromQuery } from '@/lib/share-kit-choices';

export const dynamic = 'force-dynamic';

/**
 * A HOUSE LEAGUE SEASON'S POSTER AND PICTURE (Club Website Stage 9, Session 9C; drawing tabs 2 and 3), and the club's poster
 * choices (poster choices session 9E, owner rulings 2026-12-18).
 *
 *   GET              — the words the window shows and the browser draws the picture from, or the reason there are none.
 *   GET ?format=pdf  — the letter poster.
 *     Both take the window's choices on the address (`show=…&own=…`, build finding 1), so the download prints what the
 *     preview shows even before the save lands; without them, the season's saved choices.
 *   PUT              — keep the choices with the season (ask 5). Only while the season has a poster to make.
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
  const choices = posterChoicesFromQuery(new URL(req.url).searchParams);
  return shareKitResponse(req, ctx!.user.id, () => seasonShareKit(ctx!.org, season, choices));
}, { route: '/api/admin/house-league/seasons/[seasonId]/share-kit' });

/** The window saves as the admin ticks and types (a short pause after the last change): 60 a minute each is plenty. */
const saves = new FixedWindowRateLimiter(60_000, 60);

export const PUT = withObservability(async (req: Request,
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
  if (!saves.take(ctx!.user.id)) {
    return NextResponse.json({ error: 'Too many saves at once. Try again in a minute.' }, { status: 429, headers: { 'Retry-After': '60' } });
  }
  const choices = posterChoicesFromBody(await req.json().catch(() => null));
  if (!choices) return NextResponse.json({ error: 'Your choices couldn’t be read. Reload and try again.' }, { status: 400 });
  const saved = await saveSeasonPosterChoices(ctx!.org, season, choices);
  if (!saved.ok) return NextResponse.json({ error: saved.reason }, { status: 409 });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/house-league/seasons/[seasonId]/share-kit' });
