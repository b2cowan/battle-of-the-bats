import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { resolveCoachUserIdentities } from './db';
import { listActiveStaffForTeams, resolveMembershipCapabilities } from './coach-membership';
import { canManageSchedule, canWriteMoney } from './coach-capabilities';
import { sheetAddressFor } from './coach-schedule-sheet';
import { notify } from './notify';
import { readClubPlaces, type ClubPlaces } from './permit-lookup';
import { clubPlaceWords } from './club-schedule-words';
import { notifyFamiliesOfGameUpdate, type EventFacts } from './family-notify';
import { formatShortWeekdayDate, orgDayKey } from './timezone';
import { sortPickRows } from './club-schedule-trade-pick';
import { joinWithAnd } from './utils';
import { maskOf } from './field-parts';
import { tellBuilders } from './club-schedule-send';
import type { RuleBreak } from './club-schedule-rules-kept';
import { billLineOrNone, readTradeWorld, scheduleOfPractice, setCoachGives, setCoachTrades, sweepTrades, tradeChoices, type TradeGiven, type TradeMoney, type TradeMove, type TradeResult, type TradeRoom } from './club-schedule-trade';
import { loadSchedule, scheduleView } from './club-schedule-server';
import { clubAccountingUserIds, clubMoneyLinks } from './club-money-notify';
import {
  readTradeSwitches, tradeSwitchSteps, type TradeSwitches, askedPaysCents, pairKind, sideRefusal, skippedDays, slotDifference, tradeBreakLines, tradeDoor,
  type TradeCadence, type TradeEndReason, type TradeKind, type TradePractice, type TradeSlot,
} from './club-schedule-trade-rules';
import {
  CLUB_TRADE_NOTICE_LINES, GIVE_NOTICES, TRADE_NOTICES, TRADE_OWED_NOTICE, differenceWords, tradeUntil, type ClubTradeRow, type ClubTradesView, type PracticeOfferRow, type PracticeOfferView,
  type RequestTrade, type TradeBillLine, type TradeMark, type TradeNoticeFacts, type TradeOpenMark, type TradePickView, type TradeTime, type tradeRefusalWords,
} from './club-schedule-trade-words';
import type { NotificationEventType, Organization, RepTeamEvent } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * COACH TRADES — THE COACH'S SIDE ON THE SERVER (Club schedules Stage 4, Session 4C). Server-only. The rules are
 * lib/club-schedule-trade-rules.ts, the steps lib/club-schedule-trade.ts (Session 4B); the words
 * lib/club-schedule-trade-words.ts.
 *
 *   · `coachTradeMarks` — the practice page's read: each of the team's club practices' door ("Trade this practice", "The
 *     club is changing this practice"), the open offer it is in, and the last trade that moved it. It SWEEPS first (4B's
 *     /dba ruling 2: ending is on read), so a stale offer never shows and never blocks a new one.
 *   · `tradePickList` — "Trade for which time?": T4, each other team's practice as its team's name, time and field only.
 *   · The notices (Ask 12 A): coaches who can change each team's schedule, by bell and push, never the person who acted,
 *     email only if the coach turns it on (owner 2026-11-29). The offering coach's note is NEVER copied into one (/legal) —
 *     it is read live from the trade.
 *   · `sweepAndTell` — the sweep with its "ended" notices: on every coach read of trades and after every club writer
 *     (4B's owed item 1); never throws, so a notice failing never fails the club's write. `sweepTradesDaily` — the daily
 *     job's, ONE CLUB PER CALL (4B's /review: not every club in one transaction).
 *   · Families (Ask 8 A): the existing "practice moved" message once per team for the run, and — Session 4C's decision —
 *     no coach copy to anyone the trade's own notice already reached (one move, one bell).
 *   · `tellClubOfTrade` (Session 4D) — the club's one notice when a trade lands, with the rules it breaks; and the club's
 *     side of the switch and its tables (`clubTradesView`, `setScheduleTrades`, `tradeHint`), across a schedule and its
 *     added time (owner 2026-11-29: one switch for the page).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

type Org = { id: string; slug: string };

/** A slot's field in words ("Field 2, side A"), the park when it has no field: the shared place words. */
const tradePlace = (places: ClubPlaces, s: Pick<TradeSlot, 'venueId' | 'facilityId' | 'sectionMask'>): string =>
  clubPlaceWords(places, s.venueId, s.facilityId, s.sectionMask);

/** The team's coaches who can change its schedule (T5's people), the excluded left out. Stage 5 (Ask 3 A): `money` — an
 *  offer that moves money reaches only those who may also change the team's money (the people who may answer or send it). */
async function scheduleManagers(teamId: string, exclude: readonly string[], money = false): Promise<string[]> {
  const staff = await listActiveStaffForTeams([teamId]);
  return [...new Set(staff.filter(m => {
    const c = resolveMembershipCapabilities(m);
    return canManageSchedule(c) && (!money || canWriteMoney(c));
  }).map(m => m.userId))].filter(id => !exclude.includes(id));
}

async function teamNames(ids: readonly string[]): Promise<Map<string, string>> {
  const rows = await fetchAllIn<{ id: string; name: string }>([...new Set(ids)], (c, a, b) => supabaseAdmin.from('rep_teams').select('id, name').in('id', c).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r.name]));
}

/** One team's notice, opened on its practice. Returns who was told. */
async function tellTeam(p: { org: Org; teamId: string; exclude: readonly string[]; eventType: NotificationEventType; words: { title: string; body: string; facts?: unknown }; eventId: string | null; metadata: Record<string, unknown>;
  /** Only coaches who may also change the team's money (an offer that moves money). Every sender says which. */
  money: boolean;
  /** A give's taker has no practice to open: its offer page (`?offer=`). */
  offerId?: string }): Promise<string[]> {
  const userIds = await scheduleManagers(p.teamId, p.exclude, p.money);
  if (!userIds.length) return [];
  const base = `/${p.org.slug}/coaches/teams/${p.teamId}`;
  await notify({
    orgId: p.org.id, eventType: p.eventType, title: p.words.title, body: p.words.body, userIds, excludeUserIds: [...p.exclude],
    link: p.offerId ? `${base}/schedule?offer=${p.offerId}` : p.eventId ? sheetAddressFor(base, p.eventId, null) : `${base}/schedule`,
    metadata: { ...p.metadata, teamId: p.teamId, ...(p.words.facts ? { facts: p.words.facts } : {}) },
  });
  return userIds;
}

/** A coach's NAME only — never the email the shared namer falls back to: it crosses to the other team (/legal: the
 *  offering coach's name; /review 2026-11-29). No name on file: the sentence goes without one. */
async function coachNames(orgId: string, ids: readonly (string | null)[]): Promise<(id: string | null) => string | null> {
  const found = await resolveCoachUserIdentities(orgId, [...new Set(ids.filter((x): x is string => !!x))]);
  return id => (id ? found.get(id)?.displayName ?? null : null);
}

interface TradeRead {
  id: string; org_id: string; schedule_id: string; offering_team_id: string; asked_team_id: string; cadence: TradeCadence;
  state: string; offered_by: string | null; offered_at: string; closed_at: string | null; lapses_at: string; note: string | null;
  /** Stage 5 (mig 574). */
  kind: TradeKind; asked_pays_cents: number | string; billed_at_offer: boolean;
}
interface SlotRead { trade_id: string; week: number; side: 'offered' | 'asked'; team_id: string; event_id: string; slot_id: string | null; starts_at: string; ends_at: string }

const TRADE_COLS = 'id, org_id, schedule_id, offering_team_id, asked_team_id, cadence, state, offered_by, offered_at, closed_at, lapses_at, note, kind, asked_pays_cents, billed_at_offer';
/** An offer moves money (Ask 3 A: only people with the team's money write send, answer or see it). */
const movesMoney = (t: Pick<TradeRead, 'asked_pays_cents'>) => Number(t.asked_pays_cents) !== 0;
const SLOT_COLS = 'trade_id, week, side, team_id, event_id, slot_id, starts_at, ends_at';

/** A side's first week's practice (the one a notice opens on). */
const firstEvent = (rows: readonly SlotRead[], side: 'offered' | 'asked'): string | null =>
  rows.find(r => r.side === side && r.week === 0)?.event_id ?? null;

