/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * COACHES TRADE PRACTICES LIKE FOR LIKE — THE RULES (Club schedules Stage 4, Session 4B; plan
 * docs/projects/archive/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Stage 4 build prompt, Sessions 4B–4E": §2b T1–T9 and the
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
 *     of its own already on it (fact 2, /dba ruling 2; a give brings a CANCELLED one back instead), free at that time
 *     across everything on its schedule, and the field not kept for another group. A slot house league, a club event or nobody holds never trades (T8): only a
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

/**
 * THE THREE KINDS OF OFFER (Stage 5, the 5B–5E build prompt's rules): `like` — Stage 4's like for like; `uneven` — any
 * chosen pair that is not like for like (length, part, teams or price differ); `give` — one side empty, the asked team
 * gives nothing. There is no "ask for their practice with nothing back" (Ask 1 B).
 */
export type TradeKind = 'like' | 'uneven' | 'give';

/**
 * WHAT A COACH MAY OFFER OR ACCEPT HERE (Ask 3 A, Ask 8 A). `like`: the schedule's first switch (`coach_trades_on`);
 * `uneven` and `give`: the second, an add-on to the first (`readTradeSwitches`); `money`: the coach has the team's money
 * write, without which nothing that moves money is offered or accepted (they keep today's like-for-like list). Absent:
 * Stage 4's reading — like for like only, money allowed (a like-for-like pair moves none).
 */
export interface TradeAllow { like?: boolean; uneven?: boolean; give?: boolean; money?: boolean }
const allowOf = (a: TradeAllow = {}) => ({ like: a.like ?? true, uneven: a.uneven ?? false, give: a.give ?? false, money: a.money ?? true });

/** A schedule's two switches. `gives` (gives and uneven trades) is never on without `trades` (like for like). */
export interface TradeSwitches { trades: boolean; gives: boolean }

/**
 * THE SWITCHES AS THEY COUNT (owner 2026-12-01: the second switch is an ADD-ON to the first, so a club can never allow
 * uneven trades and gives while refusing even ones). Every read of a schedule row goes through here: a row that stores
 * gives on with trades off reads as both off.
 */
export function readTradeSwitches(row: { coach_trades_on?: boolean | null; coach_gives_on?: boolean | null } | null | undefined): TradeSwitches {
  const trades = !!row?.coach_trades_on;
  return { trades, gives: trades && !!row?.coach_gives_on };
}

/**
 * WHAT ONE FLIP SETS, in the order the steps run; null when it can't be made (gives while trades are off). `now`: the
 * switches as the page reads them. Trades off takes gives off with it, gives first, so a failure between the two never
 * leaves gives without trades. Trades coming on from off clears any stored gives, so the second never arrives on by
 * itself. Gives on sets gives only: it never writes trades, so it can't undo another admin's "off" made while it ran (a
 * row left with gives and no trades is switched off by the next sweep).
 */
export function tradeSwitchSteps(which: keyof TradeSwitches, on: boolean, now: TradeSwitches): [keyof TradeSwitches, boolean][] | null {
  if (which === 'trades') {
    if (!on) return [['gives', false], ['trades', false]];
    return now.trades ? [['trades', true]] : [['gives', false], ['trades', true]];
  }
  if (!on) return [['gives', false]];
  return now.trades ? [['gives', true]] : null;
}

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
  | 'busy'               // the receiving team has something else then (Ask 7 A)
  | 'kind_off'           // the club's switch for this kind of offer is off (Ask 8 A)
  | 'needs_money_access';// it would change what a team owes, and the coach can't change the team's money (Ask 3 A)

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

/** The practice still stands on its slot as the team was sent it (mig 567 `club_schedule_trade_row_stands`). `give`: a
 *  give also takes one its coach cancelled (mig 619, C1); a trade never does. */
function asSent(p: TradePractice, s: TradeSlot, give = false): boolean {
  return (p.status === 'scheduled' || (give && p.status === 'cancelled'))
    && Date.parse(p.startsAt) === s.startMs && p.endsAt !== null && Date.parse(p.endsAt) === s.endMs
    && (p.venueId ?? null) === s.venueId && (p.facilityId ?? null) === (s.facilityId ?? null)
    && s.teamIds.includes(p.teamId);
}

/** Can this practice be one side of a trade at all — the side its team gives? `give`: the side of a give, which may be a
 *  practice its coach cancelled (mig 619, C1: handed back or given, never traded). */
export function sideRefusal(w: TradeWorld, p: TradePractice, give = false): TradeRefusal | null {
  const s = w.slots.get(p.slotId);
  if (!s || !(p.status === 'scheduled' || (give && p.status === 'cancelled'))) return 'not_a_practice';
  if (s.startMs <= w.nowMs || Date.parse(p.startsAt) <= w.nowMs) return 'started';
  if (p.programYearId !== w.liveSeason(p.teamId)) return 'season_closed';
  if (!asSent(p, s, give)) return 'not_as_sent';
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

/** Can `teamId` take `slot`, giving up `pair` (the two practices of this pair, which move)? `give`: a give brings the
 *  receiving team's own CANCELLED practice on the slot back (mig 574, /dba ruling 3), so only a live one refuses it; a
 *  trade moves practices in place and refuses any (567's ruling 2). */
function receiveRefusal(w: TradeWorld, teamId: string, slot: TradeSlot, pair: readonly string[], give = false): TradeRefusal | null {
  // Case 3: a landed record counts while the team doesn't hold the slot, an accepted one always (measureWithHandBacks).
  if (w.handBacks.some(h => h.slotId === slot.id && h.teamId === teamId && h.handedBack && (h.state === 'landed' || h.state === 'accepted'))) return 'handed_back';
  const season = w.liveSeason(teamId);
  // Fact 2, and a team already on the slot without a live practice there (/review 2026-11-29: its holder row would be
  // inserted twice; the step refuses the same).
  if (slot.teamIds.includes(teamId)) return 'leftover';
  if (w.practices.some(p => p.slotId === slot.id && p.teamId === teamId && p.programYearId === season
    && !(give && p.status === 'cancelled'))) return 'leftover';
  if (w.keptOut(teamId, slot)) return 'kept_out';
  if (w.busy(teamId).some(b => !pair.includes(b.id) && b.startMs < slot.endMs && b.endMs > slot.startMs)) return 'busy';
  return null;
}

/** Why one pair can't trade, with WHO and WHEN (Session 4C, the /review lead from 4B: a weekly trade's failing week is named
 *  in the accept's reason line): the team the refusal is about, and the start of the time it is about — for a side
 *  refusal the practice itself, for a receiving refusal the time that team would receive. */
export interface PairWhy { code: TradeRefusal; teamId: string | null; atMs: number | null }

export function pairWhy(w: TradeWorld, give: TradePractice, take: TradePractice, allow?: TradeAllow): PairWhy | null {
  const a = allowOf(allow);
  if (give.teamId === take.teamId) return { code: 'same_team', teamId: give.teamId, atMs: null };
  for (const p of [give, take]) {
    const r = sideRefusal(w, p);
    if (r) return { code: r, teamId: p.teamId, atMs: Date.parse(p.startsAt) };
  }
  const x = w.slots.get(give.slotId)!, y = w.slots.get(take.slotId)!;
  if (likeForLike(x, y, w.billed)) {
    if (!a.like) return { code: 'kind_off', teamId: null, atMs: x.startMs };
  } else {
    if (!a.uneven) return { code: 'not_like_for_like', teamId: null, atMs: x.startMs };
    // An uneven pair on a billed schedule moves the difference (Ask 3 A: only with the team's money write).
    if (slotCentsOf(w, x) !== slotCentsOf(w, y) && !a.money) return { code: 'needs_money_access', teamId: null, atMs: x.startMs };
  }
  const pair = [give.id, take.id];
  const g = receiveRefusal(w, give.teamId, y, pair);
  if (g) return { code: g, teamId: give.teamId, atMs: y.startMs };
  const t = receiveRefusal(w, take.teamId, x, pair);
  return t ? { code: t, teamId: take.teamId, atMs: x.startMs } : null;
}

/** ONE PAIR: `give` (the offering team's practice) for `take` (the asked team's). Null when it can trade. */
export function pairRefusal(w: TradeWorld, give: TradePractice, take: TradePractice, allow?: TradeAllow): TradeRefusal | null {
  return pairWhy(w, give, take, allow)?.code ?? null;
}

/** A slot's figure for one of its teams, in cents, as the bill keeps it (0 on a schedule with no bill: nothing moves). */
const slotCentsOf = (w: TradeWorld, s: TradeSlot): number => (w.billed ? s.cents ?? 0 : 0);

/** The kind a chosen pair makes: like for like, else uneven. */
export const pairKind = (w: TradeWorld, give: TradePractice, take: TradePractice): 'like' | 'uneven' =>
  likeForLike(w.slots.get(give.slotId)!, w.slots.get(take.slotId)!, w.billed) ? 'like' : 'uneven';

/** THE PICK LIST (Ask 2 A: only times that could trade): every other team's practice on the row that `give` could trade
 *  for, soonest first, with the kind each would make. T4: the caller shows each as its team's name, time and field only
 *  (and, to a coach with the team's money access, the difference to their own bill). */
export function tradeCandidates(w: TradeWorld, give: TradePractice, allow?: TradeAllow): TradePractice[] {
  if (sideRefusal(w, give)) return [];
  return w.practices
    .filter(p => p.teamId !== give.teamId && p.status === 'scheduled' && w.slots.has(p.slotId) && pairRefusal(w, give, p, allow) === null)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || a.id.localeCompare(b.id));
}

/**
 * WHAT THE ASKED TEAM'S BILL GOES UP BY (signed; the offering team's goes down by the same — T2, "the same cents credited on
 * one side and billed on the other"). Each moved slot at its own figure at the bill's kept rate (`slotFigure`, read into
 * `TradeSlot.cents`; no second way to price a slot), netted across the offer's weeks. A give: everything given. 0 on a
 * schedule with no bill, and for like for like.
 */
export function askedPaysCents(w: TradeWorld, weeks: readonly { give: TradePractice; take?: TradePractice | null }[]): number {
  let n = 0;
  for (const { give, take } of weeks) {
    const x = w.slots.get(give.slotId);
    if (x) n += slotCentsOf(w, x);
    const y = take ? w.slots.get(take.slotId) : undefined;
    if (y) n -= slotCentsOf(w, y);
  }
  return n;
}

/**
 * THE OFFERED FIGURE (/review R3, ruled 2026-11-30, 1A "move the slightly smaller amount on both bills"). Each slot's
 * figure is rounded on its own while a team's share is rounded once, so a team giving away its whole share can come out a
 * cent or so past what it was billed less what it got back (P2's cap, `room`). Past it by no more than a cent for each
 * moved slot row, with room left, the offer carries the room instead (both bills the same cents; the rows keep each
 * slot's true figure). Anything larger stays as it is, and the step refuses it. Never more than billed. The step checks
 * the trim itself (mig 574).
 */
export function trimToRoom(askedPays: number, room: number, slotRows: number): number {
  const over = Math.abs(askedPays) - room;
  return room > 0 && over > 0 && over <= slotRows ? Math.sign(askedPays) * room : askedPays;
}

/** Why the system ended an open trade (mig 567's `ended_reason`). */
export type TradeEndReason = 'lapsed' | 'club_changed' | 'switched_off' | 'repriced';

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
export function tradeWeeks(w: TradeWorld, give: TradePractice, take: TradePractice, cadence: TradeCadence, allow?: TradeAllow):
  { ok: true; kind: 'like' | 'uneven'; pairs: TradePair[]; leftOut: TradeWeekLeftOut[] } | { ok: false; refusal: TradeRefusal } {
  const first = pairRefusal(w, give, take, allow);
  if (first) return { ok: false, refusal: first };
  // The chosen pair decides the kind. Picked from a like pair, Stage 4's rule (unalike weeks left out); picked from an
  // uneven pair, every week that passes the other checks is in it.
  const kind = pairKind(w, give, take);
  // Ask 3 A is judged on the offer's NET figure, so no week is refused for money on its own (see the end).
  const weekAllow: TradeAllow = kind === 'like' ? { like: true, uneven: false } : { like: true, uneven: true };
  const pairs: TradePair[] = [{ week: 0, give, take }];
  const leftOut: TradeWeekLeftOut[] = [];
  if (cadence === 'one') return { ok: true, kind, pairs, leftOut };

  const g0 = zonedAt(give), t0 = zonedAt(take);
  const lastDay = lastDayOf(w);
  const onDay = (teamId: string, day: string, clock: string) => practiceOnDay(w, teamId, day, clock);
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
    const why = pairWhy(w, g, t, weekAllow);
    if (why) { leftOut.push({ week: k, day, reason: why.code, teamId: why.teamId }); continue; }
    used.add(g.id); used.add(t.id);
    pairs.push({ week: k, give: g, take: t });
  }
  // Without the team's money write, weeks that TOGETHER would move money are cut to the ones that move none (the chosen
  // pair is one: it passed above). Weeks that differ but net to nothing all stay.
  if (!allowOf(allow).money && askedPaysCents(w, pairs) !== 0) {
    const moves = pairs.filter(p => askedPaysCents(w, [p]) !== 0);
    const cut: TradeWeekLeftOut[] = moves.map(p => ({ week: p.week, day: [zonedAt(p.give).date, zonedAt(p.take).date].sort()[0], reason: 'needs_money_access', teamId: null }));
    return { ok: true, kind, pairs: pairs.filter(p => !moves.includes(p)), leftOut: [...leftOut, ...cut].sort((a, b) => a.week - b.week) };
  }
  return { ok: true, kind, pairs, leftOut };
}

