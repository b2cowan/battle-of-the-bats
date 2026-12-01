import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { familyRepTeamsRefusal, loadFamilyRoot, resolveScheduler, schedulerRefusal, seasonOwnRefusal } from '@/lib/club-schedule-server';
import { SCHEDULE_REFUSALS as R } from '@/lib/club-schedule-words';
import { clubTradesView, familyScheduleIds, setScheduleTrades, sweepAndTell } from '@/lib/club-schedule-trade-coach';
import { CLUB_TRADE_WORDS } from '@/lib/club-schedule-trade-words';

// ---------------------------------------------------------------------------
// "COACH TRADES…" — THE CLUB'S SIDE (Club schedules Stage 4, Session 4D; drawing SCHEDULE_COACH_TRADES_DRAWINGS.html tab 5).
//
// GET   ?orgSlug=          — the switch, the trades made and the offers still open, across the schedule and its added
//                            time. Sweeps first (a read of trades: an offer that no longer stands is ended, and told, before
//                            it is listed).
// PATCH ?orgSlug= { on }   — the switch, saved at once, for the schedule and every added part (owner 2026-11-29: one switch
//                            for the page). Off ends their open offers and tells both teams' coaches (never the person who
//                            switched); trades made stay (Ask 11 A).
//
// ⚖ WHO: the club scheduler's own gate (`resolveScheduler`: the plan carries the scheduler, an owner or an admin) and the
// Rep Teams door, asked of the schedule AND every added part (`familyRepTeamsRefusal`: the window names every part's teams
// and coaches). An added part's address reads its schedule's family, as the page does. No year is read
// (tests/unit/coach-history-endpoint-guard.test.ts): a trade is an instrument of the live schedule. NO MONEY MOVES here. The
// coaches' note is never read here.
// Stage 5, Session 5D: PATCH { gives } is the second switch (gives and uneven trades, Ask 8 A), an add-on to the first
// (owner 2026-12-01): refused while trades are off, and { on: false } turns both off. The Moved / Would move
// figures are read only for a reader with the club's money access (`canMoney`), else never sent (/legal).
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ scheduleId: string }> };

/** The schedule the page is for (an added part's address reads the schedule it was added to), or a refusal. */
async function familyOf(r: Exclude<Awaited<ReturnType<typeof resolveScheduler>>, { error: Response }>, asked: string, write = false): Promise<{ error: Response } | { ids: string[] }> {
  const loaded = await loadFamilyRoot(r.ctx.org.id, asked);
  if (!loaded) return { error: schedulerRefusal(404, 'not_found', R.notFound) };
  // S6·10: a house league season's own time changes only in House league's time.
  const own = write ? await seasonOwnRefusal(r.ctx.org.id, loaded) : null;
  if (own) return { error: own };
  const ids = await familyScheduleIds(r.ctx.org.id, loaded.row.id);
  const closed = await familyRepTeamsRefusal(r, loaded, ids.slice(1));
  return closed ? { error: closed } : { ids };
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const r = await resolveScheduler(req);
  if ('error' in r) return r.error;
  const { scheduleId } = await params;
  const f = await familyOf(r, scheduleId);
  if ('error' in f) return f.error;
  await Promise.all(f.ids.map(id => sweepAndTell({ orgId: r.ctx.org.id, scheduleId: id })));
  return NextResponse.json(await clubTradesView(r.ctx.org.id, f.ids, r.canMoney), { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/admin/schedules/[scheduleId]/trades' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const r = await resolveScheduler(req, { write: true });
  if ('error' in r) return r.error;
  const { scheduleId } = await params;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  // Session 5D: `{ on }` is the first switch (like for like), `{ gives }` the second (gives and uneven trades) — one a call.
  const which = typeof body.gives === 'boolean' ? 'gives' as const : 'trades' as const;
  const on = which === 'gives' ? body.gives : body.on;
  if (typeof on !== 'boolean' || (which === 'gives' && body.on !== undefined)) return schedulerRefusal(400, 'bad_on', 'Turn trades on or off.');
  const f = await familyOf(r, scheduleId, true);
  if ('error' in f) return f.error;
  const out = await setScheduleTrades({ orgId: r.ctx.org.id, ids: f.ids, actorUserId: r.ctx.user.id, on, which });
  if (!out.ok) {
    return schedulerRefusal(out.code === 'not_found' ? 404 : 409, out.code,
      out.code === 'not_found' ? R.notFound : out.code === 'switched_off' ? CLUB_TRADE_WORDS.givesNeeds : R.changed);
  }
  return NextResponse.json(await clubTradesView(r.ctx.org.id, f.ids, r.canMoney));
}, { route: '/api/admin/schedules/[scheduleId]/trades' });
