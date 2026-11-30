import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { canManageSchedule, denyUnless } from '@/lib/coach-capabilities';
import { noScheduler, resolveClubPractice } from '@/lib/club-practice-route';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { orgDayKey } from '@/lib/timezone';
import { acceptTrade, declineTrade, offerTrade, previewTrade, withdrawTrade } from '@/lib/club-schedule-trade';
import { leftOutForCoach } from '@/lib/club-schedule-trade-rules';
import { refusedAccept, tellAccepted, tellAnswered, tellClubOfTrade, tellOffered, tradePickList } from '@/lib/club-schedule-trade-coach';
import { tradeRefusalWords, type TradeWeeklyChoice } from '@/lib/club-schedule-trade-words';

// ---------------------------------------------------------------------------
// A COACH TRADES THIS PRACTICE (Club schedules Stage 4, Session 4C; drawing SCHEDULE_COACH_TRADES_DRAWINGS.html tabs 2–4, 6).
//
// GET            — "Trade for which time?": the other teams' practices this one could trade for (T4: each its team's
//                  name, time and field only) and how many other times can't. Sweeps first (a coach read of trades).
// GET ?take={id} — the offer's two choices, named before sending (Ask 1 A): this practice only, and every week with the
//                  weeks it pairs and the ones it leaves out.
// POST { take, cadence, note, days } — send the offer (the asked team's coaches are told; the note stays on the offer).
//                  `days`: the weeks the coach was shown; a weekly offer that would now hold others is refused.
// PATCH { answer: 'accept' | 'decline', tradeId } — the asked team answers the offer the coach was looking at.
// DELETE { tradeId } — the offering team withdraws it.
//
// ⚖ WHO (T5): whoever may change the team's schedule (`canManageSchedule` — Hand back's own permission), on its live season
// (`resolveClubPractice`), and the club's plan carries the scheduler (`clubSchedulerOn`); the schedule's switch is the
// steps' (checked again under the lock). Live season only; no year is read (tests/unit/coach-history-endpoint-guard.test.ts).
// NO MONEY MOVES (Stage 5).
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
  return r;
}

/** T4 (/legal SHOULD, Session 4E): a refusal that can be about the OTHER team's own business — a game or other
 *  commitment, a hand-back, a money-back ask, another offer, a practice already there — leaves as one neutral code, so the
 *  response says no more than its words do. The words are made from the real code first. */
const TEAMS_OWN_BUSINESS: ReadonlySet<string> = new Set(['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade']);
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

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const take = new URL(req.url).searchParams.get('take');
  if (take) {
    // The weekly reading refuses on the chosen pair exactly as "this practice only" does (`tradeWeeks` checks it first).
    const preview = await previewTrade(r.ctx.org.id, teamId, eventId, take, 'weekly');
    if (!preview.ok) return refuse(preview.code, { making: true });
    const weekly: TradeWeeklyChoice | null = preview.pairs.length > 1
      ? { days: preview.pairs.map(p => orgDayKey(p.give.startsAt)), leftOut: leftOutForCoach(preview.leftOut, teamId) }
      : null;
    return NextResponse.json({ weekly });
  }
  const out = await tradePickList(r.ctx.org.id, teamId, eventId);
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
    shownDays: body.days,
  });
  if (!out.ok) return refuse(out.code, { making: true });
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
    const out = await declineTrade(p);
    if (!out.ok) return refuse(out.code);
    await tellAnswered({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, answer: 'declined' });
    return NextResponse.json({ ok: true });
  }
  const out = await acceptTrade(p);
  if (!out.ok) return refuse(out.code, await refusedAccept(r.ctx.org.id, tradeId, r.ctx.user.id, out));
  await tellAccepted({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, moved: out.moved });
  // Session 4D: the club's one notice, with the rules the trade breaks — after the coaches' and the families', each in its
  // own try, so neither the trade nor their notices can fail with it. 4C's "and the club is told" is true only with this.
  await tellClubOfTrade({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, breaks: out.breaks });
  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  const tradeId = await namedOffer(r.ctx.org.id, eventId, 'offered', body.tradeId);
  if (!tradeId) return refuse('not_open');
  const out = await withdrawTrade({ orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, tradeId });
  if (!out.ok) return refuse(out.code);
  await tellAnswered({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, answer: 'withdrawn' });
  return NextResponse.json({ ok: true });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade' });
