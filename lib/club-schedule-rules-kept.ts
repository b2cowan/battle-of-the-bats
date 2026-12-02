/**
 * THE RULES KEPT (Club schedules Stage 3, R2, R4, R8 — round 1 drawing, tab 8). Every sharing rule and every
 * teams-at-the-same-time rule read against a schedule as it stands: how often it was kept, out of how often it could be,
 * and the first reason for each time it wasn't. The drafts' cards (`measure`, `lib/club-schedule-engine.ts`), the
 * schedule page's one line and its Open slots window (`scheduleGaps`, `lib/club-schedule-gaps.ts`) all read this one
 * report, so a draft and a saved schedule (a hand move included) read alike. Pure and client-safe; its words are
 * `GAP_WORDS`' rule sentences and `ruleLine`.
 *
 * It reads the rules through `ruleChecks` — the drafts' own reading of days off, start and finish times and facilities
 * kept for a group — so those reasons are the drafts'. It does not model a practices-a-day limit or no back-to-back days:
 * a time those kept a team away reads as the fact that is left ("practiced at another time that week", "had no practice
 * that week") — true, if not the whole cause.
 */
import { ruleChecks, ruleMembers, sharingPools, type ScheduleRules } from './club-schedule-settings';
import type { GapSlot } from './club-schedule-gaps';

/**
 * Why a rule wasn't kept one time — the first found, in this order, of the missing team (sharing: the partner of the team
 * alone): `off` a day off (its note) · `game` a game day · `times` outside its start and finish times · then, sharing
 * only, `part` (the slot is less than a whole facility, which is never shared) · `kept` every other place there then (the
 * slot's facility, sharing) is kept for a group it isn't in · `places` no other place was free there then · `busy` it
 * practiced somewhere else then · `cap` its practices-a-week rule was used up · `elsewhere` it practiced at another time
 * that week · `share` it had no practice that week. Never at the same time: `hand` a slot of it was locked or moved by
 * hand · `drafts` the drafts placed it so (a share outranks the rule, round 1 Ask 10 A).
 */
export type RuleMissWhy = 'part' | 'off' | 'game' | 'times' | 'kept' | 'places' | 'busy' | 'cap' | 'elsewhere' | 'share' | 'hand' | 'drafts';

/** The reasons from the least telling to the most: in a sharing pool of three or more, the partner whose reason is
 *  latest here is the one named ("C had no practice that week" over "B has a game day" — C could have been there), and a
 *  slot that is part of a facility, which no free partner could share, is the most telling of all. */
const WHY_ORDER: readonly RuleMissWhy[] = ['off', 'game', 'times', 'kept', 'places', 'busy', 'cap', 'elsewhere', 'share', 'part'];

export interface RuleMiss {
  day: string;
  startClock: string;
  /** The team the reason is about (null: the slot's own, or the rule's). */
  teamId: string | null;
  why: RuleMissWhy;
  /** A day off's note ("school trip"). */
  note: string | null;
}

export interface RuleKept {
  /** `sharing` a sharing rule · `same` at the same time · `never` never at the same time. */
  kind: 'sharing' | 'same' | 'never';
  /** Who the rule names, as it names them ("the Junior teams"); a sharing rule's teams at once. */
  rule: { teamIds: readonly string[]; groupIds: readonly string[]; atOnce?: number };
  /** Each of its teams among the schedule's, in order, with its practices. */
  got: { teamId: string; got: number }[];
  /** The team with the fewest practices: the most a same-time rule can be kept is its count (R4 — a team never gets
   *  extra time to match another). */
  fewest: string;
  /** How often it could be kept: the fewest's practices (same time), every start a team of it practices (sharing), 0
   *  (never at the same time). */
  wanted: number;
  /** How often it was: together (same time), with no team of it alone (sharing), or — never at the same time — together
   *  all the same. */
  together: number;
  /** Each time it wasn't, in date order: the fewest's practice apart, a start a team practiced alone, or a start the teams
   *  were together. */
  misses: RuleMiss[];
  /** All the time is on one weekday, one time a day ("on 8 of 10 Sundays"); null: counted in times. */
  weekday: number | null;
}

export interface RuleReportInput {
  slots: readonly GapSlot[];
  teams: readonly { id: string; groupId: string | null }[];
  rules: Pick<ScheduleRules, 'daysOff' | 'windows' | 'fieldsBy' | 'maxPerWeek' | 'avoidBookings'> & Partial<Pick<ScheduleRules, 'sharing' | 'sameTime'>>;
  /** A game that day — asked only while "never on a game day" is on (the caller's gate): the drafts' own (`Rules.gameOn`),
   *  or the page's from its view's game days. Absent: game days unknown, never a reason. */
  gameOn?: (teamId: string, day: string) => boolean;
}

