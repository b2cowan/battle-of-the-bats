/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * COACHES TRADE PRACTICES LIKE FOR LIKE — THE RULES (Club schedules Stage 4, Session 4B; plan
 * docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Stage 4 build prompt, Sessions 4B–4E": §2b T1–T9 and the
 * 13 asks of Session 4A, all ruled as recommended 2026-11-28). Pure: no database, so every rule is unit-tested
 * (tests/unit/club-schedule-trade.test.ts). The server half, which reads a schedule into a `TradeWorld` and calls the
 * locked step (mig 567), is lib/club-schedule-trade.ts.
 *
 *   · A TRADE is one team's practice(s) for another team's on the SAME schedule row (Ask 5 A: a schedule and its added time
 *     never mix — the world holds one row's slots only). This practice only, or every week (Ask 1 A): pair k is the two
 *     practices 7k days on at the same weekday and clock, to the end of the schedule; a week that can't pair is named and
 *     left out (`tradeWeeks`).
 *   · LIKE FOR LIKE (Ask 3 B): the same length, the same part of the field (a whole field for a whole field, a side for a
 *     side), the same number of teams on the slot, and — when the schedule has a bill — the same cents at the bill's kept
 *     rate (`slotFigure` at `keptRateOf`, the bill's own measure; no second way to price a slot).
 *   · TRADEABLE (Asks 2, 4, 6, 7, 9 A; T6, T8): a future, live practice of the team's live season, still on its slot as the
 *     team was sent it, the team still holding it, no unsent club change on the slot, no waiting money-back ask on it, in
 *     no other open trade; the receiving team not handed back that time and still paying for it (case 3), with no practice
 *     of its own already on it (fact 2, /dba ruling 2), free at that time across everything on its schedule, and the
 *     field not kept for another group. A slot house league, a club event or nobody holds never trades (T8): only a
 *     team's practice on a slot it holds is a side.
 *
 * The SQL step re-checks what SQL can under the schedule's lock; this file decides what it can't (like for like, a field
 * kept for a group, an unsent club change) on a read pinned to the schedule's version.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { partFactor } from './field-parts.ts';
import { addCalendarDays, utcToZonedInputs } from './timezone.ts';
import { DEFAULT_BOOKING_MINUTES } from './booking-length.ts';
import { joinWithAnd } from './utils.ts';
import type { RuleBreak } from './club-schedule-rules-kept.ts';

export type TradeCadence = 'one' | 'weekly';
export const readTradeCadence = (v: unknown): TradeCadence | null => (v === 'one' || v === 'weekly' ? v : null);

/** Why a pair can't trade. The routes (Session 4C) give each its words. */
export type TradeRefusal =
  | 'same_team'          // a team trading with itself
  | 'not_a_practice'     // not a live club practice on a slot of this schedule row (T8, Ask 5 A)
  | 'started'            // it has started (or is past)
  | 'season_closed'      // not on the team's live season
  | 'not_as_sent'        // no longer on its slot as the team was sent it, or the team no longer holds the slot
  | 'unsent_change'      // the club changed the slot and hasn't sent it (Ask 4 A)
  | 'waiting_ask'        // in a waiting money-back ask (Ask 6 A, case 1)
  | 'in_a_trade'         // in another open trade, on either side (Ask 9 A)
  | 'not_like_for_like'  // Ask 3 B
  | 'handed_back'        // a time the receiving team handed back and still pays for (Ask 6 A, case 3)
  | 'leftover'           // the receiving team's own practice already on that slot (fact 2)
  | 'kept_out'           // the field is kept for another group (T6)
  | 'busy';              // the receiving team has something else then (Ask 7 A)

/** A slot of the schedule row as a trade reads it. `teamIds` are its holders as stored (team ids; house league and an
 *  event read as their own holder ids, so a slot they hold never has the team on it). */
export interface TradeSlot {
  id: string;
  startMs: number;
  endMs: number;
  venueId: string;
  facilityId: string | null;
  sectionMask: number;
  teamIds: readonly string[];
  /** The slot's figure for one of its teams: priced minutes, and cents at the bill's kept rate (null: no bill). */
  pricedMinutes: number;
  cents: number | null;
}

/** A team's club practice on a slot of the row, any status (a cancelled one is fact 2's leftover). */
export interface TradePractice {
  id: string;
  teamId: string;
  programYearId: string;
  slotId: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  venueId: string | null;
  facilityId: string | null;
}

/** A hand-back record's row, as the bill's measure reads it (`club_schedule_hand_back_slots` with its hand-back). */
export interface TradeHandBack { slotId: string | null; teamId: string; state: string; handedBack: boolean; waiting: boolean }

/** Something on a team's schedule, from any source (games, tournaments, events, any schedule's practices). */
export interface TeamBusy { id: string; startMs: number; endMs: number }

/** One schedule row, read once, as every rule here asks it. */
export interface TradeWorld {
  nowMs: number;
  /** The schedule row has a bill: like for like compares cents too. */
  billed: boolean;
  /** The row's live slots. */
  slots: ReadonlyMap<string, TradeSlot>;
  /** The teams' club practices on the row's slots, every status. */
  practices: readonly TradePractice[];
  /** Slots the club changed since it last sent (`unsentSlotIds`). */
  unsentSlotIds: ReadonlySet<string>;
  handBacks: readonly TradeHandBack[];
  /** Slots and practices already in an open trade (the trade being accepted is left out of these by its reader). */
  openSlotIds: ReadonlySet<string>;
  openEventIds: ReadonlySet<string>;
  /** Each team's running season (null: none). */
  liveSeason: (teamId: string) => string | null;
  /** Everything else on each team's schedule. */
  busy: (teamId: string) => readonly TeamBusy[];
  /** T6: the slot's field is kept for other teams, not this one (`ruleChecks(rules).keptOut`). */
  keptOut: (teamId: string, slot: TradeSlot) => boolean;
}

/** An event with no end holds the shared booking length (mig 567 uses the same 90 minutes). */
const endMsOf = (startsAt: string, endsAt: string | null) =>
  endsAt ? Date.parse(endsAt) : Date.parse(startsAt) + DEFAULT_BOOKING_MINUTES * 60_000;

/** LIKE FOR LIKE (Ask 3 B). A side is never a whole field; a shared slot only a shared slot. */
export function likeForLike(a: TradeSlot, b: TradeSlot, billed: boolean): boolean {
  return a.endMs - a.startMs === b.endMs - b.startMs
    && partFactor(a.sectionMask) === partFactor(b.sectionMask)
    && a.teamIds.length === b.teamIds.length
    && (!billed || (a.cents ?? 0) === (b.cents ?? 0));
}

/** The practice still stands on its slot as the team was sent it (mig 567 `club_schedule_trade_row_stands`). */
function asSent(p: TradePractice, s: TradeSlot): boolean {
  return p.status === 'scheduled'
    && Date.parse(p.startsAt) === s.startMs && p.endsAt !== null && Date.parse(p.endsAt) === s.endMs
    && (p.venueId ?? null) === s.venueId && (p.facilityId ?? null) === (s.facilityId ?? null)
    && s.teamIds.includes(p.teamId);
}

/** Can this practice be one side of a trade at all — the side its team gives? */
export function sideRefusal(w: TradeWorld, p: TradePractice): TradeRefusal | null {
  const s = w.slots.get(p.slotId);
  if (!s || p.status !== 'scheduled') return 'not_a_practice';
  if (s.startMs <= w.nowMs || Date.parse(p.startsAt) <= w.nowMs) return 'started';
  if (p.programYearId !== w.liveSeason(p.teamId)) return 'season_closed';
  if (!asSent(p, s)) return 'not_as_sent';
  if (w.unsentSlotIds.has(s.id)) return 'unsent_change';
  if (w.handBacks.some(h => h.slotId === s.id && h.waiting)) return 'waiting_ask';
  if (w.openSlotIds.has(s.id) || w.openEventIds.has(p.id)) return 'in_a_trade';
  return null;
}

/** The practice page's door: "Trade this practice"; "The club is changing this practice" (Ask 4 A) for an upcoming
 *  practice with an unsent club change — also one that moved the team off its slot, or took the slot off, which reads as
 *  `not_as_sent` or `not_a_practice` before it reads as unsent (/review 2026-11-29: the door never showed); else none. */
export function tradeDoor(w: TradeWorld, p: TradePractice): 'trade' | 'changing' | null {
  if (sideRefusal(w, p) === null) return 'trade';
  return p.status === 'scheduled' && Date.parse(p.startsAt) > w.nowMs && w.unsentSlotIds.has(p.slotId) ? 'changing' : null;
}

/** Can `teamId` take `slot`, giving up `pair` (the two practices of this pair, which move)? */
function receiveRefusal(w: TradeWorld, teamId: string, slot: TradeSlot, pair: readonly string[]): TradeRefusal | null {
  // Case 3: a landed record counts while the team doesn't hold the slot, an accepted one always (measureWithHandBacks).
  if (w.handBacks.some(h => h.slotId === slot.id && h.teamId === teamId && h.handedBack && (h.state === 'landed' || h.state === 'accepted'))) return 'handed_back';
  const season = w.liveSeason(teamId);
  // Fact 2, and a team already on the slot without a live practice there (/review 2026-11-29: its holder row would be
  // inserted twice; the step refuses the same).
  if (slot.teamIds.includes(teamId)) return 'leftover';
  if (w.practices.some(p => p.slotId === slot.id && p.teamId === teamId && p.programYearId === season)) return 'leftover';
  if (w.keptOut(teamId, slot)) return 'kept_out';
  if (w.busy(teamId).some(b => !pair.includes(b.id) && b.startMs < slot.endMs && b.endMs > slot.startMs)) return 'busy';
  return null;
}

/** Why one pair can't trade, with WHO and WHEN (Session 4C, the /review lead from 4B: a weekly trade's failing week is named
 *  in the accept's reason line): the team the refusal is about, and the start of the time it is about — for a side
 *  refusal the practice itself, for a receiving refusal the time that team would receive. */
export interface PairWhy { code: TradeRefusal; teamId: string | null; atMs: number | null }

export function pairWhy(w: TradeWorld, give: TradePractice, take: TradePractice): PairWhy | null {
  if (give.teamId === take.teamId) return { code: 'same_team', teamId: give.teamId, atMs: null };
  for (const p of [give, take]) {
    const r = sideRefusal(w, p);
    if (r) return { code: r, teamId: p.teamId, atMs: Date.parse(p.startsAt) };
  }
  const x = w.slots.get(give.slotId)!, y = w.slots.get(take.slotId)!;
  if (!likeForLike(x, y, w.billed)) return { code: 'not_like_for_like', teamId: null, atMs: x.startMs };
  const pair = [give.id, take.id];
  const g = receiveRefusal(w, give.teamId, y, pair);
  if (g) return { code: g, teamId: give.teamId, atMs: y.startMs };
  const t = receiveRefusal(w, take.teamId, x, pair);
  return t ? { code: t, teamId: take.teamId, atMs: x.startMs } : null;
}

/** ONE PAIR: `give` (the offering team's practice) for `take` (the asked team's). Null when it can trade. */
export function pairRefusal(w: TradeWorld, give: TradePractice, take: TradePractice): TradeRefusal | null {
  return pairWhy(w, give, take)?.code ?? null;
}

/** THE PICK LIST (Ask 2 A: only times that could trade): every other team's practice on the row that `give` could trade
 *  for, soonest first. T4: the caller shows each as its team's name, time and field only. */
export function tradeCandidates(w: TradeWorld, give: TradePractice): TradePractice[] {
  if (sideRefusal(w, give)) return [];
  return w.practices
    .filter(p => p.teamId !== give.teamId && p.status === 'scheduled' && w.slots.has(p.slotId) && pairRefusal(w, give, p) === null)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id));
}

