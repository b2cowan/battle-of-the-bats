/**
 * league-game-generator.ts — GENERATE GAMES, the match-ups (House League Stage 9d-2a, ruling 9d2·3 and its amendment, plan
 * HOUSE_LEAGUE_STAGE9_PLAN.md §0h; widened by Scheduling, end to end, Stage 3: rulings 3 and 4 of 2026-11-27 and the Stage 3
 * drawing's asks S3·1 to S3·10, all ruled A the same day — plan SCHEDULING_END_TO_END_PLAN.md §5 Stage 3, drawing
 * docs/projects/active/SCHEDULING_STAGE3_DRAWINGS.html). Client-safe, pure: the route plans AGAIN on the server from its
 * own read before it writes (it never trusts the client's games).
 *
 * ⚖ MATCH-UPS ONLY (9d2·3, amended): the input is the division's GAME TIME — the house-league slots a league admin gave it in
 * House league's time (`league_slot_uses` kind `games`, lib/league-time-server.ts). The generator never picks a day, a time
 * or a place the club did not allocate.
 *
 * THE QUESTIONS (ruling 3): games each, the first week, and at most how many games a team plays in one week.
 *   - GAMES EACH cycles the round robin (the circle method) and stops part-way through a pass: every team plays the same
 *     number (S3·5), so with an odd number of teams it is even, and each pair meets as evenly as the number allows (13 each
 *     with 6 teams: every pair 2 or 3 times). An odd division's part-pass is a ring (team i meets i+1 … i+k), each team at
 *     home in half of it. Today's "once" and "twice" are two of its values (n − 1 and 2(n − 1)).
 *   - THE FIRST WEEK leaves the earlier slots open. THE WEEKLY LIMIT (1, 2 or none) caps a team's games in one week.
 *   - Never twice in a day, unless the season's rule allows it (set in Schedule health); never two slots that overlap.
 * HOME AND AWAY: each pass balanced as before (`balanceEnds`), every other pass swapped (a pair meeting twice meets once at
 * each end), then evened across the season: a run of games is turned round wherever one team hosts two more than another it
 * can reach (`evenEnds`), so every team ends within one home game of its away games where the games allow.
 * THE ARRANGEMENT (S3·1, S3·2): week by week, the earliest unfinished round's games first, teams that sat out last week before
 * the rest; within a week each game takes the slot whose TIME (the clock, and the weekday and clock) and PLACE its teams have
 * had least — places are shared out the way start times are. A SEED changes the arrangement: seed 0 is the plain one (teams
 * by name, no jitter, what the step-2 counts read); any other seed shuffles the team order and the ties. The drafts are many
 * seeds, each scored by Schedule health, the three best that differ kept (lib/league-generate-drafts.ts).
 * Blocks: fewer than two teams; no games each; an odd number with an odd division; more games than slots; more games each
 * than the weekly limit allows; games that will not fit. Warns: a team twice in a day (where allowed), byes two weeks running.
 */
import { formatStoredDate, mondayOfDay } from './timezone.ts';
import { formatTime, formatTimeRange, pluralize, possessive } from './utils.ts';
import { dayWords } from './calendar-recipe.ts';
import { weekdayOne } from './permit-words.ts';
import { CLUB_SCREENS_WORDS } from './club-own-screens-words.ts';
import { seededRandom } from './house-league-draft.ts';
import { cutClock, cutSlot, pieceId } from './slot-cut.ts';
import { minutesToTime } from './schedule-conflict.ts';

/** One slot of a division's game time, its club day and clock already worked out in the club's zone. */
export interface GameTimeSlot {
  id: string;
  /** The club day (YYYY-MM-DD) and its weekday, 1 = Monday. */
  day: string;
  weekday: number;
  /** "18:00" on the club's clock. */
  start: string;
  end: string;
  /** The slot's instants (ISO): a game takes them whole. */
  startsAt: string;
  endsAt: string;
  /** The facility's name (the venue's when the slot is the venue itself), and its identity. A side of a split field is its
   *  own game time ("Field 1, side A"; Club schedules Stage 2). */
  place: string;
  placeKey: string;
  venueId: string;
  facilityId: string | null;
  /** The slot's part; absent on the whole field. The save writes the slot's own part (mig 552). */
  sectionMask?: number;
  /** A GAME PIECE (S8·GL1): the club's slot it is cut from, when `id` is the piece's own (`cutGameTime`). Absent on a whole
   *  slot, whose `id` is the slot's. The save and every link write the slot's (`slotOfPiece`). */
  slotId?: string;
}

/** The club's slot a game time slot is, or is cut from: what a game links to. */
export const slotOfPiece = (s: Pick<GameTimeSlot, 'id' | 'slotId'>) => s.slotId ?? s.id;

/** S8·GL4: the lengths Each game offers, in minutes; only those shorter than the division's longest slot are shown. */
export const GAME_MINUTE_CHOICES: readonly number[] = [30, 45, 60, 75, 90, 105, 120, 150, 180];

/**
 * THE CUT (S8·GL1, GL2, GL11): a division's game time as room for one game each — every slot cut on its own into games of
 * `minutes`, back to back from its start, the time left at its end left empty, a slot shorter than a game holding none.
 * The planner then places one game per piece and never looks inside one: everything it counts is in game slots. Null = the
 * whole slot: the list as it is, ids unchanged (today, and every division until it picks a length).
 */
export function cutGameTime(slots: readonly GameTimeSlot[], minutes: number | null): GameTimeSlot[] {
  if (minutes == null) return [...slots];
  return slots.flatMap(s => cutSlot(s, minutes).map(p => ({
    ...s, id: pieceId(s.id, p.offset), slotId: s.id, start: p.start, end: p.end, startsAt: p.startsAt, endsAt: p.endsAt,
  })));
}

/** The longest slot's minutes (0 with none; a slot with no end counts 0). */
export const longestMinutes = (slots: readonly { startsAt: string; endsAt?: string }[]) =>
  slots.reduce((n, s) => (s.endsAt ? Math.max(n, Math.round((Date.parse(s.endsAt) - Date.parse(s.startsAt)) / 60_000)) : n), 0);

/** The length games are cut to: the one asked for while some slot is longer than it (S8·GL4), else the whole slot (null).
 *  A saved length no slot can hold any more is never used (the window says so). */
export const fittingGameMinutes = (minutes: number | null | undefined, longest: number): number | null =>
  (minutes != null && Number.isInteger(minutes) && minutes >= 15 && minutes <= 240 && minutes < longest ? minutes : null);

export interface GameTeam { id: string; name: string }

/** At most this many games a team plays in one week; null = no limit (the drawing's "1 game at most" opens). */
export type WeekLimit = 1 | 2 | null;
export const WEEK_LIMITS: readonly WeekLimit[] = [1, 2, null];

/** The three questions (ruling 3). `firstWeek` is a Monday (YYYY-MM-DD); null = the game time's first week.
 *  `gameMinutes` (S8·GL3) is step 1's Each game, null = the whole slot: the route cuts the time with it BEFORE the planner,
 *  which never reads it. Absent = the division's saved length. */
export interface PlanChoice { gamesEach: number; firstWeek: string | null; weekLimit: WeekLimit; gameMinutes?: number | null }

/** One game the plan places: its slot, its teams, its round. `gameId` is a game it moves (Generate the rest). */
export interface PlannedGame {
  slotId: string;
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt: string;
  endsAt: string;
  round: number;
  gameId?: string;
}

export type PlanWarning =
  | { kind: 'twice_in_a_day'; teamId: string; day: string }
  | { kind: 'byes_back_to_back'; teamId: string; weeks: [string, string] };

export type PlanBlock =
  | { kind: 'teams' }
  /** Games each under one. */
  | { kind: 'none' }
  /** An odd division and an odd number: the even numbers either side that the time holds (0 when a side has none). */
  | { kind: 'odd'; teams: number; below: number; above: number }
  /** More games than slots: nothing is placed. `lastDay` is the game time's last day ("has 39 by Aug 24"). */
  | { kind: 'short'; needed: number; have: number; lastDay: string | null }
  /** More games each than the weeks allow at the weekly limit. */
  | { kind: 'weeks'; most: number; weeks: number; limit: 1 | 2 }
  /** Enough slots, but the teams' days leave some games nowhere to go: `placed` of `needed` fit. */
  | { kind: 'crowded'; needed: number; placed: number };

