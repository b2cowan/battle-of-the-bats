/**
 * league-practice-time.ts — PRACTICE TIME, planned and said (Club Tier Stage 11b Part 4; frame h1, drawings
 * TdXm5jmTEJ9qPvR3T5H9qU tab "11b · club time"; words HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Practice time (h1)"). Client-safe,
 * pure: the window plans live as its two fields change, and the route plans AGAIN on the server from the same inputs (it
 * never trusts the client's rows) before `league_practices_hand_out` (migs 392–393) writes them.
 *
 * A division's practice time is the house-league slots a league admin gave it in House league's time (`league_slot_uses`
 * kind `practices`). The plan:
 *   1. cuts each slot into practices of one length from its start ("6:00–9:00" at 60 minutes → 6:00, 7:00, 8:00), each
 *      with room for `teamsAtOnce` teams on the slot's facility — a SEAT. A slot shorter than a practice stays open.
 *   2. gives every team the SAME number of practices a week: the league admin's pick (Practices a week, 1–3, owner
 *      2026-10-27), or fewer when the time holds fewer (a week's seats ÷ teams, rounded down); the rest stays open. Fewer
 *      seats than teams: every team goes round one ring of the week's seats, one step a week, so the teams take turns
 *      going without equally (never the same teams all season).
 *   3. keeps a team on the same PART every week (one weekday, one clock, one facility — lib/league-time.ts's unit); a team
 *      with two a week gets two days when it can, and never two parts that overlap. The earliest parts fill first, so
 *      time to spare is whole evenings left open.
 *   4. moves a part's teams through its practices one step a week, so the early and late times are shared ("Teams take
 *      turns at the early and late times, week by week"). A part with room to spare uses its earliest practices: the
 *      open one is the late one, every week.
 *   5. plans each run of weeks with the same parts on its own (/review 2026-10-27): when the club changes its time
 *      mid-season (a date taken back, a slot moved or extended), a week is planned with what it has — never a promise
 *      made on parts that week doesn't hold. The window's figures are the typical week's (the shape most weeks have).
 *   6. moves a linked team to its partners' starts (Club schedules Stage 3, round 2 Ask 6 A — `sameTimeStep`): the
 *      season's same-time rules, the other divisions' practices as they stand. Only after 1–5, and only a move that
 *      keeps more of the rules, so no team loses a practice and with no rule nothing moves. Rules: lib/league-practice-rules.ts.
 *
 * ⚖ ITS OWN PLANNER, not the club engine's (lib/club-schedule-engine.ts). The engine cuts a schedule's blocks into slots
 * and shares them by percentage and prime time through a weekly min-cost flow; its turn-taking moves a team's facility
 * and start. Practice time starts from slots the club already cut, needs pieces INSIDE a slot, has one rule (the same
 * number for every team), and its turns are the early and late times within a team's own part. It borrows the week
 * (`mondayOfDay`) and nothing else.
 * ⚖ Only slots still to come are planned over (the route's read, lib/league-time-server.ts): the step rewrites every
 * practice the rows name, so a started slot is history and is never in a plan.
 */
import { addCalendarDays, formatStoredDate, mondayOfDay, utcToZonedInputs } from './timezone.ts';
import { joinWithAnd, pluralize, possessive } from './utils.ts';
import { weekdayOf } from './permit-time.ts';
import { cutClock } from './slot-cut.ts';
import { SCHEDULE_COACH_WORDS, SCHEDULE_WORDS } from './club-schedule-words.ts';
import { SERIES_SCOPE_ROWS } from './coach-series-scope.ts';
import type { LeaguePractice } from './types.ts';
import type { CurrentPractice, ToldPractice } from './league-practice-tell.ts';
import type { PlacePart } from './league-time.ts';
import type { PracticeRulesRead } from './league-practice-rules.ts';

/** One slot of a division's practice time, its club day and clock already worked out in the club's zone. */
export interface PracticeTimeSlot {
  id: string;
  /** The club day (YYYY-MM-DD) and its weekday, 1 = Monday. */
  day: string;
  weekday: number;
  /** "18:00" on the club's clock. */
  start: string;
  end: string;
  /** The slot's start, an instant (ISO): a practice inside it is an offset from here. */
  startsAt: string;
  /** The facility's name (the venue's when the slot is the venue itself), and its identity. A part of a split field is its
   *  own place: "Field 1 side A", keyed with its mask. */
  place: string;
  placeKey: string;
  /** The venue's name, for the window's rows (the plan never reads it). */
  venue?: string;
  /** A part of a split field (Club schedules Stage 2): it holds ONE team, whatever Teams at once says (round 2 Ask 5 A).
   *  Absent on a whole field. */
  field?: PlacePart;
}

export interface PracticeTimeTeam { id: string; name: string }
/** Each practice's length, teams at once on a facility, and practices a week for every team (owner 2026-10-27: a pick,
 *  1 to 3, starting at 1 — the rest of the time stays open; never "as many as fit"). */
export interface PracticeSettings { practiceMinutes: number; teamsAtOnce: number; practicesAWeek: number }

/** One practice the plan hands out: its slot, team and instants (the step writes the SLOT's place). */
export interface PlannedPractice { slotId: string; teamId: string; scheduledAt: string; endsAt: string }

export interface PracticePlan {
  rows: PlannedPractice[];
  /** Every slot planned over — the step removes practices still to come on these that the rows no longer name. */
  slotIds: string[];
  /** A week's seats across the division's parts. */
  seatsAWeek: number;
  /** Practices a week for every team (0 when the time is short); below the pick when the time holds fewer. */
  perTeam: number;
  /** What the lime counts: practices handed out in a week. */
  practicesAWeek: number;
  /** Seats a week that stay open. */
  openAWeek: number;
  /** The time is short: teams without a practice each week (they take turns). */
  goWithout: number;
  /** Some part's teams take turns at its early and late times. */
  turns: boolean;
  /** Parts shorter than one practice (they stay open). */
  tooShort: number;
  /** Club schedules Stage 3 (round 2 Ask 6 A): each same-time rule naming one of this division's teams, as planned — in
   *  the rules' order. Empty with no rule. */
  kept: PracticeRuleKept[];
}

/** Teams at the same time in house league (Club schedules Stage 3, round 2 Ask 6 A): teams of ANY division of the season,
 *  at the same start at the same venue (`same`; a side of a field is a place, Ask 7 A read the same way), or never at
 *  overlapping times (`never`). It tries, never guarantees (R2), and never gives a team an extra practice to match (R4).
 *  Stored per season (`league_practice_rules`, mig 560), saved by Hand out. Named by teams only (R10). */
export interface PracticeRule { teamIds: string[]; when: 'same' | 'never' }

