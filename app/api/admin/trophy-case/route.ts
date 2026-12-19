import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { publicSiteEditor } from '@/lib/public-site-access';
import { houseLeagueAccess } from '@/lib/house-league-access';
import {
  addOffers, checkImport, dismissTournamentLine, hideTrophy, importTrophies, putTrophyBack, readTrophyDesk, removeTrophy, saveSeveral, saveTrophy,
  settleChanged, skipOffer, trophySeedFromPost, unskipOffer, waitingRegistrations,
} from '@/lib/club-trophies-desk';
import { isUuid } from '@/lib/utils';
import { remindCoaches } from '@/lib/club-trophy-reports';
import { tournamentToday } from '@/lib/timezone';
import { opensClubNews } from '@/lib/club-photos-route';
import { getAuthContextWithScope, scopeGuard } from '@/lib/api-auth';
import { mayLinkRepTeams } from '@/lib/registration-access';
import { clubPictureFrame } from '@/lib/share-kit-server';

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
 *                       MUST 18), changed (Update / Keep / Remove), import_check (the preview; the paste is not kept), import;
 *                       follow-ups B1: dismiss_line { tournamentId } (the line about a finished tournament, for the whole club).
 * GET also carries `lines` (follow-ups B1) for a seat that can link a team: see `lineSeat`.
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
  // Follow-ups B1: the Teams page of a finished tournament asks which of its entries' championships wait under To approve.
  const lines = await lineSeat(req, door.ctx);
  // The Teams screen's "its championship is waiting" note: asked only by a seat that can link, about a tournament it may open
  // (the line's own seat), so the answer never reaches a member the link route would refuse.
  const waitingFor = new URL(req.url).searchParams.get('waitingFor');
  if (waitingFor) {
    const asks = isUuid(waitingFor) && !!lines?.inScope(waitingFor);
    return NextResponse.json({ registrations: asks ? await waitingRegistrations(door.ctx.org, waitingFor) : [] });
  }
  // `pictureFrame` (Stage 9, Session 9D): the club's look and address, so each trophy's window makes its picture with no second read.
  const [desk, pictureFrame] = await Promise.all([readTrophyDesk(door.ctx.org, seesLeague, opensClubNews(door.ctx), lines), clubPictureFrame(door.ctx.org)]);
  return NextResponse.json({ ...desk, thisYear: Number(tournamentToday().slice(0, 4)), pictureFrame });
}, { route: '/api/admin/trophy-case' });

/**
 * Follow-ups B1: the line about a finished tournament ("Open its teams", "Dismiss") is for a seat that can do what it asks: link a
 * team (the link route's own door: Create tournaments and the rep teams module), and only for the tournaments the member may open
 * (their tournament ticks). Anyone else would get a door that goes nowhere, so they see no line and cannot dismiss one.
 * A failed ticks read gives no line (less access, never "every tournament").
 */
async function lineSeat(req: Request, ctx: Parameters<typeof mayLinkRepTeams>[0]): Promise<{ inScope: (id: string) => boolean } | null> {
  if (!mayLinkRepTeams(ctx)) return null;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const scoped = await getAuthContextWithScope({ orgSlug, requireOrgSlug: true }).catch(() => null);
  if (!scoped) return null;
  return { inScope: id => scopeGuard(scoped, id) === null };
}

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
    // Follow-ups B1: Dismiss on the line about a finished tournament, for the whole club; only a seat that is shown the line.
    case 'dismiss_line': {
      const seat = await lineSeat(req, ctx);
      if (!seat || typeof body.tournamentId !== 'string' || !seat.inScope(body.tournamentId)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      result = await dismissTournamentLine(ctx.org.id, body.tournamentId);
      break;
    }
    default: return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  if (result.ok) return NextResponse.json(result);
  // 409 for a trophy, team or item that changed underneath; 422 for what the club can fix (the name question among them).
  const stale = result.code === 'gone' || result.code === 'team_gone' || result.code === 'offer_gone' || result.code === 'post_gone'
    || result.code === 'held';
  return NextResponse.json(result, { status: stale ? 409 : 422 });
}, { route: '/api/admin/trophy-case' });