async function readTrade(orgId: string, tradeId: string): Promise<{ trade: TradeRead; rows: SlotRead[]; schedule: string } | null> {
  const [{ data, error }, rows] = await Promise.all([
    supabaseAdmin.from('club_schedule_trades').select(`${TRADE_COLS}, club_schedules ( name )`).eq('id', tradeId).eq('org_id', orgId).maybeSingle(),
    fetchAll<SlotRead>((a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('trade_id', tradeId).eq('org_id', orgId).order('week').order('side').range(a, b)),
  ]);
  if (error) throw error;
  if (!data) return null;
  return { trade: data as unknown as TradeRead, rows, schedule: (data as { club_schedules?: { name?: string } | null }).club_schedules?.name ?? '' };
}

const timeOf = (places: ClubPlaces, s: TradeSlot): TradeTime =>
  ({ startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(), place: tradePlace(places, s) });

/** The places a run of practices is on, each once ("Field 2 and Field 3"): a weekly trade's weeks needn't share one. */
const placesOf = (rows: readonly SlotRead[], placeOf: (slotId: string | null) => string): string =>
  joinWithAnd([...new Set(rows.map(r => placeOf(r.slot_id)).filter(Boolean))]);

/** Where each of these club slots is, by id — for a read that holds no room. */
async function readSlotPlaces(orgId: string, slotIds: readonly (string | null)[], places: ClubPlaces): Promise<(slotId: string | null) => string> {
  const rows = await fetchAllIn<{ id: string; org_venue_id: string; facility_id: string | null; section_mask: number | null }>(
    [...new Set(slotIds.filter((x): x is string => !!x))], (c, a, b) => supabaseAdmin
      .from('club_schedule_slots').select('id, org_venue_id, facility_id, section_mask').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  const slotOf = new Map(rows.map(s => [s.id, s]));
  return slotId => {
    const s = slotId ? slotOf.get(slotId) : undefined;
    return s ? tradePlace(places, { venueId: s.org_venue_id, facilityId: s.facility_id, sectionMask: maskOf(s.section_mask) }) : '';
  };
}

/** A trade's notice facts from its record (the copied times — the first pair's, on every place the run uses) and, when
 *  given, the room's places. */
function noticeFacts(t: TradeRead, rows: readonly SlotRead[], scheduleName: string, names: Map<string, string>, placeOf: (slotId: string | null) => string): TradeNoticeFacts {
  const side = (s: 'offered' | 'asked') => rows.filter(r => r.side === s).sort((a, b) => a.week - b.week);
  const time = (run: readonly SlotRead[]): TradeTime => ({ startsAt: run[0]?.starts_at ?? '', endsAt: run[0]?.ends_at ?? '', place: placesOf(run, placeOf) });
  const day = (r: SlotRead) => orgDayKey(r.starts_at);
  return {
    scheduleName, offeringTeam: names.get(t.offering_team_id) ?? 'A team', askedTeam: names.get(t.asked_team_id) ?? 'A team', cadence: t.cadence,
    give: time(side('offered')), take: time(side('asked')), giveDays: side('offered').map(day), takeDays: side('asked').map(day),
  };
}

// ── The notices ────────────────────────────────────────────────────────────────────────────────────────────────

/** OFFERED: the asked team's coaches (Needs attention), and the offering team's other coaches. Best-effort. */
export async function tellOffered(p: { org: Org; tradeId: string; actorUserId: string; room: TradeRoom }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows, schedule } = read;
    const [names, places, nameOf] = await Promise.all([teamNames([t.offering_team_id, t.asked_team_id]), readClubPlaces(p.org.id), coachNames(p.org.id, [p.actorUserId])]);
    const placeOf = (id: string | null) => { const s = id ? p.room.world.slots.get(id) : undefined; return s ? tradePlace(places, s) : ''; };
    const f = noticeFacts(t, rows, schedule, names, placeOf);
    const meta = { tradeId: t.id, scheduleId: t.schedule_id };
    const money = movesMoney(t);
    if (t.kind === 'give') {
      // Stage 5: the taker has no practice of its own in it — the notice opens the offer page. No amount in it (/legal).
      const weekly = t.cadence === 'weekly' && f.giveDays.length > 1;
      await Promise.all([
        tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_offered', money, offerId: t.id,
          words: GIVE_NOTICES.offered({ offeringTeam: f.offeringTeam, scheduleName: schedule, first: f.give, days: f.giveDays, offeredBy: nameOf(p.actorUserId), lapsesAt: t.lapses_at, weekly }),
          eventId: null, metadata: meta }),
        tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_sent', money,
          words: GIVE_NOTICES.sent({ by: nameOf(p.actorUserId) ?? 'A coach', askedTeam: f.askedTeam, first: f.give, weekly, days: f.giveDays }),
          eventId: firstEvent(rows, 'offered'), metadata: meta }),
      ]);
      return;
    }
    await Promise.all([
      tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_offered', money,
        words: TRADE_NOTICES.offered({ ...f, offeredBy: nameOf(p.actorUserId), lapsesAt: t.lapses_at }), eventId: firstEvent(rows, 'asked'), metadata: meta }),
      tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_sent', money,
        words: TRADE_NOTICES.sent({ ...f, by: nameOf(p.actorUserId) ?? 'A coach' }), eventId: firstEvent(rows, 'offered'), metadata: meta }),
    ]);
  } catch (e) {
    console.error('[club-schedule-trade] the offer\'s notices failed (the offer stands):', e);
  }
}

/** ACCEPTED: the offering team's coaches, the asked team's other coaches, then each team's families once for the run. */
export async function tellAccepted(p: { org: Org; tradeId: string; actorUserId: string; moved: readonly TradeMove[];
  /** Stage 5: a give's practices handed over, and the giver's practices' facts read BEFORE the step (it may delete them). */
  given?: readonly TradeGiven[]; giverFacts?: ReadonlyMap<string, EventFacts> }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows, schedule } = read;
    const meta = { tradeId: t.id, scheduleId: t.schedule_id };
    if (t.kind === 'give') { await tellGiven({ ...p, t, rows, schedule, meta }); return; }
    const firstMoved = (teamId: string) => p.moved.filter(m => m.teamId === teamId).sort((a, b) => a.toStartsAt.localeCompare(b.toStartsAt));
    // The coaches' notices in their own try: one failing never leaves the families untold.
    const reached = new Map<string, string[]>();
    try {
      const [names, nameOf] = await Promise.all([teamNames([t.offering_team_id, t.asked_team_id]), coachNames(p.org.id, [p.actorUserId])]);
      const f = noticeFacts(t, rows, schedule, names, () => '');
      const [toOffering, toAsked] = await Promise.all([
        // Ask 3 A (/review 2026-11-30): an accepted trade that moved money reaches only the coaches who could see the offer.
        tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted', money: movesMoney(t),
          words: TRADE_NOTICES.acceptedToOffering(f), eventId: firstMoved(t.offering_team_id)[0]?.eventId ?? null, metadata: meta }),
        tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted', money: movesMoney(t),
          words: TRADE_NOTICES.acceptedToAsked({ ...f, by: nameOf(p.actorUserId) ?? 'A coach' }), eventId: firstMoved(t.asked_team_id)[0]?.eventId ?? null, metadata: meta }),
      ]);
      reached.set(t.offering_team_id, toOffering).set(t.asked_team_id, toAsked);
    } catch (e) {
      console.error('[club-schedule-trade] the accept\'s coach notices failed (the trade landed):', e);
    }
    // Where each moved practice now is: a weekly run needn't stay at one place.
    const locationOf = await eventLocations(p.org.id, p.moved.map(m => m.eventId));
    // Ask 8 A: each team's families, once for the run — their own team's new day, time and place, and "and every week after,
    // until {date}" for a weekly trade. ⚖ Session 4C: no bell here for anyone this team's trade notice reached (a coach who
    // is also a linked parent on the team used to get the coach copy beside the trade notice).
    for (const teamId of [t.offering_team_id, t.asked_team_id]) {
      const list = firstMoved(teamId);
      if (!list.length) continue;
      await notifyFamiliesOfGameUpdate({
        eventId: list[0].eventId, kind: 'schedule_change', actorUserId: p.actorUserId,
        untilWords: t.cadence === 'weekly' && list.length > 1 ? tradeUntil(list[list.length - 1].toStartsAt, {
          exceptDays: skippedDays(orgDayKey(list[0].toStartsAt), list.map(m => m.week)),
          otherPlaces: new Set(list.map(m => locationOf.get(m.eventId))).size > 1,
        }) : undefined,
        skipBellUserIds: reached.get(teamId),
      });
    }
  } catch (e) {
    console.error('[club-schedule-trade] the accept\'s notices failed (the trade landed):', e);
  }
}

/**
 * A GIVE, TAKEN (Stage 5; drawing tab 5; Ask 10 A). The giving team's coaches and the taking team's other coaches (money
 * access only where money moved), no amount in either. Then each team's families once for the run, through the shared
 * family sender (`sendFamilyEmail`, only where that team's schedule is open to families): the giver's that it is off —
 * composed from the facts read before the step, since a practice nobody worked on is deleted by it — and the taker's that a
 * practice was added. Each names only its own team's day, time and place.
 */