/** Another division's practice as it stands — "whichever division is handed out matches the other's practices as they
 *  stand". `venueId` null for a practice at a typed place (it is never together with anything). */
export interface PartnerPractice { teamId: string; scheduledAt: string; endsAt: string; venueId: string | null; place: string }

/** Why a time a rule wanted wasn't kept, from the first team of another division the week could not meet (the clock is
 *  "09:00" on the club's clock). `held`: the time that lines up is taken by a team another rule keeps where it is. */
export type PracticeMiss =
  | { kind: 'noTime'; teamId: string; weekday: number }
  | { kind: 'before' | 'after' | 'between'; teamId: string; clock: string }
  | { kind: 'elsewhere'; teamId: string; place: string }
  | { kind: 'held' };

/** One rule, as planned over the plan's weeks. Same time: each practice of the team with the fewest is a time (R4), kept
 *  when every team of the rule starts then at that venue. Never: a time is a practice of this division's that overlaps
 *  another team of the rule's. */
export interface PracticeRuleKept {
  /** Its place in the rules list. */
  index: number;
  when: 'same' | 'never';
  teamIds: string[];
  wanted: number;
  together: number;
  /** The times' one weekday (1 = Monday) when they all fall on one, for "on 6 of 10 Sundays". */
  weekday: number | null;
  /** The team with the fewest practices, and whether another has more (R4's "as often as … practices"). */
  fewest: string;
  unequal: boolean;
  /** How many practices the fewest has: 0 is "has no practices yet"; more with nothing wanted is two teams that never
   *  practice in the same week. */
  fewestPractices: number;
  /** The commonest reason a wanted time was missed, and how many of the misses it explains. */
  why: { miss: PracticeMiss; count: number } | null;
}

/** What the route answers: the division, its practice time still to come, its teams, and the settings it opens on — the
 *  saved length and teams at once, practices a week read from what is handed out now (the defaults before the first). */
export interface PracticeTimeRead {
  division: { id: string; name: string };
  slots: PracticeTimeSlot[];
  teams: PracticeTimeTeam[];
  settings: PracticeSettings;
  saved: boolean;
  /** 9d-3 (9d3·6): each team's practices now and what its families were told (told teams only), so the window's
   *  re-hand-out confirm says how many told teams a hand-out changes BEFORE it is written (lib/league-practice-tell.ts). */
  told?: { current: Record<string, CurrentPractice[]>; snapshot: Record<string, ToldPractice[]> };
  /** Club schedules Stage 3: the season's same-time rules and what they read (lib/league-practice-rules.ts). */
  rules: PracticeRulesRead;
}

/**
 * A hand-out's body: the division, the two settings, the season's rules as the window holds them (saved with the
 * practices), and what the window SAW (its slots and teams, the rules' version, the partners' fingerprint). The server
 * plans again from its own read and refuses `changed` when that read isn't what the window planned over, so the practices
 * written are the ones the lime counted — never a plan the league admin didn't see.
 */
export interface HandOutBody {
  divisionId: string;
  settings: PracticeSettings;
  rules: PracticeRule[];
  saw: { slotIds: string[]; teamIds: string[]; rulesVersion: number; partners: string; partnersFrom: string };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A Save names at most this many slots (lib/league-time.ts's MAX_GIVE). */
const MAX_SLOTS = 2000;
/** At most this many same-time rules a season (the table's CHECK, mig 560). */
export const MAX_PRACTICE_RULES = 20;

/** A hand-out's rules, by shape only (≤ 20; each `when` same|never and ≥ 2 distinct team ids); null when malformed. What
 *  needs names and the time is `practiceRuleProblems`. */
function readRulesBody(v: unknown): PracticeRule[] | null {
  if (!Array.isArray(v) || v.length > MAX_PRACTICE_RULES) return null;
  const out: PracticeRule[] = [];
  for (const r of v) {
    const o = readRuleShape(r);
    if (!o || o.teamIds.length > 200 || !o.teamIds.every(x => typeof x === 'string' && UUID.test(x))) return null;
    const teamIds = distinctRuleIds(o.teamIds as string[]);
    if (teamIds.length < 2) return null;
    out.push({ teamIds, when: o.when });
  }
  return out;
}

/** A rule's shape, as sent or stored: a `when` of same|never and a list of team ids (each reader checks the ids). */
export function readRuleShape(r: unknown): { when: PracticeRule['when']; teamIds: unknown[] } | null {
  const o = (r ?? {}) as Record<string, unknown>;
  return (o.when === 'same' || o.when === 'never') && Array.isArray(o.teamIds) ? { when: o.when, teamIds: o.teamIds } : null;
}

/** A rule's distinct ids, in order, lower-cased. */
export const distinctRuleIds = (ids: readonly string[]) => [...new Set(ids.map(x => x.toLowerCase()))];

export function readHandOutBody(body: unknown): HandOutBody | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const settings = readSettings(b.settings);
  const saw = (b.saw ?? {}) as Record<string, unknown>;
  const ids = (v: unknown) => (Array.isArray(v) && v.length <= MAX_SLOTS && v.every(x => typeof x === 'string' && UUID.test(x))
    ? (v as string[]).map(x => x.toLowerCase()) : null);
  const slotIds = ids(saw.slotIds), teamIds = ids(saw.teamIds);
  const rules = readRulesBody(b.rules);
  const rulesVersion = saw.rulesVersion;
  const partners = typeof saw.partners === 'string' && saw.partners.length <= 64 ? saw.partners : null;
  const partnersFrom = typeof saw.partnersFrom === 'string' && saw.partnersFrom.length <= 40 && Number.isFinite(Date.parse(saw.partnersFrom))
    ? saw.partnersFrom : null;
  if (typeof b.divisionId !== 'string' || !UUID.test(b.divisionId) || !settings || !slotIds || !teamIds || !rules || partners === null || partnersFrom === null
    || !Number.isInteger(rulesVersion) || (rulesVersion as number) < 0) return null;
  return { divisionId: b.divisionId.toLowerCase(), settings, rules, saw: { slotIds, teamIds, rulesVersion: rulesVersion as number, partners, partnersFrom } };
}

/** The same ids, in any order. */
export const sameIds = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].map(x => x.toLowerCase()).sort().join() === [...b].map(x => x.toLowerCase()).sort().join();

/** Each practice's lengths, and teams at once (the step's floors: 15–240 minutes, 1–4 teams). */
export const PRACTICE_MINUTES = [30, 45, 60, 75, 90, 120] as const;
export const TEAMS_AT_ONCE = [1, 2, 3, 4] as const;
export const PRACTICES_A_WEEK = [1, 2, 3] as const;
export const DEFAULT_SETTINGS: PracticeSettings = { practiceMinutes: 60, teamsAtOnce: 1, practicesAWeek: 1 };