export interface GamePlan {
  /** Empty when blocked. */
  games: PlannedGame[];
  block: PlanBlock | null;
  warnings: PlanWarning[];
  /** Games the choice makes, and the slots from the first week on. */
  needed: number;
  slotCount: number;
  gamesEach: number;
  /** The fewest and most home games any team has. */
  home: { min: number; max: number };
  /** The placed games' first and last club days, and the weeks between them (inclusive). */
  firstDay: string | null;
  lastDay: string | null;
  weeks: number;
  /** The game time from the first week on: its first and last day. */
  span: { first: string; last: string } | null;
  /** The slots before the first week, which stay open, and their days. */
  before: { slots: number; days: string[] };
  /** The slots from the first week on that no game takes. */
  open: { slots: number; first: { day: string; start: string } | null; last: { day: string; start: string } | null };
  /** How often each pair meets, and how many opponents each team meets (of `of`). */
  meetings: { min: number; max: number };
  opponents: { min: number; max: number; of: number };
  /** Weeks a team sits out, of the weeks with games; `perWeek` when every week has the same number sitting out; `weekday`
   *  when every slot is on one weekday (a week is then said as that day: "each Saturday"). Null when nobody sits out. */
  sitOut: { min: number; max: number; weeks: number; perWeek: number | null; weekday: number | null; backToBack: boolean } | null;
  /** "One a week": every team plays in every week of the game time from the first week on, once. */
  oneAWeek: boolean;
}

const BYE = '__bye';
const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });
const overlaps = (a: Pick<GameTimeSlot, 'startsAt' | 'endsAt'>, b: Pick<GameTimeSlot, 'startsAt' | 'endsAt'>) =>
  Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt);

/** The circle method: rounds of [a, b] pairings, every team meeting every other once; a bye's pairing is left out. */
export function roundRobinRounds(teamIds: readonly string[]): [string, string][][] {
  if (teamIds.length < 2) return [];
  const teams = teamIds.length % 2 === 0 ? [...teamIds] : [...teamIds, BYE];
  const n = teams.length;
  const fixed = teams[0];
  const rotating = teams.slice(1);
  const rounds: [string, string][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs: [string, string][] = [];
    const opp = rotating[r % rotating.length];
    // The fixed team alternates ends round by round (it would otherwise be "home" all season).
    if (fixed !== BYE && opp !== BYE) pairs.push(r % 2 === 0 ? [fixed, opp] : [opp, fixed]);
    for (let i = 1; i < n / 2; i++) {
      const a = rotating[(r - i + rotating.length) % rotating.length];
      const b = rotating[(r + i) % rotating.length];
      if (a !== BYE && b !== BYE) pairs.push([a, b]);
    }
    rounds.push(pairs);
  }
  return rounds;
}

/**
 * Home and away for one time through, every team within one home game of every other (a greedy "fewer so far hosts" left
 * 9 teams at 3 to 5). The teams sit in a ring of an odd size m (the last team stands aside when the count is even): each
 * hosts the next (m − 1) / 2 round the ring, so each hosts exactly (m − 1) / 2. The team aside hosts every other ring team
 * from the first, so it and the ring's teams end on n / 2 − 1 or n / 2.
 */
function balanceEnds(rounds: [string, string][][], teamIds: readonly string[]): [string, string][][] {
  const index = new Map(teamIds.map((id, i) => [id, i]));
  const m = teamIds.length % 2 === 1 ? teamIds.length : teamIds.length - 1;
  const hosts = (a: number, b: number) => {
    if (a === m) return b % 2 === 0;
    if (b === m) return a % 2 === 1;
    return (b - a + m) % m <= (m - 1) / 2;
  };
  return rounds.map(pairs => pairs.map(([a, b]) => (hosts(index.get(a)!, index.get(b)!) ? [a, b] : [b, a]) as [string, string]));
}

/** A game to place: its two ends, its round (the earliest unfinished round goes first), and the game it moves, if any. */
export interface PlanItem { home: string; away: string; round: number; gameId?: string }

/**
 * Every match-up for games each (the header's "games each"): whole passes of the round robin, every other one swapped, then
 * part of one more. Even teams: the pass's first rounds. Odd teams: a ring, team i meeting the next k round it (k = half the
 * games left), all in one round so the weeks decide who sits out. Then evened across the season (`evenEnds`).
 */
export function matchups(teamIds: readonly string[], gamesEach: number): PlanItem[] {
  const n = teamIds.length;
  if (n < 2 || gamesEach < 1) return [];
  const base = balanceEnds(roundRobinRounds(teamIds), teamIds);
  const per = n - 1;
  const passes = Math.floor(gamesEach / per);
  const rest = gamesEach - passes * per;
  const items: PlanItem[] = [];
  let round = 0;
  const push = (h: string, a: string, swap: boolean) => items.push(swap ? { home: a, away: h, round } : { home: h, away: a, round });
  for (let p = 0; p < passes; p++) {
    for (const r of base) { for (const [h, a] of r) push(h, a, p % 2 === 1); round++; }
  }
  if (rest) {
    if (n % 2 === 0) {
      for (const r of base.slice(0, rest)) { for (const [h, a] of r) push(h, a, passes % 2 === 1); round++; }
    } else {
      for (let k = 1; k <= rest / 2; k++) for (let i = 0; i < n; i++) push(teamIds[i], teamIds[(i + k) % n], passes % 2 === 1);
    }
  }
  evenEnds(items, teamIds);
  return items;
}

/**
 * Home and away across the season: while some team hosts at least three more (home minus away) than a team it reaches by a
 * run of games it hosts, turn that run round (each team on the way keeps its count; the two ends move two each). Every
 * improvement lowers the sum of squares, so it stops, and where the games connect the teams every team ends within one.
 */
function evenEnds(items: PlanItem[], teamIds: readonly string[]): void {
  const d = new Map(teamIds.map(t => [t, 0]));
  for (const g of items) { d.set(g.home, d.get(g.home)! + 1); d.set(g.away, d.get(g.away)! - 1); }
  for (let guard = 0; guard < items.length * teamIds.length; guard++) {
    let turned = false;
    const low = Math.min(...d.values());
    for (const s of [...teamIds].sort((a, b) => d.get(b)! - d.get(a)!)) {
      if (d.get(s)! - low < 3) break;
      // Breadth first along the games each team on the way hosts.
      const via = new Map<string, number>([[s, -1]]);
      const queue = [s];
      let end = '';
      while (queue.length && !end) {
        const u = queue.shift()!;
        for (let i = 0; i < items.length && !end; i++) {
          const g = items[i];
          if (g.home !== u || via.has(g.away)) continue;
          via.set(g.away, i);
          if (d.get(s)! - d.get(g.away)! >= 3) end = g.away; else queue.push(g.away);
        }
      }
      if (!end) continue;
      for (let at: string = end; at !== s;) {
        const g = items[via.get(at)!];
        [g.home, g.away] = [g.away, g.home];
        at = g.away;
      }
      d.set(s, d.get(s)! - 2);
      d.set(end, d.get(end)! + 2);
      turned = true;
      break;
    }
    if (!turned) return;
  }
}

/** A game as the two team checks read it: its teams and its club day. */
export interface DatedGame { homeTeamId: string; awayTeamId: string; day: string }

/** A team on twice in one day: once per team and day. (The generator and Schedule health ask the same question.) */
export function twiceInADay(teamIds: readonly string[], games: readonly DatedGame[]): Extract<PlanWarning, { kind: 'twice_in_a_day' }>[] {
  const count = new Map<string, number>();
  for (const g of games) for (const t of [g.homeTeamId, g.awayTeamId]) count.set(`${t}|${g.day}`, (count.get(`${t}|${g.day}`) ?? 0) + 1);
  const days = [...new Set(games.map(g => g.day))].sort();
  return teamIds.flatMap(t => days.filter(d => (count.get(`${t}|${d}`) ?? 0) > 1).map(day => ({ kind: 'twice_in_a_day' as const, teamId: t, day })));
}

/**
 * Byes two weeks running: a bye is a week with the division's games that a team has none of; two such weeks one after the
 * other (of the weeks with games) is said once per team, with the two weeks' Mondays.
 */
export function byesBackToBack(teamIds: readonly string[], games: readonly DatedGame[]): Extract<PlanWarning, { kind: 'byes_back_to_back' }>[] {
  const weeks = [...new Set(games.map(g => mondayOfDay(g.day)))].sort();
  const plays = new Set(games.flatMap(g => { const w = mondayOfDay(g.day); return [`${g.homeTeamId}|${w}`, `${g.awayTeamId}|${w}`]; }));
  const out: Extract<PlanWarning, { kind: 'byes_back_to_back' }>[] = [];
  for (const t of teamIds) {
    for (let i = 1; i < weeks.length; i++) {
      if (!plays.has(`${t}|${weeks[i - 1]}`) && !plays.has(`${t}|${weeks[i]}`)) {
        out.push({ kind: 'byes_back_to_back', teamId: t, weeks: [weeks[i - 1], weeks[i]] });
        break;
      }
    }
  }
  return out;
}

