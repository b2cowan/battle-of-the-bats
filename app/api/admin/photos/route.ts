import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubPhotoInbox, clubPhotoShelf, clubPhotoTeams, inboxCount, passClubPhotos } from '@/lib/club-photos-club';

/**
 * The club's Photos tab (Club Website Stage 3, Session 3E). Owners, admins and the News and Photos holder (Q5), behind the photo
 * switch (lib/club-photos-route.ts: one 404 for "off" and "not yours").
 *
 * GET  ?view=inbox (default) — To look at: the groups oldest first, the take-offs waiting on the club, our staff's notice, the
 *        full-shelf line, the allowance; the rep teams with their working season (the Answers pill, the upload's "File them
 *        under"); whether this person records answers.
 *      ?view=shelf — On the site: every photo the club holds that isn't waiting, by team, and the withdrawn-answer callouts.
 * POST { pass: photoIds[] } — pass on waiting photos (one, or "Pass on all N from this game"). No reason is asked.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx, records } = door;
  const view = new URL(req.url).searchParams.get('view');
  if (view === 'shelf') return NextResponse.json(await clubPhotoShelf(ctx.org));
  const [inbox, teams] = await Promise.all([clubPhotoInbox(ctx.org.id, ctx.user.id), clubPhotoTeams(ctx.org, { levels: ctx.repGroupIds == null })]);
  return NextResponse.json({ ...inbox, count: inboxCount(inbox), teams, records, club: ctx.org.name });
}, { route: '/api/admin/photos' });

export const POST = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const body = await req.json().catch(() => null) as { pass?: unknown } | null;
  const ids = Array.isArray(body?.pass) ? body.pass.filter((x): x is string => typeof x === 'string') : [];
  if (ids.length === 0) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const passed = await passClubPhotos(door.ctx.org.id, ids, door.ctx.user.id);
  return NextResponse.json({ ok: true, passed });
}, { route: '/api/admin/photos' });