/** Why the system ended an open trade (mig 567's `ended_reason`). */
export type TradeEndReason = 'lapsed' | 'club_changed' | 'switched_off';

export interface TradePair { week: number; give: TradePractice; take: TradePractice }
/** A week the weekly trade leaves out: no practice that week for one side (`missing`), or the pair can't trade, with the
 *  team the refusal is about (`pairWhy`; null for `missing` and a refusal about both). */
export interface TradeWeekLeftOut { week: number; day: string; reason: TradeRefusal | 'missing'; teamId: string | null }

/** A left-out week's reason as a coach reads it: `other_team` stands in for the other team's own business. */
export type TradeLeftOutReason = TradeRefusal | 'missing' | 'other_team';
/** Reasons that are the club's act, said the same to either team. */
const CLUB_SAID: ReadonlySet<TradeRefusal> = new Set(['unsent_change', 'not_as_sent', 'not_like_for_like']);

/**
 * T4 FOR A LEFT-OUT WEEK (/review, Session 4E): a coach reads why a week can't pair only where the reason is about their
 * own team or is the club's act; a reason about the OTHER team (its game that week, a hand-back, a money-back ask, another
 * offer, its season) reads `other_team`, so the preview never says what another team has on beyond its practices.
 */
export function leftOutForCoach(leftOut: readonly TradeWeekLeftOut[], teamId: string): { day: string; reason: TradeLeftOutReason }[] {
  return leftOut.map(w => ({
    day: w.day,
    reason: w.reason !== 'missing' && w.teamId && w.teamId !== teamId && !CLUB_SAID.has(w.reason) ? 'other_team' : w.reason,
  }));
}