const zonedAt = (p: TradePractice) => utcToZonedInputs(p.startsAt);
/** The row's last slot's club day: a weekly offer runs to it. */
const lastDayOf = (w: TradeWorld) => utcToZonedInputs(new Date(Math.max(...[...w.slots.values()].map(s => s.startMs))).toISOString()).date;
/** A team's live practice on the row on a club day at a clock. `give`: a cancelled one too (mig 619, C1 — a weekly give takes
 *  the week its coach cancelled, as a weekly hand-back does; /review 2026-12-08). */
const practiceOnDay = (w: TradeWorld, teamId: string, day: string, clock: string, give = false) => w.practices.find(p => {
  if (p.teamId !== teamId || !(p.status === 'scheduled' || (give && p.status === 'cancelled')) || !w.slots.has(p.slotId)) return false;
  const z = zonedAt(p);
  return z.date === day && z.time === clock;
});

// ── GIVE A PRACTICE (Stage 5: one side empty) ───────────────────────────────────────────────────────────────────────

/** One week of a give: the giving team's practice that goes to the asked team. */
export interface GiveWeek { week: number; give: TradePractice }

/**
 * Why `toTeam` can't be given `give`, with WHO and WHEN (`pairWhy`'s shape). The side checks are the trade's (a future,
 * live practice as sent, no unsent change, no waiting ask, in no other offer); the taker is checked as a trade's
 * receiving team (not handed back and still paid for, nothing of its own already there, the field not kept for another
 * group, free then) and must have a running season (a team with none can't be billed or given a practice).
 */