/** Settings as a body or a stored row carries them; null when out of the step's range. */
export function readSettings(v: unknown): PracticeSettings | null {
  const r = (v ?? {}) as Record<string, unknown>;
  const practiceMinutes = Number(r.practiceMinutes), teamsAtOnce = Number(r.teamsAtOnce), practicesAWeek = Number(r.practicesAWeek);
  if (!Number.isInteger(practiceMinutes) || practiceMinutes < 15 || practiceMinutes > 240) return null;
  if (!Number.isInteger(teamsAtOnce) || teamsAtOnce < 1 || teamsAtOnce > 4) return null;
  if (!Number.isInteger(practicesAWeek) || practicesAWeek < 1 || practicesAWeek > 3) return null;
  return { practiceMinutes, teamsAtOnce, practicesAWeek };
}

const MIN = 60_000;
const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });

/** Weeks from a fixed Monday: the turns follow the calendar, so a second hand-out mid-season keeps the same rotation. */
const EPOCH = Date.parse('2000-01-03T00:00:00Z');
const weekIndex = (day: string) => Math.round((Date.parse(`${mondayOfDay(day)}T00:00:00Z`) - EPOCH) / (7 * 24 * 60 * MIN));
const mod = (n: number, m: number) => ((n % m) + m) % m;

interface Part {
  key: string;
  order: number;
  weekday: number;
  startMin: number;
  endMin: number;
  /** Practices that fit in one slot, teams at once on it (1 on a part), and seats (practices × teams at once). */
  pieces: number;
  atOnce: number;
  seats: number;
  /** Its slot in each week, by the week's Monday. */
  byWeek: Map<string, PracticeTimeSlot>;
}

const overlap = (a: Part, b: Part) => a.weekday === b.weekday && a.startMin < b.endMin && b.startMin < a.endMin;

/** Teams at once on a slot: the setting on a whole facility, one on a side or a quarter (a part is never shared — round 1
 *  Ask 6 A, round 2 Ask 5 A; the hand-out step refuses more, mig 552). */
const atOnceOn = (slot: Pick<PracticeTimeSlot, 'field'>, s: PracticeSettings) => (slot.field ? 1 : s.teamsAtOnce);

/** A slot's clock in minutes and how many practices fit in it, one after another: the one cut, shared with games
 *  (lib/slot-cut.ts). A slot that ends at midnight reads "00:00": its end is the next day's start. */
const clockOf = (slot: Pick<PracticeTimeSlot, 'start' | 'end'>, s: PracticeSettings) => cutClock(slot, s.practiceMinutes);

/** The division's parts, Monday first, then by clock and facility. */
function partsOf(slots: readonly PracticeTimeSlot[], s: PracticeSettings): Part[] {
  const map = new Map<string, Part>();
  for (const slot of slots) {
    const key = `${slot.weekday}|${slot.start}|${slot.end}|${slot.placeKey}`;
    const part = map.get(key) ?? {
      key, order: 0, weekday: slot.weekday, ...clockOf(slot, s), atOnce: atOnceOn(slot, s), seats: 0, byWeek: new Map(),
    };
    part.seats = part.pieces * part.atOnce;
    // One slot a week per part (a part is one weekday's clock on one facility); a duplicate keeps the first.
    const week = mondayOfDay(slot.day);
    if (!part.byWeek.has(week)) part.byWeek.set(week, slot);
    map.set(key, part);
  }
  const place = new Map(slots.map(x => [`${x.weekday}|${x.start}|${x.end}|${x.placeKey}`, x.place]));
  return [...map.values()]
    .sort((a, b) => a.weekday - b.weekday || a.startMin - b.startMin || byName(place.get(a.key) ?? '', place.get(b.key) ?? ''))
    .map((p, i) => ({ ...p, order: i }));
}

/**
 * Each team's parts for `k` practices a week: round by round, each team takes a part with a seat left that it isn't on
 * and that doesn't overlap its others — a new weekday first, then the week's order: the earliest parts fill first, so time
 * to spare is whole evenings left open (owner 2026-10-27: 2 at once and 1 a week uses Mondays and leaves Wednesdays free).
 * Null when some team can't get `k` (the caller tries one fewer).
 */
function membersFor(parts: readonly Part[], teams: readonly PracticeTimeTeam[], k: number): Map<string, string[]> | null {
  const left = new Map(parts.map(p => [p.key, p.seats]));
  const mine = new Map(teams.map(t => [t.id, [] as Part[]]));
  const members = new Map(parts.map(p => [p.key, [] as string[]]));
  for (let round = 0; round < k; round++) {
    for (const t of teams) {
      const have = mine.get(t.id)!;
      const options = parts.filter(p => left.get(p.key)! > 0 && !have.includes(p) && !have.some(h => overlap(h, p)));
      if (!options.length) return null;
      const newDay = (p: Part) => (have.some(h => h.weekday === p.weekday) ? 1 : 0);
      const pick = [...options].sort((a, b) => newDay(a) - newDay(b) || a.order - b.order)[0];
      have.push(pick);
      members.get(pick.key)!.push(t.id);
      left.set(pick.key, left.get(pick.key)! - 1);
    }
  }
  return members;
}

/** The split fields a division's practice time has parts of, once each, by name: the window's "hold one team" line. */
export function splitFieldsOf(slots: readonly PracticeTimeSlot[]): { name: string; sections: number }[] {
  const byId = new Map<string, { name: string; sections: number }>();
  for (const s of slots) if (s.field && !byId.has(s.field.id)) byId.set(s.field.id, { name: s.field.name, sections: s.field.sections });
  return [...byId.values()].sort((a, b) => byName(a.name, b.name));
}

/** The venue a slot is at: its place key is the venue id, a bar, then the facility (and its part). */
const venueOfSlot = (slot: Pick<PracticeTimeSlot, 'placeKey'>) => slot.placeKey.split('|')[0];

/** One start a practice may take: its slot, its instants and how many teams it holds (Teams at once; 1 on a part). */
interface Position { slot: PracticeTimeSlot; startMs: number; cap: number; venue: string }

/** Every start a division's time offers on its settings, each a practice long inside its slot — what R6 lines up
 *  (lib/league-practice-rules.ts) and what a linked team may move to. */
export function practiceStarts(slots: readonly PracticeTimeSlot[], s: PracticeSettings): Position[] {
  const out: Position[] = [];
  for (const slot of slots) {
    const { pieces } = clockOf(slot, s);
    for (let k = 0; k < pieces; k++) {
      out.push({ slot, startMs: Date.parse(slot.startsAt) + k * s.practiceMinutes * MIN, cap: atOnceOn(slot, s), venue: venueOfSlot(slot) });
    }
  }
  return out;
}

