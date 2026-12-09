import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { gateTradeRoute, refuseTrade, resolveClubPractice } from '@/lib/club-practice-route';
import { orgDayKey } from '@/lib/timezone';
import { readClubPlaces } from '@/lib/permit-lookup';
import { clubPlaceWords } from '@/lib/club-schedule-words';
import { isVisibleToFamilies } from '@/lib/family-access';
import { billLineOrNone, giveChoices, offerGive, previewGiveChoices, scheduleOfPractice } from '@/lib/club-schedule-trade';
import { leftOutForCoach } from '@/lib/club-schedule-trade-rules';
import { sweepAndTell, tellOffered } from '@/lib/club-schedule-trade-coach';
import { billClosed, refusalForReader, type TradeWeeklyChoice } from '@/lib/club-schedule-trade-words';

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
  return r.ok ? gateTradeRoute(r) : r;
}

/** Refused in give words (Session 5E's words pass): an offer being made, of one team's practices. */
const refuse = (code: string) => refuseTrade(code, { making: true, give: true });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const r = await resolve(orgSlug, teamId, eventId);
  if (!r.ok) return r.error;
  const orgId = r.ctx.org.id;
  const to = new URL(req.url).searchParams.get('to');
  if (to) {
    const { one: onePv, weekly: weeklyPv } = await previewGiveChoices(orgId, teamId, eventId, to, r.canMoney);
    // "This practice only" decides (/review 2026-11-30): a later week that can't go only drops the weekly choice.
    if (!onePv.ok) return refuse(refusalForReader(onePv.code, onePv.teamId, teamId));
    const weekly: TradeWeeklyChoice | null = weeklyPv.ok && weeklyPv.gives.length > 1
      ? { days: weeklyPv.gives.map(g => orgDayKey(g.give.startsAt)), leftOut: leftOutForCoach(weeklyPv.leftOut, teamId) }
      : null;
    const bill = async (pv: typeof weeklyPv) => (pv.ok ? billLineOrNone(orgId, pv.room, teamId, false, pv.askedPaysCents, pv.gives) : null);
    const [billOne, billWeekly] = await Promise.all([bill(onePv), weekly ? bill(weeklyPv) : Promise.resolve(null)]);
    // A credit onto a bill in a closed fiscal year: refused here, before Send, in the step's own words.
    if (billClosed(billOne)) return refuse('year_closed');
    return NextResponse.json({
      weekly: billClosed(billWeekly) ? null : weekly,
      bill: { one: billOne, weekly: billWeekly },
      cents: { one: onePv.askedPaysCents, weekly: weeklyPv.ok ? weeklyPv.askedPaysCents : onePv.askedPaysCents },
      familiesTold: isVisibleToFamilies(r.team.scheduleVisibility),
      // C1 (/review 2026-12-08): a cancelled practice is already off, so giving it tells this team's families nothing again.
      cancelled: r.event.status === 'cancelled',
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
