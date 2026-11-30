import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { resolveCoachUserIdentities } from './db';
import { listActiveStaffForTeams, resolveMembershipCapabilities } from './coach-membership';
import { canManageSchedule } from './coach-capabilities';
import { sheetAddressFor } from './coach-schedule-sheet';
import { notify } from './notify';
import { readClubPlaces, type ClubPlaces } from './permit-lookup';
import { clubPlaceWords } from './club-schedule-words';
import { notifyFamiliesOfGameUpdate } from './family-notify';
import { formatShortWeekdayDate, orgDayKey } from './timezone';
import { sortPickRows } from './club-schedule-trade-pick';
import { joinWithAnd } from './utils';
import { maskOf } from './field-parts';
import { tellBuilders } from './club-schedule-send';
import type { RuleBreak } from './club-schedule-rules-kept';
import { readTradeWorld, scheduleOfPractice, setCoachTrades, sweepTrades, tradeChoices, type TradeMove, type TradeResult, type TradeRoom } from './club-schedule-trade';
import { skippedDays, tradeBreakLines, tradeDoor, type TradeCadence, type TradeEndReason, type TradeSlot } from './club-schedule-trade-rules';
import {
  TRADE_NOTICES, tradeUntil, type ClubTradeRow, type ClubTradesView, type TradeMark, type TradeNoticeFacts, type TradeOpenMark, type TradePickView, type TradeTime,
  type tradeRefusalWords,
} from './club-schedule-trade-words';
import type { NotificationEventType, RepTeamEvent } from './types';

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

/** The team's coaches who can change its schedule (T5's people), the excluded left out. */
async function scheduleManagers(teamId: string, exclude: readonly string[]): Promise<string[]> {
  const staff = await listActiveStaffForTeams([teamId]);
  return [...new Set(staff.filter(m => canManageSchedule(resolveMembershipCapabilities(m))).map(m => m.userId))].filter(id => !exclude.includes(id));
}

async function teamNames(ids: readonly string[]): Promise<Map<string, string>> {
  const rows = await fetchAllIn<{ id: string; name: string }>([...new Set(ids)], (c, a, b) => supabaseAdmin.from('rep_teams').select('id, name').in('id', c).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r.name]));
}

/** One team's notice, opened on its practice. Returns who was told. */
async function tellTeam(p: { org: Org; teamId: string; exclude: readonly string[]; eventType: NotificationEventType; words: { title: string; body: string; facts?: unknown }; eventId: string | null; metadata: Record<string, unknown> }): Promise<string[]> {
  const userIds = await scheduleManagers(p.teamId, p.exclude);
  if (!userIds.length) return [];
  const base = `/${p.org.slug}/coaches/teams/${p.teamId}`;
  await notify({
    orgId: p.org.id, eventType: p.eventType, title: p.words.title, body: p.words.body, userIds, excludeUserIds: [...p.exclude],
    link: p.eventId ? sheetAddressFor(base, p.eventId, null) : `${base}/schedule`,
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
}
interface SlotRead { trade_id: string; week: number; side: 'offered' | 'asked'; team_id: string; event_id: string; slot_id: string | null; starts_at: string; ends_at: string }

const TRADE_COLS = 'id, org_id, schedule_id, offering_team_id, asked_team_id, cadence, state, offered_by, offered_at, closed_at, lapses_at, note';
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
    await Promise.all([
      tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_offered',
        words: TRADE_NOTICES.offered({ ...f, offeredBy: nameOf(p.actorUserId), lapsesAt: t.lapses_at }), eventId: firstEvent(rows, 'asked'), metadata: meta }),
      tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_sent',
        words: TRADE_NOTICES.sent({ ...f, by: nameOf(p.actorUserId) ?? 'A coach' }), eventId: firstEvent(rows, 'offered'), metadata: meta }),
    ]);
  } catch (e) {
    console.error('[club-schedule-trade] the offer\'s notices failed (the offer stands):', e);
  }
}