/** THE PLAN: a division's practices over its practice time (the header says how). */
export function planPractices(p: {
  slots: readonly PracticeTimeSlot[];
  teams: readonly PracticeTimeTeam[];
  settings: PracticeSettings;
  /** The season's same-time rules (whole and accepted ones only — the window and the server refuse the rest first). */
  rules?: readonly PracticeRule[];
  /** The other divisions' practices still to come, as they stand. */
  partners?: readonly PartnerPractice[];
}): PracticePlan {
  const { settings: s } = p;
  const teams = [...p.teams].sort((a, b) => byName(a.name, b.name) || a.id.localeCompare(b.id));
  const all = partsOf(p.slots, s);
  const tooShort = all.filter(x => x.pieces === 0).length;
  const parts = all.filter(x => x.seats > 0);
  const slotIds = p.slots.map(x => x.id);

  // Each week's SHAPE: the parts it holds. A run of weeks with one shape is planned once, so a team keeps its part
  // through the run; a week the club changed (a date taken back, a slot moved or extended) is planned with what it has.
  const shapes = new Map<string, { parts: Part[]; weeks: string[] }>();
  for (const week of [...new Set(parts.flatMap(x => [...x.byWeek.keys()]))].sort()) {
    const here = parts.filter(x => x.byWeek.has(week));
    const key = here.map(x => x.key).join(',');
    const shape = shapes.get(key) ?? { parts: here, weeks: [] };
    shape.weeks.push(week);
    shapes.set(key, shape);
  }
  /** One shape's plan: the same number for every team — the pick, or as many as its parts allow when that is fewer; fewer
   *  seats than teams is short. */
  const planShape = (here: readonly Part[]) => {
    const seats = here.reduce((n, x) => n + x.seats, 0);
    let perTeam = teams.length ? Math.min(s.practicesAWeek, Math.floor(seats / teams.length)) : 0;
    let members: Map<string, string[]> | null = null;
    while (perTeam > 0 && !(members = membersFor(here, teams, perTeam))) perTeam -= 1;
    return { seats, perTeam, short: perTeam === 0, members: members ?? new Map<string, string[]>() };
  };
  // The window's figures are the TYPICAL week's: the shape most weeks have (the earliest on a tie).
  const typical = [...shapes.values()].sort((a, b) => b.weeks.length - a.weeks.length || a.weeks[0].localeCompare(b.weeks[0]))[0];
  const seatsAWeek = typical ? typical.parts.reduce((n, x) => n + x.seats, 0) : 0;
  if (!teams.length || !typical) {
    return { rows: [], slotIds, seatsAWeek, perTeam: 0, practicesAWeek: 0, openAWeek: seatsAWeek, goWithout: 0, turns: false, tooShort, kept: [] };
  }

  const rows: PlannedPractice[] = [];
  const place = (slot: PracticeTimeSlot, seat: number, teamId: string) => {
    const from = Date.parse(slot.startsAt) + Math.floor(seat / atOnceOn(slot, s)) * s.practiceMinutes * MIN;
    rows.push({ slotId: slot.id, teamId, scheduledAt: new Date(from).toISOString(), endsAt: new Date(from + s.practiceMinutes * MIN).toISOString() });
  };
  /** Each week's rows (a contiguous run of `rows`) and its slots: what the same-time step moves within. */
  const weeks: PlanWeek[] = [];
  for (const shape of shapes.values()) {
    const plan = planShape(shape.parts);
    for (const week of shape.weeks) {
      const w = weekIndex(week);
      const from = rows.length;
      if (plan.short) {
        // Short time: ONE ring of every team over the week's seats, one step a week — each team goes without as often as
        // any other, and moves through the parts' early and late times as it goes round (a part of its own would leave
        // the same few teams sharing the gaps all season).
        const seats = shape.parts.flatMap(part => Array.from({ length: part.seats }, (_, seat) => ({ slot: part.byWeek.get(week)!, seat })));
        teams.forEach((t, i) => { const at = seats[mod(i + w, teams.length)]; if (at) place(at.slot, at.seat, t.id); });
      } else {
        for (const part of shape.parts) {
          const m = plan.members.get(part.key) ?? [];
          // Room to spare uses the earliest seats; the teams move through them a practice time a week.
          const step = m.length ? part.atOnce % m.length : 0;
          m.forEach((teamId, i) => place(part.byWeek.get(week)!, mod(i + w * step, m.length), teamId));
        }
      }
      weeks.push({ week, from, to: rows.length, slots: shape.parts.map(part => part.byWeek.get(week)!) });
    }
  }

  // Teams at the same time (Stage 3): a linked team moves to its partners' starts where it can, week by week, after the
  // plan above has given every team its count — so a rule never costs a team a practice (R4) and with no rule nothing moves.
  const kept = sameTimeStep({ rows, weeks, teams, rules: p.rules ?? [], partners: p.partners ?? [], settings: s });

  const t = planShape(typical.parts);
  const practicesAWeek = t.short ? t.seats : t.perTeam * teams.length;
  const turns = t.short || typical.parts.some(x => Math.ceil((t.members.get(x.key)?.length ?? 0) / x.atOnce) > 1);
  return {
    rows, slotIds, seatsAWeek, perTeam: t.perTeam, practicesAWeek, openAWeek: seatsAWeek - practicesAWeek,
    goWithout: t.short ? teams.length - t.seats : 0, turns, tooShort, kept,
  };
}

interface PlanWeek { week: string; from: number; to: number; slots: PracticeTimeSlot[] }

/** A practice as the same-time step reads it: a team, a start and an end (ms), a venue, its club day, and (another
 *  division's) the place it is at, for the report's "practices at Kinsmen Park". */
interface Held { teamId: string; startMs: number; endMs: number; venue: string | null; day: string; place?: string }

/**
 * TEAMS AT THE SAME TIME, PLANNED (round 2 Ask 6 A). Per week, a hill climb over this division's linked teams: move one
 * of a linked team's practices to another start the week offers — into a free seat, or swapping with the team there —
 * and keep the move only when the week keeps MORE of the rules (each same-time time met counts one, each pair apart
 * that overlaps counts one against). Every move keeps the hand-out's floors: a seat's teams at once, one practice per slot
 * per team, never a team twice at once. The partner's practices never move (they are another division's, as they stand).
 * Then the report, rule by rule. Mutates `rows`.
 * ⚖ A move is scored by the rules it touches only (the moved teams' rules; every other rule's score can't change), and the
 * climb works on numbers, writing a moved row back once at the end of its week: a 20-team division with 15 rules plans in
 * well under a second (the /simplify pass, 2026-11-27, measured 5.5 s when every try rescored the whole week).
 */
