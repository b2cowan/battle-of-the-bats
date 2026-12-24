import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { clubPhotoTeams, uploadClubPhoto } from '@/lib/club-photos-club';
import { photoFromOptions } from '@/lib/club-photos-coach';
import { COACH_PHOTO_WORDS, PHOTO_SEND_MAX_BYTES } from '@/lib/club-photo-words';
import { orgTimeZone } from '@/lib/timezone';

/**
 * The club's own photos (Session 3E; the Stage 3 drawing's tab 6, k6, tab 10).
 *
 * GET  ?teamId — the team's "From" choices ("No game", then this season's games so far and its tournaments).
 * POST         — ONE photo (multipart: `file`, `key`, `team` = "none" or a team id, `from`, `tick`). Under no team it needs the
 *                "nobody can be recognized" tick (MUST-FIX 5) and is kept at once; under a team the sender's tick, and it waits in
 *                To look at for the club to say who is in it. One per request, the coach's send's limits.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const team = (await clubPhotoTeams(door.ctx.org, { order: false })).find(t => t.id === new URL(req.url).searchParams.get('teamId'));
  if (!team) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(await photoFromOptions(door.ctx.org.id, team.id, { id: team.programYearId, createdAt: team.programYearCreatedAt }, undefined, orgTimeZone(door.ctx.org)));
}, { route: '/api/admin/photos/upload' });

export const POST = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx } = door;
  if (Number(req.headers.get('content-length') ?? 0) > PHOTO_SEND_MAX_BYTES + 64 * 1024) {
    return NextResponse.json({ error: 'Too large', code: 'unreadable' }, { status: 413 });
  }
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Bad request', code: 'bad_request' }, { status: 400 });
  }
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'Bad request', code: 'bad_request' }, { status: 400 });
  if (form.get('tick') !== 'yes') return NextResponse.json({ error: 'Tick the box to upload.', code: 'tick' }, { status: 400 });
  if (file.type.startsWith('video/')) return NextResponse.json({ error: COACH_PHOTO_WORDS.video, code: 'video' }, { status: 415 });
  if (file.size > PHOTO_SEND_MAX_BYTES) return NextResponse.json({ error: 'Unreadable', code: 'unreadable' }, { status: 422 });
  const team = String(form.get('team') ?? 'none');
  const result = await uploadClubPhoto({
    orgId: ctx.org.id, userId: ctx.user.id, bytes: await file.arrayBuffer(), clientKey: String(form.get('key') ?? ''),
    file: team === 'none' ? { kind: 'none' } : { kind: 'team', teamId: team, from: String(form.get('from') ?? 'none') },
    timeZone: orgTimeZone(ctx.org),
  });
  if (result.ok) return NextResponse.json({ ok: true, id: result.photoId });
  switch (result.reason) {
    case 'full': return NextResponse.json({ error: 'full', code: 'full' }, { status: 409 });
    case 'unreadable': return NextResponse.json({ error: 'Unreadable', code: 'unreadable' }, { status: 422 });
    case 'bad_from': case 'bad_team': return NextResponse.json({ error: 'Bad request', code: result.reason }, { status: 400 });
    default: return NextResponse.json({ error: 'That photo didn’t upload.', code: 'failed' }, { status: 500 });
  }
}, { route: '/api/admin/photos/upload' });
