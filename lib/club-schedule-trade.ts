import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { mondayOfDay, utcToZonedInputs } from './timezone';
import { diffAgainstSent, slotWeight } from './club-schedule-engine';
import { keptRateOf, slotFigure } from './club-schedule-bill';
import { ruleChecks } from './club-schedule-settings';
import { rulesBrokenBy, type RuleBreak } from './club-schedule-rules-kept';
import { teamsOnly } from './club-schedule-holders';
import { clearSettled } from './needs-attention';
import { liveSlots, loadSchedule, readBillTerms, readClubTeams, schedulePrices, type ClubTeam, type LoadedSchedule } from './club-schedule-server';
import {
  busyOf, offerRows, pairWhy, readTradeCadence, tradeCandidates, tradeEdits, tradeWeeks, unsentSlotIds,
  type TeamBusy, type TradeCadence, type TradeEndReason, type TradeHandBack, type TradePair, type TradePractice, type TradeRefusal, type TradeSlot,
  type TradeWeekLeftOut, type TradeWorld,
} from './club-schedule-trade-rules';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * COACHES TRADE PRACTICES LIKE FOR LIKE — THE SERVER (Club schedules Stage 4, Session 4B). Server-only. The rules are
 * lib/club-schedule-trade-rules.ts (pure, tested); the record and the locked step are mig 567.
 *
 *   · `readTradeWorld`: one schedule row read once, as the rules ask it — its live slots with each one's figure at the
 *     bill's kept rate (`practiceFigures`' arithmetic), the teams' club practices, the slots with an unsent club change
 *     (`diffAgainstSent`, as Send the changes reads it), hand-backs, open trades, each team's other commitments and the
 *     fields kept for a group. Its `version` pins the locked step: the offer and the accept refuse if it moved.
 *   · `tradeChoices` (the pick list), `previewTrade` (the weeks, and the ones left out, named before sending), `offerTrade`,
 *     `acceptTrade`, `withdrawTrade`, `declineTrade`, `sweepTrades`, `setCoachTrades`.
 *
 * WHO is the routes' (Session 4C, T5): `canManageSchedule` on the team through `resolveClubPractice` (the live-season
 * route), and the club's plan (`clubSchedulerOn`); the switch is checked here and again in the step. NO MONEY MOVES: nothing
 * here writes a bill, a correction, a credit or a send's `team_values` (Stage 5). The notices (offered, accepted,
 * declined, withdrawn, ended, the club's) and the families' message are Session 4C/4D's: each call returns what they need.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** `teamId` / `atMs`: who and which time a pair's refusal is about (an accept's reason line names a weekly trade's failing
 *  week — Session 4C). */
export type TradeResult<T> = ({ ok: true } & T) | { ok: false; code: TradeRefusal | TradeStepCode; ended?: boolean; teamId?: string | null; atMs?: number | null };

/** The step's own refusals (mig 567), beside the rules'. `ended`: the step closed the trade, so its notice is owed. */
export type TradeStepCode =
  | 'not_found' | 'not_final' | 'switched_off' | 'changed' | 'not_open' | 'lapsed' | 'practice_changed' | 'bad_rows'
  | 'bad_cadence';

export interface TradeRoom {
  world: TradeWorld;
  loaded: LoadedSchedule;
  teams: ClubTeam[];
  version: number;
  tradesOn: boolean;
  /** The row's slots as `rulesBrokenBy` reads them, with each slot's id → key. */
  breakSlots: Parameters<typeof rulesBrokenBy>[0]['slots'];
  keyOf: Map<string, string>;
}

interface PracticeRow { id: string; team_id: string; program_year_id: string; club_schedule_slot_id: string; status: string; starts_at: string; ends_at: string | null; org_venue_id: string | null; org_venue_facility_id: string | null }

/** ONE SCHEDULE ROW, READ ONCE for every rule. Null: no such schedule. `exceptTradeId`: the trade being accepted, whose
 *  own open rows must not read as "in another open trade". */
export async function readTradeWorld(orgId: string, scheduleId: string, opts: { exceptTradeId?: string } = {}): Promise<TradeRoom | null> {
  const loaded = await loadSchedule(orgId, scheduleId);
  if (!loaded) return null;
  const [prices, kept, teams, switchRow] = await Promise.all([
    schedulePrices(orgId, loaded), readBillTerms(orgId, loaded.row), readClubTeams(orgId),
    supabaseAdmin.from('club_schedules').select('coach_trades_on').eq('id', scheduleId).eq('org_id', orgId).maybeSingle(),
  ]);
  if (switchRow.error) throw switchRow.error;
  const live = liveSlots(loaded, prices.weightOf);
  const rateOf = kept ? keptRateOf(kept, prices.hourOf).rateOf : null;

  // Each live slot with its figure for one of its teams — practiceFigures' arithmetic, so a pair compares at the bill's
  // own measure (Ask 3 B).
  const slots = new Map<string, TradeSlot>();
  for (const s of live.stored) {
    const startMs = Date.parse(s.startsAt), endMs = Date.parse(s.endsAt);
    const weight = slotWeight(prices.weightOf, s.facilityId, s.sectionMask, s.permitId);
    const scale = rateOf ? rateOf({ day: '', startMs, endMs, weight, teamIds: s.teamIds, permitId: prices.priceKeyOf(s.permitId ?? null) }) : null;
    const f = slotFigure({ startMs, endMs, weight, teams: s.teamIds.length, scale });
    slots.set(s.id, {
      id: s.id, startMs, endMs, venueId: s.venueId, facilityId: s.facilityId, sectionMask: s.sectionMask, teamIds: s.teamIds,
      pricedMinutes: Math.round(f.pricedMinutes * 10_000) / 10_000, cents: scale === null ? null : f.cents,
    });
  }

  const everySlotId = loaded.slots.map(s => s.id);
  const nowIso = new Date().toISOString();
  const teamIdsOnRow = [...new Set(live.stored.flatMap(s => teamsOnly(s.teamIds)))];
  // The row's end is a CLUB-LOCAL day: an evening on it is past `ends_on`T23:59:59Z in UTC (Toronto is 4–5 hours behind),
  // so the window runs to the row's last slot or that day, whichever is later, plus a day (/review, Session 4E).
  const busyToIso = new Date(Math.max(...[...slots.values()].map(s => s.endMs), Date.parse(`${loaded.row.ends_on}T23:59:59Z`)) + 86_400_000).toISOString();
  const [practiceRows, handBackRows, openRows, busyRows] = await Promise.all([
    fetchAllIn<PracticeRow>(everySlotId, (c, a, b) => supabaseAdmin.from('rep_team_events')
      .select('id, team_id, program_year_id, club_schedule_slot_id, status, starts_at, ends_at, org_venue_id, org_venue_facility_id')
      .eq('org_id', orgId).in('club_schedule_slot_id', c).order('id').range(a, b)),
    fetchAll<{ slot_id: string | null; handed_back: boolean; waiting: boolean; club_schedule_hand_backs: { team_id: string; state: string } | null }>((a, b) => supabaseAdmin
      .from('club_schedule_hand_back_slots').select('slot_id, handed_back, waiting, club_schedule_hand_backs!inner ( team_id, state, schedule_id )')
      .eq('org_id', orgId).eq('club_schedule_hand_backs.schedule_id', scheduleId).order('id').range(a, b)),
    fetchAll<{ slot_id: string | null; event_id: string; trade_id: string }>((a, b) => supabaseAdmin
      .from('club_schedule_trade_slots').select('slot_id, event_id, trade_id, club_schedule_trades!inner ( schedule_id )')
      .eq('org_id', orgId).eq('is_open', true).eq('club_schedule_trades.schedule_id', scheduleId).order('id').range(a, b)),
    // Everything else on the row's teams' schedules from now to the row's end (Ask 7 A): games, tournaments, the team's
    // own events and every schedule's practices. A day either side keeps a no-end event or a late finish in view.
    fetchAllIn<{ id: string; team_id: string; starts_at: string; ends_at: string | null }>(teamIdsOnRow, (c, a, b) => supabaseAdmin.from('rep_team_events')
      .select('id, team_id, starts_at, ends_at').eq('org_id', orgId).in('team_id', c).eq('status', 'scheduled')
      .gte('starts_at', new Date(Date.parse(nowIso) - 86_400_000).toISOString())
      .lte('starts_at', busyToIso).order('id').range(a, b)),
  ]);

  const practices: TradePractice[] = practiceRows.map(p => ({
    id: p.id, teamId: p.team_id, programYearId: p.program_year_id, slotId: p.club_schedule_slot_id, status: p.status,
    startsAt: p.starts_at, endsAt: p.ends_at, venueId: p.org_venue_id, facilityId: p.org_venue_facility_id,
  }));

  // What the club changed and hasn't sent: Send the changes' own comparison (lib/club-schedule-send.ts planChanges).
  const idOfKey = new Map(live.stored.map(s => [s.key, s.id]));
  const keyOf = new Map(live.stored.map(s => [s.id, s.key]));
  const slotOfPractice = new Map(practices.map(p => [p.id, p.slotId]));
  const engineByKey = new Map(live.slots.map(s => [s.key, s]));
  const diff = diffAgainstSent(
    live.stored.map(s => ({ id: s.id, key: s.key, week: engineByKey.get(s.key)!.week, startMs: Date.parse(s.startsAt) })),
    new Map([...live.assignments].map(([k, ids]) => [k, teamsOnly(ids)])),
    practices.map(p => ({ id: p.id, teamId: p.teamId, slotId: p.slotId, cancelled: p.status === 'cancelled', startMs: Date.parse(p.startsAt) })),
    ms => mondayOfDay(utcToZonedInputs(new Date(ms).toISOString()).date),
  );
  const unsent = unsentSlotIds(diff, k => idOfKey.get(k), id => slotOfPractice.get(id));

  const handBacks: TradeHandBack[] = handBackRows.filter(r => r.club_schedule_hand_backs).map(r => ({
    slotId: r.slot_id, teamId: r.club_schedule_hand_backs!.team_id, state: r.club_schedule_hand_backs!.state,
    handedBack: r.handed_back, waiting: r.waiting,
  }));
  const open = openRows.filter(r => r.trade_id !== opts.exceptTradeId);

  // A slot a team holds with no live practice of its own on it (an unsent gain) keeps the team busy too: the schedule's one
  // rule, never two places at once, holds for it (club_schedule_assert_no_team_twice is the floor).
  const busy = new Map<string, TeamBusy[]>();
  const add = (team: string, b: TeamBusy) => (busy.get(team) ?? busy.set(team, []).get(team)!).push(b);
  busyOf(busyRows).forEach((b, i) => add(busyRows[i].team_id, b));
  const practising = new Set(practices.filter(p => p.status === 'scheduled').map(p => `${p.slotId}|${p.teamId}`));
  for (const s of live.stored) for (const t of teamsOnly(s.teamIds)) {
    if (practising.has(`${s.id}|${t}`)) continue;
    add(t, { id: `slot:${s.id}`, startMs: Date.parse(s.startsAt), endMs: Date.parse(s.endsAt) });
  }

  const teamById = new Map(teams.map(t => [t.id, t]));
  const checks = ruleChecks(loaded.settings.rules);
  const world: TradeWorld = {
    nowMs: Date.parse(nowIso),
    billed: !!kept,
    slots,
    practices,
    unsentSlotIds: unsent,
    handBacks,
    openSlotIds: new Set(open.map(r => r.slot_id).filter((x): x is string => !!x)),
    openEventIds: new Set(open.map(r => r.event_id)),
    liveSeason: id => teamById.get(id)?.season?.id ?? null,
    busy: id => busy.get(id) ?? [],
    keptOut: (id, slot) => checks.keptOut({ id, groupId: teamById.get(id)?.groupId ?? null }, slot),
  };
  const breakSlots = live.stored.map(s => {
    const e = engineByKey.get(s.key)!;
    return { key: s.key, day: e.day, week: e.week, weekday: e.weekday, startClock: e.startClock, endClock: e.endClock, venueId: s.venueId, teamIds: s.teamIds };
  });
  return {
    world, loaded, teams, version: loaded.row.version, tradesOn: !!(switchRow.data as { coach_trades_on?: boolean } | null)?.coach_trades_on,
    breakSlots, keyOf,
  };
}

/** The schedule a club practice's slot is on (null: not a club practice). Two reads: a practice's slot is deliberately no
 *  foreign key (mig 326), so the API cannot embed the slot in the practice's read. */
export async function scheduleOfPractice(orgId: string, eventId: string): Promise<string | null> {
  const practice = await supabaseAdmin.from('rep_team_events').select('club_schedule_slot_id')
    .eq('id', eventId).eq('org_id', orgId).maybeSingle();
  if (practice.error) throw practice.error;
  const slotId = practice.data?.club_schedule_slot_id as string | null | undefined;
  if (!slotId) return null;
  const slot = await supabaseAdmin.from('club_schedule_slots').select('schedule_id').eq('id', slotId).eq('org_id', orgId).maybeSingle();
  if (slot.error) throw slot.error;
  return (slot.data?.schedule_id as string | undefined) ?? null;
}

/** What the trade breaks of the club's same-time rules, for the builders' notice (T6). Warns, never refuses (R7). */
export function tradeBreaks(room: TradeRoom, pairs: readonly Pick<TradePair, 'give' | 'take'>[]): RuleBreak[] {
  const edits = tradeEdits(room.world, pairs).map(e => ({ slotKey: room.keyOf.get(e.slotId)!, teamIds: e.teamIds })).filter(e => e.slotKey);
  return rulesBrokenBy({ slots: room.breakSlots, edits, teams: room.teams.map(t => ({ id: t.id, groupId: t.groupId })), rules: room.loaded.settings.rules });
}

/** The room a coach acts in: the practice's schedule, final, trades on. `known`: the practice's schedule, when the caller
 *  has already read it (`scheduleOfPractice`). */
async function roomFor(orgId: string, eventId: string, known?: string | null): Promise<TradeResult<{ room: TradeRoom; give: TradePractice }>> {
  const scheduleId = known !== undefined ? known : await scheduleOfPractice(orgId, eventId);
  if (!scheduleId) return { ok: false, code: 'not_a_practice' };
  const room = await readTradeWorld(orgId, scheduleId);
  if (!room) return { ok: false, code: 'not_found' };
  if (room.loaded.row.state !== 'final') return { ok: false, code: 'not_final' };
  if (!room.tradesOn) return { ok: false, code: 'switched_off' };
  const give = room.world.practices.find(p => p.id === eventId);
  if (!give) return { ok: false, code: 'not_a_practice' };
  return { ok: true, room, give };
}

/** THE PICK LIST (Ask 2 A, T4): the other teams' practices `eventId` could trade for. The caller shows each as its team's
 *  name, time and field only — nothing else of another team's. */
export async function tradeChoices(orgId: string, teamId: string, eventId: string, known?: string | null): Promise<TradeResult<{ room: TradeRoom; give: TradePractice; choices: TradePractice[] }>> {
  const r = await roomFor(orgId, eventId, known);
  if (!r.ok) return r;
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  return { ok: true, room: r.room, give: r.give, choices: tradeCandidates(r.room.world, r.give) };
}

/** THE WEEKS, NAMED BEFORE SENDING (Ask 1 A): the pairs a trade would make, and the weeks it leaves out. */
export async function previewTrade(orgId: string, teamId: string, giveEventId: string, takeEventId: string, cadence: unknown):
  Promise<TradeResult<{ room: TradeRoom; pairs: TradePair[]; leftOut: TradeWeekLeftOut[]; cadence: TradeCadence }>> {
  const c = readTradeCadence(cadence);
  if (!c) return { ok: false, code: 'bad_cadence' };
  const r = await roomFor(orgId, giveEventId);
  if (!r.ok) return r;
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  // Ask 5 A: the asked practice is on the SAME schedule row (the world holds that row's slots only).
  const take = r.room.world.practices.find(p => p.id === takeEventId);
  if (!take) return { ok: false, code: 'not_a_practice' };
  const weeks = tradeWeeks(r.room.world, r.give, take, c);
  if (!weeks.ok) return { ok: false, code: weeks.refusal };
  return { ok: true, room: r.room, pairs: weeks.pairs, leftOut: weeks.leftOut, cadence: c };
}

/** The offering coach's note (/legal): trimmed, at most 200, never empty. Read live from the trade; never copied into a
 *  notice, a push, the club's notice, a family message or an email. */
export const readTradeNote = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.trim().slice(0, 200).trim() : '';
  return s ? s : null;
};

const isUniqueViolation = (e: unknown) => (e as { code?: string } | null)?.code === '23505';
const isTeamTwice = (e: unknown) => /team_twice:/.test(String((e as { message?: string } | null)?.message ?? ''));

/** OFFER (T1, Ask 1 A): records the trade on the version the checks read. The asked team's coaches are told (4C). */
export async function offerTrade(p: { orgId: string; teamId: string; actorUserId: string; giveEventId: string; takeEventId: string; cadence: unknown; note: unknown;
  /** The weeks the coach was shown (the giving team's days): a weekly offer that would now hold others is refused. */
  shownDays?: unknown }):
  Promise<TradeResult<{ tradeId: string; scheduleId: string; askedTeamId: string; pairs: TradePair[]; leftOut: TradeWeekLeftOut[]; lapsesAt: string; room: TradeRoom }>> {
  const pv = await previewTrade(p.orgId, p.teamId, p.giveEventId, p.takeEventId, p.cadence);
  if (!pv.ok) return pv;
  if (pv.cadence === 'weekly' && Array.isArray(p.shownDays)
    && p.shownDays.join() !== pv.pairs.map(x => utcToZonedInputs(x.give.startsAt).date).join()) return { ok: false, code: 'changed' };
  const scheduleId = pv.room.loaded.row.id;
  const askedTeamId = pv.pairs[0].take.teamId;
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trade_offer', {
    p_org: p.orgId, p_schedule: scheduleId, p_actor: p.actorUserId, p_version: pv.room.version,
    p_offering_team: p.teamId, p_asked_team: askedTeamId, p_cadence: pv.cadence, p_note: readTradeNote(p.note),
    p_rows: offerRows(pv.room.world, pv.pairs),
  });
  if (error) {
    if (isUniqueViolation(error)) return { ok: false, code: 'in_a_trade' };
    throw error;
  }
  const r = data as { ok: boolean; code?: TradeStepCode | TradeRefusal; tradeId?: string; lapsesAt?: string };
  if (!r.ok) return { ok: false, code: r.code ?? 'changed' };
  return { ok: true, tradeId: r.tradeId!, scheduleId, askedTeamId, pairs: pv.pairs, leftOut: pv.leftOut, lapsesAt: r.lapsesAt!, room: pv.room };
}

interface TradeRow { id: string; schedule_id: string; offering_team_id: string; asked_team_id: string; cadence: TradeCadence; state: string }
interface TradeSlotRow { week: number; side: 'offered' | 'asked'; event_id: string; slot_id: string | null; starts_at: string; ends_at: string }

