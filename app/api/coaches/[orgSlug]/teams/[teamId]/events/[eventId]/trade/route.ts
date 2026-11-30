import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { canManageSchedule, canWriteMoney, denyUnless } from '@/lib/coach-capabilities';
import { noScheduler, resolveClubPractice } from '@/lib/club-practice-route';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { orgDayKey } from '@/lib/timezone';
import { acceptTrade, billLineFor, declineTrade, offerTrade, previewTrade, withdrawTrade } from '@/lib/club-schedule-trade';
import { leftOutForCoach } from '@/lib/club-schedule-trade-rules';
import { refusedAccept, tellAccepted, tellAnswered, tellClubOfTrade, tellOffered, tradePickList } from '@/lib/club-schedule-trade-coach';
import { billClosed, refusalForReader, tradeRefusalWords, type TradeBillLine, type TradeWeeklyChoice } from '@/lib/club-schedule-trade-words';

// ---------------------------------------------------------------------------
// A COACH TRADES THIS PRACTICE (Club schedules Stage 4, Session 4C; drawing SCHEDULE_COACH_TRADES_DRAWINGS.html tabs 2–4, 6).
//
// GET            — "Trade for which time?": the other teams' practices this one could trade for (T4: each its team's
//                  name, time and field only) and how many other times can't. Sweeps first (a coach read of trades).
//                  Stage 5: with an uneven row, the last column (the difference to this team's bill, or what differs).
// GET ?take={id} — the offer's two choices, named before sending (Ask 1 A): this practice only, and every week with the
//                  weeks it pairs and the ones it leaves out. Stage 5: the kind, and each choice's "Your bill" line and
//                  the amount shown (sent back with the offer: a figure that has moved since is refused).
// POST { take, cadence, note, days, cents } — send the offer (the asked team's coaches are told; the note stays on it).
//                  `days`: the weeks the coach was shown; a weekly offer that would now hold others is refused.
// PATCH { answer: 'accept' | 'decline', tradeId } — the asked team answers the offer the coach was looking at.
// DELETE { tradeId } — the offering team withdraws it.
//
// ⚖ WHO (T5): whoever may change the team's schedule (`canManageSchedule` — Hand back's own permission), on its live season
// (`resolveClubPractice`), and the club's plan carries the scheduler (`clubSchedulerOn`); the schedule's switches are the
// steps' (checked again under the lock). Live season only; no year is read (tests/unit/coach-history-endpoint-guard.test.ts).
// ⚖ STAGE 5 (Ask 3 A): an offer that moves money also needs the team's money write (`canWriteMoney`) — to send, accept,
// decline or withdraw it, and to see its amounts. The steps refuse a money offer without it (`needs_money_access`).
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> };

async function resolve(orgSlug: string, teamId: string, eventId: string) {
  const r = await resolveClubPractice(orgSlug, teamId, eventId);
  if (!r.ok) return r;
  const denied = denyUnless(canManageSchedule(r.capabilities), 'You cannot change this schedule.');
  if (denied) return { ok: false as const, error: denied };
  if (!clubSchedulerOn(r.ctx.org.planId)) {
    return { ok: false as const, error: noScheduler() };
  }
  return { ...r, canMoney: canWriteMoney(r.capabilities) };
}

/** T4 (/legal SHOULD, Session 4E): a refusal that can be about the OTHER team's own business — a game or other
 *  commitment, a hand-back, a money-back ask, another offer, a practice already there — leaves as one neutral code, so the
 *  response says no more than its words do. The words are made from the real code first. */
const TEAMS_OWN_BUSINESS: ReadonlySet<string> = new Set(['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade', 'cant_trade']);
const refuse = (code: string, words: Parameters<typeof tradeRefusalWords>[1] = {}) =>
  NextResponse.json({ error: tradeRefusalWords(code, words), code: TEAMS_OWN_BUSINESS.has(code) ? 'cant_trade' : code }, { status: 409 });

/** The offer the coach named, if it is still the open one this practice is in and their team is on `side` of it — never
 *  "whatever is open now" (/review 2026-11-29: a newer offer could be accepted on terms the coach never saw). */
async function namedOffer(orgId: string, eventId: string, side: 'offered' | 'asked', named: unknown): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_schedule_trade_slots').select('trade_id, side')
    .eq('org_id', orgId).eq('event_id', eventId).eq('is_open', true).maybeSingle();
  if (error) throw error;
  return data && data.side === side && data.trade_id === named ? data.trade_id as string : null;
}

/** Ask 3 A's build default: an offer that moves money is declined or withdrawn only by someone who may change the
 *  team's money (the people who may answer or send it). */