function sameTimeStep(p: {
  rows: PlannedPractice[];
  weeks: readonly PlanWeek[];
  teams: readonly PracticeTimeTeam[];
  rules: readonly PracticeRule[];
  partners: readonly PartnerPractice[];
  settings: PracticeSettings;
  /** The club's zone for the partners' days and clocks; Toronto's when none is given (the planner's admin caller). */
  timeZone?: string;
}): PracticeRuleKept[] {
  const inside = new Set(p.teams.map(t => t.id));
  const active = p.rules.map((rule, index) => ({ rule, index })).filter(({ rule }) => rule.teamIds.some(id => inside.has(id)));
  if (!active.length) return [];
  const len = p.settings.practiceMinutes * MIN;
  const named = new Set(active.flatMap(({ rule }) => rule.teamIds));
  // The other divisions' practices of the rules' teams, by club week and team.
  const outside = new Map<string, Map<string, Held[]>>();
  for (const x of p.partners) {
    if (inside.has(x.teamId) || !named.has(x.teamId)) continue;
    const day = utcToZonedInputs(x.scheduledAt, p.timeZone).date;
    const monday = mondayOfDay(day);
    const week = outside.get(monday) ?? outside.set(monday, new Map()).get(monday)!;
    (week.get(x.teamId) ?? week.set(x.teamId, []).get(x.teamId)!)
      .push({ teamId: x.teamId, startMs: Date.parse(x.scheduledAt), endMs: Date.parse(x.endsAt), venue: x.venueId, day, place: x.place });
  }
  const overlaps = (a: Held, b: Held) => a.startMs < b.endMs && b.startMs < a.endMs;
  const heldAt = (teamId: string, q: Pick<Position, 'slot' | 'startMs' | 'venue'>): Held =>
    ({ teamId, startMs: q.startMs, endMs: q.startMs + len, venue: q.venue, day: q.slot.day });

  /** Together: one start at one venue (a typed place is never together with anything). */
  const together = (a: Held, b: Held) => a.venue !== null && a.venue === b.venue && a.startMs === b.startMs;
  /** Same time: the first team's practices every other team of the rule shares a start with (each a time kept), at most
   *  the week's wanted (the fewest's). */
  const sameIn = (rule: PracticeRule, of: (teamId: string) => readonly Held[]) => {
    const lists = rule.teamIds.map(of);
    const wanted = Math.min(...lists.map(l => l.length));
    if (!wanted) return { wanted, met: [] as Held[] };
    const met = lists[0].filter(h => lists.every((l, i) => i === 0 || l.some(o => together(h, o))));
    return { wanted, met: met.slice(0, wanted) };
  };
  /** Never: each time two of the rule's teams overlap, one of them this division's — ONCE per pair, said by this
   *  division's practice (two of this division's teams clashing on a Monday is one Monday, not two: /review 2026-11-27). */
  const apartIn = (rule: PracticeRule, of: (teamId: string) => readonly Held[]) => {
    const all = rule.teamIds.flatMap(id => of(id));
    const clashes: Held[] = [];
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j];
        if (a.teamId !== b.teamId && (inside.has(a.teamId) || inside.has(b.teamId)) && overlaps(a, b)) clashes.push(inside.has(a.teamId) ? a : b);
      }
    }
    return clashes;
  };
  /** A rule with two or more of this division's teams AND another division's: a move of ONE of this division's teams
   *  can't complete a time (its partner here must follow), so the climb also counts each of this division's practices
   *  that stands with another division's team of the rule — a step toward the time, worth less than any time kept
   *  (/review 2026-11-27: two U12 teams together at 10:30 never moved to the U9 team's noon). */
  const anchored = active.map(({ rule }) =>
    rule.when === 'same' && rule.teamIds.some(id => !inside.has(id)) && rule.teamIds.filter(id => inside.has(id)).length >= 2);
  const TIME = 1000;
  const scoreOf = (r: number, of: (teamId: string) => readonly Held[]) => {
    const { rule } = active[r];
    if (rule.when === 'never') return -TIME * apartIn(rule, of).length;
    let score = TIME * sameIn(rule, of).met.length;
    if (anchored[r]) {
      const theirs = rule.teamIds.filter(id => !inside.has(id)).flatMap(id => of(id));
      for (const id of rule.teamIds) if (inside.has(id)) for (const h of of(id)) if (theirs.some(o => together(h, o))) score++;
    }
    return score;
  };

  /** This division's linked teams, each with the rules (by place in `active`) that name it. */
  const rulesOf = new Map<string, number[]>();
  active.forEach(({ rule }, r) => {
    for (const id of rule.teamIds) if (inside.has(id)) (rulesOf.get(id) ?? rulesOf.set(id, []).get(id)!).push(r);
  });
  const linked = [...rulesOf.keys()];
  /** The rules a move of these teams can change (every other rule's score stays as it was): theirs, once each. */
  const rulesTouched = (a: string, b: string | undefined) => {
    const mine = rulesOf.get(a) ?? [];
    const theirs = b === undefined ? [] : (rulesOf.get(b) ?? []).filter(r => !mine.includes(r));
    return theirs.length ? [...mine, ...theirs] : mine;
  };

  /** Each week as planned, for the report: the starts it offers and every team's practices that week. */
  const planned = p.weeks.map(week => {
    const positions = practiceStarts(week.slots, p.settings);
    const slotOf = new Map(week.slots.map(x => [x.id, x]));
    const posKey = (slotId: string, startMs: number) => `${slotId}|${startMs}`;
    const posAt = new Map(positions.map(q => [posKey(q.slot.id, q.startMs), q]));
    // The week's practices as numbers while the climb runs (local index j = row index − week.from).
    const n = week.to - week.from;
    const slotIdOf: string[] = [];
    const held: Held[] = [];
    const byTeam = new Map<string, number[]>();
    const occupants = new Map<string, number[]>();
    for (let j = 0; j < n; j++) {
      const r = p.rows[week.from + j];
      const startMs = Date.parse(r.scheduledAt);
      slotIdOf.push(r.slotId);
      const slot = slotOf.get(r.slotId)!;
      held.push(heldAt(r.teamId, { slot, startMs, venue: venueOfSlot(slot) }));
      (byTeam.get(r.teamId) ?? byTeam.set(r.teamId, []).get(r.teamId)!).push(j);
      const k = posKey(r.slotId, startMs);
      (occupants.get(k) ?? occupants.set(k, []).get(k)!).push(j);
    }
    const of = (teamId: string): readonly Held[] =>
      (inside.has(teamId) ? (byTeam.get(teamId) ?? []).map(j => held[j]) : outside.get(week.week)?.get(teamId) ?? []);
    const scores = active.map((_, r) => scoreOf(r, of));
    const set = (j: number, q: Position) => { slotIdOf[j] = q.slot.id; held[j] = heldAt(held[j].teamId, q); };
    const occupy = (j: number, from: string, to: string) => {
      const was = occupants.get(from)!;
      was.splice(was.indexOf(j), 1);
      const now = occupants.get(to) ?? occupants.set(to, []).get(to)!;
      now.push(j);
      now.sort((a, b) => a - b);
    };
    /** The hand-out's floors for one team after a move: one practice per slot, never twice at once. */
    const fine = (teamId: string) => {
      const own = byTeam.get(teamId) ?? [];
      for (let x = 0; x < own.length; x++) {
        for (let y = x + 1; y < own.length; y++) {
          if (slotIdOf[own[x]] === slotIdOf[own[y]] || overlaps(held[own[x]], held[own[y]])) return false;
        }
      }
      return true;
    };
    // Its own slot's other starts first, then the week's order: a move that keeps a team's place is the smaller one.
    const optionsOf = new Map<string, Position[]>();
    const options = (slotId: string) => optionsOf.get(slotId) ?? optionsOf.set(slotId,
      [...positions].sort((a, b) => Number(b.slot.id === slotId) - Number(a.slot.id === slotId) || a.startMs - b.startMs)).get(slotId)!;

    // A few rounds: each round takes the single best move; a week holds a handful of linked teams.
    const moved = new Set<number>();
    for (let round = 0; round < 4 * linked.length + 4; round++) {
      let best: { gain: number; j: number; q: Position; other: number | null; here: Position | undefined } | null = null;
      for (const teamId of linked) {
        for (const j of byTeam.get(teamId) ?? []) {
          const fromSlot = slotIdOf[j], fromHeld = held[j];
          const here = posAt.get(posKey(fromSlot, fromHeld.startMs));
          for (const q of options(fromSlot)) {
            if (q === here) continue;
            const there = occupants.get(posKey(q.slot.id, q.startMs)) ?? [];
            const tries: (number | null)[] = [...(there.length < q.cap ? [null] : []), ...there.filter(o => held[o].teamId !== teamId)];
            for (const other of tries) {
              if (other !== null && !here) continue;
              const otherSlot = other === null ? '' : slotIdOf[other], otherHeld = other === null ? null : held[other];
              set(j, q);
              if (other !== null) set(other, here!);
              const otherTeam = otherHeld?.teamId;
              const ok = fine(teamId) && (otherTeam === undefined || fine(otherTeam));
              let gain = 0;
              if (ok) for (const r of rulesTouched(teamId, otherTeam)) gain += scoreOf(r, of) - scores[r];
              slotIdOf[j] = fromSlot; held[j] = fromHeld;
              if (other !== null) { slotIdOf[other] = otherSlot; held[other] = otherHeld!; }
              if (ok && gain > 0 && (!best || gain > best.gain)) best = { gain, j, q, other, here };
            }
          }
        }
      }
      if (!best) break;
      const { j, q, other, here } = best;
      const fromKey = posKey(slotIdOf[j], held[j].startMs), toKey = posKey(q.slot.id, q.startMs);
      set(j, q);
      occupy(j, fromKey, toKey);
      moved.add(j);
      if (other !== null) { set(other, here!); occupy(other, toKey, fromKey); moved.add(other); }
      for (const r of rulesTouched(held[j].teamId, other === null ? undefined : held[other].teamId)) scores[r] = scoreOf(r, of);
    }
    for (const j of moved) {
      const h = held[j];
      p.rows[week.from + j] = { slotId: slotIdOf[j], teamId: h.teamId, scheduledAt: new Date(h.startMs).toISOString(), endsAt: new Date(h.endMs).toISOString() };
    }
    return { positions, of };
  });

  // ── The report ──
  return active.map(({ rule, index }) => {
    let wanted = 0, together = 0;
    const totals = new Map(rule.teamIds.map(id => [id, 0]));
    const days: string[] = [];
    const misses = new Map<string, { miss: PracticeMiss; count: number }>();
    for (const { positions, of } of planned) {
      for (const id of rule.teamIds) totals.set(id, totals.get(id)! + of(id).length);
      if (rule.when === 'never') {
        const clash = apartIn(rule, of);
        together += clash.length;
        days.push(...clash.map(h => h.day));
        continue;
      }
      const { wanted: w, met } = sameIn(rule, of);
      wanted += w;
      together += met.length;
      if (met.length >= w) continue;
      const miss = missOf(rule, of, positions, met);
      const key = JSON.stringify(miss);
      const entry = misses.get(key) ?? misses.set(key, { miss, count: 0 }).get(key)!;
      entry.count += w - met.length;
    }
    const fewest = [...totals.entries()].reduce((a, b) => (b[1] < a[1] ? b : a))[0];
    // The fewest's practices are the times; their days say "on 6 of 10 Sundays".
    if (rule.when === 'same') for (const { of } of planned) days.push(...of(fewest).map(h => h.day));
    const weekdays = [...new Set(days.map(weekdayOf))];
    const why = [...misses.values()].sort((a, b) => b.count - a.count)[0] ?? null;
    return {
      index, when: rule.when, teamIds: rule.teamIds, wanted: rule.when === 'never' ? 0 : wanted, together,
      weekday: weekdays.length === 1 ? weekdays[0] : null, fewest,
      unequal: [...totals.values()].some(n => n > totals.get(fewest)!), fewestPractices: totals.get(fewest)!, why,
    };
  });

  /** A missed week's reason: the first team of another division whose practice this division couldn't meet, read against
   *  the starts this division's time offers that day at that venue. All teams in this division: the time that lines up is
   *  another rule's (`held`). */
  function missOf(rule: PracticeRule, of: (teamId: string) => readonly Held[], positions: readonly Position[], met: readonly Held[]): PracticeMiss {
    for (const id of rule.teamIds) {
      if (inside.has(id)) continue;
      const theirs = of(id).find(h => !met.some(m => together(m, h)));
      if (!theirs) continue;
      const day = positions.filter(q => q.slot.day === theirs.day);
      if (!day.length) return { kind: 'noTime', teamId: id, weekday: weekdayOf(theirs.day) };
      const there = theirs.venue === null ? [] : day.filter(q => q.venue === theirs.venue);
      if (!there.length) return { kind: 'elsewhere', teamId: id, place: theirs.place ?? '' };
      const clock = utcToZonedInputs(new Date(theirs.startMs).toISOString(), p.timeZone).time;
      if (theirs.startMs < Math.min(...there.map(q => q.startMs))) return { kind: 'before', teamId: id, clock };
      // After the time ENDS, not after its last start: a practice inside the time that isn't a start is "between".
      const ends = Math.max(...there.map(q => {
        const c = clockOf(q.slot, p.settings);
        return Date.parse(q.slot.startsAt) + (c.endMin - c.startMin) * MIN;
      }));
      if (theirs.startMs >= ends) return { kind: 'after', teamId: id, clock };
      if (!there.some(q => q.startMs === theirs.startMs)) return { kind: 'between', teamId: id, clock };
      return { kind: 'held' };
    }
    return { kind: 'held' };
  }
}

