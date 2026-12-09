import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { publicSiteEditor } from '@/lib/public-site-access';
import { houseLeagueAccess } from '@/lib/house-league-access';
import {
  addOffers, checkImport, hideTrophy, importTrophies, putTrophyBack, readTrophyDesk, removeTrophy, saveSeveral, saveTrophy, settleChanged, skipOffer,
  trophySeedFromPost, unskipOffer,
} from '@/lib/club-trophies-desk';
import { remindCoaches } from '@/lib/club-trophy-reports';
import { tournamentToday } from '@/lib/timezone';
import { opensClubNews } from '@/lib/club-photos-route';

// 8C-2 (T10): the News lines show, and a save may link or start a post, only for a seat the News door itself lets in
// (opensClubNews, the door's own rule).

/**
 * Public site › Trophy case, the club's side (Club Website Stage 8, Session 8A; the drawing's tabs 7–8). Owners and club admins
 * who open the club's public site, and nobody else, for reading as well as writing: the site editor's own door in its WRITE
 * form (`publicSiteEditor(req, { write: true })`; `mayKeepTrophyCase` is the same rule for the tab). Nothing here is public, and
 * nothing is sent to anyone (amended /legal MUST 18).
 *
 * GET                   the club's list and the teams the Add window offers; 8B: To approve, Waiting on coaches, each row's changed
 *                       notice; 8C-2: the club's written posts for "News post" (a seat that opens News).
 *      ?post={id}       8C-2: "Add to the trophy case" on a News post: the post, its year and its one team, or 404.
 * POST { action, … }    save (add one, or edit with trophyId; 8B: fromOffer, fromWaiting), several, hide, put_back, remove;
 *                       8B: add_offers (Add it / Add all), skip, unskip (the Skipped view's Put it back), remind (Remind the coaches, the one notice the club sends: amended
 *                       MUST 18), changed (Update / Keep / Remove), import_check (the preview; the paste is not kept), import.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await publicSiteEditor(req, { write: true });
  if (door.error) return door.error;
  // House league results are offered, and its standings re-read, only for a seat that opens house league (the plan's door).
  const seesLeague = houseLeagueAccess(door.ctx, door.ctx.org, null).read;
  // "Add to the trophy case" on a News post: what the Add window opens on.
  const post = new URL(req.url).searchParams.get('post');
  if (post) {
    const seed = opensClubNews(door.ctx) ? await trophySeedFromPost(door.ctx.org, post) : null;
    return seed ? NextResponse.json(seed) : NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({ ...(await readTrophyDesk(door.ctx.org, seesLeague, opensClubNews(door.ctx))), thisYear: Number(tournamentToday().slice(0, 4)) });
}, { route: '/api/admin/trophy-case' });

export const POST = withObservability(async (req: Request) => {
  const door = await publicSiteEditor(req, { write: true });
  if (door.error) return door.error;
  const { ctx } = door;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const userId = ctx.user.id;
  const today = tournamentToday();
  // The name check names a house league player only to a seat that opens house league (the News desk's rule); the same seat is
  // the only one offered house league results (8B).
  const seesLeague = houseLeagueAccess(ctx, ctx.org, null).read;

  let result: { ok: boolean; code?: string } & Record<string, unknown>;
  switch (body.action) {
    case 'save': result = await saveTrophy(ctx.org, userId, body, seesLeague, today, opensClubNews(ctx)); break;
    case 'several': result = await saveSeveral(ctx.org, userId, body, seesLeague, today); break;
    case 'hide': result = await hideTrophy(ctx.org, userId, body); break;
    case 'put_back': result = await putTrophyBack(ctx.org, userId, body, seesLeague); break;
    case 'remove': result = await removeTrophy(ctx.org, userId, body); break;
    case 'add_offers': result = await addOffers(ctx.org, userId, body, seesLeague, today); break;
    case 'skip': result = await skipOffer(ctx.org, userId, body, today, seesLeague); break;
    // The Skipped view's Put it back (owner 2026-12-07): back to To approve.
    case 'unskip': result = await unskipOffer(ctx.org, body, today, seesLeague); break;
    case 'remind': result = await remindCoaches(ctx.org, userId, body); break;
    case 'changed': result = await settleChanged(ctx.org, userId, body); break;
    // The preview: nothing is written and the paste is not kept.
    case 'import_check': return NextResponse.json({ ok: true, ...(await checkImport(ctx.org, body, seesLeague, today)) });
    case 'import': result = await importTrophies(ctx.org, userId, body, seesLeague, today); break;
    default: return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  if (result.ok) return NextResponse.json(result);
  // 409 for a trophy, team or item that changed underneath; 422 for what the club can fix (the name question among them).
  const stale = result.code === 'gone' || result.code === 'team_gone' || result.code === 'offer_gone' || result.code === 'post_gone'
    || result.code === 'held';
  return NextResponse.json(result, { status: stale ? 409 : 422 });
}, { route: '/api/admin/trophy-case' });
