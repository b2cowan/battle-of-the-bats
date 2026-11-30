import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { photoPreviewBytes, readPhotoBytes } from '@/lib/club-photos';
import { photoNotFound, servePhoto } from '@/lib/club-photos-serve';
import {
  chooseClubPhoto, chooseClubPhotoAgain, clubPhotoDetail, clubPhotoFile, deleteClubPhoto, keepClubPhoto, placeClubPhoto, takeClubPhotoDown,
  untickClubPhoto,
} from '@/lib/club-photos-club';
import { isPhotoLabel } from '@/lib/club-photo-words';

/**
 * One of the club's photos (Session 3E).
 *
 * GET              — the picture, for the club's own screens: streamed through the photo route's one answer (no signed link,
 *                    `no-store`, `noindex`, one "not found" for missing and not allowed). `?size=preview` answers a 480 copy
 *                    made as it is served, never kept. `?detail=1` answers the photo's window instead (JSON).
 * POST { action }  — choose (W1: `label`, `unticked` player ids, `where`: 'team_page' or 'later'), place (a kept team photo's
 *                    first placing), take_down, choose_again, keep, delete, untick (3F-2 4c: `subjects`, the counted players the
 *                    club says aren't in it; the same people as the pick, C4 A; refused on a photo our staff told the club
 *                    about). Each keeps who and when.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ photoId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { photoId } = await params;
  const url = new URL(req.url);
  const door = await clubPhotoRoute(req);
  if (url.searchParams.get('detail') === '1') {
    if (door.error) return door.error;
    const detail = await clubPhotoDetail(door.ctx.org.id, photoId);
    return detail ? NextResponse.json(detail) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (door.error) return photoNotFound();
  const preview = url.searchParams.get('size') === 'preview';
  const readPhoto = preview ? async (path: string) => photoPreviewBytes(await readPhotoBytes(path)) : readPhotoBytes;
  return servePhoto(photoId, { photoToServe: id => clubPhotoFile(door.ctx.org.id, id), readPhoto });
}, { route: '/api/admin/photos/[photoId]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { photoId } = await params;
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx } = door;
  const body = await req.json().catch(() => null) as { action?: unknown; label?: unknown; unticked?: unknown; where?: unknown; subjects?: unknown } | null;
  const orgId = ctx.org.id;
  const userId = ctx.user.id;
  const gone = () => NextResponse.json({ error: 'gone', code: 'gone' }, { status: 409 });
  switch (body?.action) {
    case 'choose': {
      const label = isPhotoLabel(body.label) ? body.label : null;
      const unticked = Array.isArray(body.unticked) ? body.unticked.filter((x): x is string => typeof x === 'string') : [];
      const where = body.where === 'team_page' ? 'team_page' : 'later';
      const chosen = await chooseClubPhoto(orgId, photoId, userId, label, unticked, where);
      // 'held': chosen and kept, but an answer changed since the window read it, so it isn't on the page.
      return chosen === 'gone' ? gone() : NextResponse.json({ ok: true, placed: chosen === 'placed', held: chosen === 'held' });
    }
    case 'place':
    case 'choose_again': {
      const placed = await (body.action === 'place' ? placeClubPhoto : chooseClubPhotoAgain)(orgId, photoId, userId);
      if (placed === 'refused') return NextResponse.json({ error: 'refused', code: 'refused' }, { status: 403 });
      if (placed === 'held') return NextResponse.json({ error: 'held', code: 'held' }, { status: 422 });
      return placed === 'placed' ? NextResponse.json({ ok: true }) : gone();
    }
    case 'take_down':
      return (await takeClubPhotoDown(orgId, photoId, userId)) ? NextResponse.json({ ok: true }) : gone();
    case 'keep':
      return (await keepClubPhoto(orgId, photoId, userId)) ? NextResponse.json({ ok: true }) : gone();
    case 'untick': {
      const subjects = Array.isArray(body.subjects) ? body.subjects.filter((x): x is string => typeof x === 'string') : [];
      const done = await untickClubPhoto(orgId, photoId, subjects, userId);
      if (done === 'refused') return NextResponse.json({ error: 'refused', code: 'refused' }, { status: 403 });
      return done === 'gone' ? gone() : NextResponse.json({ ok: true, unticked: done });
    }
    case 'delete':
      return (await deleteClubPhoto(orgId, photoId, userId)) ? NextResponse.json({ ok: true }) : gone();
    default:
      return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
}, { route: '/api/admin/photos/[photoId]' });
