import { NextResponse, type NextRequest } from 'next/server';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { houseLeagueRefusal } from '@/lib/house-league-gate';
import { getLeagueSeasonById } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { readLeagueTime, saveLeagueTime } from '@/lib/league-time-server';
import { LEAGUE_TIME_REFUSALS, readChangesBody } from '@/lib/league-time';
import { readTimeAsk, readTimeAskDoor } from '@/lib/league-time-handoff-server';
import { canHouseLeague } from '@/lib/house-league-access';

/**
 * HOUSE LEAGUE'S TIME (Club Tier Stage 11b Part 3, frame k2) — lib/league-time-server.ts holds the rules.
 * GET: the window's read — everyone who reads house league (the registrar reads it with no Give it to).
 * POST: a Save — `{ changes: [{ slotId, from, to }] }`, every change or none (mig 394): each slot from the use the window saw to
 * a division's games or practice time, or back to Not given yet (null) — the league's runners on a live season.
 */

export const GET = withObservability(async (req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) => {
  const { seasonId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'read');
  if (err || !ctx) return err!;
  const season = await getLeagueSeasonById(seasonId, ctx.org.id);
  if (!season) return NextResponse.json({ error: LEAGUE_TIME_REFUSALS.notFound, code: 'not_found' }, { status: 404 });
  // Stage 13d (A3): the season's ask rides with the read ("Asked Nov 13" in the window and in Generate games).
  // And where "Give house league time" opens (owner 2026-11-27): decided here, so the door goes there on the click. A failed
  // read is no door; the link falls back to Schedules, which picks by the same rule. Only for whoever builds schedules on a plan
  // with them (the door is theirs): a registrar is kept out of Permits, so this read never tells them what the club holds (/review).
  const givesTime = canHouseLeague(ctx, ctx.org, 'giveTime');
  const [time, askedAt, door] = await Promise.all([
    readLeagueTime(ctx.org.id, season), readTimeAsk(ctx.org.id, season.id), givesTime ? readTimeAskDoor(ctx.org.id).catch(() => null) : null,
  ]);
  return NextResponse.json({ ...time, askedAt, door });
}, { route: '/api/admin/house-league/seasons/[seasonId]/time' });

export const POST = withObservability(async (req: NextRequest, { params }: { params: Promise<{ seasonId: string }> }) => {
  const { seasonId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = houseLeagueRefusal(ctx, 'run');
  if (err || !ctx) return err!;
  const season = await getLeagueSeasonById(seasonId, ctx.org.id);
  if (!season) return NextResponse.json({ error: LEAGUE_TIME_REFUSALS.notFound, code: 'not_found' }, { status: 404 });
  const refused = houseLeagueRefusal(ctx, 'run', season);
  if (refused) return refused;
  const changes = readChangesBody(await req.json().catch(() => null));
  if (!changes) return NextResponse.json({ error: LEAGUE_TIME_REFUSALS.badRequest, code: 'bad_request' }, { status: 400 });
  const r = await saveLeagueTime({ orgId: ctx.org.id, season, actorId: ctx.user.id, changes });
  if (!r.ok) return NextResponse.json({ error: r.error, code: r.code }, { status: r.status });
  return NextResponse.json(r);
}, { route: '/api/admin/house-league/seasons/[seasonId]/time' });