/** Words. Settled: HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Practice time (h1)"; [marketing] marks the build's own drafts. */
export const PRACTICE_TIME_WORDS = {
  title: 'Practice time',
  eyebrow: (season: string, division: string) => `${season} · ${division}`,
  /** "U12's practice time". */
  timeHead: (division: string) => `${possessive(division)} practice time`,
  giveMore: (division: string) => `+ Give ${division} more time`,
  handHead: 'Hand it to the teams',
  eachPractice: 'Each practice',
  teamsAtOnce: 'Teams at once',
  minutes: (n: number) => `${n} minutes`,
  perFacility: (n: number) => `${n} per facility`,
  everyTeam: (n: number) => `Every team gets ${pluralize(n, 'practice')} a week.`,
  /** [marketing] the third field (owner 2026-10-27), its choices, and the line when the time holds fewer than the pick. */
  practicesAWeek: 'Practices a week',
  aWeek: (n: number) => `${n} a week`,
  notRoomFor: (n: number) => `There isn’t time for ${n} a week.`,
  open: (n: number) => (n === 1 ? '1 slot stays open.' : `${n} slots stay open.`),
  turns: 'Teams take turns at the early and late times, week by week.',
  /** [marketing] Club schedules Stage 2 (round 2 tab 6, Ask 5 A): under the three fields, only when the division's time
   *  has a part — "Field 1’s sides hold one team each. Teams at once is for whole facilities." */
  partsHoldOne: (fields: readonly { name: string; sections: number }[]) => {
    const kinds = [...new Set(fields.map(f => (f.sections === 2 ? 'sides' : 'quarters')))].sort();
    return `${joinWithAnd(fields.map(f => possessive(f.name)))} ${kinds.join(' and ')} hold one team each. Teams at once is for whole facilities.`;
  },
  /** [marketing] the time is short: who goes without, and that it goes round. */
  shortLead: (fit: number, teams: number) => `There’s room for ${fit} of ${teams} teams each week.`,
  shortTurns: (without: number) => `The other ${pluralize(without, 'team')} take${without === 1 ? 's' : ''} turns going without, week by week.`,
  /** [marketing] a practice longer than every slot; some slots shorter than a practice. */
  tooLong: (division: string) => `Each practice is longer than any of ${possessive(division)} practice time. Pick a shorter practice.`,
  tooShort: (n: number) => (n === 1 ? '1 part is shorter than a practice, so it stays open.' : `${n} parts are shorter than a practice, so they stay open.`),
  /** [marketing] a division with no teams to hand practices to. */
  noTeams: (division: string) => `${division} has no teams yet.`,
  /** 9d-3 (copy section A): step 1's foot. 4d reworded it (plan §6c neighbour): a told team's change waits in Changes to send, a never-told team's in Tell the families, and neither goes until the admin sends it. */
  foot: 'Nobody is emailed until you send it.',
  /** No count on the lime: the line above says what each team gets, and a total beside it read as a second answer. */
  handOut: 'Hand out practices',
  handOutPhone: 'Hand out',
  cancel: 'Cancel',
  close: 'Close',
  /** Settled in Part 3 (k3's sentence), and its door: the last words open House league's time on this piece. */
  empty: (division: string) => `${division} has no practice time yet.`,
  emptyDoor: 'Give it some of house league’s time.',
  loading: 'Loading practice time…',
  loadFailed: 'Practice time didn’t load. Try again.',
  saveFailed: 'The practices didn’t hand out. Try again.',
} as const;