/** A game already on the schedule, as the arrangement counts it (Generate the rest: the season around the new games). */
export interface PlacedGame { homeTeamId: string; awayTeamId: string; day: string; weekday: number; start: string; startsAt: string; endsAt: string; placeKey: string }

/** How hard a week's arrangement looks before taking the best it found. */
const ASSIGN_NODES = 4000;

/**
 * THE ARRANGEMENT (the header says how): the items into the slots, week by week, around `prior` games, the earliest
 * unfinished round first. Generate the rest gives every item round 0, so there every item is equal.
 * The same seed gives the same arrangement (mulberry32, `seededRandom`); seed 0 draws nothing that changes it.
 */
export function arrange(p: {
  slots: readonly GameTimeSlot[];
  items: readonly PlanItem[];
  prior?: readonly PlacedGame[];
  weekLimit: WeekLimit;
  twiceInADayAllowed: boolean;
  seed: number;
}): { placed: { item: PlanItem; slot: GameTimeSlot }[]; left: PlanItem[] } {
  const rnd = seededRandom(p.seed);
  const jitter = p.seed ? 1.5 : 0;
  const weeks = new Map<string, GameTimeSlot[]>();
  for (const s of [...p.slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || byName(a.place, b.place) || a.id.localeCompare(b.id))) {
    const w = mondayOfDay(s.day);
    const list = weeks.get(w);
    if (list) list.push(s); else weeks.set(w, [s]);
  }
  const weekKeys = [...weeks.keys()].sort();

  const n = new Map<string, number>();
  const bump = (k: string) => n.set(k, (n.get(k) ?? 0) + 1);
  const get = (k: string) => n.get(k) ?? 0;
  const onDay = new Map<string, Pick<GameTimeSlot, 'startsAt' | 'endsAt'>[]>();
  const lastWeek = new Map<string, number>();
  const take = (t: string, s: Pick<PlacedGame, 'day' | 'weekday' | 'start' | 'startsAt' | 'endsAt' | 'placeKey'>, weekIndex: number | null) => {
    bump(`w|${t}|${mondayOfDay(s.day)}`);
    bump(`c|${t}|${s.start}`);
    bump(`wc|${t}|${s.weekday}|${s.start}`);
    bump(`p|${t}|${s.placeKey}`);
    const k = `${t}|${s.day}`;
    onDay.set(k, [...(onDay.get(k) ?? []), s]);
    if (weekIndex != null) lastWeek.set(t, weekIndex);
  };
  for (const g of p.prior ?? []) { take(g.homeTeamId, g, null); take(g.awayTeamId, g, null); }

  // The items in order: by round, the ties shuffled by the seed (seed 0 keeps the order made).
  let pending = p.items.map((item, i) => ({ item, i, r: p.seed ? rnd() : i }))
    .sort((a, b) => a.item.round - b.item.round || a.r - b.r).map(x => x.item);
  const placed: { item: PlanItem; slot: GameTimeSlot }[] = [];
  const teamsOf = (it: PlanItem) => [it.home, it.away];
  const weekRoom = (t: string, week: string, extra: number) => p.weekLimit == null || get(`w|${t}|${week}`) + extra < p.weekLimit;
  /** The team has no game that day (or, where twice in a day is allowed, none that overlaps): its placed games and `also`.
   *  Builds no lists: the arrangement asks this many thousands of times a week. */
  const freeIn = (t: string, slot: GameTimeSlot, also: readonly { item: PlanItem; slot: GameTimeSlot }[]) => {
    const clashes = (s: Pick<GameTimeSlot, 'startsAt' | 'endsAt'>) => !p.twiceInADayAllowed || overlaps(s, slot);
    for (const s of onDay.get(`${t}|${slot.day}`) ?? []) if (clashes(s)) return false;
    for (const x of also) if (x.slot.day === slot.day && (x.item.home === t || x.item.away === t) && clashes(x.slot)) return false;
    return true;
  };
  const fits = (it: PlanItem, slot: GameTimeSlot, also: readonly { item: PlanItem; slot: GameTimeSlot }[]) =>
    freeIn(it.home, slot, also) && freeIn(it.away, slot, also);
  const cost = (it: PlanItem, s: GameTimeSlot) =>
    teamsOf(it).reduce((c, t) => c + 3 * get(`c|${t}|${s.start}`) + get(`wc|${t}|${s.weekday}|${s.start}`) + 2 * get(`p|${t}|${s.placeKey}`), 0)
    + rnd() * jitter;

  weekKeys.forEach((week, wi) => {
    const ws = weeks.get(week)!;
    if (!pending.length) return;
    // 1. The week's games: the earliest round's first (and the next round's, so a short round still fills the week), teams
    //    that sat out last week before the rest, no team past the weekly limit.
    const low = Math.min(...pending.map(x => x.round));
    const pool = pending.filter(x => x.round <= low + 1);
    // Sat out last week: no game in the week before (games already on the schedule count; a team yet to play counts too).
    const rested = (t: string) => (wi > 0 && get(`w|${t}|${weekKeys[wi - 1]}`) === 0 ? 1 : 0);
    const order = pool.map((item, i) => ({ item, i, rest: rested(item.home) + rested(item.away) }))
      .sort((a, b) => a.item.round - b.item.round || b.rest - a.rest || a.i - b.i).map(x => x.item);
    const chosen: PlanItem[] = [];
    const inWeek = (t: string) => chosen.filter(c => c.home === t || c.away === t).length;
    for (const it of order) {
      if (chosen.length >= ws.length) break;
      if (teamsOf(it).every(t => weekRoom(t, week, inWeek(t)))) chosen.push(it);
    }
    // 2. Each chosen game a slot: the cheapest arrangement found (most constrained game first), a game that fits nowhere
    //    left for a later week.
    //    Each game's slots and their costs are worked out once for the week: nothing the walk does changes them (the counts
    //    move only when the week is placed), so the walk checks only the slots used and the games it has placed.
    const choices = chosen.map(it => ({
      it, options: ws.filter(s => fits(it, s, [])).map(s => ({ s, c: cost(it, s) })).sort((a, b) => a.c - b.c),
    })).sort((a, b) => a.options.length - b.options.length);
    const byConstraint = choices.map(x => x.it);
    const clear = (it: PlanItem, slot: GameTimeSlot, list: readonly { item: PlanItem; slot: GameTimeSlot }[]) => {
      for (const x of list) {
        if (x.slot.day !== slot.day || (x.item.home !== it.home && x.item.away !== it.home && x.item.home !== it.away && x.item.away !== it.away)) continue;
        if (!p.twiceInADayAllowed || overlaps(x.slot, slot)) return false;
      }
      return true;
    };
    let best: { list: { item: PlanItem; slot: GameTimeSlot }[]; cost: number } = { list: [], cost: Infinity };
    let nodes = 0;
    const walk = (k: number, used: Set<string>, list: { item: PlanItem; slot: GameTimeSlot }[], c: number) => {
      if (++nodes > ASSIGN_NODES) return;
      if (list.length > best.list.length || (list.length === best.list.length && c < best.cost)) best = { list: [...list], cost: c };
      // Nothing below can beat the best: too few games left to place more, or no more and already as dear (costs only add).
      const most = list.length + (byConstraint.length - k);
      if (k === byConstraint.length || most < best.list.length || (most === best.list.length && c >= best.cost)) return;
      const it = byConstraint[k];
      for (const o of choices[k].options) {
        if (used.has(o.s.id) || !clear(it, o.s, list)) continue;
        used.add(o.s.id);
        list.push({ item: it, slot: o.s });
        walk(k + 1, used, list, c + o.c);
        list.pop();
        used.delete(o.s.id);
      }
      if (list.length + (byConstraint.length - k - 1) >= best.list.length) walk(k + 1, used, list, c);
    };
    walk(0, new Set(), [], 0);
    const week_ = [...best.list];
    // 3. A slot still empty takes any game still to place that fits it and the weekly limit.
    for (const s of ws) {
      if (week_.some(x => x.slot.id === s.id)) continue;
      const left = pending.filter(it => !week_.some(x => x.item === it));
      const ok = left.filter(it => teamsOf(it).every(t => weekRoom(t, week, week_.filter(x => teamsOf(x.item).includes(t)).length)) && fits(it, s, week_));
      if (!ok.length) continue;
      const lowest = Math.min(...ok.map(it => it.round));
      const pick = ok.filter(it => it.round === lowest).reduce((a, b) => (cost(b, s) < cost(a, s) ? b : a));
      week_.push({ item: pick, slot: s });
    }
    for (const x of week_) {
      for (const t of teamsOf(x.item)) take(t, x.slot, wi);
      placed.push(x);
    }
    const done = new Set(week_.map(x => x.item));
    pending = pending.filter(it => !done.has(it));
  });
  return { placed, left: pending };
}

/** The Mondays of the weeks holding these slots, in order. */
export const weeksOf = (slots: readonly Pick<GameTimeSlot, 'day'>[]) => [...new Set(slots.map(s => mondayOfDay(s.day)))].sort();

/**
 * The even numbers to offer in place of an odd one, only ones the time holds (0: none on that side): the nearest below,
 * which for a number far too big is some way down, and the next above. An even number never comes back here.
 */
function evenAround(p: Parameters<typeof planGames>[0], g: number) {
  const fits = (gamesEach: number) => !planGames({ ...p, gamesEach, seed: 0 }).block;
  let below = g - 1;
  while (below >= 2 && !fits(below)) below -= 2;
  return { below: below >= 2 ? below : 0, above: fits(g + 1) ? g + 1 : 0 };
}

/** THE PLAN: a division's games over its game time for one choice and one seed (the header says how). */
export function planGames(p: PlanChoice & {
  slots: readonly GameTimeSlot[];
  teams: readonly GameTeam[];
  /** The season's rule (Schedule health's "A team can play twice in a day"). */
  twiceInADayAllowed?: boolean;
  seed?: number;
}): GamePlan {
  const seed = p.seed ?? 0;
  const rnd = seededRandom(seed ^ 0x5bd1e995);
  const named = [...p.teams].sort((a, b) => byName(a.name, b.name) || a.id.localeCompare(b.id));
  // Seed 0 keeps the teams by name; another seed shuffles them (the circle then pairs them in another order).
  const teams = seed ? named.map(t => ({ t, r: rnd() })).sort((a, b) => a.r - b.r).map(x => x.t) : named;
  const ids = teams.map(t => t.id);
  const all = [...p.slots].sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id));
  const firstWeek = p.firstWeek ?? (all[0] ? mondayOfDay(all[0].day) : null);
  const slots = firstWeek ? all.filter(s => mondayOfDay(s.day) >= firstWeek) : all;
  const beforeSlots = all.filter(s => !slots.includes(s));
  const g = Math.floor(p.gamesEach);
  const needed = ids.length >= 2 && g >= 1 ? (ids.length * g) / 2 : 0;
  const empty: Omit<GamePlan, 'block'> = {
    games: [], warnings: [], needed: Number.isInteger(needed) ? needed : Math.ceil(needed), slotCount: slots.length, gamesEach: g,
    home: { min: 0, max: 0 }, firstDay: null, lastDay: null, weeks: 0,
    span: slots.length ? { first: slots[0].day, last: slots[slots.length - 1].day } : null,
    before: { slots: beforeSlots.length, days: [...new Set(beforeSlots.map(s => s.day))] },
    open: { slots: slots.length, first: null, last: null },
    meetings: { min: 0, max: 0 }, opponents: { min: 0, max: 0, of: Math.max(0, ids.length - 1) }, sitOut: null, oneAWeek: false,
  };
  if (ids.length < 2) return { ...empty, block: { kind: 'teams' } };
  if (g < 1) return { ...empty, block: { kind: 'none' } };
  if (ids.length % 2 === 1 && g % 2 === 1) return { ...empty, block: { kind: 'odd', teams: ids.length, ...evenAround(p, g) } };
  if (needed > slots.length) {
    return { ...empty, block: { kind: 'short', needed, have: slots.length, lastDay: slots.length ? slots[slots.length - 1].day : null } };
  }
  const weekList = weeksOf(slots);
  if (p.weekLimit != null && g > weekList.length * p.weekLimit) {
    const most = weekList.length * p.weekLimit;
    return { ...empty, block: { kind: 'weeks', most: ids.length % 2 === 1 && most % 2 === 1 ? most - 1 : most, weeks: weekList.length, limit: p.weekLimit } };
  }

  const items = matchups(ids, g);
  const { placed, left } = arrange({
    slots, items, weekLimit: p.weekLimit, twiceInADayAllowed: !!p.twiceInADayAllowed, seed,
  });
  if (left.length) return { ...empty, block: { kind: 'crowded', needed, placed: placed.length } };

  const games: PlannedGame[] = placed
    .map(({ item, slot }) => ({ slotId: slot.id, homeTeamId: item.home, awayTeamId: item.away, scheduledAt: slot.startsAt, endsAt: slot.endsAt, round: item.round + 1 }))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt) || a.slotId.localeCompare(b.slotId));
  return { ...describe(games, slots, ids, g), block: null, before: empty.before, span: empty.span };
}

/** What a placed plan says (the step-2 lines and the check's facts). */
function describe(games: PlannedGame[], slots: readonly GameTimeSlot[], ids: readonly string[], gamesEach: number): Omit<GamePlan, 'block' | 'before' | 'span'> {
  const slotOf = new Map(slots.map(s => [s.id, s]));
  const days = games.map(x => slotOf.get(x.slotId)!.day);
  const firstDay = days[0] ?? null, lastDay = days[days.length - 1] ?? null;
  const weeks = firstDay && lastDay
    ? Math.round((Date.parse(`${mondayOfDay(lastDay)}T00:00:00Z`) - Date.parse(`${mondayOfDay(firstDay)}T00:00:00Z`)) / (7 * 86_400_000)) + 1 : 0;
  const homeCount = new Map(ids.map(t => [t, 0]));
  for (const x of games) homeCount.set(x.homeTeamId, (homeCount.get(x.homeTeamId) ?? 0) + 1);
  const homes = [...homeCount.values()];

  const pk = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const pairs = new Map<string, number>();
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.set(pk(ids[i], ids[j]), 0);
  for (const x of games) {
    const k = pk(x.homeTeamId, x.awayTeamId);
    if (pairs.has(k)) pairs.set(k, pairs.get(k)! + 1);
  }
  const meet = [...pairs.values()];
  const met = ids.map(t => ids.filter(o => o !== t && pairs.get(pk(t, o))! > 0).length);

  const dated = games.map(x => ({ homeTeamId: x.homeTeamId, awayTeamId: x.awayTeamId, day: slotOf.get(x.slotId)!.day }));
  const gameWeeks = weeksOf(dated);
  const played = new Map(ids.map(t => [t, new Set<string>()]));
  for (const x of dated) for (const t of [x.homeTeamId, x.awayTeamId]) played.get(t)?.add(mondayOfDay(x.day));
  const out = ids.map(t => gameWeeks.length - played.get(t)!.size);
  const perWeekList = gameWeeks.map(w => ids.filter(t => !played.get(t)!.has(w)).length);
  const weekdays = new Set(slots.map(s => s.weekday));
  const warnings: PlanWarning[] = [...twiceInADay(ids, dated), ...byesBackToBack(ids, dated)];
  const sitOut = Math.max(0, ...out) > 0 ? {
    min: Math.min(...out), max: Math.max(...out), weeks: gameWeeks.length,
    // The same number every week, the last aside (a season that ends part-way through a round: U10's last Saturday).
    perWeek: new Set(perWeekList.slice(0, -1)).size === 1 && perWeekList[perWeekList.length - 1] >= perWeekList[0] ? perWeekList[0] : null,
    weekday: weekdays.size === 1 ? [...weekdays][0] : null,
    backToBack: warnings.some(w => w.kind === 'byes_back_to_back'),
  } : null;
  const used = new Set(games.map(x => x.slotId));
  const open = slots.filter(s => !used.has(s.id));
  const timeWeeks = weeksOf(slots);
  const onePerWeek = ids.every(t => {
    const c = new Map<string, number>();
    for (const x of dated) if (x.homeTeamId === t || x.awayTeamId === t) c.set(mondayOfDay(x.day), (c.get(mondayOfDay(x.day)) ?? 0) + 1);
    return timeWeeks.every(w => c.get(w) === 1);
  });
  return {
    games, warnings, needed: games.length, slotCount: slots.length, gamesEach,
    home: { min: Math.min(...homes), max: Math.max(...homes) }, firstDay, lastDay, weeks,
    open: {
      slots: open.length,
      first: open[0] ? { day: open[0].day, start: open[0].start } : null,
      last: open.length ? { day: open[open.length - 1].day, start: open[open.length - 1].start } : null,
    },
    meetings: { min: Math.min(...meet), max: Math.max(...meet) },
    opponents: { min: Math.min(...met), max: Math.max(...met), of: ids.length - 1 },
    sitOut, oneAWeek: onePerWeek,
  };
}

