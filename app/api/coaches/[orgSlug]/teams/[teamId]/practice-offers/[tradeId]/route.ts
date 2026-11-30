import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { canManageSchedule, canWriteMoney, denyUnless } from '@/lib/coach-capabilities';
import { noScheduler, resolveClubTeam } from '@/lib/club-practice-route';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { acceptTrade, declineTrade } from '@/lib/club-schedule-trade';
import { giverFactsBefore, practiceOfferView, refusedAccept, sweepAndTell, tellAccepted, tellAnswered, tellClubOfTrade } from '@/lib/club-schedule-trade-coach';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { refusalForReader, tradeRefusalWords } from '@/lib/club-schedule-trade-words';

// ---------------------------------------------------------------------------
// A PRACTICE ANOTHER TEAM OFFERS THIS ONE (Club schedules Stage 5, Session 5C; drawing tab 4, Ask 9 A). A give holds none of
// the taking team's practices, so it is answered on the offer itself, opened from the dashed row on its day or the notice.
//
// GET   — the offer page: the giving team, the practice(s), the note (to this team only), when it ends, and for someone with
//         the team's money access, what taking it does to their bill. Sweeps first (a coach read of trades).
// PATCH { answer: 'accept' | 'decline' } — take it, or decline it.
//
// ⚖ WHO: whoever may change the team's schedule, on its live season, with the club's scheduler; and where it moves money,
// the team's money write too (Ask 3 A: the steps refuse it without). Live season only; no year is read.
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ orgSlug: string; teamId: string; tradeId: string }> };

async function resolve(orgSlug: string, teamId: string) {
  const r = await resolveClubTeam(orgSlug, teamId);
  if (!r.ok) return r;
  const denied = denyUnless(canManageSchedule(r.capabilities), 'You cannot change this schedule.');
  if (denied) return { ok: false as const, error: denied };
  if (!clubSchedulerOn(r.ctx.org.planId)) return { ok: false as const, error: noScheduler() };
  return { ...r, canMoney: canWriteMoney(r.capabilities) };
}

const TEAMS_OWN_BUSINESS: ReadonlySet<string> = new Set(['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade', 'cant_trade']);
const refuse = (code: string, words: Parameters<typeof tradeRefusalWords>[1] = {}) =>
  NextResponse.json({ error: tradeRefusalWords(code, words), code: TEAMS_OWN_BUSINESS.has(code) ? 'cant_trade' : code }, { status: 409 });

export const GET = withObservability(async (_req: Request, { params }: Params) => {
  const { orgSlug, teamId, tradeId } = await params;
  const r = await resolve(orgSlug, teamId);
  if (!r.ok) return r.error;
  const { data: t, error } = await supabaseAdmin.from('club_schedule_trades').select('schedule_id, asked_team_id, kind')
    .eq('org_id', r.ctx.org.id).eq('id', tradeId).maybeSingle();
  if (error) throw error;
  // Only this team's own give is read — and swept — here (/review 2026-11-30: never another team's schedule by its id).
  if (!t || t.asked_team_id !== teamId || t.kind !== 'give') return refuse('not_open');
  await sweepAndTell({ orgId: r.ctx.org.id, scheduleId: t.schedule_id as string });
  const view = await practiceOfferView({ orgId: r.ctx.org.id, teamId, tradeId, canMoney: r.canMoney });
  if (!view) return refuse('not_open');
  return NextResponse.json(view);
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/practice-offers/[tradeId]' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, tradeId } = await params;
  const r = await resolve(orgSlug, teamId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  if (body.answer !== 'accept' && body.answer !== 'decline') return NextResponse.json({ error: 'Take or decline the offer.', code: 'bad_answer' }, { status: 400 });
  const { data: t, error } = await supabaseAdmin.from('club_schedule_trades').select('kind, asked_team_id, state, asked_pays_cents')
    .eq('org_id', r.ctx.org.id).eq('id', tradeId).maybeSingle();
  if (error) throw error;
  if (!t || t.kind !== 'give' || t.asked_team_id !== teamId || t.state !== 'open') return refuse('not_open');
  // Ask 3 A's build default: an offer that moves money is answered only by someone who may change the team's money — and to
  // anyone else it is "no longer open", as its page and its notice say (/review 2026-11-30: never a sign it exists).
  if (Number(t.asked_pays_cents) !== 0 && !r.canMoney) return refuse('not_open');
  const p = { orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, tradeId };
  if (body.answer === 'decline') {
    const out = await declineTrade(p);
    if (!out.ok) return refuse(out.code);
    await tellAnswered({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, answer: 'declined' });
    return NextResponse.json({ ok: true });
  }
  // The giver's practices as they are now: the step deletes one nobody worked on, and its families are told it's off.
  const giverFacts = await giverFactsBefore(r.ctx.org.id, tradeId);
  const out = await acceptTrade({ ...p, canMoney: r.canMoney });
  if (!out.ok) return refuse(refusalForReader(out.code, out.teamId, teamId), await refusedAccept(r.ctx.org.id, tradeId, r.ctx.user.id, out));
  await tellAccepted({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, moved: out.moved, given: out.given, giverFacts });
  await tellClubOfTrade({ org: r.ctx.org, tradeId, actorUserId: r.ctx.user.id, breaks: out.breaks, money: out.money });
  return NextResponse.json({ ok: true, takenEventId: out.given.find(g => g.takenEventId)?.takenEventId ?? null });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/practice-offers/[tradeId]' });
