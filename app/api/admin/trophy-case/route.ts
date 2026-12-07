import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { publicSiteEditor } from '@/lib/public-site-access';
import { houseLeagueAccess } from '@/lib/house-league-access';
import { hideTrophy, putTrophyBack, readTrophyDesk, removeTrophy, saveSeveral, saveTrophy } from '@/lib/club-trophies-desk';
import { tournamentToday } from '@/lib/timezone';

/**
 * Public site › Trophy case, the club's side (Club Website Stage 8, Session 8A; the drawing's tabs 7–8). Owners and club admins
 * who open the club's public site, and nobody else, for reading as well as writing: the site editor's own door in its WRITE
 * form (`publicSiteEditor(req, { write: true })`; `mayKeepTrophyCase` is the same rule for the tab). Nothing here is public, and
 * nothing is sent to anyone (amended /legal MUST 18).
 *
 * GET                   the club's list and the teams the Add window offers.
 * POST { action, … }    save (add one, or edit with trophyId), several, hide, put_back, remove.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const door = await publicSiteEditor(req, { write: true });
  if (door.error) return door.error;
  return NextResponse.json({ ...(await readTrophyDesk(door.ctx.org)), thisYear: Number(tournamentToday().slice(0, 4)) });
}, { route: '/api/admin/trophy-case' });

export const POST = withObservability(async (req: Request) => {
  const door = await publicSiteEditor(req, { write: true });
  if (door.error) return door.error;
  const { ctx } = door;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.action !== 'string') return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  const userId = ctx.user.id;
  const thisYear = Number(tournamentToday().slice(0, 4));
  // The name check names a house league player only to a seat that opens house league (the News desk's rule).
  const seesLeague = houseLeagueAccess(ctx, ctx.org, null).read;

  let result: { ok: boolean; code?: string } & Record<string, unknown>;
  switch (body.action) {
    case 'save': result = await saveTrophy(ctx.org, userId, body, seesLeague, thisYear); break;
    case 'several': result = await saveSeveral(ctx.org, userId, body, seesLeague, thisYear); break;
    case 'hide': result = await hideTrophy(ctx.org, userId, body); break;
    case 'put_back': result = await putTrophyBack(ctx.org, userId, body, seesLeague); break;
    case 'remove': result = await removeTrophy(ctx.org, body); break;
    default: return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  if (result.ok) return NextResponse.json(result);
  // 409 for a trophy or team that changed underneath; 422 for what the club can fix (the name question among them).
  return NextResponse.json(result, { status: result.code === 'gone' || result.code === 'team_gone' ? 409 : 422 });
}, { route: '/api/admin/trophy-case' });
