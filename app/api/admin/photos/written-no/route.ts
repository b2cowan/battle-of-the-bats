import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubWrittenNoPlayer } from '@/lib/club-photos-club';
import { childOfPlace, recordWrittenNo, searchWrittenNoPlayers } from '@/lib/club-photo-answers';

/**
 * A written No for a player not on the Answers list (Club Website Stage 3, Session 3F-2, item 4b; the 3F-2 drawing's tabs 2–3,
 * ruled 2026-11-30 B1–B4 A). A player who has left a team, or who played in an earlier season: the door under Answers. Owners
 * and admins only (/legal S2): every method asks `clubPhotoRoute(req, { record: true })`, so the News and Photos holder and every
 * coach get the same plain 404.
 *
 * GET  ?q=name    — children found by name across every rep roster the club has had, any season, any status (step 1).
 *      ?place=id  — the same, found from one of the child's roster places (the pick's link for a past season's photo).
 *      ?child=id  — that child's every place: what each has on file, its history, how many photos count them and how many are
 *                   on the site now (step 2, and the reopened window); and (item 4h) each team and season a photo still counts
 *                   them in after their place there was removed. The search finds such a child too, named from the club's record.
 * POST            — record one written No for the child on every place not already No (B2 A), and (4h, N2) on the child's own
 *                   record for the photos still counting them through a removed place. Photos it reaches come off the site at
 *                   once (the triggers, through mig 576's one transaction). Nothing is emailed to anyone.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req, { record: true });
  if (door.error) return door.error;
  const orgId = door.ctx.org.id;
  const url = new URL(req.url);
  const place = url.searchParams.get('place');
  const child = place ? await childOfPlace(orgId, place) : url.searchParams.get('child');
  if (place && !child) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (child) {
    const read = await clubWrittenNoPlayer(orgId, child);
    return read ? NextResponse.json({ ...read, childId: child, club: door.ctx.org.name }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const q = (url.searchParams.get('q') ?? '').slice(0, 80);
  return NextResponse.json({ players: await searchWrittenNoPlayers(orgId, q) });
}, { route: '/api/admin/photos/written-no' });

export const POST = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req, { record: true });
  if (door.error) return door.error;
  const { ctx } = door;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || body.tick !== true || typeof body.child !== 'string') {
    return NextResponse.json({ error: 'Bad request', code: 'bad_request' }, { status: 400 });
  }
  const result = await recordWrittenNo({
    orgId: ctx.org.id, childId: body.child, userId: ctx.user.id,
    guardianName: typeof body.name === 'string' ? body.name : '',
    guardianEmail: typeof body.email === 'string' ? body.email : null,
    writtenOn: typeof body.on === 'string' ? body.on : '',
  });
  if (result.ok) return NextResponse.json({ ok: true, first: result.first, tookOff: result.tookOff });
  const status = result.reason === 'not_found' ? 404 : result.reason === 'failed' ? 500 : 400;
  return NextResponse.json({ error: result.reason, code: result.reason }, { status });
}, { route: '/api/admin/photos/written-no' });
