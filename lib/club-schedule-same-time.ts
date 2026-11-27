/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * TEAMS AT THE SAME TIME, ON ENTRY (Club schedules Stage 3, Session 3A — R6 and round 1 Ask 11 A; drawing
 * SCHEDULE_HALVES_SAME_TIME_DRAWINGS.html, round 1 tab 7, notes n-1 to n-3).
 *
 * The reader (`readScheduleSettings`) checks a same-time rule's SHAPE. What needs the teams and the time is here, and the
 * window and the routes ask the same function: New schedule as the teams are picked (the open rule's amber line, the
 * closed row, Generate's error line) on its cut of the form's time, the routes (`readScheduleRequest`) on their cut of the
 * same time as it is sent — so a rule the window would hold is refused if it is ever sent, and nothing else is. An edit
 * on the stored schedule (take a permit off) never asks it: a rule saved earlier never blocks one. Pure and client-safe.
 *
 * What R6 can know (n-1): a team off on every day of the time; start and finish times that never meet; more teams than
 * places at any one start (a side is a place, Ask 7 A — the cut never cuts two overlapping parts at one start, so the
 * slots at one start ARE its places); facilities kept for a group that keep the teams apart. What it can't: game days and
 * bookings, which change week to week — they go to the per-rule report (3B). It reads the rules through the engine's own
 * `ruleChecks`, so a group it lets through is one the drafts read the same way.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { cutSlots, ruleChecks, slotSize, type ScheduleTime, type Slot } from './club-schedule-engine';
import { ruleMembers, sharingPools, type ScheduleSettings } from './club-schedule-settings';
import { SAME_TIME_WORDS as S } from './club-schedule-words';
import type { VenueFacilities } from './permit-time';
import { joinWithAnd } from './utils';

export interface SameTimeTeam { id: string; groupId: string | null; name: string }

/** A rule's refusal: `short` on its closed row, the error line and the server; `open`, when it says more, under the
 *  rule's fields (R6's reason). */
export interface SameTimeProblem { short: string; open?: string }

type Rules = Pick<ScheduleSettings['rules'], 'daysOff' | 'windows' | 'fieldsBy' | 'sharing' | 'sameTime'>;
type Checks = ReturnType<typeof ruleChecks>;

/** The time cut for the window's R6 — the drafts' own cut of the form's time (prime only flags a slot; it never moves
 *  one), so a place R6 counts is a slot the builder could fill. The routes' cut is `checkTime`'s, of the same time. */
export const sameTimeSlots = (time: ScheduleTime, settings: Pick<ScheduleSettings, 'slotMinutes' | 'changeoverMinutes'>, venueFacilities: VenueFacilities): Slot[] =>
  cutSlots(time, { slotMinutes: settings.slotMinutes, changeoverMinutes: settings.changeoverMinutes, prime: null, venueFacilities });

/**
 * EVERY SAME-TIME RULE'S REFUSAL, in the rules' order (null where a rule is fine). `ticked`: the schedule's ticked teams
 * (a rule naming fewer than two of them does nothing and is refused nowhere); `slots`: the time cut as the drafts cut it,
 * or null to leave R6 out (the time isn't whole yet, or the route's cut was refused on its own). Per rule, in order: Ask 11 (a team in a
 * sharing rule), a team in two at-the-same-time rules, two teams both together and apart, then R6 — at the same time only.
 */
export function sameTimeProblems(rules: Rules, ticked: readonly SameTimeTeam[], slots: readonly Slot[] | null): (SameTimeProblem | null)[] {
  if (!rules.sameTime.length) return [];
  const members = rules.sameTime.map(r => ruleMembers(r, ticked));
  const ids = members.map(m => new Set(m.map(t => t.id)));
  const { poolOf } = sharingPools(rules.sharing, ticked);
  const r6 = slots && rules.sameTime.some(r => r.when === 'same') ? lineUp(slots, rules) : null;
  return rules.sameTime.map((rule, i) => {
    const mine = members[i];
    if (mine.length < 2) return null;
    const sharer = mine.find(t => poolOf.has(t.id));
    if (sharer) return { short: S.inSharing(sharer.name) };
    // A rule naming fewer than two ticked teams does nothing, so it never refuses another.
    const others = rules.sameTime.flatMap((r, j) => (j === i || members[j].length < 2 ? [] : [{ when: r.when, ids: ids[j] }]));
    if (rule.when === 'same') {
      const twice = mine.find(t => others.some(o => o.when === 'same' && o.ids.has(t.id)));
      if (twice) return { short: S.inTwo(twice.name) };
    }
    // Two teams one rule puts together and another keeps apart.
    for (const o of others) {
      if (o.when === rule.when) continue;
      const shared = mine.filter(t => o.ids.has(t.id));
      if (shared.length >= 2) return { short: S.togetherAndApart(shared[0].name, shared[1].name) };
    }
    const why = rule.when === 'same' && r6 ? r6(mine) : null;
    if (!why) return null;
    const names = joinWithAnd(mine.map(t => t.name));
    return { short: S.never(names), open: S.neverWhy(names, why) };
  });
}

/** The first same-time rule refused, in its short face, or null — what the routes refuse with. */
export const sameTimeRefusal = (settings: Pick<ScheduleSettings, 'teamIds' | 'rules'>, teams: readonly SameTimeTeam[], slots: readonly Slot[] | null): string | null =>
  sameTimeProblems(settings.rules, teams.filter(t => settings.teamIds.includes(t.id)), slots).find(p => p)?.short ?? null;

/**
 * R6 ON ONE CUT: the time grouped once by start and building, the rules read once, then for each group WHY ITS TEAMS CAN
 * NEVER LINE UP, as the clause after the colon — or null when some start could hold them all. Each single reason is
 * asked of the WHOLE time, so what it says is true of it ("never has 3 facilities at one start" means never, not "never
 * on the days they're free"): places, then days, then start and finish times; then the three together; then the
 * facilities kept for a group.
 */
function lineUp(slots: readonly Slot[], rules: Rules): (members: readonly SameTimeTeam[]) => string | null {
  const checks = ruleChecks(rules);
  const byStart = new Map<string, Slot[]>();
  for (const s of slots) {
    const k = `${s.venueId}|${s.startMs}`;
    (byStart.get(k) ?? byStart.set(k, []).get(k)!).push(s);
  }
  const starts = [...byStart.values()];
  const days = [...new Set(slots.map(s => s.weekday))].sort((a, b) => a - b);
  const sides = slots.some(s => slotSize(s) < 1);
  return members => {
    if (!starts.length) return null;
    const free = (g: Slot[]) => members.every(t => !checks.off(t.id, g[0]));
    const inTimes = (g: Slot[]) => members.every(t => checks.fits(t.id, g[0]));
    // 1 · Enough places at one start.
    if (!starts.some(g => g.length >= members.length)) return S.tooFewPlaces(members.length, sides);
    // 2 · Days.
    if (!starts.some(free)) {
      const allOff = members.find(t => days.every(d => checks.offEvery(t.id, d)) || slots.every(s => checks.off(t.id, s)));
      if (!allOff) return S.neverSameDay;
      return days.length === 1 && checks.offEvery(allOff.id, days[0]) ? S.offEvery(allOff.name, days[0]) : S.offEveryDay(allOff.name);
    }
    // 3 · Start and finish times.
    if (!starts.some(inTimes)) {
      const alone = members.find(t => !starts.some(g => checks.fits(t.id, g[0])));
      return alone ? S.timesFitNone(alone.name) : S.timesNeverMeet;
    }
    // 4 · Each alone leaves a start, but never the same one.
    const open = starts.filter(g => g.length >= members.length && free(g) && inTimes(g));
    if (!open.length) return S.noStartFits;
    // 5 · Facilities kept for a group: each team its own place it may use.
    return open.some(g => placesFor(members, g, checks)) ? null : S.keptApart;
  };
}

/** Whether each team can have its own place at this start — a matching by augmenting paths (each team tries a place,
 *  moving a team already there to another of its own), so a large group never costs more than teams × places². */
function placesFor(members: readonly SameTimeTeam[], places: readonly Slot[], checks: Checks): boolean {
  const choices = members.map(t => places.map((s, i) => (checks.keptOut(t, s) ? -1 : i)).filter(i => i >= 0));
  const holder = new Array<number>(places.length).fill(-1);
  const seat = (k: number, seen: boolean[]): boolean => {
    for (const i of choices[k]) {
      if (seen[i]) continue;
      seen[i] = true;
      if (holder[i] < 0 || seat(holder[i], seen)) { holder[i] = k; return true; }
    }
    return false;
  };
  return choices.every((_, k) => seat(k, new Array<boolean>(places.length).fill(false)));
}