// ── A PRACTICE'S WINDOW, READ FIRST (frame h2) ──────────────────────────────────────────────────────────────────

const WEEKDAY = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * "Every Wednesday to Aug 25" — h2's Repeats: the practices of its run that aren't cancelled. A club practice's run is the
 * team's practices from the same schedule on the same weekday and facility (a hand-out keeps a team's part, its clock
 * taking turns); a hand-booked one's is its series. Null when it stands alone.
 */
export function repeatsWords(practice: LeaguePractice, teamPractices: readonly LeaguePractice[], timeZone?: string): string | null {
  if (!practice.scheduledAt) return null;
  const day = (p: LeaguePractice) => (p.scheduledAt ? utcToZonedInputs(p.scheduledAt, timeZone).date : '');
  const weekday = weekdayOf(day(practice));
  const run = teamPractices.filter(p => p.status !== 'cancelled' && p.scheduledAt && (practice.clubScheduleSlotId
    ? p.clubScheduleSlotId && (p.fromSchedule ?? null) === (practice.fromSchedule ?? null)
      && p.orgVenueFacilityId === practice.orgVenueFacilityId && p.orgVenueId === practice.orgVenueId && weekdayOf(day(p)) === weekday
    : !!practice.recurrenceGroupId && p.recurrenceGroupId === practice.recurrenceGroupId));
  if (run.length < 2) return null;
  // "Every Wednesday" only when it IS every week from the first to the last: a team going round the short-time ring
  // has some Wednesdays, not every one (/review 2026-10-27).
  const days = [...new Set(run.map(day))].sort();
  if (days.some((d, i) => i > 0 && addCalendarDays(days[i - 1], 7) !== d)) return null;
  const last = days.at(-1)!;
  return `Every ${WEEKDAY[weekday]} to ${formatStoredDate(last, { withYear: false, timeZone })}`;
}