async function moneyBlocked(orgId: string, tradeId: string, canMoney: boolean): Promise<boolean> {
  if (canMoney) return false;
  const { data, error } = await supabaseAdmin.from('club_schedule_trades').select('asked_pays_cents').eq('org_id', orgId).eq('id', tradeId).maybeSingle();
  if (error) throw error;
  return !!data && Number(data.asked_pays_cents) !== 0;
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const take = new URL(req.url).searchParams.get('take');
  if (take) {
    // The weekly reading refuses on the chosen pair exactly as "this practice only" does (`tradeWeeks` checks it first).
    const [preview, one] = await Promise.all([
      previewTrade(r.ctx.org.id, teamId, eventId, take, 'weekly', r.canMoney),
      previewTrade(r.ctx.org.id, teamId, eventId, take, 'one', r.canMoney),
    ]);
    // "This practice only" decides (/review 2026-11-30): a later week that can't go (a slot not yet priced, say) only drops
    // the weekly choice, never the one the coach picked.
    if (!one.ok) return refuse(refusalForReader(one.code, one.teamId, teamId), { making: true });
    const weekly: TradeWeeklyChoice | null = preview.ok && preview.pairs.length > 1
      ? { days: preview.pairs.map(p => orgDayKey(p.give.startsAt)), leftOut: leftOutForCoach(preview.leftOut, teamId) }
      : null;
    // Stage 5 (tab 6): this team's own bill for each choice (null: nothing moves), and the figure the offer must still have.
    // A failed read of the bill never costs the coach the offer: the line is left out (the step re-checks the figure).
    const money = one.kind === 'uneven' && r.canMoney;
    const bill = async (pv: typeof preview): Promise<TradeBillLine | null> => (pv.ok && money
      ? billLineFor(r.ctx.org.id, pv.room, teamId, false, pv.askedPaysCents, pv.pairs).catch(e => { console.error('[trade] the bill line could not be read:', e); return null; })
      : null);
    const [billOne, billWeekly] = await Promise.all([bill(one), weekly ? bill(preview) : Promise.resolve(null)]);
    // A credit onto a bill in a closed fiscal year: refused here, before Send, in the step's own words.
    if (billClosed(billOne)) return refuse('year_closed', { making: true });
    return NextResponse.json({
      weekly: billClosed(billWeekly) ? null : weekly, kind: one.kind, billed: one.room.world.billed,
      bill: { one: billOne, weekly: billWeekly },
      cents: { one: one.askedPaysCents, weekly: preview.ok ? preview.askedPaysCents : one.askedPaysCents },
    });
  }
  const out = await tradePickList(r.ctx.org.id, teamId, eventId, r.canMoney);
  if (!out.ok) return refuse(out.code, { making: true });
  return NextResponse.json(out.view);
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  if (typeof body.take !== 'string') return NextResponse.json({ error: 'Choose the time to trade for.', code: 'bad_take' }, { status: 400 });
  const out = await offerTrade({
    orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, giveEventId: eventId, takeEventId: body.take, cadence: body.cadence, note: body.note,
    shownDays: body.days, canMoney: r.canMoney, shownCents: body.cents,
  });
  if (!out.ok) return refuse(refusalForReader(out.code, out.teamId, teamId), { making: true });
  await tellOffered({ org: r.ctx.org, tradeId: out.tradeId, actorUserId: r.ctx.user.id, room: out.room });
  return NextResponse.json({ ok: true, tradeId: out.tradeId });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  if (body.answer !== 'accept' && body.answer !== 'decline') return NextResponse.json({ error: 'Accept or decline the offer.', code: 'bad_answer' }, { status: 400 });
  const tradeId = await namedOffer(r.ctx.org.id, eventId, 'asked', body.tradeId);
  if (!tradeId) return refuse('not_open');
  const p = { orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, tradeId };
  if (body.answer === 'decline') {
    if (await moneyBlocked(r.ctx.org.id, tradeId, r.canMoney)) return refuse('needs_money_access');
    const out = await declineTrade(p);
    if (!out.ok) return refuse(out.code);
    await tellAnswered({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, answer: 'declined' });
    return NextResponse.json({ ok: true });
  }
  const out = await acceptTrade({ ...p, canMoney: r.canMoney });
  if (!out.ok) return refuse(refusalForReader(out.code, out.teamId, teamId), await refusedAccept(r.ctx.org.id, tradeId, r.ctx.user.id, out));
  await tellAccepted({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, moved: out.moved });
  // Session 4D: the club's one notice, with the rules the trade breaks — after the coaches' and the families', each in its
  // own try, so neither the trade nor their notices can fail with it. 4C's "and the club is told" is true only with this.
  await tellClubOfTrade({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, breaks: out.breaks, money: out.money });
  return NextResponse.json({ ok: true, money: !!out.money });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const tradeId = await namedOffer(r.ctx.org.id, eventId, 'offered', body.tradeId);
  if (!tradeId) return refuse('not_open');
  if (await moneyBlocked(r.ctx.org.id, tradeId, r.canMoney)) return refuse('needs_money_access');
  const out = await withdrawTrade({ orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, tradeId });
  if (!out.ok) return refuse(out.code);
  await tellAnswered({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, answer: 'withdrawn' });
  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });
