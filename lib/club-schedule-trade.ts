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
import { isClosedYearError } from './club-fiscal-year-server';
import { TRADE_MONEY_WORDS, type TradeBillLine } from './club-schedule-trade-words';
import { liveSlots, loadSchedule, readBillTerms, readClubTeams, schedulePrices, type ClubTeam, type LoadedSchedule } from './club-schedule-server';
import {
  readTradeSwitches, askedPaysCents, busyOf, giveOfferRows, giveTeams, giveWeeks, giveWhy, offerRows, pairWhy, readTradeCadence, tradeCandidates, tradeEdits,
  tradeInstallments, tradeWeeks, trimToRoom, unsentSlotIds,
  type GiveWeek, type TeamBusy, type TradeAllow, type TradeCadence, type TradeEndReason, type TradeHandBack, type TradeKind, type TradePair,
  type TradePractice, type TradeRefusal, type TradeSlot, type TradeWeekLeftOut, type TradeWorld,
} from './club-schedule-trade-rules';
import { paymentPeriods } from './club-schedule-bill';
import { previewCredit, schedulePoolInstallments } from './club-money-reads';
import { handBackRoom } from './club-hand-back-reads';
import { tournamentToday } from './timezone';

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
 * route), and the club's plan (`clubSchedulerOn`); the switches are checked here and again in the step. The notices
 * (offered, accepted, declined, withdrawn, ended, the club's) and the families' message are Sessions 4C/4D/5C/5D's: each
 * call returns what they need.
 *
 * STAGE 5 (Session 5B; mig 574): GIVE AND TAKE, THE BILL FOLLOWS. Three kinds of offer — like for like (the first switch,
 * `coach_trades_on`), uneven and give (the second, `coach_gives_on`). On a billed schedule an uneven trade or a give moves
 * the moved slots' own figures (`slotFigure` at the bill's kept rate, read once here; no second way to price a slot), the
 * same cents billed to one team and credited to the other, in the locked step with the trade's money row (the new bill,
 * the credit, any owed-back request and the baseline Send the changes reads next — never `changesMoney` over a team's whole
 * schedule, which would settle the club's unsent edits). Ask 3 A: anything that moves money needs the team's money write
 * (`canMoney`, the route's `canWriteMoney`); without it a coach keeps today's like-for-like list. ⚖ Owner 2026-11-30:
 * a LATER Send can bill a re-measured team a cent differently than without the trade (its share rounding); accepted.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** `teamId` / `atMs`: who and which time a pair's refusal is about (an accept's reason line names a weekly trade's failing
 *  week — Session 4C). */
export type TradeResult<T> = ({ ok: true } & T) | { ok: false; code: TradeRefusal | TradeStepCode; ended?: boolean; teamId?: string | null; atMs?: number | null };

/** The step's own refusals (migs 567, 574), beside the rules'. `ended`: the step closed the trade, so its notice is owed. */
export type TradeStepCode =
  | 'not_found' | 'not_final' | 'switched_off' | 'changed' | 'not_open' | 'lapsed' | 'practice_changed' | 'bad_rows'
  | 'bad_cadence'
  // Stage 5 (mig 574): billed or re-priced while it waited (ended); past P2's cap; a closed fiscal year; a slot whose
  // permit has no kept rate yet (a trade never keeps a permit's first rate — that is a Send's); the bill line gone or
  // not a cost line.
  | 'repriced' | 'over_cap' | 'year_closed' | 'not_priced' | 'line_not_found' | 'not_a_cost_line'
  // A refusal that would say something about the OTHER team (T4): the accept's closed year from that team's credit.
  | 'cant_trade';

export interface TradeRoom {
  world: TradeWorld;
  loaded: LoadedSchedule;
  teams: ClubTeam[];
  version: number;
  tradesOn: boolean;
  /** The second switch (Stage 5, Ask 8 A): gives and uneven offers. */
  givesOn: boolean;
  /** Live slots whose permit has no rate the bill kept (`keptRateOf`'s `fresh`): no money offer may move them. */
  unpricedSlotIds: ReadonlySet<string>;
  /** The row's slots as `rulesBrokenBy` reads them, with each slot's id → key. */
  breakSlots: Parameters<typeof rulesBrokenBy>[0]['slots'];
  keyOf: Map<string, string>;
}

/** What a coach may offer or accept here: the two switches and, for anything that moves money, the team's money write. */
export const allowIn = (room: Pick<TradeRoom, 'tradesOn' | 'givesOn'>, canMoney: boolean): TradeAllow =>
  ({ like: room.tradesOn, uneven: room.givesOn, give: room.givesOn, money: canMoney });

interface PracticeRow { id: string; team_id: string; program_year_id: string; club_schedule_slot_id: string; status: string; starts_at: string; ends_at: string | null; org_venue_id: string | null; org_venue_facility_id: string | null }

/** ONE SCHEDULE ROW, READ ONCE for every rule. Null: no such schedule. `exceptTradeId`: the trade being accepted, whose
 *  own open rows must not read as "in another open trade". */
export async function readTradeWorld(orgId: string, scheduleId: string, opts: { exceptTradeId?: string } = {}): Promise<TradeRoom | null> {
  const loaded = await loadSchedule(orgId, scheduleId);
  if (!loaded) return null;
  const [prices, kept, teams, switchRow] = await Promise.all([
    schedulePrices(orgId, loaded), readBillTerms(orgId, loaded.row), readClubTeams(orgId),
    supabaseAdmin.from('club_schedules').select('coach_trades_on, coach_gives_on').eq('id', scheduleId).eq('org_id', orgId).maybeSingle(),
  ]);
  if (switchRow.error) throw switchRow.error;
  const live = liveSlots(loaded, prices.weightOf);
  // Billed: a bill made (the step reads `allocation_id`; its terms, `bill_scale`, ride with it).
  const billed = !!kept && !!loaded.row.allocation_id;
  const rated = billed ? keptRateOf(kept!, prices.hourOf) : null;
  const rateOf = rated ? rated.rateOf : null;
  const unpriced = new Set<string>();

  // Each live slot with its figure for one of its teams — practiceFigures' arithmetic, so a pair compares at the bill's
  // own measure (Ask 3 B).
  const slots = new Map<string, TradeSlot>();
  for (const s of live.stored) {
    const startMs = Date.parse(s.startsAt), endMs = Date.parse(s.endsAt);
    const weight = slotWeight(prices.weightOf, s.facilityId, s.sectionMask, s.permitId);
    const permitKey = prices.priceKeyOf(s.permitId ?? null);
    const scale = rateOf ? rateOf({ day: '', startMs, endMs, weight, teamIds: s.teamIds, permitId: permitKey }) : null;
    if (rated && permitKey && rated.fresh.has(permitKey)) unpriced.add(s.id);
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
    billed,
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
  const sw = readTradeSwitches(switchRow.data as { coach_trades_on?: boolean; coach_gives_on?: boolean } | null);
  return {
    world, loaded, teams, version: loaded.row.version, tradesOn: sw.trades, givesOn: sw.gives,
    unpricedSlotIds: unpriced, breakSlots, keyOf,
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
export function tradeBreaks(room: TradeRoom, pairs: readonly { give: TradePractice; take?: TradePractice | null }[], askedTeamId: string): RuleBreak[] {
  // A give (no take): the slot's holders with the giver replaced by the taker, the asked team.
  const swaps = pairs.filter((x): x is { give: TradePractice; take: TradePractice } => !!x.take);
  const gives = pairs.filter(x => !x.take).flatMap(x => {
    const s = room.world.slots.get(x.give.slotId);
    return s ? [{ slotId: s.id, teamIds: s.teamIds.map(id => (id === x.give.teamId ? askedTeamId : id)) }] : [];
  });
  const edits = [...tradeEdits(room.world, swaps), ...gives].map(e => ({ slotKey: room.keyOf.get(e.slotId)!, teamIds: e.teamIds })).filter(e => e.slotKey);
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
  // Gives never count without trades (`readTradeSwitches`), so the first switch alone says whether there is a room.
  if (!room.tradesOn) return { ok: false, code: 'switched_off' };
  const give = room.world.practices.find(p => p.id === eventId);
  if (!give) return { ok: false, code: 'not_a_practice' };
  return { ok: true, room, give };
}

/** THE PICK LIST (Ask 2 A, T4): the other teams' practices `eventId` could trade for. The caller shows each as its team's
 *  name, time and field only — nothing else of another team's (and, to a coach with money write, the difference to their
 *  own bill: `askedPaysCents` of the pair, negated). `canMoney` false (the default): today's like-for-like list. */
export async function tradeChoices(orgId: string, teamId: string, eventId: string, known?: string | null, canMoney = false): Promise<TradeResult<{ room: TradeRoom; give: TradePractice; choices: TradePractice[] }>> {
  const r = await roomFor(orgId, eventId, known);
  if (!r.ok) return r;
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  const allow = allowIn(r.room, canMoney);
  const choices = tradeCandidates(r.room.world, r.give, allow).filter(p => !movesUnpriced(r.room, [{ give: r.give, take: p }]));
  return { ok: true, room: r.room, give: r.give, choices };
}

/** A money offer would move a slot whose permit has no kept rate (/dba 2026-11-30: a trade never keeps a permit's first
 *  rate; that is a Send's). */
function movesUnpriced(room: TradeRoom, weeks: readonly { give: TradePractice; take?: TradePractice | null }[]): boolean {
  if (askedPaysCents(room.world, weeks) === 0) return false;
  return weeks.some(w => room.unpricedSlotIds.has(w.give.slotId) || (!!w.take && room.unpricedSlotIds.has(w.take.slotId)));
}

/** What an offer carries: the weeks' net figure (`askedPaysCents`), trimmed to what the credited team can still be given
 *  back where rounding alone put it past that (`trimToRoom`, R3). The preview shows it, the offer stores it, the accept
 *  moves it. */
async function offeredFigure(orgId: string, room: TradeRoom, offeringTeamId: string, askedTeamId: string,
  weeks: readonly { give: TradePractice; take?: TradePractice | null }[]): Promise<number> {
  const cents = askedPaysCents(room.world, weeks);
  if (cents === 0) return 0;
  const left = await handBackRoom(orgId, room.loaded.row.id, cents > 0 ? offeringTeamId : askedTeamId, null);
  return trimToRoom(cents, left, weeks.reduce((n, w) => n + (w.take ? 2 : 1), 0));
}

type TradePreview = TradeResult<{ room: TradeRoom; kind: 'like' | 'uneven'; pairs: TradePair[]; leftOut: TradeWeekLeftOut[]; cadence: TradeCadence; askedPaysCents: number }>;

/** THE WEEKS, NAMED BEFORE SENDING (Ask 1 A): the pairs a trade would make, and the weeks it leaves out; the kind the
 *  chosen pair makes and what the asked team's bill goes up by (signed; 0 when nothing moves). */
export async function previewTrade(orgId: string, teamId: string, giveEventId: string, takeEventId: string, cadence: unknown, canMoney = false): Promise<TradePreview> {
  const c = readTradeCadence(cadence);
  if (!c) return { ok: false, code: 'bad_cadence' };
  const r = await roomFor(orgId, giveEventId);
  return r.ok ? tradeReading(orgId, r, teamId, takeEventId, c, canMoney) : r;
}

/** The offer window's two choices, from ONE read of the schedule (so both are of one version). */
export async function previewTradeChoices(orgId: string, teamId: string, giveEventId: string, takeEventId: string, canMoney = false):
  Promise<{ one: TradePreview; weekly: TradePreview }> {
  const r = await roomFor(orgId, giveEventId);
  if (!r.ok) return { one: r, weekly: r };
  const [one, weekly] = await Promise.all((['one', 'weekly'] as const).map(c => tradeReading(orgId, r, teamId, takeEventId, c, canMoney)));
  return { one, weekly };
}

async function tradeReading(orgId: string, r: { room: TradeRoom; give: TradePractice }, teamId: string, takeEventId: string, c: TradeCadence, canMoney: boolean): Promise<TradePreview> {
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  // Ask 5 A: the asked practice is on the SAME schedule row (the world holds that row's slots only).
  const take = r.room.world.practices.find(p => p.id === takeEventId);
  if (!take) return { ok: false, code: 'not_a_practice' };
  const weeks = tradeWeeks(r.room.world, r.give, take, c, allowIn(r.room, canMoney));
  if (!weeks.ok) return { ok: false, code: weeks.refusal };
  if (movesUnpriced(r.room, weeks.pairs)) return { ok: false, code: 'not_priced' };
  const figure = await offeredFigure(orgId, r.room, teamId, take.teamId, weeks.pairs);
  return { ok: true, room: r.room, kind: weeks.kind, pairs: weeks.pairs, leftOut: weeks.leftOut, cadence: c, askedPaysCents: figure };
}

/** THE GIVE'S TEAM LIST (drawing tab 2): of the schedule's other teams (its ticked teams, so a team with no share yet is
 *  among them), those that could take `eventId`, and how many can't. Empty without the second switch. */
export async function giveChoices(orgId: string, teamId: string, eventId: string, known?: string | null, canMoney = false):
  Promise<TradeResult<{ room: TradeRoom; give: TradePractice; teams: string[]; cant: number }>> {
  const r = await roomFor(orgId, eventId, known);
  if (!r.ok) return r;
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  if (!r.room.givesOn) return { ok: false, code: 'switched_off' };
  const onSchedule = teamsOnly(r.room.loaded.settings.teamIds);
  if (movesUnpriced(r.room, [{ give: r.give }])) return { ok: true, room: r.room, give: r.give, teams: [], cant: onSchedule.filter(t => t !== teamId).length };
  const { teams, cant } = giveTeams(r.room.world, r.give, onSchedule, allowIn(r.room, canMoney));
  return { ok: true, room: r.room, give: r.give, teams, cant };
}

type GivePreview = TradeResult<{ room: TradeRoom; gives: GiveWeek[]; leftOut: TradeWeekLeftOut[]; cadence: TradeCadence; askedPaysCents: number }>;

/** A GIVE'S WEEKS, NAMED BEFORE SENDING: the practices it gives, the weeks it leaves out, and what the taker's bill goes
 *  up by (0 on a schedule with no bill). */
export async function previewGive(orgId: string, teamId: string, giveEventId: string, toTeamId: string, cadence: unknown, canMoney = false): Promise<GivePreview> {
  const c = readTradeCadence(cadence);
  if (!c) return { ok: false, code: 'bad_cadence' };
  const r = await roomFor(orgId, giveEventId);
  return r.ok ? giveReading(orgId, r, teamId, toTeamId, c, canMoney) : r;
}

/** The give window's two choices, from one read of the schedule (as `previewTradeChoices`). */
export async function previewGiveChoices(orgId: string, teamId: string, giveEventId: string, toTeamId: string, canMoney = false):
  Promise<{ one: GivePreview; weekly: GivePreview }> {
  const r = await roomFor(orgId, giveEventId);
  if (!r.ok) return { one: r, weekly: r };
  const [one, weekly] = await Promise.all((['one', 'weekly'] as const).map(c => giveReading(orgId, r, teamId, toTeamId, c, canMoney)));
  return { one, weekly };
}

async function giveReading(orgId: string, r: { room: TradeRoom; give: TradePractice }, teamId: string, toTeamId: string, c: TradeCadence, canMoney: boolean): Promise<GivePreview> {
  if (r.give.teamId !== teamId) return { ok: false, code: 'not_a_practice' };
  // As the team list and the offer step: no give is previewed while the club's second switch is off (/review 2026-11-30).
  if (!r.room.givesOn) return { ok: false, code: 'switched_off' };
  if (!teamsOnly(r.room.loaded.settings.teamIds).includes(toTeamId)) return { ok: false, code: 'not_found' };
  const weeks = giveWeeks(r.room.world, r.give, toTeamId, c, allowIn(r.room, canMoney));
  if (!weeks.ok) return { ok: false, code: weeks.refusal };
  if (movesUnpriced(r.room, weeks.gives)) return { ok: false, code: 'not_priced' };
  const figure = await offeredFigure(orgId, r.room, teamId, toTeamId, weeks.gives);
  return { ok: true, room: r.room, gives: weeks.gives, leftOut: weeks.leftOut, cadence: c, askedPaysCents: figure };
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
  shownDays?: unknown;
  /** The coach has the team's money write (Ask 3 A); anything that moves money is refused without it. */
  canMoney?: boolean;
  /** The amount the coach was shown (the asked team's bill up by, signed): an offer that now moves another is refused. */
  shownCents?: unknown }):
  Promise<TradeResult<{ tradeId: string; scheduleId: string; askedTeamId: string; kind: 'like' | 'uneven'; pairs: TradePair[]; leftOut: TradeWeekLeftOut[]; lapsesAt: string; askedPaysCents: number; room: TradeRoom }>> {
  const pv = await previewTrade(p.orgId, p.teamId, p.giveEventId, p.takeEventId, p.cadence, !!p.canMoney);
  if (!pv.ok) return pv;
  if (pv.cadence === 'weekly' && Array.isArray(p.shownDays)
    && p.shownDays.join() !== pv.pairs.map(x => utcToZonedInputs(x.give.startsAt).date).join()) return { ok: false, code: 'changed' };
  if (typeof p.shownCents === 'number' && p.shownCents !== pv.askedPaysCents) return { ok: false, code: 'changed' };
  const askedTeamId = pv.pairs[0].take.teamId;
  const r = await offerStep(p, pv.room, askedTeamId, pv.kind, pv.cadence, offerRows(pv.room.world, pv.pairs), pv.askedPaysCents);
  if (!r.ok) return r;
  return { ok: true, tradeId: r.tradeId, scheduleId: pv.room.loaded.row.id, askedTeamId, kind: pv.kind, pairs: pv.pairs, leftOut: pv.leftOut, lapsesAt: r.lapsesAt, askedPaysCents: pv.askedPaysCents, room: pv.room };
}

/** OFFER A GIVE (Stage 5): one side empty. The taker's coaches are told (5C). */
export async function offerGive(p: { orgId: string; teamId: string; actorUserId: string; giveEventId: string; toTeamId: string; cadence: unknown; note: unknown;
  shownDays?: unknown; canMoney?: boolean; shownCents?: unknown }):
  Promise<TradeResult<{ tradeId: string; scheduleId: string; askedTeamId: string; gives: GiveWeek[]; leftOut: TradeWeekLeftOut[]; lapsesAt: string; askedPaysCents: number; room: TradeRoom }>> {
  const pv = await previewGive(p.orgId, p.teamId, p.giveEventId, p.toTeamId, p.cadence, !!p.canMoney);
  if (!pv.ok) return pv;
  if (pv.cadence === 'weekly' && Array.isArray(p.shownDays)
    && p.shownDays.join() !== pv.gives.map(x => utcToZonedInputs(x.give.startsAt).date).join()) return { ok: false, code: 'changed' };
  if (typeof p.shownCents === 'number' && p.shownCents !== pv.askedPaysCents) return { ok: false, code: 'changed' };
  const r = await offerStep(p, pv.room, p.toTeamId, 'give', pv.cadence, giveOfferRows(pv.room.world, pv.gives), pv.askedPaysCents);
  if (!r.ok) return r;
  return { ok: true, tradeId: r.tradeId, scheduleId: pv.room.loaded.row.id, askedTeamId: p.toTeamId, gives: pv.gives, leftOut: pv.leftOut, lapsesAt: r.lapsesAt, askedPaysCents: pv.askedPaysCents, room: pv.room };
}

/** The offer's locked step (migs 567, 574): the switch per kind, the rows, the figure, and for money the seasons, the
 *  fiscal year and P2's cap — all again under the schedule's lock. */
async function offerStep(p: { orgId: string; teamId: string; actorUserId: string; note: unknown }, room: TradeRoom, askedTeamId: string, kind: TradeKind,
  cadence: TradeCadence, rows: unknown[], askedPays: number): Promise<TradeResult<{ tradeId: string; lapsesAt: string }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trade_offer', {
    p_org: p.orgId, p_schedule: room.loaded.row.id, p_actor: p.actorUserId, p_version: room.version,
    p_offering_team: p.teamId, p_asked_team: askedTeamId, p_kind: kind, p_cadence: cadence, p_note: readTradeNote(p.note),
    p_rows: rows, p_asked_pays_cents: askedPays, p_billed: room.world.billed,
  });
  if (error) {
    if (isUniqueViolation(error)) return { ok: false, code: 'in_a_trade' };
    throw error;
  }
  const r = data as { ok: boolean; code?: TradeStepCode | TradeRefusal; teamId?: string; tradeId?: string; lapsesAt?: string };
  if (!r.ok) return { ok: false, code: r.code ?? 'changed', teamId: r.teamId ?? null };
  return { ok: true, tradeId: r.tradeId!, lapsesAt: r.lapsesAt! };
}

interface TradeRow { id: string; schedule_id: string; offering_team_id: string; asked_team_id: string; cadence: TradeCadence; state: string; kind: TradeKind; asked_pays_cents: number | string }
interface TradeSlotRow { week: number; side: 'offered' | 'asked'; event_id: string; slot_id: string | null; starts_at: string; ends_at: string; cents: number | string }

/** One of the practices moved, as the accept returns it: who, from where, to where. */
export interface TradeMove { eventId: string; teamId: string; side: 'offered' | 'asked'; week: number; fromStartsAt: string; fromEndsAt: string; toStartsAt: string; toEndsAt: string }

/** One practice a give handed over (Stage 5): the giver's practice (now `fate`: cancelled if its coach worked on it, else
 *  deleted) and the taker's new one on the same time (`takenEventId`; its own cancelled one brought back, if it had one). */
export interface TradeGiven { eventId: string; week: number; startsAt: string; endsAt: string; fate: 'cancelled' | 'deleted' | 'kept' | 'gone'; takenEventId: string | null }

/** What an accept moved in money (Stage 5): the payer's new bill, the payee's credit and what the club owes it back. */
export interface TradeMoney { payerTeamId: string; payeeTeamId: string; cents: number; credited: number; toPay: number; allocationId: string; sendId: string }

/** Refusals the SQL step re-checks and turns into an ending (`practice_changed`, `lapsed`): the step answers for them. */
const STEP_DECIDES: ReadonlySet<TradeRefusal> = new Set(['not_a_practice', 'not_as_sent', 'started']);

/**
 * ACCEPT — the asked team's coach (T1). Every week is checked on a read pinned to the schedule's version (like for like at
 * the bill's kept rate, a field kept for a group, an unsent club change, everything on each team's schedule); then the
 * locked step re-checks under the lock what SQL can and moves the time. One week failing refuses the whole offer. A week
 * whose practice the club changed (or that started) goes to the step, which ends the offer and says so (`ended`).
 *
 * STAGE 5: a give or an uneven trade on a billed schedule also moves money, in the same step. The figures are read again
 * here at the pinned version and sent with it; any that differ from the offer's (or a bill made or taken off since) end
 * the offer `repriced` (Ask 7 A). The billed team's payments are dated by P1 (`tradeInstallments`); the credited team's
 * credit and any request to pay it back are worked out by the step (Ask 4 A, Ask 7 A: the split is the accept's). Ask 3 A:
 * `canMoney` false refuses an offer that moves money (`needs_money_access`) — judged on the offer's NET figure only, so a
 * weekly offer netting nothing is accepted without it, whatever one week differs by.
 */
export async function acceptTrade(p: { orgId: string; teamId: string; actorUserId: string; tradeId: string; canMoney?: boolean }):
  Promise<TradeResult<{ scheduleId: string; offeringTeamId: string; cadence: TradeCadence; kind: TradeKind; version: number; moved: TradeMove[]; given: TradeGiven[]; money: TradeMoney | null; breaks: RuleBreak[] }>> {
  const { data: trade, error } = await supabaseAdmin.from('club_schedule_trades')
    .select('id, schedule_id, offering_team_id, asked_team_id, cadence, state, kind, asked_pays_cents').eq('id', p.tradeId).eq('org_id', p.orgId).maybeSingle();
  if (error) throw error;
  const t = trade as TradeRow | null;
  if (!t || t.asked_team_id !== p.teamId) return { ok: false, code: 'not_found' };
  if (t.state !== 'open') return { ok: false, code: 'not_open' };
  const kind = t.kind;
  const askedPays = Number(t.asked_pays_cents);
  if (askedPays !== 0 && !p.canMoney) return { ok: false, code: 'needs_money_access' };
  const [room, rows] = await Promise.all([
    readTradeWorld(p.orgId, t.schedule_id, { exceptTradeId: t.id }),
    fetchAll<TradeSlotRow>((a, b) => supabaseAdmin.from('club_schedule_trade_slots').select('week, side, event_id, slot_id, starts_at, ends_at, cents')
      .eq('trade_id', t.id).eq('org_id', p.orgId).order('week').order('side').range(a, b)),
  ]);
  if (!room) return { ok: false, code: 'not_found' };
  const w = room.world;
  // A give or uneven offer counts only with both switches on. The step reads the second alone, so it is never sent one the
  // add-on rule has stopped: refused here, and ended with its notices by the next sweep (/review 2026-12-01).
  if (kind !== 'like' && !room.givesOn) return { ok: false, code: 'switched_off' };
  const on = kind === 'like' ? room.tradesOn : room.givesOn;
  // The switch off or the schedule no longer final: the step ends the offer and says so (/review 2026-11-29: a pair's own
  // refusal answered first left the trade open until a sweep).
  let toStep = room.loaded.row.state !== 'final' || !on;
  // Money was judged above, on the offer's net: no week is refused for it on its own.
  const allow: TradeAllow = kind === 'like' ? { like: true } : { like: true, uneven: true, give: true };
  // Every week is read before any week refuses: a practice changed or started ANYWHERE sends it to the step, which ends it
  // (mig 567 checks "still as offered" first). /review, Session 4E.
  const checked: { give: TradePractice; take: TradePractice | null; why: ReturnType<typeof pairWhy> }[] = [];
  if (!toStep) for (const week of [...new Set(rows.map(r => r.week))]) {
    const give = w.practices.find(x => x.id === rows.find(r => r.week === week && r.side === 'offered')?.event_id);
    const take = kind === 'give' ? null : w.practices.find(x => x.id === rows.find(r => r.week === week && r.side === 'asked')?.event_id) ?? undefined;
    if (!give || take === undefined) { toStep = true; break; }
    const why = take ? pairWhy(w, give, take, allow) : giveWhy(w, give, t.asked_team_id, allow);
    if (why && STEP_DECIDES.has(why.code)) { toStep = true; break; }
    checked.push({ give, take, why });
  }
  if (!toStep) for (const { why } of checked) if (why) return { ok: false, code: why.code, teamId: why.teamId, atMs: why.atMs };
  const weeks = checked.map(c => ({ give: c.give, take: c.take }));
  if (!toStep && movesUnpriced(room, weeks)) return { ok: false, code: 'not_priced' };
  const breaks = toStep ? [] : tradeBreaks(room, weeks, t.asked_team_id);

  // The figures as they stand at this version (the step compares them with the offer's: Ask 7 A).
  const cents: Record<string, number> = {};
  for (const r of rows) cents[r.event_id] = r.slot_id && w.slots.has(r.slot_id) ? (w.billed ? w.slots.get(r.slot_id)!.cents ?? 0 : 0) : Number(r.cents);
  const moneyIn: Record<string, unknown> = { billed: w.billed, cents };
  if (!toStep && kind !== 'like' && w.billed && askedPays !== 0) Object.assign(moneyIn, await moneyTerms(p.orgId, room, t, rows, cents));

  const { data, error: rpcError } = await supabaseAdmin.rpc('club_schedule_trade_accept', {
    p_org: p.orgId, p_team: p.teamId, p_actor: p.actorUserId, p_trade: t.id, p_version: room.version, p_money: moneyIn,
  });
  if (rpcError) {
    if (isTeamTwice(rpcError)) return { ok: false, code: 'busy' };
    // The step RAISES a closed year only from the credit onto the credited team's bills (the bill line's own year is
    // answered as a result, before any write). Which bills those are depends on what that team has paid (T4), so the
    // asked team hears it only when the credit is its own; else the neutral refusal.
    if (isClosedYearError(rpcError)) return { ok: false, code: askedPays < 0 ? 'year_closed' : 'cant_trade' };
    throw rpcError;
  }
  const r = data as { ok: boolean; code?: TradeStepCode | TradeRefusal; ended?: boolean; teamId?: string; version?: number; moved?: TradeMove[]; given?: TradeGiven[]; money?: TradeMoney | null };
  // The asked team's "offers to trade" notice clears on the spot at every ending (accepted, or ended by the step).
  if (r.ok || r.ended) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  if (!r.ok) return { ok: false, code: r.code ?? 'changed', ended: !!r.ended, teamId: r.teamId ?? null };
  return {
    ok: true, scheduleId: t.schedule_id, offeringTeamId: t.offering_team_id, cadence: t.cadence, kind, version: r.version!,
    moved: r.moved ?? [], given: r.given ?? [], money: r.money ?? null, breaks,
  };
}

/** P1: a billed team's new payments for its net cents by day (`tradeInstallments`, on the schedule's payment plan as of
 *  today), adding up to the offer's figure (`cents`, which may be trimmed: R3). The accept bills these and the "Your
 *  bill" line shows their dates. */
function billedDates(row: TradeRoom['loaded']['row'], items: Parameters<typeof tradeInstallments>[0], cents: number) {
  const today = tournamentToday();
  const periods = paymentPeriods(row.bill_plan ?? 'one', { firstDue: row.bill_first_due ?? today, dates: row.bill_dates, lastDay: row.ends_on });
  return { today, installments: tradeInstallments(items, periods, today, cents) };
}

/**
 * THE MONEY'S TERMS FOR THE STEP (Stage 5). The payer is the team whose bill goes up (the asked team when the offer's
 * figure is above 0). P1: each week's net cents for the payer, on the day of the practice it gains, dated by the plan's
 * periods (`tradeInstallments`). The request to pay the payee back, if it had paid, is filed where Send the changes files a
 * lost practice's: under the payee's share of the schedule's first bill (`lostTime`'s rule).
 */
async function moneyTerms(orgId: string, room: TradeRoom, t: TradeRow, rows: readonly TradeSlotRow[], cents: Readonly<Record<string, number>>) {
  const row = room.loaded.row;
  const askedPays = Number(t.asked_pays_cents);
  const payer = askedPays > 0 ? t.asked_team_id : t.offering_team_id;
  const payee = askedPays > 0 ? t.offering_team_id : t.asked_team_id;
  // A row's practice goes to the asked team when offered, to the offering team when asked.
  const receiver = (r: TradeSlotRow) => (r.side === 'offered' ? t.asked_team_id : t.offering_team_id);
  const items = [...new Set(rows.map(r => r.week))].map(week => {
    const inWeek = rows.filter(r => r.week === week);
    const gained = inWeek.filter(r => receiver(r) === payer);
    const net = gained.reduce((n, r) => n + cents[r.event_id], 0) - inWeek.filter(r => receiver(r) !== payer).reduce((n, r) => n + cents[r.event_id], 0);
    return { day: utcToZonedInputs((gained[0] ?? inWeek[0]).starts_at).date, cents: net };
  });
  const { today, installments } = billedDates(row, items, Math.abs(askedPays));
  const pool = await schedulePoolInstallments(orgId, row.id, payee);
  const first = pool.splits.find(s => s.allocationId === row.allocation_id) ?? pool.splits[0];
  const nameOf = (id: string) => room.teams.find(x => x.id === id)?.name ?? 'another team';
  const k = t.kind === 'give' ? 'give' : 'uneven';
  // More than one week: the lines on the books say "practices".
  const weekly = items.length > 1;
  return {
    today,
    installments,
    billName: TRADE_MONEY_WORDS.billName(row.name, k, today, weekly),
    creditReason: TRADE_MONEY_WORDS.creditReason(k, nameOf(payer), weekly),
    requestDescription: TRADE_MONEY_WORDS.requestName(k, row.name, weekly),
    budgetItemId: first?.budgetItemId ?? '', budgetCategoryId: first?.budgetCategoryId ?? '',
  };
}

/**
 * WHAT AN OFFER WOULD DO TO ONE TEAM'S OWN BILL (Stage 5, Session 5C — the "Your bill" line, drawing tab 3). `askedPays`:
 * the offer's figure (the asked team's bill up by, signed); `isAsked`: the reader's team is the asked one. Null: nothing
 * moves (like for like). The billed side's dates are P1's, as the accept will date them (`tradeInstallments`); the credited
 * side's split is `previewCredit` over its unpaid, unsent payments on the schedule's bills as they stand today (the accept
 * works it out again: Ask 7 A). MONEY: the caller shows it only to someone with that team's money access.
 */
export async function billLineFor(orgId: string, room: TradeRoom, teamId: string, isAsked: boolean, askedPays: number,
  weeks: readonly { give: TradePractice; take?: TradePractice | null }[]): Promise<TradeBillLine | null> {
  const w = room.world;
  if (!w.billed) return { state: 'unbilled' };
  const mine = isAsked ? askedPays : -askedPays;
  if (mine === 0) return null;
  const row = room.loaded.row;
  if (mine > 0) {
    const cents = (p: TradePractice | null | undefined) => (p ? (w.slots.get(p.slotId)?.cents ?? 0) : 0);
    // The payer's net per week, on the day of the practice it gains (moneyTerms' rule).
    const items = weeks.map(x => (isAsked
      ? { day: utcToZonedInputs(x.give.startsAt).date, cents: cents(x.give) - cents(x.take) }
      : { day: utcToZonedInputs((x.take ?? x.give).startsAt).date, cents: cents(x.take) - cents(x.give) }));
    return { state: 'more', cents: mine, dues: billedDates(row, items, mine).installments.map(i => i.dueDate) };
  }
  // The credit's own reading — `previewCredit`, the one Send the changes and the hand-back answer use (`club_credit_apply`'s
  // order; no second way to apply a credit) — with the closed fiscal year that would refuse it (/review 2026-11-30).
  const pool = await schedulePoolInstallments(orgId, row.id, teamId);
  const p = await previewCredit(orgId, pool, -mine);
  return {
    state: 'less', cents: -mine, owedCents: p.payCents, closedYear: p.lockedYear,
    takes: p.moves.map(m => ({ dueDate: m.dueDate, beforeCents: m.fromCents, afterCents: m.toCents })),
  };
}

/** `billLineFor` for a window: a failed read never costs the coach the offer — the line is left out (the step re-checks
 *  the figure). */
export const billLineOrNone = (...args: Parameters<typeof billLineFor>): Promise<TradeBillLine | null> =>
  billLineFor(...args).catch(e => { console.error('[club-schedule-trade] the "Your bill" line could not be read:', e); return null; });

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
  // After the sweep, and never throwing: what the sweep ended is returned whatever happens next.
  const ended = [...((data as EndedTrade[] | null) ?? []), ...await endGivesWithoutTrades(scope)];
  if (ended.length) await clearSettled({ orgIds: ended.map(e => e.orgId), kinds: ['club_schedule_trade_offered'] });
  return ended;
}

/**
 * GIVES STORED ON WITH TRADES OFF (/review 2026-12-01). The add-on rule lives here, not in the database: its sweep and
 * steps read `coach_gives_on` alone, so such a row (left by two admins flipping at once, or from before the rule) would
 * keep its give and uneven offers open under switches the page reads as off. Each is switched off through the second
 * switch's own step, which ends those offers (returned, for the sweep's notices). `updated_by` is passed back: nobody
 * switched it. Never throws; the next read tries again.
 */
async function endGivesWithoutTrades(scope: { orgId?: string; scheduleId?: string }): Promise<EndedTrade[]> {
  const ended: EndedTrade[] = [];
  try {
    // parts-ok: by each row's own switches — a schedule's or an added part's.
    const rows = await fetchAll<{ id: string; org_id: string; updated_by: string | null }>((a, b) => {
      let q = supabaseAdmin.from('club_schedules').select('id, org_id, updated_by').eq('coach_gives_on', true).eq('coach_trades_on', false);
      if (scope.orgId) q = q.eq('org_id', scope.orgId);
      if (scope.scheduleId) q = q.eq('id', scope.scheduleId);
      return q.order('id').range(a, b);
    });
    for (const s of rows) {
      const r = await setCoachGives({ orgId: s.org_id, scheduleId: s.id, actorUserId: s.updated_by as string, on: false });
      if (r.ok) ended.push(...r.ended.map(e => ({ ...e, orgId: s.org_id, scheduleId: s.id })));
    }
  } catch (e) {
    console.error('[club-schedule-trade] gives stored without trades could not be switched off (the next read tries again):', e);
  }
  return ended;
}

/** THE SECOND SWITCH (Stage 5, Ask 8 A): gives and uneven offers, an add-on to the first (`tradeSwitchSteps` keeps the
 *  two in step: set it through `setScheduleTrades`). Off ends those open offers only (returned, for the notices); trades
 *  made stay. */
export async function setCoachGives(p: { orgId: string; scheduleId: string; actorUserId: string; on: boolean }): Promise<TradeResult<{ on: boolean; ended: EndedTrade[] }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_gives_set', { p_org: p.orgId, p_schedule: p.scheduleId, p_actor: p.actorUserId, p_on: p.on });
  if (error) throw error;
  const r = data as { ok: boolean; code?: TradeStepCode; on?: boolean; ended?: EndedTrade[] };
  if (r.ok && r.ended?.length) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  return r.ok ? { ok: true, on: !!r.on, ended: r.ended ?? [] } : { ok: false, code: r.code ?? 'not_found' };
}

/** THE SWITCH (T7, Ask 11 A): off ends the schedule's open LIKE-FOR-LIKE offers (returned, for the notices); trades made
 *  stay. Gives and uneven offers end through their own step (`setCoachGives`), run first when this one goes off. */
export async function setCoachTrades(p: { orgId: string; scheduleId: string; actorUserId: string; on: boolean }): Promise<TradeResult<{ on: boolean; ended: EndedTrade[] }>> {
  const { data, error } = await supabaseAdmin.rpc('club_schedule_trades_set', { p_org: p.orgId, p_schedule: p.scheduleId, p_actor: p.actorUserId, p_on: p.on });
  if (error) throw error;
  const r = data as { ok: boolean; code?: TradeStepCode; on?: boolean; ended?: EndedTrade[] };
  if (r.ok && r.ended?.length) await clearSettled({ orgIds: [p.orgId], kinds: ['club_schedule_trade_offered'] });
  return r.ok ? { ok: true, on: !!r.on, ended: r.ended ?? [] } : { ok: false, code: r.code ?? 'not_found' };
}