/** h2's words. The source line and the hint are the rep coach's own (one spelling: SCHEDULE_WORDS); [marketing] the rest. */
export const PRACTICE_WINDOW_WORDS = {
  eyebrow: (division: string) => `${division} · a practice`,
  title: (team: string) => `Practice · ${team}`,
  when: 'When',
  where: 'Where',
  repeats: 'Repeats',
  from: 'From',
  notes: 'Notes',
  /** "Maple Grove · summer 2027 · the club's schedule"; a slot the club has since removed names no schedule. */
  fromValue: (schedule: string | null | undefined) => (schedule ? `${schedule} ${SCHEDULE_COACH_WORDS.sourceTail}` : 'The club’s schedule'),
  /** The season's own time (Scheduling end to end Stage 6): "Riverdale Park · Fall 2026 · your own time", never the club's. */
  // dot-join-ok: the schedule and whose time it is (two items)
  fromOwnValue: (schedule: string | null | undefined) => (schedule ? `${schedule} · your own time` : 'Your own time'),
  /** The Practices view's card. */
  fromCard: (schedule: string | null | undefined) => (schedule ? `From ${schedule}` : 'From the club’s schedule'),
  onlyTheClub: SCHEDULE_WORDS.onlyTheClub,
  changeTime: (division: string) => `Change ${possessive(division)} practice time`,
  edit: 'Edit this practice',
  cancel: 'Cancel this practice',
  /** Scheduling simplicity pass 4c (owner 2026-12-10, rulings 1, 7 and 8): a cancelled practice comes back with Cancel's
   *  three scopes. */
  putBack: 'Put it back',
  /**
   * WHO IS TOLD, SAID AT THE ACT (4d, ruled 2026-12-12; Words tab; /legal 2026-12-12): the Cancel and Put back questions
   * (`act`) and the edit form's line under Notes (`edit`). Nobody is told at the press; a told team's change waits in Changes
   * to send. `hear` is the team's state from the practice read (`PracticeHear`); `null` = not read yet, and then only the
   * first sentence is said (/legal: an unread page can't know the team was told).
   */
  hear: {
    nobodyYet: 'Nobody is notified yet.',
    act: 'Nobody is notified yet. It waits in Changes to send, along with any game changes.',
    edit: 'Nobody is notified yet. A new day, time or place waits in Changes to send, along with any game changes.',
    neverTold: (team: string) => `No practice change is sent for ${team}. Its families haven’t been sent their practice times yet.`,
    teamsFirst: (division: string) => `${possessive(division)} teams aren’t published yet, so no family is notified.`,
    noFamily: (team: string) => `No family is registered on ${team} yet, so no family is notified.`,
    noEmail: (team: string) => `No family on ${team} has an email we can use, so no family is notified.`,
  },
  /** Said after a put-back that saved with a clash to warn of (/marketing: a result, not a fragment). */
  putBackSaid: (n: number) => (n === 1 ? 'Back on the schedule.' : `${n} practices back on the schedule.`),
  /** The older house league question (not the kit's window; drift recorded, plan §5 stage 4). /marketing 2026-12-10. */
  putBackQuestion: {
    title: 'Put practice back',
    one: 'Put this practice back',
    remaining: 'Put this and all remaining in the series back',
    all: 'Put the entire series back',
    keep: 'Keep it cancelled',
    button: 'Put it back',
    saving: 'Putting it back…',
    failed: 'Could not put the practice back',
  },
  /** The pencil on a series asks first (the rep coach's rows, ruled 2026-10-09). */
  scopeTitle: 'Edit which practices?',
  scopeOne: SERIES_SCOPE_ROWS[0].label('practice'),
  scopeRest: SERIES_SCOPE_ROWS[1].label('practice'),
  scopeNext: 'Edit',
  /** Back to the practice, read first (the × closes the window). */
  scopeCancel: 'Cancel',
  /** Add a practice, and the pencil's form (`PracticeFormWindow`). */
  form: {
    addTitle: 'Add a practice',
    team: 'Team',
    kind: 'How often',
    single: 'Single',
    series: 'Recurring series',
    date: 'Date',
    dayOfWeek: 'Day of week',
    fromDate: 'From date',
    toDate: 'To date',
    startTime: 'Start time',
    endTime: 'End time',
    cancel: 'Cancel',
    create: 'Create practice',
    createSeries: 'Create series',
    saving: 'Saving…',
  },
  editRestHint: 'Each practice keeps its own date. The time, place and notes change for this one and the ones after it.',
  saved: (n: number) => `${pluralize(n, 'practice')} changed.`,
  couldNotSave: 'Couldn’t save. Try again.',
  dropped: 'The connection dropped. Check it and try again.',
  refusals: {
    cancelled: 'This practice is cancelled, so it can’t move.',
    /** Put it back on one that isn't cancelled (another admin put it back first). */
    notCancelled: 'This practice isn’t cancelled, so there’s nothing to put back.',
    badTime: 'Pick a date and a start time.',
    badSeries: 'Pick a first date, a last date, a start time and an end time.',
  },
} as const;

/**
 * A team's state for who is told about a practice change (4d): `waits` (told before, published, a family we can email —
 * the change waits in Changes to send), else the first reason nothing is sent, in this order: the division's teams aren't
 * published, no family is registered, its families never had their first practice email, none has an email we can use.
 * Decided on the server (`readPracticeSeason`); the same order as `practiceHearOf` below.
 */
export type PracticeHear = 'waits' | 'teamsFirst' | 'noFamily' | 'neverTold' | 'noEmail';

/** The order above, from the facts (pure: the read and the tests decide it the same way). */
export function practiceHearOf(p: { published: boolean; registered: boolean; told: boolean; emailable: boolean }): PracticeHear {
  if (!p.published) return 'teamsFirst';
  if (!p.registered) return 'noFamily';
  if (!p.told) return 'neverTold';
  return p.emailable ? 'waits' : 'noEmail';
}

/** The sentence for a question (`act`) or the edit form (`edit`); an unread state says only that nobody is notified yet. */
export function practiceHearWords(hear: PracticeHear | null | undefined, where: 'act' | 'edit', team: string, division: string): string {
  const H = PRACTICE_WINDOW_WORDS.hear;
  switch (hear) {
    case 'waits': return where === 'edit' ? H.edit : H.act;
    case 'teamsFirst': return H.teamsFirst(division);
    case 'noFamily': return H.noFamily(team);
    case 'neverTold': return H.neverTold(team);
    case 'noEmail': return H.noEmail(team);
    default: return H.nobodyYet;
  }
}

/** [marketing] The house-league coach's team page (11b·C): the team's practices from today on — since 9d-2b Part 5 one
 *  Schedule list with the games (g3: "Practice · 6:00 – 7:00 p.m."). */
export const COACH_PRACTICE_WORDS = {
  practice: 'Practice',
  none: 'No practices yet.',
  from: PRACTICE_WINDOW_WORDS.fromCard,
  cancelled: 'Cancelled',
} as const;

/** [marketing] The route's refusals, one sentence each. */
export const PRACTICE_TIME_REFUSALS = {
  notFound: 'That season or division isn’t this club’s.',
  seasonClosed: 'This season is finished, so its practices can’t change.',
  badRequest: 'Pick a division, a practice length and how many teams share a facility.',
  badSettings: 'Pick a practice length between 15 minutes and 4 hours, and 1 to 4 teams at once.',
  nothing: 'There’s nothing to hand out: no practice fits this time.',
  changed: (division: string) => `${possessive(division)} practice time changed while you were looking. Here it is again.`,
  slotFull: 'A slot would hold more teams at once than you picked. Here it is again.',
  teamTwice: (team: string) => `${team} would be at two practices at once. Here it is again.`,
} as const;
