import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { canManageSchedule, canWriteMoney, denyUnless } from '@/lib/coach-capabilities';
import { noScheduler, resolveClubPractice } from '@/lib/club-practice-route';
import { clubSchedulerOn } from '@/lib/club-schedule-gate';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { orgDayKey } from '@/lib/timezone';
import { readClubPlaces } from '@/lib/permit-lookup';
import { clubPlaceWords } from '@/lib/club-schedule-words';
import { isVisibleToFamilies } from '@/lib/family-access';
import { billLineFor, giveChoices, offerGive, previewGive, scheduleOfPractice } from '@/lib/club-schedule-trade';
import { leftOutForCoach } from '@/lib/club-schedule-trade-rules';
import { sweepAndTell, tellOffered } from '@/lib/club-schedule-trade-coach';
import { billClosed, refusalForReader, tradeRefusalWords, type TradeBillLine, type TradeWeeklyChoice } from '@/lib/club-schedule-trade-words';

// ---------------------------------------------------------------------------
// A COACH GIVES THIS PRACTICE TO ANOTHER TEAM (Club schedules Stage 5, Session 5C; drawing
// SCHEDULE_GIVE_AND_TAKE_STAGE5_DRAWINGS.html tab 2, Ask 2 A: its own door).
//
// GET          — "Give it to which team?": the schedule's other teams that could take it (names only, T4) and how many
//                can't. Sweeps first (a coach read of trades).
// GET ?to={id} — the offer's two choices (this practice only, every week with the weeks it leaves out), this team's own
//                "Your bill" line for each, the amount each moves (sent back with the offer), and whether this team's
//                families are told (only where its schedule is open to them).
// POST { to, cadence, note, days, cents } — send the offer; the taking team's coaches who may answer it are told.
//
// ⚖ WHO (Ask 3 A): whoever may change the team's schedule, on its live season, with the club's scheduler; and where the give
// moves money (a billed schedule), the team's money write too (the steps refuse it without: `needs_money_access`). The
// club's second switch (`coach_gives_on`) is the steps'. Live season only; no year is read.
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> };

async function resolve(orgSlug: string, teamId: string, eventId: string) {
  const r = await resolveClubPractice(orgSlug, teamId, eventId);
  if (!r.ok) return r;
  const denied = denyUnless(canManageSchedule(r.capabilities), 'You cannot change this schedule.');
  if (denied) return { ok: false as const, error: denied };
  if (!clubSchedulerOn(r.ctx.org.planId)) return { ok: false as const, error: noScheduler() };
  return { ...r, canMoney: canWriteMoney(r.capabilities) };
}

/** As the trade route: a refusal about the other team's own business leaves as one neutral code (T4). */
const TEAMS_OWN_BUSINESS: ReadonlySet<string> = new Set(['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade', 'cant_trade']);
const refuse = (code: string) =>
  NextResponse.json({ error: tradeRefusalWords(code, { making: true }), code: TEAMS_OWN_BUSINESS.has(code) ? 'cant_trade' : code }, { status: 409 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const orgId = r.ctx.org.id;
  const to = new URL(req.url).searchParams.get('to');
  if (to) {
    const [weeklyPv, onePv, team] = await Promise.all([
      previewGive(orgId, teamId, eventId, to, 'weekly', r.canMoney),
      previewGive(orgId, teamId, eventId, to, 'one', r.canMoney),
      supabaseAdmin.from('rep_teams').select('schedule_visibility').eq('org_id', orgId).eq('id', teamId).maybeSingle(),
    ]);
    // "This practice only" decides (/review 2026-11-30): a later week that can't go only drops the weekly choice.
    if (!onePv.ok) return refuse(refusalForReader(onePv.code, onePv.teamId, teamId));
    if (team.error) throw team.error;
    const weekly: TradeWeeklyChoice | null = weeklyPv.ok && weeklyPv.gives.length > 1
      ? { days: weeklyPv.gives.map(g => orgDayKey(g.give.startsAt)), leftOut: leftOutForCoach(weeklyPv.leftOut, teamId) }
      : null;
    // A failed read of the bill never costs the coach the offer: the line is left out (the step re-checks the figure).
    const bill = async (pv: typeof weeklyPv): Promise<TradeBillLine | null> => (pv.ok
      ? billLineFor(orgId, pv.room, teamId, false, pv.askedPaysCents, pv.gives).catch(e => { console.error('[give] the bill line could not be read:', e); return null; })
      : null);
    const [billOne, billWeekly] = await Promise.all([bill(onePv), weekly ? bill(weeklyPv) : Promise.resolve(null)]);
    // A credit onto a bill in a closed fiscal year: refused here, before Send, in the step's own words.
    if (billClosed(billOne)) return refuse('year_closed');
    return NextResponse.json({
      weekly: billClosed(billWeekly) ? null : weekly, billed: onePv.room.world.billed,
      bill: { one: billOne, weekly: billWeekly },
      cents: { one: onePv.askedPaysCents, weekly: weeklyPv.ok ? weeklyPv.askedPaysCents : onePv.askedPaysCents },
      familiesTold: isVisibleToFamilies((team.data as { schedule_visibility: string | null } | null)?.schedule_visibility ?? null),
    });
  }
  // A coach read of trades: the sweep first (4B's owed item 1).
  const scheduleId = await scheduleOfPractice(orgId, eventId);
  if (scheduleId) await sweepAndTell({ orgId, scheduleId });
  const [out, places] = await Promise.all([giveChoices(orgId, teamId, eventId, scheduleId, r.canMoney), readClubPlaces(orgId)]);
  if (!out.ok) return refuse(refusalForReader(out.code, out.teamId, teamId));
  const names = new Map(out.room.teams.map(t => [t.id, t.name]));
  const slot = out.room.world.slots.get(out.give.slotId);
  if (!slot) return refuse('not_a_practice');
  return NextResponse.json({
    scheduleName: out.room.loaded.row.name, teamName: names.get(teamId) ?? '',
    give: { startsAt: new Date(slot.startMs).toISOString(), endsAt: new Date(slot.endMs).toISOString(), place: clubPlaceWords(places, slot.venueId, slot.facilityId, slot.sectionMask) },
    teams: out.teams.map(id => ({ id, name: names.get(id) ?? '' })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })),
    cant: out.cant,
  });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/give' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const body = await req.json().catch(() => ({})) as Record<string, unknown>;
  if (typeof body.to !== 'string') return NextResponse.json({ error: 'Choose the team to give it to.', code: 'bad_to' }, { status: 400 });
  const out = await offerGive({
    orgId: r.ctx.org.id, teamId, actorUserId: r.ctx.user.id, giveEventId: eventId, toTeamId: body.to, cadence: body.cadence, note: body.note,
    shownDays: body.days, canMoney: r.canMoney, shownCents: body.cents,
  });
  if (!out.ok) return refuse(refusalForReader(out.code, out.teamId, teamId));
  await tellOffered({ org: r.ctx.org, tradeId: out.tradeId, actorUserId: r.ctx.user.id, room: out.room });
  return NextResponse.json({ ok: true, tradeId: out.tradeId });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/give' });
