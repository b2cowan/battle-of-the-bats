import { NextResponse } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { isValidEmail } from '@/lib/auth-errors';
import { withObservability } from '@/lib/observability';
import { OPENING_EMAIL_ADMIN_WORDS as AW, openingEmailAddress } from '@/lib/opening-email';
import { openingEmailCounts, stopOpeningEmailAddress } from '@/lib/opening-email-server';
import { openingEmailOn } from '@/lib/opening-email-switch';

/**
 * A HOUSE LEAGUE SEASON'S "EMAIL ME WHEN IT OPENS" COUNT (Club Website Stage 9, Session 9A; q4 = A; /legal MUSTs 10, 11).
 *
 *   GET  — `{ waiting, sent }`: how many addresses wait for the opening email, and once it went (9B) how many and when.
 *          A COUNT, never a list: no address leaves this route, ever (q4). Behind the season's own read.
 *   POST — "Remove an address" `{ email }`: a parent asked the club to take them off. The address goes on the club's stop
 *          list and any waiting sign-up for it is removed; the answer is the same whether or not it was waiting, so it never
 *          confirms who signed up. Behind the season's run right (whoever can change the season).
 */
export const GET = withObservability(async (req: Request,
  { params }: { params: Promise<{ seasonId: string }> }) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'read');
  if (err) return err;
  const { seasonId } = await params;
  const season = await getLeagueSeasonById(seasonId, ctx!.org.id);
  if (!season) return NextResponse.json({ error: 'Season not found' }, { status: 404 });
  return NextResponse.json(await openingEmailCounts(ctx!.org.id, { seasonId: season.id }));
}, { route: '/api/admin/house-league/seasons/[seasonId]/opening-email' });

export const POST = withObservability(async (req: Request,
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

  const body = await req.json().catch(() => null) as { email?: unknown } | null;
  const email = openingEmailAddress(body?.email);
  if (!isValidEmail(email) || email.length > 254) return NextResponse.json({ error: AW.invalid }, { status: 400 });
  // /legal 9A SHOULD 1: nothing is written before the policy that names this list is in force (MUST 13).
  if (openingEmailOn()) await stopOpeningEmailAddress(ctx!.org.id, email, 'club');
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/house-league/seasons/[seasonId]/opening-email' });