async function tellGiven(p: { org: Org; actorUserId: string; given?: readonly TradeGiven[]; giverFacts?: ReadonlyMap<string, EventFacts>;
  t: TradeRead; rows: readonly SlotRead[]; schedule: string; meta: Record<string, unknown> }): Promise<void> {
  const { t, rows } = p;
  const given = [...(p.given ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const weekly = t.cadence === 'weekly' && given.length > 1;
  const reached = new Map<string, string[]>();
  try {
    const [names, nameOf] = await Promise.all([teamNames([t.offering_team_id, t.asked_team_id]), coachNames(p.org.id, [p.actorUserId])]);
    const f = noticeFacts(t, rows, p.schedule, names, () => '');
    const money = movesMoney(t);
    const takenFirst = given.find(g => g.takenEventId)?.takenEventId ?? null;
    const [toOffering, toAsked] = await Promise.all([
      tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted', money,
        words: GIVE_NOTICES.takenToOffering({ askedTeam: f.askedTeam, first: f.give, weekly, days: f.giveDays }), eventId: null, metadata: p.meta }),
      tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted', money,
        words: GIVE_NOTICES.takenToAsked({ by: nameOf(p.actorUserId) ?? 'A coach', offeringTeam: f.offeringTeam, first: f.give, weekly, days: f.giveDays }),
        eventId: takenFirst, metadata: p.meta }),
    ]);
    reached.set(t.offering_team_id, toOffering).set(t.asked_team_id, toAsked);
  } catch (e) {
    console.error('[club-schedule-trade] the give\'s coach notices failed (the give landed):', e);
  }
  // Each run says its own last week (/review 2026-11-30: the taker's could end on a week it didn't get), and that some
  // weeks are somewhere else when its practices aren't all at one place (Session 5E, R2).
  const until = (run: readonly TradeGiven[], placeOf: (g: TradeGiven) => string | undefined) => (weekly && run.length > 1
    ? tradeUntil(run[run.length - 1].startsAt, {
      exceptDays: skippedDays(orgDayKey(run[0].startsAt), run.map(g => g.week)),
      otherPlaces: new Set(run.map(placeOf)).size > 1,
    })
    : undefined);
  // Only a practice the step took off (cancelled, or deleted as nobody had worked on it) is "off" for its families.
  const off = given.filter(g => g.fate === 'cancelled' || g.fate === 'deleted');
  const facts = off.length ? p.giverFacts?.get(off[0].eventId) : undefined;
  if (facts) {
    // The giver's places from the facts read before the step.
    await notifyFamiliesOfGameUpdate({ eventId: off[0].eventId, event: facts, kind: 'cancelled', actorUserId: p.actorUserId,
      untilWords: until(off, g => p.giverFacts?.get(g.eventId)?.location ?? ''), skipBellUserIds: reached.get(t.offering_team_id) });
  }
  const taken = given.filter(g => g.takenEventId);
  if (taken.length) {
    const locationOf = await eventLocations(p.org.id, taken.map(g => g.takenEventId!));
    await notifyFamiliesOfGameUpdate({ eventId: taken[0].takenEventId!, kind: 'added', actorUserId: p.actorUserId,
      untilWords: until(taken, g => locationOf.get(g.takenEventId!)), skipBellUserIds: reached.get(t.asked_team_id) });
  }
}

/** Where each of these practices is now, by id. Unread, the families' message still goes (it names no "other place"). */
async function eventLocations(orgId: string, eventIds: readonly string[]): Promise<Map<string, string>> {
  const placed = await fetchAllIn<{ id: string; location: string | null }>([...eventIds], (c, a, b) => supabaseAdmin
    .from('rep_team_events').select('id, location').eq('org_id', orgId).in('id', c).order('id').range(a, b))
    .catch(e => { console.error('[club-schedule-trade] the places of the moved practices could not be read:', e); return []; });
  return new Map(placed.map(r => [r.id, r.location ?? '']));
}

/** A give's practices' facts, read before the accept (the step deletes a given practice nobody worked on). */
export async function giverFactsBefore(orgId: string, tradeId: string): Promise<Map<string, EventFacts>> {
  const rows = await fetchAll<{ event_id: string }>((a, b) => supabaseAdmin.from('club_schedule_trade_slots').select('event_id')
    .eq('org_id', orgId).eq('trade_id', tradeId).eq('side', 'offered').order('week').range(a, b));
  const events = await fetchAllIn<Record<string, unknown>>(rows.map(r => r.event_id), (c, a, b) => supabaseAdmin.from('rep_team_events')
    .select('id, team_id, org_id, program_year_id, event_type, name, starts_at, location, opponent, home_away, status').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  return new Map(events.map(r => [r.id as string, {
    id: r.id as string, teamId: r.team_id as string, orgId: r.org_id as string, programYearId: r.program_year_id as string,
    eventType: r.event_type as string, name: r.name as string, startsAt: r.starts_at as string, location: (r.location as string) ?? null,
    opponent: (r.opponent as string) ?? null, homeAway: (r.home_away as string) ?? null, status: (r.status as string) ?? 'scheduled',
  }]));
}

/**
 * THE CLUB'S ONE NOTICE (Session 4D; T1, T6, Ask 12 A; drawing tab 5 D): the schedule's builders, else every active owner
 * and admin (`tellBuilders`' `everyAdminIfNone`, for a trade only), by bell and push — email only if they turn it on (owner
 * 2026-11-29). Each team's new time and the time it was, who offered and who accepted (names only), and the same-time
 * rules it breaks (`breaks`, from the accept's pinned read). NEVER the coaches' note. Best-effort, in its own try: called
 * after the coaches' and families' notices, it can never fail the trade or either of them.
 */
export async function tellClubOfTrade(p: { org: Organization; tradeId: string; actorUserId: string; breaks: readonly RuleBreak[];
  /** Stage 5 (Session 5D): what the accept moved on the books — the Bills row and the money people's notice. */
  money?: TradeMoney | null }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows, schedule } = read;
    const ruleTeams = p.breaks.flatMap(b => [b.teamId, ...b.others]);
    const teams = [t.offering_team_id, t.asked_team_id];
    const [names, nameOf, placeOf, shares, dues] = await Promise.all([
      teamNames([...teams, ...ruleTeams]),
      coachNames(p.org.id, [t.offered_by, p.actorUserId]),
      readClubPlaces(p.org.id).then(places => readSlotPlaces(p.org.id, rows.map(r => r.slot_id), places)),
      // T6: a give or an uneven trade can leave a team over or under its share; like for like never changes a count.
      t.kind === 'like' ? Promise.resolve(null) : sharesNow(p.org.id, t.schedule_id, teams),
      p.money ? payerDues(p.org.id, p.money) : Promise.resolve([] as string[]),
    ]);
    const f = noticeFacts(t, rows, schedule, names, placeOf);
    const nameOfTeam = (id: string) => names.get(id) ?? 'A team';
    const shareLines = (shares ?? []).filter(s => s.over > 0 || s.short > 0)
      .map(s => CLUB_TRADE_NOTICE_LINES.share(nameOfTeam(s.teamId), s.got, s.over, s.short));
    const billLines = p.money ? [
      CLUB_TRADE_NOTICE_LINES.billed(nameOfTeam(p.money.payerTeamId), p.money.cents, dues),
      CLUB_TRADE_NOTICE_LINES.credited(nameOfTeam(p.money.payeeTeamId), p.money.credited, p.money.toPay),
    ] : [];
    const base = {
      ...f, offeredBy: nameOf(t.offered_by), acceptedBy: nameOf(p.actorUserId), kind: t.kind, money: movesMoney(t), billed: t.billed_at_offer, shareLines,
      breakLines: tradeBreakLines(p.breaks, nameOfTeam, formatShortWeekdayDate),
    };
    const words = TRADE_NOTICES.club(base);
    await tellBuilders({
      orgId: p.org.id, orgSlug: p.org.slug, scheduleId: t.schedule_id, actorUserId: p.actorUserId, eventType: 'club_schedule_traded',
      title: words.title, body: words.body, facts: words.facts, everyAdminIfNone: true, opensRepTeams: true,
      // The Bills row, to a builder who can move the club's money only (/legal).
      moneyFacts: billLines.length ? TRADE_NOTICES.club({ ...base, billLines }).facts : undefined,
    });
    if (p.money && p.money.toPay > 0 && t.kind !== 'like') {
      await tellOwed({ org: p.org, money: p.money, kind: t.kind, scheduleId: t.schedule_id, names: nameOfTeam, rows, offeringTeamId: t.offering_team_id, actorUserId: p.actorUserId });
    }
  } catch (e) {
    console.error('[club-schedule-trade] the club\'s notice failed (the trade landed):', e);
  }
}