/**
 * THE WEEKS OF A TRADE (Ask 1 A). `one`: the chosen pair. `weekly`: pair k is each team's live practice on the row at the
 * chosen practice's weekday and clock 7k days on, on the club's clock, from the chosen pair to the row's last slot. A week
 * where either side has a practice but the two can't pair is named and left out; a week where neither has one is no week
 * of the trade. Null when the chosen pair itself can't trade (its refusal says why).
 */
export function tradeWeeks(w: TradeWorld, give: TradePractice, take: TradePractice, cadence: TradeCadence):
  { ok: true; pairs: TradePair[]; leftOut: TradeWeekLeftOut[] } | { ok: false; refusal: TradeRefusal } {
  const first = pairRefusal(w, give, take);
  if (first) return { ok: false, refusal: first };
  const pairs: TradePair[] = [{ week: 0, give, take }];
  const leftOut: TradeWeekLeftOut[] = [];
  if (cadence === 'one') return { ok: true, pairs, leftOut };

  const at = (p: TradePractice) => utcToZonedInputs(p.startsAt);
  const g0 = at(give), t0 = at(take);
  const lastMs = Math.max(...[...w.slots.values()].map(s => s.startMs));
  const lastDay = utcToZonedInputs(new Date(lastMs).toISOString()).date;
  const onDay = (teamId: string, day: string, clock: string) => w.practices.find(p => {
    if (p.teamId !== teamId || p.status !== 'scheduled' || !w.slots.has(p.slotId)) return false;
    const z = at(p);
    return z.date === day && z.time === clock;
  });
  // Pairs already taken: no practice is in two weeks of one trade.
  const used = new Set([give.id, take.id]);
  for (let k = 1; ; k++) {
    const gDay = addCalendarDays(g0.date, 7 * k), tDay = addCalendarDays(t0.date, 7 * k);
    if (gDay > lastDay && tDay > lastDay) break;
    const g = onDay(give.teamId, gDay, g0.time), t = onDay(take.teamId, tDay, t0.time);
    if (!g && !t) continue;
    // The week's day is a day one of them practises (/review 2026-11-29: a missing side's day named a day with none).
    const day = !g ? tDay : !t ? gDay : gDay < tDay ? gDay : tDay;
    if (!g || !t || used.has(g.id) || used.has(t.id)) { leftOut.push({ week: k, day, reason: 'missing', teamId: null }); continue; }
    const why = pairWhy(w, g, t);
    if (why) { leftOut.push({ week: k, day, reason: why.code, teamId: why.teamId }); continue; }
    used.add(g.id); used.add(t.id);
    pairs.push({ week: k, give: g, take: t });
  }
  return { ok: true, pairs, leftOut };
}