export function giveWhy(w: TradeWorld, give: TradePractice, toTeam: string, allow?: TradeAllow): PairWhy | null {
  const a = allowOf(allow);
  if (!a.give) return { code: 'kind_off', teamId: null, atMs: null };
  if (give.teamId === toTeam) return { code: 'same_team', teamId: toTeam, atMs: null };
  const r = sideRefusal(w, give, true);
  if (r) return { code: r, teamId: give.teamId, atMs: Date.parse(give.startsAt) };
  const x = w.slots.get(give.slotId)!;
  if (!w.liveSeason(toTeam)) return { code: 'season_closed', teamId: toTeam, atMs: x.startMs };
  if (slotCentsOf(w, x) !== 0 && !a.money) return { code: 'needs_money_access', teamId: null, atMs: x.startMs };
  const g = receiveRefusal(w, toTeam, x, [give.id], true);
  return g ? { code: g, teamId: toTeam, atMs: x.startMs } : null;
}

/** THE GIVE'S TEAM LIST (drawing tab 2): of `teamIds` (the schedule's other teams), those that could take `give`, in the
 *  order given, and how many can't (the caption counts them; T4: never why). */
export function giveTeams(w: TradeWorld, give: TradePractice, teamIds: readonly string[], allow?: TradeAllow): { teams: string[]; cant: number } {
  const others = [...new Set(teamIds)].filter(t => t !== give.teamId);
  if (sideRefusal(w, give, true)) return { teams: [], cant: others.length };
  const teams = others.filter(t => giveWhy(w, give, t, allow) === null);
  return { teams, cant: others.length - teams.length };
}