// ── STEP 2's CHOICES (S3·3, S3·4, S3·5) ───────────────────────────────────────────────────────────────────────────────

/** One games-each choice step 2 offers: every team once, twice, all the time holds ("one a week" when it is). */
export interface GamesEachChoice { gamesEach: number; kind: 'once' | 'twice' | 'all' | 'week' }

/** The most games each the time holds for these questions (the plain arrangement placing them all), 0 for none. */
export function mostGamesEach(p: Omit<PlanChoice, 'gamesEach'> & { slots: readonly GameTimeSlot[]; teams: readonly GameTeam[]; twiceInADayAllowed?: boolean }): number {
  const n = p.teams.length;
  if (n < 2) return 0;
  const from = p.firstWeek ? p.slots.filter(s => mondayOfDay(s.day) >= p.firstWeek!) : p.slots;
  let top = Math.floor((2 * from.length) / n);
  if (p.weekLimit != null) top = Math.min(top, weeksOf(from).length * p.weekLimit);
  for (let g = top; g >= 1; g--) {
    if (n % 2 === 1 && g % 2 === 1) continue;
    if (!planGames({ ...p, gamesEach: g }).block) return g;
  }
  return 0;
}

/**
 * Step 2's games-each choices, fewest first (S3·4: only what fits, all the time holds included even when it is fewer than every
 * team once), and the first of once and twice that does NOT fit, for the line that says what it would need.
 */
/** What the bigger choice would need (S3·4), and why the time doesn't hold it. */
export type BiggerNeeds = { kind: 'once' | 'twice'; gamesEach: number; slots: number }
  & ({ why: 'slots' } | { why: 'crowded'; fit: number } | { why: 'weeks'; fit: number; limit: 1 | 2 });

export function gamesEachChoices(p: Omit<PlanChoice, 'gamesEach'> & { slots: readonly GameTimeSlot[]; teams: readonly GameTeam[]; twiceInADayAllowed?: boolean }): {
  choices: GamesEachChoice[]; most: number; needs: BiggerNeeds | null;
} {
  const n = p.teams.length;
  const most = mostGamesEach(p);
  const choices: GamesEachChoice[] = [];
  let needs: BiggerNeeds | null = null;
  for (const [kind, g] of [['once', n - 1], ['twice', 2 * (n - 1)]] as const) {
    if (g < 1) continue;
    if (g <= most && !planGames({ ...p, gamesEach: g }).block) {
      if (g < most) choices.push({ gamesEach: g, kind });
    } else if (!needs) {
      // Why it doesn't fit, so the line says the real reason: too few slots, two games in a day, or the weekly limit.
      const block = planGames({ ...p, gamesEach: g }).block;
      needs = block?.kind === 'crowded' ? { kind, gamesEach: g, slots: (n * g) / 2, why: 'crowded', fit: block.placed }
        : block?.kind === 'weeks' ? { kind, gamesEach: g, slots: (n * g) / 2, why: 'weeks', fit: block.most, limit: block.limit }
          : { kind, gamesEach: g, slots: (n * g) / 2, why: 'slots' };
    }
  }
  if (most > 0) {
    const once = n - 1, twice = 2 * (n - 1);
    const plan = planGames({ ...p, gamesEach: most });
    choices.push({ gamesEach: most, kind: most === once ? 'once' : most === twice ? 'twice' : plan.oneAWeek ? 'week' : 'all' });
  }
  return { choices, most, needs };
}

/** Where step 2 opens (S3·3): the division's plan when it has one, else all the time holds. */
export const openingGamesEach = (plan: number | null, most: number) => (plan != null && plan > 0 ? plan : most);

// ── THE WINDOW AND THE ROUTE ────────────────────────────────────────────────────────────────────────────────────────────

/** A plan as the window reads it (its games stay on the server until the drafts). */
export type PlanSummary = Omit<GamePlan, 'games' | 'warnings'> & { placed: number };
export function summaryOf(p: GamePlan): PlanSummary {
  const rest: Partial<GamePlan> = { ...p };
  delete rest.games;
  delete rest.warnings;
  return { ...(rest as Omit<GamePlan, 'games' | 'warnings'>), placed: p.games.length };
}

/** A week First games offers: its Monday, and the first day in it the game time holds (the drawing's "Week of Jun 1"). */
export interface FirstWeek { monday: string; day: string }
export function firstWeeksOf(slots: readonly GameTimeSlot[]): FirstWeek[] {
  const out = new Map<string, string>();
  for (const s of [...slots].sort((a, b) => a.day.localeCompare(b.day))) if (!out.has(mondayOfDay(s.day))) out.set(mondayOfDay(s.day), s.day);
  return [...out].map(([monday, day]) => ({ monday, day }));
}

/** Step 2's read (`step: 'plan'`): the choices and the chosen plan, from the same read as the drafts. */
export interface GeneratePlanReply {
  choice: PlanChoice;
  choices: GamesEachChoice[];
  most: number;
  needs: BiggerNeeds | null;
  weeks: FirstWeek[];
  plan: PlanSummary;
  /** The division's games per team, set in Schedule health (or by a saved draft); null when none. */
  divisionPlan: number | null;
}

// ── STEP 1's EACH GAME (S8·GL2 to GL4, GL7) ─────────────────────────────────────────────────────────────────────────────

/** One of a division's slots a week as step 1 lists it (House league's time's part): its clock, and how many such slots in all. */
export interface GameLengthPart { start: string; end: string; slots: number }
/** One row of step 1's list: its slots a week. */
export interface GameLengthRow { key: string; parts: readonly GameLengthPart[] }

/** What Each game makes of the rows: game slots a week per row, in all, the choices, and the line beside the field. */
export interface GameLengthFacts {
  aWeek: Map<string, number>;
  inAll: number;
  /** The lengths offered: shorter than the longest slot (S8·GL4). */
  choices: number[];
  /** The longest slot's minutes, for the fit test (`fittingGameMinutes`). */
  longest: number;
  lines: string[];
}

/**
 * Step 1's facts for one length (null = the whole slot). The line names the start times a length gives, row by row, and the
 * time left over in words ("Nothing is played 8:00–8:30 p.m."), never "open" (S8·GL2, GL7); a slot shorter than a game is
 * counted, as Practice time counts a part shorter than a practice. With "The whole slot" it is today's sentence. When
 * every row says the same it is said once; otherwise each row's sentence starts with its own hours.
 * `onlyNewGames` is Generate the rest (owner 2026-12-06, walk §633): games already on the schedule keep their own times, so
 * the left-over time reads "No new game is played …".
 * ⚠ A row spans weekdays: where two of its slots' hours OVERLAP without matching (Tue 6:00–7:30, Thu 7:00–8:00), each hours
 * is said on its own — pooled, "Nothing is played 7:00–7:30" would be false on the Thursday.
 */