type When = Pick<GapSlot, 'day' | 'startClock' | 'endClock'>;
export const overlaps = (a: When, b: When) => a.day === b.day && a.startClock < b.endClock && b.startClock < a.endClock;
const byWhen = (a: { day: string; startClock: string }, b: { day: string; startClock: string }) => a.day.localeCompare(b.day) || a.startClock.localeCompare(b.startClock);
/** One start in one building — where a same-time group stands together (R3, Ask 7 A). The report and a hand move's check. */
const moment = (s: Pick<GapSlot, 'day' | 'startClock' | 'venueId'>) => `${s.day}|${s.startClock}|${s.venueId}`;

/**
 * EVERY SHARING AND SAME-TIME RULE, KEPT OR NOT, in the rules' order (sharing first). A rule naming fewer than two of the
 * teams does nothing and is not reported.
 */
export function ruleReport(input: RuleReportInput): RuleKept[] {
  const { rules, teams } = input;
  const sharing = rules.sharing ?? [], sameTime = rules.sameTime ?? [];
  if (!sharing.length && !sameTime.length) return [];
  const checks = ruleChecks(rules);
  const teamById = new Map(teams.map(t => [t.id, t]));
  const byTeam = new Map<string, GapSlot[]>();
  for (const s of input.slots) for (const id of s.teamIds) (byTeam.get(id) ?? byTeam.set(id, []).get(id)!).push(s);
  for (const list of byTeam.values()) list.sort(byWhen);
  const mine = (id: string) => byTeam.get(id) ?? [];
  // Each start's places, only when a same-time rule asks for them.
  let atMemo: Map<string, GapSlot[]> | null = null;
  const at = () => {
    if (atMemo) return atMemo;
    atMemo = new Map();
    for (const s of input.slots) { const k = moment(s); (atMemo.get(k) ?? atMemo.set(k, []).get(k)!).push(s); }
    return atMemo;
  };
  const weekdays = new Set(input.slots.map(s => s.weekday));
  const weekday = weekdays.size === 1 ? [...weekdays][0] : null;
  // A place a team could have stood on: free of every team and, when "never over a booking" is on, of a booking.
  const freePlace = (s: GapSlot) => !s.teamIds.length && (!rules.avoidBookings || !s.heldBy || s.locked || s.movedByHand);

  const why = (kind: 'sharing' | 'same', teamId: string, s: GapSlot): RuleMiss => {
    const miss = (w: RuleMissWhy, note: string | null = null, who: string | null = teamId): RuleMiss => ({ day: s.day, startClock: s.startClock, teamId: who, why: w, note });
    const team = teamById.get(teamId) ?? { id: teamId, groupId: null };
    const off = checks.dayOff(teamId, s);
    if (off) return miss('off', off.note ?? null);
    if (input.gameOn?.(teamId, s.day)) return miss('game');
    if (!checks.fits(teamId, s)) return miss('times');
    // Sharing: a part is never shared, whoever the partner is — after the partner's own reasons, which are the cause
    // when it couldn't be there at all (a team alone lands on a half facility as readily as on a whole one).
    if (kind === 'sharing' && (s.weight ?? 1) < 1) return miss('part', null, null);
    if (kind === 'same') {
      const places = (at().get(moment(s)) ?? []).filter(x => x !== s);
      if (places.length && places.every(x => checks.keptOut(team, x))) return miss('kept');
      if (!places.some(x => freePlace(x) && !checks.keptOut(team, x))) return miss('places');
    } else if (checks.keptOut(team, s)) return miss('kept');
    const theirs = mine(teamId);
    if (theirs.some(x => overlaps(x, s))) return miss('busy');
    if (rules.maxPerWeek != null && theirs.filter(x => x.week === s.week).length >= rules.maxPerWeek) return miss('cap');
    if (theirs.some(x => x.week === s.week)) return miss('elsewhere');
    return miss('share');
  };

  /** The weekday form only when the rule's times fall on that weekday, one a day. */
  const dayForm = (days: readonly string[]) => (weekday != null && new Set(days).size === days.length ? weekday : null);
  const out: RuleKept[] = [];
  const report = (kind: RuleKept['kind'], r: RuleKept['rule'], members: readonly string[], part: { wanted: number; together: number; misses: RuleMiss[]; days: readonly string[] }) => {
    const got = members.map(id => ({ teamId: id, got: mine(id).length }));
    const fewest = got.reduce((a, b) => (b.got < a.got ? b : a)).teamId;
    // Named as it is counted (/review 2026-11-27): only the teams it named that this schedule has (a team in an earlier
    // sharing rule, or not ticked, is counted nowhere here, so it is named nowhere), and only a group one of them is in.
    const rule = {
      teamIds: r.teamIds.filter(id => members.includes(id)),
      groupIds: r.groupIds.filter(g => members.some(id => teamById.get(id)?.groupId === g)),
      ...(r.atOnce != null ? { atOnce: r.atOnce } : {}),
    };
    out.push({ kind, rule, got, fewest, wanted: part.wanted, together: part.together, misses: part.misses, weekday: dayForm(part.days) });
  };

  // AT THE SAME TIME: each of the fewest's practices is a time the group could be together (R4); it was when every other
  // member stood at that start in that building.
  const same = (members: readonly string[]) => {
    const fewest = members.reduce((a, b) => (mine(b).length < mine(a).length ? b : a));
    const starts = new Map(members.map(id => [id, new Set(mine(id).map(moment))]));
    const misses: RuleMiss[] = [];
    let n = 0;
    for (const s of mine(fewest)) {
      const k = moment(s);
      const absent = members.find(id => id !== fewest && !starts.get(id)!.has(k));
      if (absent) misses.push(why('same', absent, s)); else n++;
    }
    return { wanted: mine(fewest).length, together: n, misses, days: mine(fewest).map(s => s.day) };
  };
  // SHARING: each start a team of the rule practices is a time; it was kept when no team of the rule practiced alone then
  // (a team on its own is billed the whole facility — the consequence the drawing says once, y-2). A miss names the first
  // team alone, and the reason is its partner's.
  const shared = (members: readonly string[]) => {
    const times = new Map<string, Set<GapSlot>>();
    for (const id of members) for (const s of mine(id)) {
      const k = `${s.day}|${s.startClock}`;
      (times.get(k) ?? times.set(k, new Set()).get(k)!).add(s);
    }
    const misses: RuleMiss[] = [];
    let n = 0;
    const keys = [...times.keys()].sort();
    for (const k of keys) {
      const lone = [...times.get(k)!].find(s => s.teamIds.filter(id => members.includes(id)).length < 2);
      if (!lone) { n++; continue; }
      // Each partner's first reason, and the most telling of them (the earliest in the order): in a pool of three, "B has a
      // game day" is no reason when C was free (/review 2026-11-27).
      const alone = lone.teamIds.find(id => members.includes(id))!;
      const reasons = members.filter(id => id !== alone).map(id => why('sharing', id, lone));
      misses.push(reasons.reduce((a, b) => (WHY_ORDER.indexOf(b.why) > WHY_ORDER.indexOf(a.why) ? b : a)));
    }
    return { wanted: keys.length, together: n, misses, days: keys.map(k => k.split('|')[0]) };
  };
  // NEVER AT THE SAME TIME: each start two of its teams overlap, once (each pair compared day by day).
  const apart = (members: readonly string[]) => {
    const onDay = (id: string) => {
      const m = new Map<string, GapSlot[]>();
      for (const s of mine(id)) (m.get(s.day) ?? m.set(s.day, []).get(s.day)!).push(s);
      return m;
    };
    const days = members.map(onDay);
    const seen = new Set<string>();
    const misses: RuleMiss[] = [];
    for (let a = 0; a < members.length; a++) for (let b = a + 1; b < members.length; b++) {
      for (const [day, xs] of days[a]) for (const x of xs) for (const y of days[b].get(day) ?? []) {
        if (!overlaps(x, y)) continue;
        const first = x.startClock <= y.startClock ? x : y;
        const k = `${first.day}|${first.startClock}`;
        if (seen.has(k)) continue;
        seen.add(k);
        misses.push({ day: first.day, startClock: first.startClock, teamId: null, why: x.locked || x.movedByHand || y.locked || y.movedByHand ? 'hand' : 'drafts', note: null });
      }
    }
    misses.sort(byWhen);
    return { wanted: 0, together: misses.length, misses, days: misses.map(m => m.day) };
  };

  const { pools } = sharingPools(sharing, teams);
  sharing.forEach((r, i) => {
    if (pools[i].teamIds.length >= 2) report('sharing', r, pools[i].teamIds, shared(pools[i].teamIds));
  });
  for (const r of sameTime) {
    const members = ruleMembers(r, teams).map(t => t.id);
    if (members.length >= 2) report(r.when === 'never' ? 'never' : 'same', r, members, r.when === 'never' ? apart(members) : same(members));
  }
  return out;
}