/** Each team's count against its share NOW, on the trade's schedule — the builder's own measure (Fair shares: `got`, and
 *  `short` / `over` in its own slots). A failed read is no Shares row, never a failed notice. */
async function sharesNow(orgId: string, scheduleId: string, teamIds: readonly string[]): Promise<{ teamId: string; got: number; over: number; short: number }[] | null> {
  try {
    const loaded = await loadSchedule(orgId, scheduleId);
    if (!loaded) return null;
    const view = await scheduleView(orgId, loaded, false);
    return view.fairness.teams.filter(r => teamIds.includes(r.teamId) && r.target > 0)
      .map(r => ({ teamId: r.teamId, got: r.got, over: r.over ?? 0, short: r.short }));
  } catch (e) {
    console.error('[club-schedule-trade] the shares could not be read for the club\'s notice:', e);
    return null;
  }
}

/** The billed team's new bill's due dates (P1's), read from the bill the step made. */
async function payerDues(orgId: string, money: TradeMoney): Promise<string[]> {
  const { data, error } = await supabaseAdmin.from('rep_allocation_splits').select('team_id, rep_allocation_installments ( due_date )')
    .eq('org_id', orgId).eq('allocation_id', money.allocationId).eq('team_id', money.payerTeamId);
  if (error) { console.error('[club-schedule-trade] the trade bill\'s dates could not be read:', error); return []; }
  return (data ?? []).flatMap(s => ((s as { rep_allocation_installments?: { due_date: string }[] | null }).rep_allocation_installments ?? []).map(i => i.due_date));
}

/**
 * THE MONEY PEOPLE'S NOTICE (Session 5D; drawing tab 7; Ask 4 A): the club now owes the credited team what the step
 * couldn't take off its bill. To the people a hand-back ask reaches who can move the club's money (the club's Accounting
 * people who may see this team, `clubAccountingUserIds`) — the ones who can record paying it; a builder without that access
 * hears of the give in the builders' notice. Opens the request. Needs attention until the payment is recorded.
 */
async function tellOwed(p: { org: Organization; money: TradeMoney; kind: TradeKind; scheduleId: string; names: (id: string) => string; rows: readonly SlotRead[];
  offeringTeamId: string; actorUserId: string }): Promise<void> {
  try {
    const [{ data: req, error }, { data: team, error: tErr }] = await Promise.all([
      supabaseAdmin.from('rep_team_payment_requests').select('id').eq('org_id', p.org.id).eq('club_schedule_send_id', p.money.sendId).maybeSingle(),
      supabaseAdmin.from('rep_teams').select('group_id').eq('org_id', p.org.id).eq('id', p.money.payeeTeamId).maybeSingle(),
    ]);
    if (error) throw error;
    if (tErr) throw tErr;
    if (!req) return;
    const userIds = await clubAccountingUserIds(p.org, (team?.group_id as string | null) ?? null);
    if (!userIds.length) return;
    // The practices the credited team gave up: a give's (the offering side), or its own side of an uneven trade.
    const gaveSide = p.money.payeeTeamId === p.offeringTeamId ? 'offered' : 'asked';
    const gave = p.rows.filter(r => r.side === gaveSide).sort((a, b) => a.week - b.week);
    const weekly = gave.length > 1;
    const words = TRADE_OWED_NOTICE({
      kind: p.kind === 'give' ? 'give' : 'uneven', team: p.names(p.money.payeeTeamId), otherTeam: p.names(p.money.payerTeamId), cents: p.money.toPay,
      first: { startsAt: gave[0]?.starts_at ?? '', endsAt: gave[0]?.ends_at ?? '', place: '' }, weekly, days: gave.map(r => orgDayKey(r.starts_at)),
    });
    await notify({
      orgId: p.org.id, eventType: 'club_schedule_trade_owed', title: words.title, body: words.body, userIds, excludeUserIds: [p.actorUserId],
      link: clubMoneyLinks.requests(p.org.slug, req.id as string),
      metadata: { scheduleId: p.scheduleId, requestId: req.id, teamId: p.money.payeeTeamId, ...(words.facts ? { facts: words.facts } : {}) },
    });
  } catch (e) {
    console.error('[club-schedule-trade] the money people\'s notice failed (the trade landed):', e);
  }
}

/** DECLINED: the offering team's coaches. WITHDRAWN: the asked team's coaches. */
export async function tellAnswered(p: { org: Org; tradeId: string; actorUserId: string; answer: 'declined' | 'withdrawn' }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows } = read;
    const names = await teamNames([t.offering_team_id, t.asked_team_id]);
    const meta = { tradeId: t.id, scheduleId: t.schedule_id };
    const give = t.kind === 'give', money = movesMoney(t);
    if (p.answer === 'declined') {
      const asked = names.get(t.asked_team_id) ?? 'The team';
      await tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_declined', money,
        words: give ? GIVE_NOTICES.declined(asked) : TRADE_NOTICES.declined(asked), eventId: firstEvent(rows, 'offered'), metadata: meta });
    } else {
      const offering = names.get(t.offering_team_id) ?? 'A team';
      await tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_withdrawn', money,
        words: give ? GIVE_NOTICES.withdrawn(offering) : TRADE_NOTICES.withdrawn(offering), eventId: firstEvent(rows, 'asked'), metadata: meta });
    }
  } catch (e) {
    console.error('[club-schedule-trade] the answer\'s notice failed (the answer stands):', e);
  }
}

/** A REFUSED ACCEPT: the names the reason line says (the failing week's team and day). Where the step ended the offer (a
 *  practice in it changed, it lapsed, the switch went off), the offering team's "ended" notice goes with it. */