/** One of the practices moved, as the accept returns it: who, from where, to where. */
export interface TradeMove { eventId: string; teamId: string; side: 'offered' | 'asked'; week: number; fromStartsAt: string; fromEndsAt: string; toStartsAt: string; toEndsAt: string }

/** Refusals the SQL step re-checks and turns into an ending (`practice_changed`, `lapsed`): the step answers for them. */
const STEP_DECIDES: ReadonlySet<TradeRefusal> = new Set(['not_a_practice', 'not_as_sent', 'started']);

/**
 * ACCEPT — the asked team's coach (T1). Every pair is checked on a read pinned to the schedule's version (like for like at
 * the bill's kept rate, a field kept for a group, an unsent club change, everything on each team's schedule); then the
 * locked step re-checks under the lock what SQL can and swaps. One pair failing refuses the whole trade. A pair whose
 * practice the club changed (or that started) goes to the step, which ends the trade and says so (`ended`).
 */
export async function acceptTrade(p: { orgId: string; teamId: string; actorUserId: string; tradeId: string }):
  Promise<TradeResult<{ scheduleId: string; offeringTeamId: string; cadence: TradeCadence; version: number; moved: TradeMove[]; breaks: RuleBreak[] }>> {
  const { data: trade, error } = await supabaseAdmin.from('club_schedule_trades')
    .select('id, schedule_id, offering_team_id, asked_team_id, cadence, state').eq('id', p.tradeId).eq('org_id', p.orgId).maybeSingle();
  if (error) throw error;
  const t = trade as TradeRow | null;
  if (!t || t.asked_team_id !== p.teamId) return { ok: false, code: 'not_found' };
  if (t.state !== 'open') return { ok: false, code: 'not_open' };
  const [room, rows] = await Promise.all([
    readTradeWorld(p.orgId, t.schedule_id, { exceptTradeId: t.id }),
    fetchAll<TradeSlotRow>((a, b) => supabaseAdmin.from('club_schedule_trade_slots').select('week, side, event_id, slot_id, starts_at, ends_at')
      .eq('trade_id', t.id).eq('org_id', p.orgId).order('week').order('side').range(a, b)),
  ]);
  if (!room) return { ok: false, code: 'not_found' };
  const pairs: Pick<TradePair, 'give' | 'take'>[] = [];
  // The switch off or the schedule no longer final: the step ends the trade and says so (/review 2026-11-29: a pair's own
  // refusal answered first left the trade open until a sweep).
  let toStep = room.loaded.row.state !== 'final' || !room.tradesOn;
  // Every week is read before any week refuses: a practice changed or started ANYWHERE in the trade sends it to the step,
  // which ends it, whatever another week would have refused for — the step's own order (mig 567 checks "still as offered"
  // first). /review, Session 4E: a refusal in an earlier week answered first and left a dead offer open.
  const checked: { give: TradePractice; take: TradePractice; why: ReturnType<typeof pairWhy> }[] = [];
  if (!toStep) for (const week of [...new Set(rows.map(r => r.week))]) {
    const give = room.world.practices.find(x => x.id === rows.find(r => r.week === week && r.side === 'offered')?.event_id);
    const take = room.world.practices.find(x => x.id === rows.find(r => r.week === week && r.side === 'asked')?.event_id);
    if (!give || !take) { toStep = true; break; }
    const why = pairWhy(room.world, give, take);
    if (why && STEP_DECIDES.has(why.code)) { toStep = true; break; }
    checked.push({ give, take, why });
  }
  if (!toStep) for (const { give, take, why } of checked) {
    if (why) return { ok: false, code: why.code, teamId: why.teamId, atMs: why.atMs };
    pairs.push({ give, take });
  }
  const breaks = toStep ? [] : tradeBreaks(room, pairs);
  const { data, error: rpcError } = await supabaseAdmin.rpc('club_schedule_trade_accept', {
    p_org: p.orgId, p_team: p.teamId, p_actor: p.actorUserId, p_trade: t.id, p_version: room.version,
  });
  if (rpcError) {
    if (isTeamTwice(rpcError)) return { ok: false, code: 'busy' };
    throw rpcError;
  }
  const r = data as { ok: boolean; code?: TradeStepCode | TradeRefusal; ended?: boolean; version?: number; moved?: TradeMove[] };
  // The asked team's "offers to trade" notice clears on the spot at every ending (accepted, or ended by the step).
  if (r.ok || r.ended) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  if (!r.ok) return { ok: false, code: r.code ?? 'changed', ended: !!r.ended };
  return { ok: true, scheduleId: t.schedule_id, offeringTeamId: t.offering_team_id, cadence: t.cadence, version: r.version!, moved: r.moved ?? [], breaks };
}