// ── A hand change against the same-time rules (Stage 3, R7 — round 1 drawing, tab 7 "A hand move that breaks a group") ──

/**
 * A same-time rule a hand change breaks. `same`: `teamId` left a start its group stood at together, and `others` are
 * the teams still there. `never`: `teamId` now overlaps `others`, which a rule keeps apart from it. `times` is each day
 * it happens, in order, at the others' start.
 */
export interface RuleBreak {
  when: 'same' | 'never';
  /** The team the change moved (the one dragged, or the one it swapped with). */
  teamId: string;
  others: string[];
  times: { day: string; startClock: string; weekday: number }[];
}

type BreakSlot = Pick<GapSlot, 'key' | 'day' | 'week' | 'weekday' | 'startClock' | 'endClock' | 'venueId' | 'teamIds'>;

/**
 * WHAT A HAND CHANGE BREAKS (R7): the slots as they are, and the edits a move or swap makes (`planMove`'s, or one
 * week's), read against the same-time rules the way `ruleReport` counts them — together is one start in one building
 * (R3, Ask 7 A: two sides of one field are two places), apart is never overlapping on a day. Only what the change
 * breaks: a group already apart, or a pair already overlapping, is the report's, not the move's; a week that loses one
 * start together but gains another loses nothing. A break warns and never refuses (R7: the one refusal stays a team
 * twice at once). Pure; the drag's verdict (`dropVerdict`), the which-weeks menu and the notice after the drop ask it.
 */