/**
 * THE WEEKS OF A GIVE (Ask 1 A as for a trade). `one`: the chosen practice. `weekly`: the giving team's live practice on the
 * row at the chosen practice's weekday and clock 7k days on, to the row's last slot; a week where it has one that can't
 * go to `toTeam` is named and left out; a week where it has none is no week of the give.
 */
export function giveWeeks(w: TradeWorld, give: TradePractice, toTeam: string, cadence: TradeCadence, allow?: TradeAllow):
  { ok: true; gives: GiveWeek[]; leftOut: TradeWeekLeftOut[] } | { ok: false; refusal: TradeRefusal } {
  const first = giveWhy(w, give, toTeam, allow);
  if (first) return { ok: false, refusal: first.code };
  const gives: GiveWeek[] = [{ week: 0, give }];
  const leftOut: TradeWeekLeftOut[] = [];
  if (cadence === 'one') return { ok: true, gives, leftOut };
  const g0 = zonedAt(give), lastDay = lastDayOf(w);
  for (let k = 1; ; k++) {
    const day = addCalendarDays(g0.date, 7 * k);
    if (day > lastDay) break;
    const g = practiceOnDay(w, give.teamId, day, g0.time, true);
    if (!g) continue;
    const why = giveWhy(w, g, toTeam, allow);
    if (why) { leftOut.push({ week: k, day, reason: why.code, teamId: why.teamId }); continue; }
    gives.push({ week: k, give: g });
  }
  return { ok: true, gives, leftOut };
}