/** WITHDRAW (the offering team) and DECLINE (the asked team). The note is blanked by the step. */
export async function withdrawTrade(p: { orgId: string; teamId: string; actorUserId: string; tradeId: string }): Promise<TradeResult<{ scheduleId: string; askedTeamId: string }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trade_withdraw', { p_org: p.orgId, p_team: p.teamId, p_actor: p.actorUserId, p_trade: p.tradeId });
  if (error) throw error;
  const r = data as { ok: boolean; code?: TradeStepCode; scheduleId?: string; askedTeamId?: string };
  if (r.ok) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  return r.ok ? { ok: true, scheduleId: r.scheduleId!, askedTeamId: r.askedTeamId! } : { ok: false, code: r.code ?? 'not_found' };
}

export async function declineTrade(p: { orgId: string; teamId: string; actorUserId: string; tradeId: string }): Promise<TradeResult<{ scheduleId: string; offeringTeamId: string }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trade_decline', { p_org: p.orgId, p_team: p.teamId, p_actor: p.actorUserId, p_trade: p.tradeId });
  if (error) throw error;
  const r = data as { ok: boolean; code?: TradeStepCode; scheduleId?: string; offeringTeamId?: string };
  if (r.ok) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  return r.ok ? { ok: true, scheduleId: r.scheduleId!, offeringTeamId: r.offeringTeamId! } : { ok: false, code: r.code ?? 'not_found' };
}

/** A trade the sweep or the switch ended — what its notice needs (Session 4C). */
export interface EndedTrade { tradeId: string; orgId?: string; scheduleId?: string; offeringTeamId: string; askedTeamId: string; reason: TradeEndReason }

/**
 * THE SWEEP (/dba ruling 1, mig 567): ends every open trade that no longer stands — lapsed at its first practice's start,
 * a practice in it changed (by the club, or its coach), or the switch off. Narrowed to a schedule after a club write or on
 * a coach's read; every club from the daily job. Returns what it ended, for the notices.
 */
export async function sweepTrades(scope: { orgId: string; scheduleId?: string } | Record<string, never> = {}): Promise<EndedTrade[]> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trade_sweep', { p_org: scope.orgId ?? null, p_schedule: scope.scheduleId ?? null });
  if (error) throw error;
  const ended = (data as EndedTrade[] | null) ?? [];
  if (ended.length) await clearSettled({ orgIds: ended.map(e => e.orgId), kinds: ['club_schedule_trade_offered'] });
  return ended;
}

/** THE SWITCH (T7, Ask 11 A): off ends the schedule's open trades (returned, for the notices); trades made stay. */
export async function setCoachTrades(p: { orgId: string; scheduleId: string; actorUserId: string; on: boolean }): Promise<TradeResult<{ on: boolean; ended: EndedTrade[] }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trades_set', { p_org: p.orgId, p_schedule: p.scheduleId, p_actor: p.actorUserId, p_on: p.on });
  if (error) throw error;
  const r = data as { ok: boolean; code?: TradeStepCode; on?: boolean; ended?: EndedTrade[] };
  if (r.ok && r.ended?.length) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  return r.ok ? { ok: true, on: !!r.on, ended: r.ended ?? [] } : { ok: false, code: r.code ?? 'not_found' };
}