/** ACCEPTED: the offering team's coaches, the asked team's other coaches, then each team's families once for the run. */
export async function tellAccepted(p: { org: Org; tradeId: string; actorUserId: string; moved: readonly TradeMove[] }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows, schedule } = read;
    const meta = { tradeId: t.id, scheduleId: t.schedule_id };
    const firstMoved = (teamId: string) => p.moved.filter(m => m.teamId === teamId).sort((a, b) => a.toStartsAt.localeCompare(b.toStartsAt));
    // The coaches' notices in their own try: one failing never leaves the families untold.
    const reached = new Map<string, string[]>();
    try {
      const [names, nameOf] = await Promise.all([teamNames([t.offering_team_id, t.asked_team_id]), coachNames(p.org.id, [p.actorUserId])]);
      const f = noticeFacts(t, rows, schedule, names, () => '');
      const [toOffering, toAsked] = await Promise.all([
        tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted',
          words: TRADE_NOTICES.acceptedToOffering(f), eventId: firstMoved(t.offering_team_id)[0]?.eventId ?? null, metadata: meta }),
        tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_accepted',
          words: TRADE_NOTICES.acceptedToAsked({ ...f, by: nameOf(p.actorUserId) ?? 'A coach' }), eventId: firstMoved(t.asked_team_id)[0]?.eventId ?? null, metadata: meta }),
      ]);
      reached.set(t.offering_team_id, toOffering).set(t.asked_team_id, toAsked);
    } catch (e) {
      console.error('[club-schedule-trade] the accept\'s coach notices failed (the trade landed):', e);
    }
    // Where each moved practice now is: a weekly run needn't stay at one place. Unread, the message still goes.
    const placed = await fetchAllIn<{ id: string; location: string | null }>(p.moved.map(m => m.eventId), (c, a, b) => supabaseAdmin
      .from('rep_team_events').select('id, location').eq('org_id', p.org.id).in('id', c).order('id').range(a, b))
      .catch(e => { console.error('[club-schedule-trade] the places of the moved practices could not be read:', e); return []; });
    const locationOf = new Map(placed.map(r => [r.id, r.location ?? '']));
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
 * THE CLUB'S ONE NOTICE (Session 4D; T1, T6, Ask 12 A; drawing tab 5 D): the schedule's builders, else every active owner
 * and admin (`tellBuilders`' `everyAdminIfNone`, for a trade only), by bell and push — email only if they turn it on (owner
 * 2026-11-29). Each team's new time and the time it was, who offered and who accepted (names only), and the same-time
 * rules it breaks (`breaks`, from the accept's pinned read). NEVER the coaches' note. Best-effort, in its own try: called
 * after the coaches' and families' notices, it can never fail the trade or either of them.
 */
export async function tellClubOfTrade(p: { org: Org; tradeId: string; actorUserId: string; breaks: readonly RuleBreak[] }): Promise<void> {
  try {
    const read = await readTrade(p.org.id, p.tradeId);
    if (!read) return;
    const { trade: t, rows, schedule } = read;
    const slotIds = [...new Set(rows.map(r => r.slot_id).filter((x): x is string => !!x))];
    const ruleTeams = p.breaks.flatMap(b => [b.teamId, ...b.others]);
    const [names, nameOf, places, slots] = await Promise.all([
      teamNames([t.offering_team_id, t.asked_team_id, ...ruleTeams]),
      coachNames(p.org.id, [t.offered_by, p.actorUserId]),
      readClubPlaces(p.org.id),
      fetchAllIn<{ id: string; org_venue_id: string; facility_id: string | null; section_mask: number | null }>(slotIds, (c, a, b) => supabaseAdmin
        .from('club_schedule_slots').select('id, org_venue_id, facility_id, section_mask').eq('org_id', p.org.id).in('id', c).order('id').range(a, b)),
    ]);
    const slotOf = new Map(slots.map(s => [s.id, s]));
    const placeOf = (id: string | null) => {
      const s = id ? slotOf.get(id) : undefined;
      return s ? tradePlace(places, { venueId: s.org_venue_id, facilityId: s.facility_id, sectionMask: maskOf(s.section_mask) }) : '';
    };
    const f = noticeFacts(t, rows, schedule, names, placeOf);
    const words = TRADE_NOTICES.club({
      ...f, offeredBy: nameOf(t.offered_by), acceptedBy: nameOf(p.actorUserId),
      breakLines: tradeBreakLines(p.breaks, id => names.get(id) ?? 'A team', formatShortWeekdayDate),
    });
    await tellBuilders({
      orgId: p.org.id, orgSlug: p.org.slug, scheduleId: t.schedule_id, actorUserId: p.actorUserId, eventType: 'club_schedule_traded',
      title: words.title, body: words.body, facts: words.facts, everyAdminIfNone: true, opensRepTeams: true,
    });
  } catch (e) {
    console.error('[club-schedule-trade] the club\'s notice failed (the trade landed):', e);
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
    if (p.answer === 'declined') {
      await tellTeam({ org: p.org, teamId: t.offering_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_declined',
        words: TRADE_NOTICES.declined(names.get(t.asked_team_id) ?? 'The team'), eventId: firstEvent(rows, 'offered'), metadata: meta });
    } else {
      await tellTeam({ org: p.org, teamId: t.asked_team_id, exclude: [p.actorUserId], eventType: 'club_schedule_trade_withdrawn',
        words: TRADE_NOTICES.withdrawn(names.get(t.offering_team_id) ?? 'A team'), eventId: firstEvent(rows, 'asked'), metadata: meta });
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
    type Ended = { id: string; org_id: string; schedule_id: string; offering_team_id: string; asked_team_id: string; lapses_at: string; ended_reason: TradeEndReason };
    const trades = await fetchAllIn<Ended>([...tradeIds], (c, a, b) => supabaseAdmin.from('club_schedule_trades')
      .select('id, org_id, schedule_id, offering_team_id, asked_team_id, lapses_at, ended_reason').eq('state', 'ended').in('id', c).order('id').range(a, b));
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
      try {
        await tellTeam({ org, teamId: t.offering_team_id, exclude, eventType: 'club_schedule_trade_ended', eventId: null, metadata: meta,
          words: TRADE_NOTICES.ended({ reason, otherTeam: names.get(t.asked_team_id) ?? 'the team', side: 'offered', lapsesAt: t.lapses_at }) });
        if (reason === 'switched_off') {
          await tellTeam({ org, teamId: t.asked_team_id, exclude, eventType: 'club_schedule_trade_ended', eventId: null, metadata: meta,
            words: TRADE_NOTICES.ended({ reason, otherTeam: names.get(t.offering_team_id) ?? 'A team', side: 'asked', lapsesAt: null }) });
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

/**
 * EACH CLUB PRACTICE'S TRADE STATE, for whoever can change the team's schedule (the caller gates). Only schedules with
 * trades on, final and a practice still to come are read in full (one `readTradeWorld` each) — no other practice has a
 * door; the rest say nothing but an earlier trade's line. Sweeps first. Live season only: the caller passes the working
 * season's events, and `sources` is their `clubSourcesFor` (each club slot's schedule).
 */
export async function coachTradeMarks(p: { orgId: string; teamId: string; userId: string; events: readonly RepTeamEvent[]; sources: Readonly<Record<string, { scheduleId: string }>> }): Promise<Record<string, TradeMark>> {
  const club = p.events.filter(e => e.clubScheduleSlotId);
  if (!club.length) return {};
  const scheduleOf = (e: RepTeamEvent) => p.sources[e.clubScheduleSlotId!]?.scheduleId ?? '';
  const scheduleIds = [...new Set(club.map(scheduleOf).filter(Boolean))];
  const [schedules, mine] = await Promise.all([
    fetchAllIn<{ id: string; coach_trades_on: boolean; state: string }>(scheduleIds, (c, a, b) => supabaseAdmin
      .from('club_schedules').select('id, coach_trades_on, state').eq('org_id', p.orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<SlotRead>(club.map(e => e.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('event_id', c).order('id').range(a, b)),
  ]);
  const on = schedules.filter(s => s.coach_trades_on && s.state === 'final').map(s => s.id);

  // Ending is on read (4B, /dba ruling 2): an offer that no longer stands is ended — and its notice sent — before it shows.
  // Also a schedule since switched off or reopened that still has a trade on one of these practices.
  const traded = new Set(mine.map(r => r.event_id));
  const toSweep = [...new Set([...on, ...club.filter(e => traded.has(e.id)).map(scheduleOf).filter(Boolean)])];
  await Promise.all(toSweep.map(scheduleId => sweepAndTell({ orgId: p.orgId, scheduleId })));

  const nowMs = Date.now();
  const upcoming = new Set(club.filter(e => e.status !== 'cancelled' && Date.parse(e.startsAt) > nowMs).map(scheduleOf));
  const inFull = on.filter(id => upcoming.has(id));
  const [rooms, places] = await Promise.all([
    Promise.all(inFull.map(id => readTradeWorld(p.orgId, id))),
    inFull.length ? readClubPlaces(p.orgId) : null,
  ]);
  const trades = await fetchAllIn<TradeRead>([...new Set(mine.map(r => r.trade_id))], (c, a, b) => supabaseAdmin.from('club_schedule_trades')
    .select(TRADE_COLS).eq('org_id', p.orgId).in('id', c).in('state', ['open', 'accepted']).order('id').range(a, b));
  // Only an open offer says its weeks and who sent it.
  const openTrades = trades.filter(t => t.state === 'open');
  const [allRows, names, nameOf] = await Promise.all([
    fetchAllIn<SlotRead>(openTrades.map(t => t.id), (c, a, b) => supabaseAdmin.from('club_schedule_trade_slots').select(SLOT_COLS).eq('org_id', p.orgId).in('trade_id', c).order('id').range(a, b)),
    teamNames(trades.flatMap(t => [t.offering_team_id, t.asked_team_id])),
    coachNames(p.orgId, openTrades.map(t => t.offered_by)),
  ]);
  const roomOf = new Map(rooms.filter((r): r is TradeRoom => !!r).map(r => [r.loaded.row.id, r]));
  const byTrade = new Map<string, SlotRead[]>();
  for (const r of allRows) (byTrade.get(r.trade_id) ?? byTrade.set(r.trade_id, []).get(r.trade_id)!).push(r);

  const out: Record<string, TradeMark> = {};
  for (const ev of club) {
    const room = roomOf.get(scheduleOf(ev));
    const practice = room?.world.practices.find(x => x.id === ev.id);
    const mark: TradeMark = {
      door: room && practice ? tradeDoor(room.world, practice) : null,
      open: null,
      traded: null,
    };
    const placeOf = (slotId: string | null) => { const s = slotId ? room?.world.slots.get(slotId) : undefined; return s && places ? tradePlace(places, s) : ''; };
    for (const t of trades) {
      const me = mine.find(r => r.trade_id === t.id && r.event_id === ev.id && r.team_id === p.teamId);
      if (!me) continue;
      const mySide = me.side, theirSide = mySide === 'offered' ? 'asked' : 'offered';
      const otherTeam = names.get(mySide === 'offered' ? t.asked_team_id : t.offering_team_id) ?? 'Another team';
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
        };
        mark.open = open;
        mark.door = null;
      } else if (t.state === 'accepted' && t.closed_at && (!mark.traded || t.closed_at > mark.traded.at)) {
        mark.traded = { otherTeam, at: t.closed_at, wasStartsAt: me.starts_at };
      }
    }
    if (mark.door || mark.open || mark.traded) out[ev.id] = mark;
  }
  return out;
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
export async function tradePickList(orgId: string, teamId: string, eventId: string): Promise<TradeResult<{ view: TradePickView }>> {
  // A coach read of trades: the sweep first, then the list as it stands after it (4B's owed item 1).
  const scheduleId = await scheduleOfPractice(orgId, eventId);
  if (scheduleId) await sweepAndTell({ orgId, scheduleId });
  const [r, places] = await Promise.all([tradeChoices(orgId, teamId, eventId, scheduleId), readClubPlaces(orgId)]);
  if (!r.ok) return r;
  const { world, teams, loaded } = r.room;
  // The club has taken this practice's time off and not sent that yet: there is no time to give (the door doesn't show).
  if (!world.slots.has(r.give.slotId)) return { ok: false, code: 'not_a_practice' };
  const names = new Map(teams.map(t => [t.id, t.name]));
  const at = (slotId: string) => timeOf(places, world.slots.get(slotId)!);
  const rows = sortPickRows(r.choices.map(c => ({ eventId: c.id, teamName: names.get(c.teamId) ?? '', ...at(c.slotId) })));
  const others = world.practices.filter(x => x.teamId !== teamId && x.status === 'scheduled' && world.slots.has(x.slotId)
    && Date.parse(x.startsAt) > world.nowMs).length - rows.length;
  return {
    ok: true,
    view: {
      ...await scheduleWords(orgId, loaded.row), teamName: names.get(teamId) ?? '', billed: world.billed, others: Math.max(0, others),
      give: at(r.give.slotId), rows,
    },
  };
}

// ── The club's side (Session 4D; drawing tab 5 B and C) ────────────────────────────────────────────────────────────

/** The schedule and its added parts (Phase 8): the rows one page — and its one switch — covers (owner 2026-11-29). */
export async function familyScheduleIds(orgId: string, scheduleId: string): Promise<string[]> {
  // parts-ok: by the schedule they were added to — the switch covers every part, as the page shows them.
  const { data, error } = await supabaseAdmin.from('club_schedules').select('id').eq('org_id', orgId).eq('part_of_schedule_id', scheduleId).order('id');
  if (error) throw error;
  return [scheduleId, ...(data ?? []).map(r => r.id as string)];
}

/** The switch as stored (off to start): on when ANY of these rows is on. A page whose added time differs from its
 *  schedule reads On, so turning it off sets every row (/review, Session 4D). */
async function coachTradesOn(orgId: string, scheduleIds: readonly string[]): Promise<boolean> {
  // parts-ok: by id — each row's own switch, a schedule's or an added part's.
  const rows = await fetchAllIn<{ coach_trades_on: boolean | null }>([...scheduleIds], (c, a, b) => supabaseAdmin
    .from('club_schedules').select('coach_trades_on').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  return rows.some(r => !!r.coach_trades_on);
}

/**
 * ADDED TIME TAKES THE SCHEDULE'S SETTING (owner 2026-11-29: one switch for the page), so it never reads "On" over a part
 * where coaches can't trade. Best-effort: the part is made; the switch in Tools › "Coach trades…" sets every part again.
 */
export async function inheritCoachTrades(p: { orgId: string; parentId: string; partId: string; actorUserId: string }): Promise<void> {
  try {
    if (await coachTradesOn(p.orgId, [p.parentId])) {
      const r = await setCoachTrades({ orgId: p.orgId, scheduleId: p.partId, actorUserId: p.actorUserId, on: true });
      if (!r.ok) console.error('[club-schedule-trade] the added time could not take its schedule\'s coach trades setting:', p.partId, r.code);
    }
  } catch (e) {
    console.error('[club-schedule-trade] the added time could not take its schedule\'s coach trades setting:', e);
  }
}

/** THE TOOLS HINT (tab 5 B): the page's switch, and how many trades and open offers the page has. */
export async function tradeHint(orgId: string, ids: readonly string[]): Promise<{ on: boolean; made: number; open: number }> {
  // Counts only: the trades made grow over a season, and the hint says only how many (a page is a few rows of ids).
  const count = async (state: 'open' | 'accepted') => {
    const { count: n, error } = await supabaseAdmin.from('club_schedule_trades').select('id', { count: 'exact', head: true })
      .eq('org_id', orgId).in('schedule_id', [...ids]).eq('state', state);
    if (error) throw error;
    return n ?? 0;
  };
  const [on, made, open] = await Promise.all([coachTradesOn(orgId, ids), count('accepted'), count('open')]);
  return { on, made, open };
}

/**
 * "COACH TRADES…" (tab 5 C): the switch, the trades made (newest first) and the offers still open (soonest to end first),
 * across the schedule and its added time. Each row: the two teams, how many practices each, the first pair's times, when,
 * and who (names only). ⚖ Never the coaches' note: it is not read here. The route's GET sweeps first (a read of trades).
 */
export async function clubTradesView(orgId: string, ids: readonly string[]): Promise<ClubTradesView> {
  const [on, trades] = await Promise.all([
    coachTradesOn(orgId, ids),
    fetchAllIn<{ id: string; offering_team_id: string; asked_team_id: string; cadence: TradeCadence; state: string; offered_by: string | null; closed_by: string | null; offered_at: string; closed_at: string | null; lapses_at: string }>([...ids], (c, a, b) => supabaseAdmin
      .from('club_schedule_trades').select('id, offering_team_id, asked_team_id, cadence, state, offered_by, closed_by, offered_at, closed_at, lapses_at')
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
    if (!give || !take) return null;
    const open = t.state === 'open';
    return {
      tradeId: t.id, offeringTeam: names.get(t.offering_team_id) ?? 'A team', askedTeam: names.get(t.asked_team_id) ?? 'A team', cadence: t.cadence,
      count: mine.filter(r => r.side === 'offered').length,
      giveStartsAt: give.starts_at, takeStartsAt: take.starts_at,
      at: open ? t.offered_at : t.closed_at ?? t.offered_at, by: open ? null : nameOf(t.closed_by), lapsesAt: open ? t.lapses_at : null,
    };
  };
  const rowsIn = (state: 'open' | 'accepted') => trades.filter(t => t.state === state).map(toRow).filter((r): r is ClubTradeRow => !!r);
  return {
    on,
    made: rowsIn('accepted').sort((a, b) => b.at.localeCompare(a.at)),
    open: rowsIn('open').sort((a, b) => a.lapsesAt!.localeCompare(b.lapsesAt!)),
  };
}

/**
 * THE SWITCH, FROM THE CLUB (T7, Ask 11 A): sets the schedule and every added part at once (owner 2026-11-29). Off ends
 * their open offers, and both teams' coaches of each are told (`tellEnded` — never the person who switched). Trades made
 * stay. The notices are best-effort: the switch has landed.
 */
export async function setScheduleTrades(p: { orgId: string; ids: readonly string[]; actorUserId: string; on: boolean }): Promise<TradeResult<object>> {
  const ended: string[] = [];
  try {
    for (const [i, scheduleId] of p.ids.entries()) {
      const r = await setCoachTrades({ orgId: p.orgId, scheduleId, actorUserId: p.actorUserId, on: p.on });
      if (!r.ok) {
        // Added time deleted since the ids were read is nothing to switch; the schedule itself gone is a refusal.
        if (i > 0 && r.code === 'not_found') continue;
        return r;
      }
      ended.push(...r.ended.map(e => e.tradeId));
    }
  } finally {
    // What has ended has ended, even when a later row fails: switching again can't end it a second time, so its
    // coaches are told now or never (/review, Session 4D). `tellEnded` never throws.
    await tellEnded(ended, [p.actorUserId]);
  }
  return { ok: true };
}
