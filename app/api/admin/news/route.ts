import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { clubPhotoRoute } from '@/lib/club-photos-route';
import { houseLeagueAccess } from '@/lib/house-league-access';
import { clubNewsPickShelf } from '@/lib/club-photos-club';
import {
  deleteDeskPost, reopenDeskPost, postWin, putDeskPostBack, readDeskPost, readNewsDesk, readReadyWin, saveClubPost, saveDeskSettings, saveWin,
  skipWin, startWithPhoto, takeDeskPostDown,
} from '@/lib/club-news-desk';
import { tournamentToday } from '@/lib/timezone';
import { mayOpenSiteEditor } from '@/lib/public-site-rules';
import { mayKeepTrophyCase } from '@/lib/club-trophies-rules';
import { linkedTrophies } from '@/lib/club-trophies-desk';
import { clubPictureFrame } from '@/lib/share-kit-server';
import { winPictureAnswer, type WinPictureRead } from '@/lib/win-picture';
import type { Organization } from '@/lib/types';

/**
 * Public site › News, the club's side (Club Website Stage 4, Session 4B; the drawing's tabs 6–8). Owners, admins and the News
 * and Photos holder (N16) — the photo shelf's own door (lib/club-photos-route.ts: one 404 for "off" and "not yours"). Only an
 * owner or admin saves the three switches (`records`: the same seat that records a family's answer).
 *
 * GET  (default)        the page: Ready to post, On the site, Drafts and taken down, the switches; `switches`: may change them.
 *      ?post={id}       one post's window; 8C-2: `trophies`, the trophies linked to a club post, for a seat that keeps the trophy
 *                       case (null for anyone else: no line, no "Add to the trophy case").
 *      ?win={eventId}   Post this win: the waiting win.
 *                       A win's `?post` and `?win` both carry `picture` (Stage 9, Session 9D): the win picture's words, or why it
 *                       has none (lib/win-picture.ts); null for any other kind of post.
 *      ?pick=1[&event=&q=&team=&skip=&offset=] Add from Photos: one page of the kept photos, newest first (a game's first), found by
 *                       Search and narrowed by team, each with whether it can show; `skip` is what the post already holds.
 *      ?photo={id}      the photo window's "In a News post": Post this win or Write a post.
 * POST { action, … }    save (draft | post | save), post_win, save_win, skip_win, take_down, put_back, reopen, delete, settings.
 */
export const dynamic = 'force-dynamic';

/** A win's picture words in the club's frame, or why it has none; null for a post that is not a win. */
async function pictureOf(org: Organization, read: WinPictureRead | null) {
  return read ? winPictureAnswer(read, await clubPictureFrame(org)) : null;
}

export const GET = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx, records } = door;
  const q = new URL(req.url).searchParams;
  const today = tournamentToday();
  const post = q.get('post');
  if (post) {
    const read = await readDeskPost(ctx.org, today, post);
    if (!read) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    // 8C-2 (T10): a club post's trophies, and "Add to the trophy case", only for a seat that keeps the trophy case (the trophy
    // rule, mayKeepTrophyCase). The News and Photos holder alone sees neither (owner 2026-12-08).
    const keepsTrophies = read.kind === 'club' && mayKeepTrophyCase({ role: ctx.role, capabilities: ctx.capabilities, limited: !!ctx.repGroupIds, opensSite: mayOpenSiteEditor(ctx) });
    const { pictureRead, ...shown } = read;
    const [trophies, picture] = await Promise.all([
      keepsTrophies ? linkedTrophies(ctx.org.id, read.id) : null,
      pictureOf(ctx.org, pictureRead),
    ]);
    return NextResponse.json({ ...shown, trophies, picture });
  }
  const win = q.get('win');
  if (win) {
    const read = await readReadyWin(ctx.org, today, win);
    if (!read) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const { pictureRead, ...shown } = read;
    return NextResponse.json({ ...shown, picture: await pictureOf(ctx.org, pictureRead) });
  }
  if (q.get('pick') === '1') {
    const list = (k: string, max: number) => (q.get(k) ?? '').split(',').map(x => x.trim()).filter(Boolean).slice(0, max);
    return NextResponse.json(await clubNewsPickShelf(ctx.org, {
      firstEventId: q.get('event'), q: q.get('q') ?? '', teamIds: list('team', 500), skip: list('skip', 12),
      offset: Math.max(0, Number(q.get('offset')) || 0),
      // A level lead reads the whole club's photo teams, never other levels' names (the server is the guard).
      levels: ctx.repGroupIds == null,
    }));
  }
  const photo = q.get('photo');
  if (photo) return NextResponse.json(await startWithPhoto(ctx.org, today, photo));
  return NextResponse.json({ ...(await readNewsDesk(ctx.org, today)), switches: records, club: ctx.org.name });
}, { route: '/api/admin/news' });

export const POST = withObservability(async (req: Request) => {
  const door = await clubPhotoRoute(req);
  if (door.error) return door.error;
  const { ctx, records } = door;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const today = tournamentToday();
  const userId = ctx.user.id;
  // The name check names a house league player only to a seat that opens house league (/legal, carry-in 6).
  const seesLeague = houseLeagueAccess(ctx, ctx.org, null).read;

  let result: { ok: boolean; code?: string } & Record<string, unknown>;
  switch (body.action) {
    case 'draft': case 'post': case 'save':
      result = await saveClubPost(ctx.org, userId, { ...body, action: body.action }, seesLeague);
      break;
    case 'post_win': result = await postWin(ctx.org, today, userId, body, seesLeague); break;
    case 'save_win': result = await saveWin(ctx.org, userId, body, seesLeague); break;
    case 'skip_win': result = await skipWin(ctx.org, today, userId, body.eventId); break;
    case 'take_down': result = await takeDeskPostDown(ctx.org, userId, body.postId); break;
    case 'put_back': result = await putDeskPostBack(ctx.org, today, userId, body.postId, body.allowName, seesLeague); break;
    case 'delete': result = await deleteDeskPost(ctx.org, body.postId); break;
    case 'reopen': result = await reopenDeskPost(ctx.org, userId, body.postId); break;
    case 'settings':
      // N16: only owners and admins turn a kind on or off; a holder reads them.
      if (!records) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      return NextResponse.json({ ok: true, settings: await saveDeskSettings(ctx.org, userId, body) });
    default: return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  if (result.ok) return NextResponse.json(result);
  // A refusal the window words itself: 409 for a post that changed underneath, 422 for what the club can fix.
  return NextResponse.json(result, { status: result.code === 'gone' || result.code === 'not_a_win' || result.code === 'told' || result.code === 'held' ? 409 : 422 });
}, { route: '/api/admin/news' });