/** The rows a give's offer records: the giving team's practices only (no asked side). */
export function giveOfferRows(w: TradeWorld, gives: readonly GiveWeek[]) {
  return gives.map(({ week, give }) => {
    const s = w.slots.get(give.slotId)!;
    return {
      week, side: 'offered' as const, slotId: s.id, eventId: give.id,
      startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(),
      slotTeams: s.teamIds.length, pricedMinutes: s.pricedMinutes, cents: s.cents ?? 0,
    };
  });
}

/**
 * THE BILLED TEAM'S PAYMENTS (P1, ruled 2026-11-30, narrowing Ask 5 B): each practice it gains keeps the plan's date for
 * its day, as Send the changes dates a gain, and ONLY a date already passed moves to the next payment date still ahead —
 * none ahead: `today` + 14 days. Payments due the same day are one. `items` are the billed team's net cents per practice
 * it gains (an uneven week can net below zero: then the whole amount is one payment, on the first item's date). `total`
 * must be their sum and above 0. `cents`: what the payments add up to where the offer's figure was trimmed under that sum
 * (`trimToRoom`) — the excess comes off the last payment.
 */
export function tradeInstallments(items: readonly { day: string; cents: number }[], periods: readonly { due: string; from: string; until: string | null }[], today: string, cents?: number):
  { installmentNumber: number; amount: number; dueDate: string }[] {
  const total = items.reduce((n, i) => n + i.cents, 0);
  if (total <= 0 || !items.length) return [];
  const sorted = [...periods].sort((a, b) => a.due.localeCompare(b.due));
  const ahead = sorted.find(p => p.due >= today)?.due ?? addCalendarDays(today, 14);
  const dueFor = (day: string) => {
    const p = sorted.find(q => day >= q.from && (q.until === null || day < q.until)) ?? sorted[0];
    return !p || p.due < today ? ahead : p.due;
  };
  const byDue = new Map<string, number>();
  if (items.some(i => i.cents < 0)) {
    const first = [...items].sort((a, b) => a.day.localeCompare(b.day))[0];
    byDue.set(dueFor(first.day), total);
  } else {
    for (const i of items) if (i.cents > 0) byDue.set(dueFor(i.day), (byDue.get(dueFor(i.day)) ?? 0) + i.cents);
  }
  const dues = [...byDue].sort(([a], [b]) => a.localeCompare(b));
  let excess = cents === undefined ? 0 : total - cents;
  for (let i = dues.length - 1; i >= 0 && excess > 0; i--) {
    const off = Math.min(excess, dues[i][1]);
    dues[i] = [dues[i][0], dues[i][1] - off];
    excess -= off;
  }
  return dues.filter(([, c]) => c > 0).map(([dueDate, c], k) => ({ installmentNumber: k + 1, amount: c / 100, dueDate }));
}

/**
 * WHAT DIFFERS BETWEEN TWO TIMES OF AN UNEVEN TRADE ON A SCHEDULE WITH NO BILL (Session 5C drawing, tab 4): the other time's
 * length against yours (minutes, signed), its share of a field (`partFactor`: 1 a whole field), and how many teams share it.
 * Empty: they are alike. The words are the words file's (`differenceWords`).
 */
export function slotDifference(mine: TradeSlot, theirs: TradeSlot): { minutes: number; part: number | null; teams: number | null } {
  const minutes = Math.round(((theirs.endMs - theirs.startMs) - (mine.endMs - mine.startMs)) / 60_000);
  const part = partFactor(theirs.sectionMask) === partFactor(mine.sectionMask) ? null : partFactor(theirs.sectionMask);
  const teams = theirs.teamIds.length === mine.teamIds.length ? null : theirs.teamIds.length;
  return { minutes, part, teams };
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