export function rulesBrokenBy(input: {
  slots: readonly BreakSlot[];
  edits: readonly { slotKey: string; teamIds: readonly string[] }[];
  teams: readonly { id: string; groupId: string | null }[];
  rules: { sameTime?: readonly { teamIds: readonly string[]; groupIds: readonly string[]; when: 'same' | 'never' }[] };
}): RuleBreak[] {
  const rules = input.rules.sameTime ?? [];
  if (!rules.length || !input.edits.length) return [];
  const edited = new Map(input.edits.map(e => [e.slotKey, e.teamIds]));
  // The teams the change moves: in an edited slot before or after, not both.
  const changed = new Set<string>();
  const weeks = new Set<string>();
  for (const s of input.slots) {
    const after = edited.get(s.key);
    if (!after) continue;
    weeks.add(s.week);
    for (const t of after) if (!s.teamIds.includes(t)) changed.add(t);
    for (const t of s.teamIds) if (!after.includes(t)) changed.add(t);
  }
  if (!changed.size) return [];
  // Each team's slots in each week the change reaches, before it and after it.
  type Held = Map<string, BreakSlot[]>;
  const held = (teamsOf: (s: BreakSlot) => readonly string[]): Held => {
    const m: Held = new Map();
    for (const s of input.slots) {
      if (!weeks.has(s.week)) continue;
      for (const t of teamsOf(s)) { const k = `${s.week}|${t}`; (m.get(k) ?? m.set(k, []).get(k)!).push(s); }
    }
    return m;
  };
  const before = held(s => s.teamIds), after = held(s => edited.get(s.key) ?? s.teamIds);
  const out = new Map<string, RuleBreak>();
  const add = (when: RuleBreak['when'], teamId: string, others: string[], s: BreakSlot) => {
    const k = `${when}|${teamId}|${others.join(',')}`;
    const b = out.get(k) ?? out.set(k, { when, teamId, others, times: [] }).get(k)!;
    if (!b.times.some(t => t.day === s.day && t.startClock === s.startClock)) b.times.push({ day: s.day, startClock: s.startClock, weekday: s.weekday });
  };

  for (const r of rules) {
    const members = ruleMembers(r, input.teams).map(t => t.id);
    if (members.length < 2 || !members.some(id => changed.has(id))) continue;
    for (const w of weeks) {
      const inWeek = (m: Held, id: string) => m.get(`${w}|${id}`) ?? [];
      if (r.when === 'same') {
        // The starts in the week where every member stood, before and after.
        const together = (m: Held) => {
          const [first, ...rest] = members.map(id => new Map(inWeek(m, id).map(s => [moment(s), s])));
          return new Map([...first].filter(([k]) => rest.every(x => x.has(k))));
        };
        const was = together(before), is = together(after);
        if (is.size >= was.size) continue;
        for (const [k, s] of was) {
          if (is.has(k)) continue;
          const at = (id: string) => inWeek(after, id).some(x => moment(x) === k);
          const stayers = members.filter(at);
          for (const id of members) if (!at(id) && changed.has(id)) add('same', id, stayers.length ? stayers : members.filter(x => x !== id), s);
        }
      } else {
        for (const a of members) {
          if (!changed.has(a)) continue;
          for (const b of members) {
            if (b === a) continue;
            // Each overlap of the two in the week, by its two slots, before and after.
            const pairs = (m: Held) => {
              const found = new Map<string, BreakSlot>();
              for (const x of inWeek(m, a)) for (const y of inWeek(m, b)) if (overlaps(x, y)) found.set(`${x.key}|${y.key}`, y);
              return found;
            };
            const was = pairs(before), is = pairs(after);
            if (is.size <= was.size) continue;
            for (const [k, y] of is) if (!was.has(k)) add('never', a, [b], y);
          }
        }
      }
    }
  }
  for (const b of out.values()) b.times.sort(byWhen);
  return [...out.values()].sort((x, y) => byWhen(x.times[0], y.times[0]));
}