/** The club days a weekly trade leaves out between its first week and its last, counted from one side's first day
 *  (`weeks`: the week numbers it does move, 0 the first). */
export function skippedDays(firstDay: string, weeks: readonly number[]): string[] {
  const moved = new Set(weeks);
  const last = Math.max(0, ...moved);
  const out: string[] = [];
  for (let k = 1; k < last; k++) if (!moved.has(k)) out.push(addCalendarDays(firstDay, 7 * k));
  return out;
}

/** The rows the offer records (mig 567 `club_schedule_trade_offer` p_rows): each pair's two practices, with each slot's
 *  number of teams and its figure. */
export function offerRows(w: TradeWorld, pairs: readonly TradePair[]) {
  return pairs.flatMap(({ week, give, take }) => ([['offered', give], ['asked', take]] as const).map(([side, p]) => {
    const s = w.slots.get(p.slotId)!;
    return {
      week, side, slotId: s.id, eventId: p.id,
      startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(),
      slotTeams: s.teamIds.length, pricedMinutes: s.pricedMinutes, cents: s.cents ?? 0,
    };
  }));
}

/** The holder edits a trade makes, as `rulesBrokenBy` (lib/club-schedule-rules-kept.ts) reads them, by slot id. */
export function tradeEdits(w: TradeWorld, pairs: readonly Pick<TradePair, 'give' | 'take'>[]): { slotId: string; teamIds: string[] }[] {
  const out: { slotId: string; teamIds: string[] }[] = [];
  for (const { give, take } of pairs) {
    const x = w.slots.get(give.slotId), y = w.slots.get(take.slotId);
    if (!x || !y) continue;
    out.push({ slotId: x.id, teamIds: x.teamIds.map(t => (t === give.teamId ? take.teamId : t)) });
    out.push({ slotId: y.id, teamIds: y.teamIds.map(t => (t === take.teamId ? give.teamId : t)) });
  }
  return out;
}