export function gameLengthFacts(rows: readonly GameLengthRow[], minutes: number | null, onlyNewGames = false): GameLengthFacts {
  const W = GENERATE_WORDS;
  const parts = rows.flatMap(r => r.parts);
  const lengthOf = (p: GameLengthPart) => { const c = cutClock(p, 1); return c.endMin - c.startMin; };
  const longest = parts.reduce((n, p) => Math.max(n, lengthOf(p)), 0);
  const choices = GAME_MINUTE_CHOICES.filter(m => m < longest);
  const piecesOf = (p: GameLengthPart) => (minutes == null ? 1 : cutClock(p, minutes).pieces);
  const aWeek = new Map(rows.map(r => [r.key, r.parts.reduce((n, p) => n + piecesOf(p), 0)]));
  const inAll = parts.reduce((n, p) => n + piecesOf(p) * p.slots, 0);
  if (minutes == null) {
    const lengths = new Set(parts.map(lengthOf));
    return { aWeek, inAll, choices, longest, lines: [lengths.size === 1 ? W.eachGame([...lengths][0]) : W.eachGameMixed] };
  }
  const units = rows.flatMap(r => {
    const clocks = [...new Map(r.parts.map(p => [`${p.start}|${p.end}`, p])).values()].map(p => ({ p, c: cutClock(p, 1) }));
    const overlap = clocks.some((a, i) => clocks.slice(i + 1).some(b => a.c.startMin < b.c.endMin && b.c.startMin < a.c.endMin));
    return overlap ? clocks.sort((a, b) => a.c.startMin - b.c.startMin || a.c.endMin - b.c.endMin).map(x => [x.p]) : [r.parts];
  });
  const said = units.map(parts => {
    const starts = new Map<number, string>();
    const gaps: [number, number][] = [];
    let from = Infinity, to = -Infinity;
    for (const p of parts) {
      const c = cutClock(p, minutes);
      from = Math.min(from, c.startMin); to = Math.max(to, c.endMin);
      for (let k = 0; k < c.pieces; k++) starts.set(c.startMin + k * minutes, minutesToTime(c.startMin + k * minutes));
      const used = c.startMin + c.pieces * minutes;
      if (c.pieces > 0 && used < c.endMin) gaps.push([used, c.endMin]);
    }
    if (!starts.size) return null;
    const times = [...starts].sort((a, b) => a[0] - b[0]).map(([, t]) => formatTime(t));
    const left = [...new Map(gaps.sort((a, b) => a[0] - b[0]).map(g => [g.join('|'), g])).values()]
      .map(([a, b]) => formatTimeRange(minutesToTime(a), minutesToTime(b)));
    return { span: formatTimeRange(minutesToTime(from), minutesToTime(to)), times, left };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  const sentence = (x: (typeof said)[number], withSpan: boolean) =>
    `${W.gamesStart(x.times, withSpan ? x.span : null)}${x.left.length ? ` ${(onlyNewGames ? W.noNewGame : W.nothingPlayed)(x.left)}` : ''}`;
  const plain = said.map(x => sentence(x, false));
  const lines = new Set(plain).size <= 1 ? plain.slice(0, 1) : [...new Set(said.map(x => sentence(x, true)))];
  // Counted in slots as the club gave them (every date), as "game slots in all" is.
  const tooShort = parts.reduce((n, p) => n + (cutClock(p, minutes).pieces === 0 ? p.slots : 0), 0);
  if (tooShort) lines.push(W.tooShortForGame(tooShort));
  return { aWeek, inAll, choices, longest, lines };
}

/** Where Each game opens (S8·GL4, GL5): the saved length while some slot is longer than it, else "The whole slot" — and
 *  `noLongerFits`, the saved length no slot can hold any more, for the line that says so. A saved length the same as every
 *  slot is the whole slot, said the ordinary way. */
export function openingGameMinutes(saved: number | null, longest: number): { minutes: number | null; noLongerFits: number | null } {
  const minutes = fittingGameMinutes(saved, longest);
  return { minutes, noLongerFits: saved != null && minutes == null && longest > 0 && saved > longest ? saved : null };
}

/** One thing to look at: the plan's own two, and the two the club's records answer. */
export type GenerateWarning =
  | PlanWarning
  /** `permitId`: the permit the line is about, for "See the permit" (step 7); null when it is about several. */
  | { kind: 'permit'; venue: string; line: string; permitId: string | null }
  | { kind: 'booking'; place: string; other: string }
  /** The club's records could not be read, so the check could not look: it says so rather than reading clean. */
  | { kind: 'unread'; what: 'permit' | 'schedule' };

/** A draft's game as the window reads it: the slot, the teams, the time and the place (By week, and health's input). */
export interface DraftGame {
  slotId: string;
  homeTeamId: string;
  awayTeamId: string;
  scheduledAt: string;
  endsAt: string;
  place: string;
  venueId: string;
  facilityId: string | null;
  sectionMask?: number;
  /** A game it moves (Generate the rest); absent on a new game. */
  gameId?: string;
}

/** One draft: its key (the seed), what it is (the fingerprint the save compares), its score, its games and its own warnings. */
export interface GenerateDraft { seed: number; fingerprint: string; score: number; games: DraftGame[]; warnings: GenerateWarning[] }

/** The drafts step's answer (`step: 'drafts'`). Blocked: no drafts. */
export interface GenerateDraftsReply {
  choice: PlanChoice;
  plan: PlanSummary;
  drafts: GenerateDraft[];
  /** Warnings every draft shown has (the club's permit, a booking): one notice above the cards. */
  shared: GenerateWarning[];
  /** The page of three (0 first) and whether "Three more drafts" has more to give. */
  page: number;
  more: boolean;
}

/**
 * A plan as one short key — each game's slot, teams and time, in order — so Save can tell whether the plan it re-works is the one
 * the drafts showed. Not a secret: a stale-screen guard, so a plain 32-bit hash is enough.
 */
export function planFingerprint(games: readonly Pick<PlannedGame, 'slotId' | 'homeTeamId' | 'awayTeamId' | 'scheduledAt' | 'endsAt' | 'gameId'>[]): string {
  let h = 0x811c9dc5;
  for (const ch of games.map(g => `${g.slotId}|${g.homeTeamId}|${g.awayTeamId}|${g.scheduledAt}|${g.endsAt}|${g.gameId ?? ''}`).join(';')) {
    h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  }
  return `${games.length}-${h.toString(16)}`;
}

// ── Generate the rest’s replies (S3·7) ──
/** A game still to be played, as step 1 lists it. */
export interface RestItemView { gameId: string | null; homeTeamId: string; awayTeamId: string; what: 'postponed' | 'cancelled' | 'new'; wasOn: string | null }

/** Step 1's read (`step: 'rest'`). */
export interface GenerateRestReply {
  plan: number;
  items: RestItemView[];
  open: { slotId: string; startsAt: string; endsAt: string; place: string }[];
  /** Teams owed a game with nobody left to play it. */
  unpaired: string[];
  published: boolean;
  /** The length `open` is cut to (S8·GL5): null = the whole slot. */
  gameMinutes: number | null;
}

export interface RestDraftsReply { plan: number; drafts: GenerateDraft[]; shared: GenerateWarning[]; page: number; more: boolean }

/** Save's answer (`step: 'save'`): the count, and the permit's lines for the games outside it (the shipped after-save). */
export interface GenerateSaveReply { saved: number; permitLines: string[] }

/** A warning, said. `team` names a team by id. */
export function warningWords(w: GenerateWarning, division: string, team: (id: string) => string): string {
  switch (w.kind) {
    case 'twice_in_a_day': return GENERATE_WORDS.warnTwice(team(w.teamId), dayWords(w.day));
    case 'byes_back_to_back':
      return GENERATE_WORDS.warnByes(team(w.teamId), formatStoredDate(w.weeks[0], { withYear: false }), formatStoredDate(w.weeks[1], { withYear: false }));
    case 'permit': return GENERATE_WORDS.warnPermit(division, w.venue);
    case 'booking': return GENERATE_WORDS.warnBooking(division, w.place, w.other);
    case 'unread': return w.what === 'permit' ? GENERATE_WORDS.warnPermitUnread : GENERATE_WORDS.warnScheduleUnread;
  }
}

/** A warning's identity, to tell the shared ones from a draft's own. */
export const warningKey = (w: GenerateWarning) => JSON.stringify(w);

/** "Jun 1 to Aug 24" (the year once, at the end, when `withYear`). */
export function spanWords(first: string, last: string, withYear = false): string {
  const b = formatStoredDate(last, { withYear });
  return first === last ? b : `${formatStoredDate(first, { withYear: false })} to ${b}`;
}

const day = (d: string) => formatStoredDate(d, { withYear: false });
const listAnd = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** A sentence's full stop, once: a clock already ends in "a.m." or "p.m.". */
const stop = (t: string) => (t.endsWith('.') ? t : `${t}.`);
const listOr = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`);
const range = (a: number, b: number) => (a === b ? `${a}` : b - a === 1 ? `${a} or ${b}` : `${a} to ${b}`);
const timesWord = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
/** "Every team meets every other team once or twice" — step 2's line and a draft card's, one wording (no full stop). */
const meetsWords = (min: number, max: number) =>
  `Every team meets every other team ${min === max ? timesWord(min) : max - min === 1 && max <= 2 ? `${timesWord(min)} or ${timesWord(max)}` : `${range(min, max)} times`}`;

/** Step 2's lines under the questions (the drawing's tab 1 note 5): the slots, how often teams meet, who sits out. */
export function questionLines(p: PlanSummary, teams: number): string[] {
  const W = GENERATE_WORDS;
  if (p.block || !p.span) return [];
  const out: string[] = [];
  let slotsLine = W.slotsLine(p.placed, p.slotCount, spanWords(p.span.first, p.span.last));
  slotsLine += ' ' + (p.open.slots === 0 ? W.leftNone
    : p.open.slots === 1 && p.open.first ? W.leftOne(day(p.open.first.day), formatTime(p.open.first.start))
      : W.leftMany(p.open.slots, spanWords(p.open.first!.day, p.open.last!.day)));
  if (p.before.slots) slotsLine += ' ' + W.before(p.before.slots, p.before.days.length <= 3 ? listAnd(p.before.days.map(day)) : null, p.before.days[0] ? day(p.before.days[p.before.days.length - 1]) : '');
  out.push(slotsLine);
  out.push(p.meetings.min === 0 ? W.opponents(range(p.opponents.min, p.opponents.max), p.opponents.of) : W.meets(p.meetings.min, p.meetings.max));
  out.push(p.sitOut ? W.sitOut(teams, p.sitOut) : W.noByes(teams));
  return out;
}

/**
 * Words. Settled: HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Generate games, step 1", "When there is nothing to give (k4)"; Stage 3's
 * drawing (SCHEDULING_STAGE3_DRAWINGS.html) for the questions, the drafts, Start over and Generate the rest, through
 * /marketing at the stage's close. [build] marks a word the build chose where nothing was drawn.
 */
export const GENERATE_WORDS = {
  // dot-join-ok: the window's quiet eyebrow, two items (the season, the step), as every stepped window's
  eyebrow: (season: string, step: 1 | 2 | 3) => `${season} · step ${step} of 3`,
  titleTime: 'Generate games: when and where',
  division: 'Division',
  teams: (n: number) => pluralize(n, 'team'),
  // Step 1 (c1)
  gameTime: (division: string) => `${possessive(division)} game time · from house league’s time`,
  gamesAWeek: (n: number) => `${pluralize(n, 'game slot')} a week`,
  slotsInAll: (dates: string, n: number) => `${dates} · ${pluralize(n, 'game slot')} in all.`,
  changeIt: 'Change it in House league’s time',
  eachGame: (minutes: number) => `Each game is ${minutes} minutes, the length of a slot.`,
  eachGameMixed: 'Each game is the length of its slot.',
  // Each game (Stage 8 drawing tabs 1, 3, 4; S8·GL2, GL4, GL7). [marketing] settled at the build.
  eachGameField: 'Each game',
  wholeSlot: 'The whole slot',
  minutes: (n: number) => `${n} minutes`,
  /** The start times a length gives; `span` leads when the rows' times differ ("6:00–8:30 p.m.: games start at …"). */
  gamesStart: (times: readonly string[], span: string | null) =>
    stop(span ? `${span}: games start at ${listAnd(times)}` : `Games start at ${listAnd(times)}`),
  /** The time left over at a slot's end: never called open (S8·GL2). */
  nothingPlayed: (ranges: readonly string[]) => stop(`Nothing is played ${listOr(ranges)}`),
  noNewGame: (ranges: readonly string[]) => stop(`No new game is played ${listOr(ranges)}`),
  tooShortForGame: (n: number) => (n === 1 ? '1 slot is shorter than a game, so it stays empty.' : `${n} slots are shorter than a game, so they stay empty.`),
  noLongerFits: (minutes: number) => `${minutes}-minute games no longer fit these slots, so each game takes its whole slot.`,
  next: 'Next: how many, and when',
  cancel: 'Cancel',
  back: 'Back',
  close: 'Close',
  // Step 1 with no game time (k3)
  noTime: (division: string) => `${division} has no game time yet. Give it some of house league’s time.`,
  // Simplicity pass stage 5: house league's unassigned time reads as House league's time window says it.
  notGiven: CLUB_SCREENS_WORDS.leagueTime.notUsed,
  slots: (n: number) => pluralize(n, 'slot'),
  notOffered: 'Time already given to a division isn’t offered. Need only part of it, such as one facility? ',
  divideFirst: 'Divide it in House league’s time first',
  giveTime: (division: string) => `Give ${division} this time`,
  givenFoot: (division: string) => `This time goes to ${division} as soon as you give it. The rest stays not given.`,
  giving: 'Giving…',
  noneLeftLeagueAdmin: 'House league has no time left to give. An owner or an admin gives house league the club’s time.',
  takeBack: 'Take time back from another division',
  noneLeftClubHint: 'Give it more from the club’s permits, or add time at a place the club holds no permit for.',
  nothingSaved: 'Nothing is saved.',
  nothingSavedYet: 'Nothing is saved yet.',
  // Step 2: how many, and when (tabs 1 and 2)
  titleQuestions: 'Generate games: how many, and when',
  eachTeamPlays: 'Each team plays',
  /** A choice's row (owner 2026-11-28: rows, not a dropdown): the number, and why it is offered, each in its own column. */
  choiceGames: (c: GamesEachChoice) => pluralize(c.gamesEach, 'game'),
  choiceWhy: (c: GamesEachChoice) =>
    c.kind === 'once' ? 'Every team once' : c.kind === 'twice' ? 'Every team twice' : c.kind === 'week' ? 'One a week' : 'As many as the game time fits',
  another: 'Another number',
  gamesEachField: 'Games each',
  firstGames: 'First games',
  weekOf: (d: string) => `Week of ${day(d)}`,
  inAWeek: 'In one week, a team plays',
  limit: (l: WeekLimit) => (l == null ? 'No limit' : `${pluralize(l, 'game')} at most`),
  slotsLine: (games: number, slots: number, span: string) => `${pluralize(games, 'game')} in ${pluralize(slots, 'game slot')}, ${span}.`,
  leftNone: 'No slot is left open for a make-up.',
  /** Ends once: the clock already ends in "a.m." or "p.m.". */
  leftOne: (d: string, time: string) => `1 slot is left open, ${d} at ${time}${time.endsWith('.') ? '' : '.'}`,
  leftMany: (n: number, span: string) => `${n} slots are left open, ${span}.`,
  /** The slots before the first week: their days when there are three or fewer, else up to the last one's day. */
  before: (n: number, days: string | null, lastDay: string) =>
    (n === 1 ? `The game slot before the first week, on ${days ?? lastDay}, stays open.`
      : days ? `The ${n} game slots before the first week, on ${days}, stay open.` : `The ${n} game slots before the first week, up to ${lastDay}, stay open.`),
  meets: (min: number, max: number) => `${meetsWords(min, max)}.`,
  opponents: (met: string, of: number) => `Each team meets ${met} of its ${pluralize(of, 'opponent')}.`,
  noByes: (teams: number) => `${teams} teams: no byes.`,
  sitOut: (teams: number, s: NonNullable<GamePlan['sitOut']>) => {
    const each = s.weekday != null ? weekdayOne(s.weekday) : 'week';
    const who = s.perWeek === 1 ? `one team sits out each ${each}` : s.perWeek ? `${s.perWeek} teams sit out each ${each}` : 'teams take turns sitting out';
    return `${teams} teams: ${who}${s.backToBack ? '' : ', never two in a row'}. Each team sits out ${range(s.min, s.max)} of the ${pluralize(s.weeks, 'week')}.`;
  },
  /** S3·4: what the bigger choice would need, the door to more time inside the sentence. */
  /** [build] the time has the slots, but not without a team playing twice in a day. */
  needsCrowded: (kind: 'once' | 'twice', games: number, fit: number) =>
    `Every team ${kind} is ${pluralize(games, 'game')}, and only ${fit} fit without a team playing twice in a day.`,
  /** [build] the weekly limit holds fewer. */
  needsWeeks: (kind: 'once' | 'twice', limit: 1 | 2, division: string, most: number) =>
    `Every team ${kind} needs more than ${pluralize(limit, 'game')} a week: at that, ${possessive(division)} game time holds ${pluralize(most, 'game')} each.`,
  needs: (kind: 'once' | 'twice', slots: number, division: string, have: number) =>
    `Every team ${kind} needs ${pluralize(slots, 'game slot')}. ${possessive(division)} game time has ${have}.`,
  generateDrafts: 'Generate drafts',
  makingDrafts: 'Making drafts…',
  draftsFailed: 'The drafts didn’t finish. Your choices are kept.',
  tryAgain: 'Try again',
  // The blocking notices (tab 2)
  blockShort: (n: number, division: string, have: number, last: string | null) =>
    `That is ${pluralize(n, 'game')}, and ${possessive(division)} game time has ${pluralize(have, 'game slot')}${last ? ` by ${last}` : ''}.`,
  shortHint: (division: string, most: number) => (most > 0 ? `Give ${division} more time, or choose ${pluralize(most, 'game')} or fewer.` : `Give ${division} more time.`),
  blockOdd: (teams: number) => `With ${teams} teams, every team plays the same number of games only when the number is even.`,
  oddHint: (below: number, above: number) => `Choose ${below && above ? `${below} or ${above}` : below || above} games each.`,
  /** [build] the weekly limit holds fewer. */
  blockWeeks: (limit: 1 | 2, division: string, most: number) =>
    `At ${pluralize(limit, 'game')} a week, ${possessive(division)} game time holds ${pluralize(most, 'game')} each.`,
  weeksHint: 'Choose fewer games, or let a team play more games in a week.',
  blockCrowded: (placed: number, n: number) => `Only ${placed} of the ${n} games fit without a team playing twice in a day.`,
  blockTeams: (division: string) => `${division} needs at least 2 teams.`,
  blockNone: 'Choose at least 1 game each.',
  giveMoreTime: (division: string) => `Give ${division} more time`,
  // Step 3: the drafts (tab 3)
  titleDrafts: 'Generate games: choose a draft',
  draftName: (i: number) => ['Best overall', 'Another mix', 'A third mix', 'A fourth mix', 'A fifth mix', 'A sixth mix'][i] ?? `Mix ${i + 1}`,
  threeMore: 'Three more drafts',
  byTeam: 'By team', byWeek: 'By week', whoPlaysWhom: 'Who plays whom', readDraft: 'Read the draft',
  /** By week's door: "Show the other 11 Tuesdays" when every game day is one weekday, else days. */
  showDays: (n: number, weekday: number | null) => `Show the other ${weekday != null ? `${n} ${weekdayOne(weekday)}${n === 1 ? '' : 's'}` : pluralize(n, 'day')}`,
  plays: (g: number, oneAWeek: boolean) => `Every team plays ${pluralize(g, 'game')}${oneAWeek ? ', one a week' : ''}`,
  atHome: (min: number, max: number) => `${range(min, max)} games at home`,
  atTime: (min: number, max: number, time: string) => `${range(min, max)} games each at ${time}`,
  onPlace: (min: number, max: number, place: string) => `${range(min, max)} games each on ${place}`,
  /** The card's line: step 2's sentence, no full stop. */
  meetsLine: (min: number, max: number) => meetsWords(min, max),
  opens: (home: string, away: string) => `Opens with ${home} vs ${away}`,
  sharedLead: (w: string) => `Every draft has this: ${w}`,
  changedLead: (division: string) => `${possessive(division)} game time changed while you were choosing.`,
  changedRest: (division: string) => `These drafts are made again on the time ${division} has now. Nothing is saved yet.`,
  /** The statement under the chosen draft (c12). */
  saveLead: (n: number, division: string) =>
    `Saving puts ${n === 1 ? 'this game' : `these ${n} games`} in ${possessive(division)} draft. Nobody sees ${n === 1 ? 'it' : 'them'} until you publish.`,
  /** S8·GL3: with a length, the plan clause says it ("…7 games each, 45 minutes long."). */
  saveRest: (g: number, division: string, minutes: number | null = null) =>
    `It also sets ${possessive(division)} plan to ${pluralize(g, 'game')} each${minutes ? `, ${minutes} minutes long` : ''}. On the Schedule tab you can read every week and move a game. While ${division} is a draft, Start over is in Tools.`,
  save: (n: number) => `Save ${pluralize(n, 'game')}`,
  saving: 'Saving…',
  saved: (n: number) => `Saved ${pluralize(n, 'game')} as a draft. Publish when you’re ready.`,
  // The warnings
  warnPermit: (division: string, venue: string) => `${possessive(division)} game time is outside the club’s permit for ${venue}.`,
  warnBooking: (division: string, place: string, other: string) =>
    `${possessive(division)} game time overlaps a booking at ${place}: ${other}${other.endsWith('.') ? '' : '.'}`,
  warnPermitUnread: 'We couldn’t check the club’s permit just now, so this game time may be outside it.',
  warnScheduleUnread: 'We couldn’t check the club’s schedule just now, so this game time may overlap another booking.',
  warnTwice: (team: string, d: string) => `${team} plays twice on ${d}.`,
  warnByes: (team: string, a: string, b: string) => `${team} has no game two weeks running, the weeks of ${a} and ${b}.`,
  // Refusals and the division list
  changed: (division: string) => `${possessive(division)} game time changed while you were choosing. Choose again.`,
  hasGames: (division: string) => `${division} has games now. Add more one at a time, with Add. While it’s a draft, you can also start it over from Tools.`,
  noneLeft: 'Every division already has games. Add more one at a time, with Add.',
  failed: 'That didn’t save. Try again.',
  // Start over (tab 4, S3·6)
  startOver: (division: string) => `Start ${division} over…`,
  startOverTitle: (division: string) => `Start ${division} over?`,
  startOverBody: (n: number, division: string) =>
    `This removes ${possessive(division)} ${pluralize(n, 'game')}. Nobody has seen ${n === 1 ? 'it' : 'them'}: ${possessive(division)} schedule isn’t published.`,
  startOverHint: (division: string) =>
    `Its practices, its teams and its game time stay as they are. Generate games is offered for ${division} again straight after.`,
  /** Owner 2026-11-28 (/dba Finding #58): a played game's score goes with it, so the question says so. */
  startOverScored: (scored: number, games: number) =>
    (scored === games ? (games === 1 ? 'It has a score, which goes too.' : 'They all have scores, which go too.')
      : `${scored} of them ${scored === 1 ? 'has a score, which goes' : 'have scores, which go'} too.`),
  cantUndo: 'This can’t be undone.',
  remove: (n: number) => `Remove ${pluralize(n, 'game')}`,
  removing: 'Removing…',
  removed: (n: number, division: string) => `Removed ${possessive(division)} ${pluralize(n, 'game')}.`,
  startOverPublished: (division: string) => `${possessive(division)} schedule is published, so its games are cancelled one at a time, not removed.`,
  // Generate the rest (tab 5, S3·7, S3·8)
  rest: 'Generate the rest',
  // dot-join-ok: the window's quiet eyebrow, two items (the season, the step), as every stepped window's
  restEyebrow: (season: string, step: 1 | 2) => `${season} · step ${step} of 2`,
  restTitle: (division: string) => `Generate the rest: ${division}`,
  restDraftsTitle: 'Generate the rest: choose a draft',
  restPlan: (division: string, g: number) => `${possessive(division)} plan is ${pluralize(g, 'game')} each.`,
  restStill: (n: number) => (n === 1 ? 'This game is still to be played.' : `These ${n} games are still to be played.`),
  restGame: 'Game', restWhat: 'What happened', restWas: 'Was on',
  restPostponed: 'Postponed, waiting for a date',
  restCancelled: 'Cancelled, no make-up yet',
  /** [build] a match-up the raised plan adds. */
  restNew: 'A new match-up',
  restNoDate: 'No date yet',
  restOpenTitle: (division: string) => `${possessive(division)} open game slots`,
  restDate: 'Date', restTime: 'Time', restPlace: 'Place',
  restLine: (n: number, slots: number) => `${pluralize(n, 'game')} in ${pluralize(slots, 'open game slot')}.`,
  restLeft: (n: number) => (n === 0 ? 'No slot is left open.' : n === 1 ? '1 slot is left open.' : `${n} slots are left open.`),
  /** [build] fewer open slots than games still to play. */
  restShort: (n: number, slots: number, division: string) =>
    `${pluralize(n, 'game')} ${n === 1 ? 'is' : 'are'} still to play, and ${possessive(division)} game time has ${pluralize(slots, 'open game slot')} from today.`,
  /** [build] a team that owes a game with nobody left to play it. */
  restUnpaired: (team: string) => `A game is owed to ${team}, but no other team is owed one, so it isn’t added.`,
  /** The arrangement places all of the rest or none of it. */
  restNone: (division: string) => `These games can’t all go into ${possessive(division)} open game slots without a team playing twice in a day.`,
  /** [build] the first read of what is still to play failed. */
  restLoadFailed: 'That didn’t load. Try again.',
  hasAgain: (g: number) => `Every team has ${pluralize(g, 'game')} again`,
  gameAt: (match: string, d: string, time: string, place: string) => `${match}, ${d} at ${time}, ${place}`,
  leaves: (n: number) => (n === 1 ? 'Leaves 1 slot open' : `Leaves ${n} slots open`),
  restSaveLeadPublished: (n: number) => `Saving adds ${n === 1 ? 'this game' : `these ${n} games`} to the schedule.`,
  restSaveRestPublished: (n: number) => (n === 1
    ? 'It waits in Changes to send until you send it, with any other changes, in one email per family.'
    : 'They wait in Changes to send until you send them, with any other changes, in one email per family.'),
  restSaveLeadDraft: (n: number, division: string) =>
    `Saving puts ${n === 1 ? 'this game' : `these ${n} games`} in ${possessive(division)} draft. Nobody sees ${n === 1 ? 'it' : 'them'} until you publish.`,
  restSaved: (n: number, published: boolean) =>
    `Saved ${pluralize(n, 'game')}.${published ? (n === 1 ? ' It waits in Changes to send.' : ' They wait in Changes to send.') : ''}`,
  restChanged: (division: string) => `${possessive(division)} schedule changed while you were choosing. These drafts are made again. Nothing is saved yet.`,
} as const;
