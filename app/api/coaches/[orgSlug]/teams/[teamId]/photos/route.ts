import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { canSendPhotos, denyUnless } from '@/lib/coach-capabilities';
import { coachPhotoShelf, sendTeamPhoto, teamPhotoList, teamPhotosOnSite } from '@/lib/club-photos-coach';
import { COACH_PHOTO_WORDS as W, PHOTO_SEND_MAX_BYTES } from '@/lib/club-photo-words';
import { orgTimeZone } from '@/lib/timezone';

/**
 * The team's photos (Club Website Stage 3, Session 3D; drawing tab 5).
 *
 * GET  — is the shelf open on this team and does this coach hold "Send photos to the club"; for a holder, how many of the
 *        team's photos show now and, with `?list=1`, every photo filed under the team this season, grouped, each with its
 *        chip. ⚖ THE SWITCH DECIDES SEEING AS WELL AS SENDING (owner 2026-11-28, /legal 3D Q3): a parent helper or a
 *        treasurer whose switch the head coach turned off sees none of the team's photos (their presets give names and
 *        positions, or the books, and nothing else). The head coach always holds it. Anyone else on the team learns only that
 *        the shelf is open (the staff sheet draws the switch from that). A coach never receives an answer, a player or a
 *        reason: "Held" is the one word for every cause (lib/club-photos-coach.ts).
 * POST — send ONE photo (multipart: `file`, `from`, `tick`, `remaining`). One photo per request keeps every request under the
 *        request size limit and makes "Sending 3 of 4…" and "Try again sends only the 2 that didn't" true. Needs the live
 *        season, the shelf open, the coach's "Send photos to the club" (W2), and the sender's tick.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; teamId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, assignment, programYear } = resolved;
  const shelf = await coachPhotoShelf(ctx.org);
  if (!shelf) return NextResponse.json({ open: false });
  const canSend = canSendPhotos(assignment.capabilities);
  if (!canSend) return NextResponse.json({ open: true, club: shelf.club, canSend: false });
  if (new URL(req.url).searchParams.get('list') !== '1') {
    return NextResponse.json({ open: true, club: shelf.club, canSend: true, onSite: await teamPhotosOnSite(ctx.org.id, teamId, programYear.id) });
  }
  const list = await teamPhotoList(ctx.org.id, teamId, programYear.id);
  return NextResponse.json({ open: true, club: shelf.club, canSend: true, onSite: list.onSite, groups: list.groups });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/photos' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, assignment, programYear } = resolved;
  const denied = denyUnless(canSendPhotos(assignment.capabilities), W.sendingOff);
  if (denied) return denied;
  const shelf = await coachPhotoShelf(ctx.org);
  if (!shelf) return NextResponse.json({ error: W.closed, code: 'closed' }, { status: 409 });

  // A body larger than one photo is refused before it is read (one photo per request; the window shrinks it first).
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
  const from = String(form.get('from') ?? '');
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: 'Bad request', code: 'bad_request' }, { status: 400 });
  // The tick is required to send (C8's words, Q4); the photo stores its time and version.
  if (form.get('tick') !== 'yes') return NextResponse.json({ error: W.tickRequired, code: 'tick' }, { status: 400 });
  if (file.type.startsWith('video/')) return NextResponse.json({ error: W.video, code: 'video' }, { status: 415 });
  if (file.size > PHOTO_SEND_MAX_BYTES) return NextResponse.json({ error: 'Unreadable', code: 'unreadable' }, { status: 422 });
  const remaining = Number(form.get('remaining') ?? 1);

  const result = await sendTeamPhoto({
    orgId: ctx.org.id, teamId, programYearId: programYear.id, programYearCreatedAt: programYear.createdAt, userId: ctx.user.id,
    from, bytes: await file.arrayBuffer(), stillToGo: Number.isFinite(remaining) ? remaining : 1,
    clientKey: String(form.get('key') ?? ''), timeZone: orgTimeZone(ctx.org),
  });
  if (result.ok) return NextResponse.json({ ok: true, id: result.photoId });
  switch (result.reason) {
    case 'full': return NextResponse.json({ error: W.full(shelf.club), code: 'full' }, { status: 409 });
    case 'unreadable': return NextResponse.json({ error: 'Unreadable', code: 'unreadable' }, { status: 422 });
    case 'bad_from': return NextResponse.json({ error: 'Bad request', code: 'bad_from' }, { status: 400 });
    default: return NextResponse.json({ error: 'That photo didn’t send.', code: 'failed' }, { status: 500 });
  }
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/photos' });