/**
 * THE CLUB'S NOTICE: THE RULES A TRADE BREAKS (T6; drawing tab 5 "Rules this trade breaks"). `rulesBrokenBy` words a break
 * as one team moved by the club; a trade moves two by their coaches' choice, so the notice says each break its own way —
 * the team, the teams the rule is about, how many days and from when. Working words until the stage's /marketing pass.
 * Empty when nothing breaks (the notice leaves the section out).
 */
export function tradeBreakLines(breaks: readonly RuleBreak[], nameOf: (teamId: string) => string, dayWords: (day: string) => string): string[] {
  const list = (ids: readonly string[]) => joinWithAnd(ids.map(nameOf));
  return breaks.map(b => {
    const times = [...b.times].sort((x, y) => x.day.localeCompare(y.day));
    const when = times.length === 1 ? `on ${dayWords(times[0].day)}` : `on ${times.length} days from ${dayWords(times[0].day)}`;
    return b.when === 'same'
      ? `${nameOf(b.teamId)} is no longer at the same time as ${list(b.others)} ${when}.`
      : `${nameOf(b.teamId)} is now at the same time as ${list(b.others)} ${when}, which a rule keeps apart.`;
  });
}

/** The slots a club change since the last send touches (Ask 4 A): every slot `diffAgainstSent` gains, loses or moves a
 *  team on. `practiceSlot` maps a practice id to its slot id. */
export function unsentSlotIds(diff: { moves: readonly { practiceId: string; toKey: string }[]; gains: readonly { key: string }[]; losses: readonly { practiceId: string }[] },
  slotIdOfKey: (key: string) => string | undefined, practiceSlot: (practiceId: string) => string | undefined): Set<string> {
  const out = new Set<string>();
  const add = (id: string | undefined) => { if (id) out.add(id); };
  for (const m of diff.moves) { add(practiceSlot(m.practiceId)); add(slotIdOfKey(m.toKey)); }
  for (const g of diff.gains) add(slotIdOfKey(g.key));
  for (const l of diff.losses) add(practiceSlot(l.practiceId));
  return out;
}

/** A team's other commitments from its events (any source), the end of one with none at `DEFAULT_BOOKING_MINUTES`. */
export const busyOf = (rows: readonly { id: string; starts_at: string; ends_at: string | null }[]): TeamBusy[] =>
  rows.map(r => ({ id: r.id, startMs: Date.parse(r.starts_at), endMs: endMsOf(r.starts_at, r.ends_at) }));