export async function refusedAccept(orgId: string, tradeId: string, actorUserId: string, refusal: { ended?: boolean; teamId?: string | null; atMs?: number | null }):
  Promise<Parameters<typeof tradeRefusalWords>[1]> {
  if (refusal.ended) await tellEnded([tradeId], [actorUserId]);
  // The trade alone: the reason line needs its cadence and its two teams, not its weeks.
  const { data: t, error } = await supabaseAdmin.from('club_schedule_trades').select('offering_team_id, asked_team_id, cadence')
    .eq('id', tradeId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  if (!t) return {};
  const names = await teamNames([t.offering_team_id, t.asked_team_id]);
  return {
    team: refusal.teamId ? names.get(refusal.teamId) ?? null : null,
    day: refusal.atMs != null ? orgDayKey(new Date(refusal.atMs).toISOString()) : null,
    offeringTeam: names.get(t.offering_team_id) ?? null, weekly: t.cadence === 'weekly',
  };
}

/** ENDED (lapsed, a practice in it changed, the switch off): the offering team's coaches; the asked team's too when the
 *  club turned trades off (the rules: "turning it off ends open trades and tells both teams' coaches"). The asked team's
 *  Needs attention row settles itself with the reason (the steps clear it). Read from each trade's record, so whoever
 *  ended it (the sweep, an accept, the switch) passes ids alone. */
export async function tellEnded(tradeIds: readonly string[], exclude: readonly string[] = []): Promise<void> {
  if (!tradeIds.length) return;
  try {
    type Ended = { id: string; org_id: string; schedule_id: string; offering_team_id: string; asked_team_id: string; lapses_at: string; ended_reason: TradeEndReason; kind: TradeKind; asked_pays_cents: number | string };
    const trades = await fetchAllIn<Ended>([...tradeIds], (c, a, b) => supabaseAdmin.from('club_schedule_trades')
      .select('id, org_id, schedule_id, offering_team_id, asked_team_id, lapses_at, ended_reason, kind, asked_pays_cents').eq('state', 'ended').in('id', c).order('id').range(a, b));
    const [orgs, names] = await Promise.all([
      fetchAllIn<Org>([...new Set(trades.map(t => t.org_id))], (c, a, b) => supabaseAdmin.from('organizations').select('id, slug').in('id', c).order('id').range(a, b)),
      teamNames(trades.flatMap(t => [t.offering_team_id, t.asked_team_id])),
    ]);
    const orgOf = new Map(orgs.map(o => [o.id, o]));
    for (const t of trades) {
      const org = orgOf.get(t.org_id);
      if (!org) continue;
      const reason = t.ended_reason;
      const meta = { tradeId: t.id, scheduleId: t.schedule_id, reason };
      // An ending is returned once, so one trade's notice failing never drops the next one's.
      // Stage 5: a give's ending says "practice offer"; an offer that moved money reaches only the money people who could
      // send or answer it; a re-priced one (Ask 7 A) is told to both teams, as the switch's is (the taker was waiting on it).
      const words = (side: 'offered' | 'asked', otherTeam: string, lapsesAt: string | null) => {
        const w = TRADE_NOTICES.ended({ reason, otherTeam, side, lapsesAt, kind: t.kind });
        return t.kind === 'give' ? { ...w, title: GIVE_NOTICES.endedTitle(side, otherTeam) } : w;
      };
      const money = movesMoney(t);
      try {
        await tellTeam({ org, teamId: t.offering_team_id, exclude, eventType: 'club_schedule_trade_ended', eventId: null, metadata: meta, money,
          words: words('offered', names.get(t.asked_team_id) ?? 'the team', t.lapses_at) });
        if (reason === 'switched_off' || reason === 'repriced') {
          await tellTeam({ org, teamId: t.asked_team_id, exclude, eventType: 'club_schedule_trade_ended', eventId: null, metadata: meta, money,
            words: words('asked', names.get(t.offering_team_id) ?? 'A team', null) });
        }
      } catch (e) {
        console.error('[club-schedule-trade] one "ended" notice failed (the offer ended):', t.id, e);
      }
    }
  } catch (err) {
    console.error('[club-schedule-trade] the "ended" notices failed (the offers ended):', err);
  }
}

/**
 * THE SWEEP AND ITS NOTICES (4B's owed item 1) — on every coach read of trades and after every club writer: the hand edit,
 * Save, regenerate, take-off, Send the changes, a club event's hold and a hand-back's answer; and after a coach's own hand
 * back or take-back. Never throws: the write it follows has landed, and the next read sweeps again.
 */
export async function sweepAndTell(scope: { orgId: string; scheduleId?: string | null }): Promise<{ ended: number; failed: boolean }> {
  try {
    const ended = await sweepTrades(scope.scheduleId ? { orgId: scope.orgId, scheduleId: scope.scheduleId } : { orgId: scope.orgId });
    await tellEnded(ended.map(e => e.tradeId));
    return { ended: ended.length, failed: false };
  } catch (e) {
    console.error('[club-schedule-trade] the sweep failed (the next read sweeps again):', scope.orgId, e);
    return { ended: 0, failed: true };
  }
}

/** THE DAILY JOB'S SWEEP (4B's owed item 2): every club with an open offer, ONE CLUB PER CALL, so the lapse notice goes out
 *  on the day even when nobody opens a schedule. */
export async function sweepTradesDaily(): Promise<{ clubs: number; ended: number; failed: number }> {
  const open = await fetchAll<{ id: string; org_id: string }>((a, b) => supabaseAdmin.from('club_schedule_trades').select('id, org_id').eq('state', 'open').order('id').range(a, b));
  const orgIds = [...new Set(open.map(r => r.org_id))];
  let ended = 0, failed = 0;
  // One club failing never holds the next club's lapse notices back (`sweepAndTell` never throws).
  for (const orgId of orgIds) {
    const r = await sweepAndTell({ orgId });
    ended += r.ended;
    if (r.failed) failed += 1;
  }
  return { clubs: orgIds.length, ended, failed };
}

// ── The practice page's read ───────────────────────────────────────────────────────────────────────────────────

/** The sweeps one request has started, by schedule. */
export type Sweeps = Map<string, ReturnType<typeof sweepAndTell>>;
/** A schedule's sweep, joined if this request already started it — so a second reader waits for it to commit. */
function sweepOnce(swept: Sweeps | undefined, orgId: string, scheduleId: string) {
  const started = swept?.get(scheduleId);
  if (started) return started;
  const sweep = sweepAndTell({ orgId, scheduleId });
  swept?.set(scheduleId, sweep);
  return sweep;
}

/**
 * EACH CLUB PRACTICE'S TRADE STATE, for whoever can change the team's schedule (the caller gates). Only schedules with
 * trades on, final and a practice still to come are read in full (one `readTradeWorld` each) — no other practice has a
 * door; the rest say nothing but an earlier trade's line. Sweeps first. Live season only: the caller passes the working
 * season's events, and `sources` is their `clubSourcesFor` (each club slot's schedule).
 */
export async function coachTradeMarks(p: { orgId: string; teamId: string; userId: string; events: readonly RepTeamEvent[]; sources: Readonly<Record<string, { scheduleId: string }>>;
  /** Stage 5 (Ask 3 A): the reader may change the team's money — the give door where it moves money, an offer that moves
   *  money, and the "Your bill" line. */
  canMoney?: boolean;
  /** Shared with `coachPracticeOffers` in one Schedule load, so a schedule is swept once. */
  swept?: Sweeps }): Promise<Record<string, TradeMark>> {
  const club = p.events.filter(e => e.clubScheduleSlotId);
  if (!club.length) return {};
  const canMoney = !!p.canMoney;
  const scheduleOf = (e: RepTeamEvent) => p.sources[e.clubScheduleSlotId!]?.scheduleId ?? '';
  const scheduleIds = [...new Set(club.map(scheduleOf).filter(Boolean))];
  const [schedules, mine, givenToUs] = await Promise.all([
    fetchAllIn<{ id: string; coach_trades_on: boolean; coach_gives_on: boolean; state: string }>(scheduleIds, (c, a, b) => supabaseAdmin
      .from('club_schedules').select('id, coach_trades_on, coach_gives_on, state').eq('org_id', p.orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<SlotRead>(club.map(e => e.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('event_id', c).order('id').range(a, b)),
    // Stage 5: the gives this team took (its practice there is a clean one, in no trade row) — for "From {team}" lines.
    fetchAllIn<TradeRead>(scheduleIds, (c, a, b) => supabaseAdmin.from('club_schedule_trades').select(TRADE_COLS).eq('org_id', p.orgId)
      .eq('asked_team_id', p.teamId).eq('kind', 'give').eq('state', 'accepted').in('schedule_id', c).order('id').range(a, b)),
  ]);
  // Trades on: the second switch (gives and uneven trades) never counts without it.
  const on = schedules.filter(s => readTradeSwitches(s).trades && s.state === 'final').map(s => s.id);

  // Ending is on read (4B, /dba ruling 2): an offer that no longer stands is ended — and its notice sent — before it shows.
  // Also a schedule since switched off or reopened that still has a trade on one of these practices.
  const traded = new Set(mine.map(r => r.event_id));
  const toSweep = [...new Set([...on, ...club.filter(e => traded.has(e.id)).map(scheduleOf).filter(Boolean)])];
  await Promise.all(toSweep.map(scheduleId => sweepOnce(p.swept, p.orgId, scheduleId)));

  const nowMs = Date.now();
  // C1: a cancelled practice still upcoming can be given, so its schedule is read too.
  const upcoming = new Set(club.filter(e => Date.parse(e.startsAt) > nowMs).map(scheduleOf));
  const inFull = on.filter(id => upcoming.has(id));
  const [rooms, places] = await Promise.all([
    Promise.all(inFull.map(id => readTradeWorld(p.orgId, id))),
    inFull.length ? readClubPlaces(p.orgId) : null,
  ]);
  const trades = await fetchAllIn<TradeRead>([...new Set(mine.map(r => r.trade_id))], (c, a, b) => supabaseAdmin.from('club_schedule_trades')
    .select(TRADE_COLS).eq('org_id', p.orgId).in('id', c).in('state', ['open', 'accepted']).order('id').range(a, b));
  // Only an open offer says its weeks and who sent it.
  const openTrades = trades.filter(t => t.state === 'open');
  const [allRows, names, nameOf, takenRows] = await Promise.all([
    fetchAllIn<SlotRead>(openTrades.map(t => t.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('trade_id', c).order('id').range(a, b)),
    teamNames([...trades, ...givenToUs].flatMap(t => [t.offering_team_id, t.asked_team_id])),
    coachNames(p.orgId, openTrades.map(t => t.offered_by)),
    fetchAllIn<SlotRead>(givenToUs.map(t => t.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('trade_id', c).order('id').range(a, b)),
  ]);
  const roomOf = new Map(rooms.filter((r): r is TradeRoom => !!r).map(r => [r.loaded.row.id, r]));
  const byTrade = new Map<string, SlotRead[]>();
  for (const r of allRows) (byTrade.get(r.trade_id) ?? byTrade.set(r.trade_id, []).get(r.trade_id)!).push(r);

  const out: Record<string, TradeMark> = {};
  /** The asked team's bill line, by offer: a weekly offer's weeks share one read, and offers are read side by side. */
  const billOf = new Map<string, Promise<TradeBillLine | null>>();
  const billsSaid: Promise<void>[] = [];
  for (const ev of club) {
    const room = roomOf.get(scheduleOf(ev));
    const practice = room?.world.practices.find(x => x.id === ev.id);
    const door = room && practice ? tradeDoor(room.world, practice) : null;
    const mark: TradeMark = { door, open: null, traded: null };
    // "Give to another team" (Stage 5, Ask 2 A): the second switch on, and — where the give would move money — only for a
    // coach who may change the team's money (Ask 3 A: no give door where a give would move money). The give's own side
    // check, so a practice its coach cancelled can still be given (C1); for a live one it is the trade door's check.
    if (room && practice && room.givesOn && sideRefusal(room.world, practice, true) === null) {
      const moves = askedPaysCents(room.world, [{ give: practice }]) !== 0;
      if ((!moves || canMoney) && !(moves && room.unpricedSlotIds.has(practice.slotId))) mark.give = true;
    }
    const placeOf = (slotId: string | null) => { const s = slotId ? room?.world.slots.get(slotId) : undefined; return s && places ? tradePlace(places, s) : ''; };
    for (const t of trades) {
      const me = mine.find(r => r.trade_id === t.id && r.event_id === ev.id && r.team_id === p.teamId);
      if (!me) continue;
      const mySide = me.side, theirSide = mySide === 'offered' ? 'asked' : 'offered';
      const otherTeam = names.get(mySide === 'offered' ? t.asked_team_id : t.offering_team_id) ?? 'Another team';
      // Ask 3 A's build default: an open offer that moves money shows only to the people who may answer or send it.
      if (t.state === 'open' && movesMoney(t) && !canMoney) { mark.door = null; mark.give = false; continue; }
      if (t.state === 'open') {
        const rows = (byTrade.get(t.id) ?? []).sort((a, b) => a.week - b.week);
        const myRows = rows.filter(r => r.side === mySide), theirRows = rows.filter(r => r.side === theirSide);
        const first = myRows[0];
        const daysOf = (run: readonly SlotRead[]) => run.map(r => orgDayKey(r.starts_at));
        // The weeks between the first and the last that the offer leaves out, on each side's own day.
        const leftOut = (run: readonly SlotRead[]) => (run.length ? skippedDays(daysOf(run)[0], run.map(r => r.week)) : []);
        const open: TradeOpenMark = {
          tradeId: t.id, side: mySide, otherTeam, cadence: t.cadence,
          mine: { startsAt: first.starts_at, endsAt: first.ends_at, place: placesOf(myRows, placeOf) },
          theirs: { startsAt: theirRows[0]?.starts_at ?? '', endsAt: theirRows[0]?.ends_at ?? '', place: placesOf(theirRows, placeOf) },
          myDays: daysOf(myRows), theirDays: daysOf(theirRows), notDays: leftOut(myRows), theirNotDays: leftOut(theirRows),
          offeredAt: t.offered_at, offeredBy: nameOf(t.offered_by), byMe: t.offered_by === p.userId, lapsesAt: t.lapses_at,
          // /legal: the note reaches the asked team only, read live from the offer.
          note: mySide === 'asked' ? t.note : null,
          kind: t.kind,
          money: movesMoney(t),
          billed: room?.world.billed,
        };
        // The asked team's "Your bill" (tab 6: the callout and Accept), for a reader with the money access — at the prices
        // as they stand now (the offer ends `repriced` if they moved: Ask 7 A). Read once per offer, however many weeks.
        if (mySide === 'asked' && canMoney && room && movesMoney(t)) {
          if (!billOf.has(t.id)) {
            const at = (id: string) => room.world.practices.find(x => x.id === id);
            const weeks = [...new Set(rows.map(r => r.week))].map(week => ({
              give: at(rows.find(r => r.week === week && r.side === 'offered')?.event_id ?? ''),
              take: at(rows.find(r => r.week === week && r.side === 'asked')?.event_id ?? '') ?? null,
            })).filter((x): x is { give: TradePractice; take: TradePractice | null } => !!x.give);
            billOf.set(t.id, billLineOrNone(p.orgId, room, p.teamId, true, Number(t.asked_pays_cents), weeks));
          }
          billsSaid.push(billOf.get(t.id)!.then(bill => { open.bill = bill; }));
        }
        mark.open = open;
        mark.door = null;
        mark.give = false;
      } else if (t.state === 'accepted' && t.closed_at && (!mark.traded || t.closed_at > mark.traded.at)) {
        mark.traded = { otherTeam, at: t.closed_at, wasStartsAt: me.starts_at, ...(t.kind === 'give' && mySide === 'offered' ? { kind: 'given' as const } : {}) };
      }
    }
    // A practice another team gave this one (Stage 5): the clean practice on the slot it gave, at that time.
    if (ev.status !== 'cancelled') for (const t of givenToUs) {
      const r = takenRows.find(x => x.trade_id === t.id && x.slot_id === ev.clubScheduleSlotId && Date.parse(x.starts_at) === Date.parse(ev.startsAt));
      if (r && t.closed_at && (!mark.traded || t.closed_at > mark.traded.at)) {
        mark.traded = { otherTeam: names.get(t.offering_team_id) ?? 'Another team', at: t.closed_at, wasStartsAt: r.starts_at, kind: 'taken' };
      }
    }
    if (mark.door || mark.open || mark.traded || mark.give) out[ev.id] = mark;
  }
  await Promise.all(billsSaid);
  return out;
}

/**
 * THE TAKER'S OFFERED PRACTICES (Stage 5, Ask 9 A): every open give to this team, one row per week, for the schedule's
 * dashed rows. Only for someone who may answer it (the caller gates on the schedule write; here, the money write where it
 * moves money). Sweeps the schedules first (a coach read of trades), so a stale offer never shows.
 */
export async function coachPracticeOffers(p: { orgId: string; teamId: string; canMoney: boolean; swept?: Sweeps }): Promise<PracticeOfferRow[]> {
  const open = await fetchAll<TradeRead>((a, b) => supabaseAdmin.from('club_schedule_trades').select(TRADE_COLS).eq('org_id', p.orgId)
    .eq('asked_team_id', p.teamId).eq('kind', 'give').eq('state', 'open').order('id').range(a, b));
  if (!open.length) return [];
  await Promise.all([...new Set(open.map(t => t.schedule_id))].map(scheduleId => sweepOnce(p.swept, p.orgId, scheduleId)));
  const still = (await fetchAllIn<TradeRead>(open.map(t => t.id), (c, a, b) => supabaseAdmin.from('club_schedule_trades').select(TRADE_COLS)
    .eq('org_id', p.orgId).eq('state', 'open').in('id', c).order('id').range(a, b))).filter(t => !movesMoney(t) || p.canMoney);
  if (!still.length) return [];
  const [rows, names, places] = await Promise.all([
    fetchAllIn<SlotRead>(still.map(t => t.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('trade_id', c).order('id').range(a, b)),
    teamNames(still.map(t => t.offering_team_id)),
    readClubPlaces(p.orgId),
  ]);
  const placeOf = await readSlotPlaces(p.orgId, rows.map(r => r.slot_id), places);
  return rows.filter(r => r.side === 'offered').map(r => {
    const t = still.find(x => x.id === r.trade_id)!;
    return {
      tradeId: t.id, week: r.week, startsAt: r.starts_at, endsAt: r.ends_at, fromTeam: names.get(t.offering_team_id) ?? 'Another team',
      place: placeOf(r.slot_id),
    };
  }).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/**
 * THE TAKER'S OFFER PAGE (Stage 5, drawing tab 4 "The offer"): the giving team, the practice(s), the note (to this team only,
 * read live), when it ends, and — for someone with the team's money access — what taking it does to their bill. Null: no
 * open give to this team (or one that moves money, for a reader without the money access).
 */
export async function practiceOfferView(p: { orgId: string; teamId: string; tradeId: string; canMoney: boolean;
  /** The taking team's schedule is open to its families (the route reads it from the team). */
  familiesTold: boolean }): Promise<PracticeOfferView | null> {
  const read = await readTrade(p.orgId, p.tradeId);
  if (!read) return null;
  const { trade: t, rows, schedule } = read;
  if (t.asked_team_id !== p.teamId || t.kind !== 'give' || t.state !== 'open') return null;
  if (movesMoney(t) && !p.canMoney) return null;
  const [room, names, places, nameOf] = await Promise.all([
    readTradeWorld(p.orgId, t.schedule_id, { exceptTradeId: t.id }),
    teamNames([t.offering_team_id]),
    readClubPlaces(p.orgId),
    coachNames(p.orgId, [t.offered_by]),
  ]);
  const run = rows.filter(r => r.side === 'offered').sort((a, b) => a.week - b.week);
  if (!run.length) return null;
  const slot = (id: string | null) => (id ? room?.world.slots.get(id) : undefined);
  const placeOf = (id: string | null) => { const s = slot(id); return s ? tradePlace(places, s) : ''; };
  const weeks = run.map(r => room?.world.practices.find(x => x.id === r.event_id)).filter((x): x is TradePractice => !!x).map(give => ({ give }));
  return {
    tradeId: t.id, fromTeam: names.get(t.offering_team_id) ?? 'Another team', scheduleName: schedule, weekly: t.cadence === 'weekly' && run.length > 1,
    first: { startsAt: run[0].starts_at, endsAt: run[0].ends_at, place: placesOf(run, placeOf) }, days: run.map(r => orgDayKey(r.starts_at)),
    offeredAt: t.offered_at, offeredBy: nameOf(t.offered_by), lapsesAt: t.lapses_at, note: t.note,
    // A failed read of the bill never keeps the taker from the offer (they can still decline): the line is left out.
    bill: room && p.canMoney && room.world.billed
      ? await billLineOrNone(p.orgId, room, p.teamId, true, Number(t.asked_pays_cents), weeks)
      : room && !room.world.billed ? { state: 'unbilled' } : null,
    familiesTold: p.familiesTold,
  };
}

/** A schedule as the pick list names it. Added time's own name is stored joined to its schedule's (mig 491's trigger), so
 *  the window reads the schedule's and says the two as two lines (no dotted facts, owner 2026-11-26). */
async function scheduleWords(orgId: string, row: { name: string; part_of_schedule_id: string | null; part_label: string | null }): Promise<Pick<TradePickView, 'scheduleName' | 'scheduleAdded'>> {
  if (!row.part_of_schedule_id) return { scheduleName: row.name, scheduleAdded: null };
  const { data, error } = await supabaseAdmin.from('club_schedules').select('name').eq('org_id', orgId).eq('id', row.part_of_schedule_id).single();
  if (error) throw error;
  return { scheduleName: data.name as string, scheduleAdded: row.part_label };
}

/** "TRADE FOR WHICH TIME?" (Ask 2 A, T4): the other teams' practices this one could trade for — each its team's name, time
 *  and field only — and how many other times on the schedule can't. Sweeps first (a coach read of trades). */
export async function tradePickList(orgId: string, teamId: string, eventId: string, canMoney = false): Promise<TradeResult<{ view: TradePickView }>> {
  // A coach read of trades: the sweep first, then the list as it stands after it (4B's owed item 1).
  const scheduleId = await scheduleOfPractice(orgId, eventId);
  if (scheduleId) await sweepAndTell({ orgId, scheduleId });
  const [r, places] = await Promise.all([tradeChoices(orgId, teamId, eventId, scheduleId, canMoney), readClubPlaces(orgId)]);
  if (!r.ok) return r;
  const { world, teams, loaded } = r.room;
  // The club has taken this practice's time off and not sent that yet: there is no time to give (the door doesn't show).
  if (!world.slots.has(r.give.slotId)) return { ok: false, code: 'not_a_practice' };
  const names = new Map(teams.map(t => [t.id, t.name]));
  const at = (slotId: string) => timeOf(places, world.slots.get(slotId)!);
  const mine = world.slots.get(r.give.slotId)!;
  // Stage 5 (tab 6; the 5C drawing, tab 4, Ask 2 A): with an uneven row in the list, a last column — the difference to the
  // reader's own bill on a billed schedule (the reader has the money access: without it no row moving money is listed),
  // or what differs on a schedule with no bill. Never the other team's bill (T4).
  const uneven = r.choices.some(c => pairKind(world, r.give, c) === 'uneven');
  // "Your bill" only for the money access (/review 2026-11-30: an uneven pair at the same price still lists without it).
  const column: TradePickView['column'] = !uneven ? null : world.billed && canMoney ? 'bill' : 'differs';
  const rows = sortPickRows(r.choices.map(c => ({
    eventId: c.id, teamName: names.get(c.teamId) ?? '', ...at(c.slotId),
    ...(column === 'bill' ? { yourBillCents: -askedPaysCents(world, [{ give: r.give, take: c }]) } : {}),
    ...(column === 'differs' ? { differs: differenceWords(slotDifference(mine, world.slots.get(c.slotId)!)) } : {}),
  })));
  const others = world.practices.filter(x => x.teamId !== teamId && x.status === 'scheduled' && world.slots.has(x.slotId)
    && Date.parse(x.startsAt) > world.nowMs).length - rows.length;
  return {
    ok: true,
    view: {
      ...await scheduleWords(orgId, loaded.row), teamName: names.get(teamId) ?? '', billed: world.billed, others: Math.max(0, others),
      give: at(r.give.slotId), rows, column, uneven,
    },
  };
}

// ── The club's request for a give (Session 5D; drawing tab 7, "The request") ────────────────────────────────────────

/**
 * WHAT A TRADE'S REQUEST IS FOR (Session 5D): for each request a coach give or uneven trade raised (its send is the trade's
 * money row, kind `trade`), the trade — what the team gave and to whom, and the two coaches who agreed it (names only;
 * never the note). The request window titles it "The club owes {team} $X": the coach asked for nothing.
 */
export async function tradesForRequests(orgId: string, requests: readonly { id: string; teamId: string; clubScheduleSendId?: string | null }[]): Promise<Map<string, RequestTrade>> {
  const out = new Map<string, RequestTrade>();
  const sendIds = [...new Set(requests.map(r => r.clubScheduleSendId).filter((x): x is string => !!x))];
  if (!sendIds.length) return out;
  type T = { id: string; send_id: string; kind: TradeKind; offering_team_id: string; asked_team_id: string; offered_by: string | null; closed_by: string | null; closed_at: string | null; club_schedules: { name: string } | null };
  const trades = await fetchAllIn<T>(sendIds, (c, a, b) => supabaseAdmin.from('club_schedule_trades')
    .select('id, send_id, kind, offering_team_id, asked_team_id, offered_by, closed_by, closed_at, club_schedules ( name )')
    .eq('org_id', orgId).eq('state', 'accepted').in('send_id', c).order('id').range(a, b));
  if (!trades.length) return out;
  const [slots, names, nameOf] = await Promise.all([
    fetchAllIn<{ trade_id: string; week: number; side: 'offered' | 'asked'; starts_at: string; ends_at: string }>(trades.map(t => t.id), (c, a, b) => supabaseAdmin
      .from('club_schedule_trade_slots').select('trade_id, week, side, starts_at, ends_at').eq('org_id', orgId).in('trade_id', c).order('id').range(a, b)),
    teamNames(trades.flatMap(t => [t.offering_team_id, t.asked_team_id])),
    coachNames(orgId, trades.flatMap(t => [t.offered_by, t.closed_by])),
  ]);
  const bySend = new Map(trades.map(t => [t.send_id, t]));
  for (const r of requests) {
    const t = r.clubScheduleSendId ? bySend.get(r.clubScheduleSendId) : undefined;
    if (!t || t.kind === 'like') continue;
    // The practices the requesting team gave up: its own side of the trade.
    const side = r.teamId === t.offering_team_id ? 'offered' : 'asked';
    const gave = slots.filter(s => s.trade_id === t.id && s.side === side).sort((a, b) => a.week - b.week);
    const otherId = r.teamId === t.offering_team_id ? t.asked_team_id : t.offering_team_id;
    out.set(r.id, {
      kind: t.kind, otherTeam: names.get(otherId) ?? 'A team', scheduleName: t.club_schedules?.name ?? '',
      first: gave[0] ? { startsAt: gave[0].starts_at, endsAt: gave[0].ends_at } : null, days: gave.map(s => orgDayKey(s.starts_at)),
      agreedBy: [nameOf(t.offered_by), nameOf(t.closed_by)], agreedTeams: [names.get(t.offering_team_id) ?? 'A team', names.get(t.asked_team_id) ?? 'A team'],
      agreedAt: t.closed_at,
    });
  }
  return out;
}

// ── The club's side (Session 4D; drawing tab 5 B and C) ────────────────────────────────────────────────────────────

/** The schedule and its added parts (Phase 8): the rows one page — and its one switch — covers (owner 2026-11-29). */
export async function familyScheduleIds(orgId: string, scheduleId: string): Promise<string[]> {
  // parts-ok: by the schedule they were added to — the switch covers every part, as the page shows them.
  const { data, error } = await supabaseAdmin.from('club_schedules').select('id').eq('org_id', orgId).eq('part_of_schedule_id', scheduleId).order('id');
  if (error) throw error;
  return [scheduleId, ...(data ?? []).map(r => r.id as string)];
}

/** The switches as the page reads them (off to start): each on when ANY of these rows has it on. A page whose added time
 *  differs from its schedule reads On, so turning it off sets every row (/review, Session 4D). */
async function coachTradesOn(orgId: string, scheduleIds: readonly string[]): Promise<TradeSwitches> {
  // parts-ok: by id — each row's own switch, a schedule's or an added part's.
  const rows = await fetchAllIn<{ coach_trades_on: boolean | null; coach_gives_on: boolean | null }>([...scheduleIds], (c, a, b) => supabaseAdmin
    .from('club_schedules').select('coach_trades_on, coach_gives_on').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  const each = rows.map(readTradeSwitches);
  return { trades: each.some(s => s.trades), gives: each.some(s => s.gives) };
}

/**
 * ADDED TIME TAKES THE SCHEDULE'S SETTINGS (owner 2026-11-29: one switch for the page), so neither reads "On" over a part
 * where coaches can't trade or give. Best-effort: the part is made; Tools › "Coach trades…" sets every part again.
 */
export async function inheritCoachTrades(p: { orgId: string; parentId: string; partId: string; actorUserId: string }): Promise<void> {
  try {
    const on = await coachTradesOn(p.orgId, [p.parentId]);
    for (const [isOn, set] of [[on.trades, setCoachTrades], [on.gives, setCoachGives]] as const) {
      if (!isOn) continue;
      const r = await set({ orgId: p.orgId, scheduleId: p.partId, actorUserId: p.actorUserId, on: true });
      if (!r.ok) console.error('[club-schedule-trade] the added time could not take its schedule\'s coach trades setting:', p.partId, r.code);
    }
  } catch (e) {
    console.error('[club-schedule-trade] the added time could not take its schedule\'s coach trades setting:', e);
  }
}

/** THE TOOLS HINT (tab 5 B): On or Off by the first switch (the second adds to it), and how many trades and open offers the page has. */
export async function tradeHint(orgId: string, ids: readonly string[]): Promise<{ on: boolean; made: number; open: number }> {
  // Counts only: the trades made grow over a season, and the hint says only how many (a page is a few rows of ids).
  const count = async (state: 'open' | 'accepted') => {
    const { count: n, error } = await supabaseAdmin.from('club_schedule_trades').select('id', { count: 'exact', head: true })
      .eq('org_id', orgId).in('schedule_id', [...ids]).eq('state', state);
    if (error) throw error;
    return n ?? 0;
  };
  const [on, made, open] = await Promise.all([coachTradesOn(orgId, ids), count('accepted'), count('open')]);
  return { on: on.trades, made, open };
}

/**
 * "COACH TRADES…" (tab 5 C): the switch, the trades made (newest first) and the offers still open (soonest to end first),
 * across the schedule and its added time. Each row: the two teams, how many practices each, the first pair's times, when,
 * and who (names only). ⚖ Never the coaches' note: it is not read here. The route's GET sweeps first (a read of trades).
 */
export async function clubTradesView(orgId: string, ids: readonly string[],
  /** Session 5D: the reader may see the club's money — the Moved / Would move column (never sent otherwise; /legal). */
  canMoney = false): Promise<ClubTradesView> {
  const [on, trades] = await Promise.all([
    coachTradesOn(orgId, ids),
    fetchAllIn<{ id: string; offering_team_id: string; asked_team_id: string; cadence: TradeCadence; state: string; offered_by: string | null; closed_by: string | null; offered_at: string; closed_at: string | null; lapses_at: string; kind: TradeKind; asked_pays_cents: number | string }>([...ids], (c, a, b) => supabaseAdmin
      .from('club_schedule_trades').select('id, offering_team_id, asked_team_id, cadence, state, offered_by, closed_by, offered_at, closed_at, lapses_at, kind, asked_pays_cents')
      .eq('org_id', orgId).in('schedule_id', c).in('state', ['open', 'accepted']).order('id').range(a, b)),
  ]);
  const [rows, names, nameOf] = await Promise.all([
    fetchAllIn<{ trade_id: string; week: number; side: 'offered' | 'asked'; starts_at: string }>(trades.map(t => t.id), (c, a, b) => supabaseAdmin
      .from('club_schedule_trade_slots').select('trade_id, week, side, starts_at').eq('org_id', orgId).in('trade_id', c).order('id').range(a, b)),
    teamNames(trades.flatMap(t => [t.offering_team_id, t.asked_team_id])),
    coachNames(orgId, trades.map(t => t.closed_by)),
  ]);
  const rowsOf = new Map<string, typeof rows>();
  for (const r of rows) (rowsOf.get(r.trade_id) ?? rowsOf.set(r.trade_id, []).get(r.trade_id)!).push(r);
  const toRow = (t: (typeof trades)[number]): ClubTradeRow | null => {
    const mine = (rowsOf.get(t.id) ?? []).sort((a, b) => a.week - b.week);
    const give = mine.find(r => r.side === 'offered'), take = mine.find(r => r.side === 'asked');
    // Session 5D: a give has no asked side (it was dropped from the club's tables until now).
    if (!give || (!take && t.kind !== 'give')) return null;
    const open = t.state === 'open';
    const cents = Number(t.asked_pays_cents);
    // The figure both coaches were shown and the accept moved (signed: above 0 the asked team pays). An accepted trade's
    // figure is the one the step moved — a re-priced offer ends instead of landing at another figure (Ask 7 A).
    return {
      tradeId: t.id, offeringTeam: names.get(t.offering_team_id) ?? 'A team', askedTeam: names.get(t.asked_team_id) ?? 'A team', cadence: t.cadence, kind: t.kind,
      count: mine.filter(r => r.side === 'offered').length,
      giveStartsAt: give.starts_at, takeStartsAt: take?.starts_at ?? give.starts_at,
      at: open ? t.offered_at : t.closed_at ?? t.offered_at, by: open ? null : nameOf(t.closed_by), lapsesAt: open ? t.lapses_at : null,
      ...(canMoney ? { moved: cents === 0 ? null : { cents: Math.abs(cents), payer: cents > 0 ? 'asked' as const : 'offering' as const } } : {}),
    };
  };
  const rowsIn = (state: 'open' | 'accepted') => trades.filter(t => t.state === state).map(toRow).filter((r): r is ClubTradeRow => !!r);
  return {
    on: on.trades, gives: on.gives, money: canMoney,
    made: rowsIn('accepted').sort((a, b) => b.at.localeCompare(a.at)),
    open: rowsIn('open').sort((a, b) => a.lapsesAt!.localeCompare(b.lapsesAt!)),
  };
}

/**
 * THE SWITCHES, FROM THE CLUB (T7, Ask 11 A): sets the schedule and every added part at once (owner 2026-11-29). Off ends
 * their open offers, and both teams' coaches of each are told (`tellEnded` — never the person who switched). Trades made
 * stay. The notices are best-effort: the switch has landed. The second switch is an add-on to the first (owner
 * 2026-12-01): what one flip sets is `tradeSwitchSteps`; gives while trades are off is refused (`switched_off`).
 */
export async function setScheduleTrades(p: { orgId: string; ids: readonly string[]; actorUserId: string; on: boolean;
  /** Session 5D: which switch — `trades` (like for like, the first) or `gives` (gives and uneven trades, the second, Ask 8
   *  A). Gives off ends only gives and uneven offers; trades off ends every open offer. */
  which?: 'trades' | 'gives' }): Promise<TradeResult<object>> {
  const steps = tradeSwitchSteps(p.which ?? 'trades', p.on, await coachTradesOn(p.orgId, p.ids));
  if (!steps) return { ok: false, code: 'switched_off' };
  const ended: string[] = [];
  try {
    for (const [i, scheduleId] of p.ids.entries()) {
      for (const [which, on] of steps) {
        const set = which === 'gives' ? setCoachGives : setCoachTrades;
        const r = await set({ orgId: p.orgId, scheduleId, actorUserId: p.actorUserId, on });
        if (!r.ok) {
          // Added time deleted since the ids were read is nothing to switch; the schedule itself gone is a refusal.
          if (i > 0 && r.code === 'not_found') break;
          return r;
        }
        ended.push(...r.ended.map(e => e.tradeId));
      }
    }
  } finally {
    // What has ended has ended, even when a later row fails: switching again can't end it a second time, so its
    // coaches are told now or never (/review, Session 4D). `tellEnded` never throws.
    await tellEnded(ended, [p.actorUserId]);
  }
  return { ok: true };
}
