/**
 * league-practice-figures.ts — EACH TEAM'S PRACTICES, BEFORE THEY ARE HANDED OUT (Scheduling, end to end, Stage 4: ruling
 * 7 of 2026-11-27 and the Stage 4 asks S4·1 to S4·3, ruled as recommended 2026-11-29; drawing
 * https://claude.ai/artifact/2ikX1f4jjRufXWw4HEqYBg, source docs/projects/active/SCHEDULING_STAGE4_DRAWINGS.html). Client-safe,
 * pure: Practice time's window works its table out of the plan it already made, as the settings change.
 *
 * ⚖ FROM THE PLAN'S ROWS, NEVER A SECOND COUNT. Every figure is read off `planPractices`'s rows — the practices the lime
 * hands out — so the table sums to them and changes exactly when they do.
 * ⚖ S4·1 — WHAT THIS HAND-OUT GIVES. The rows cover only time still to come (the planner's header), so mid-season the
 * table counts the practices still to come, not the season By team counts; the caption gives the dates, first to last.
 * ⚖ START COLUMNS ARE BY TEAM'S RULE (S2·1, `startColumnsOf` in lib/league-team-facts.ts): up to three start times, a
 * column each; past three, Earliest, In between and Latest within each day at each place. Not a second rule.
 * ⚖ S4·2 — AMBER ON BY TEAM'S TEST: a team with fewer practices than the team with the most (lib/league-team-facts.ts's
 * `off.practices`), so the window marks the teams By team will mark once they are handed out. Weeks off joins while any
 * team misses a week of the plan (a week some team practises in), amber on the same teams.
 * ⚖ S4·3 — THE NIGHT AND THE PLACE, a quiet line under the team's name, only while the teams' lines differ (a side of a
 * field is a place): never Day and Place columns (they do not fit the 640px window beside three start times).
 */
import { formatStoredDate, mondayOfDay } from './timezone.ts';
import { joinWithAnd } from './utils.ts';
import { weekdayPlural } from './permit-words.ts';
import { startColumnsOf, type StartColumns } from './league-team-facts.ts';
import type { PlannedPractice, PracticeTimeSlot, PracticeTimeTeam } from './league-practice-time.ts';

export interface PracticeTeamFigures {
  teamId: string;
  name: string;
  /** Its practices in the plan. */
  practices: number;
  /** Weeks of the plan it has no practice in. */
  weeksOff: number;
  /** Its practices at each start column, in `columns` order. */
  starts: number[];
  /** "Thursdays, Diamond 1" — null while every team's line would read the same (S4·3). */
  where: string | null;
  /** Fewer practices than the team with the most (S4·2): Practices and Weeks off are amber. */
  off: boolean;
}

export interface PracticeFigures {
  /** By name. */
  teams: PracticeTeamFigures[];
  columns: StartColumns;
  /** The first and last club days the plan hands a practice out on. */
  from: string;
  to: string;
  /** Some team misses a week of the plan: the Weeks off column joins. */
  anyWeeksOff: boolean;
}

const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });

/** [marketing] The table's words (S4·1–S4·3). */
export const PRACTICE_FIGURES_WORDS = {
  /** The caption: what the button hands out, first day to last (S4·1). A year only when the dates cross one. */
  caption: (from: string, to: string) => {
    if (from === to) return `What each team gets on ${formatStoredDate(from, { withYear: false })}`;
    const withYear = from.slice(0, 4) !== to.slice(0, 4);
    return `What each team gets, ${formatStoredDate(from, { withYear })} to ${formatStoredDate(to, { withYear })}`;
  },
  team: 'Team',
  practices: 'Practices',
  weeksOff: 'Weeks off',
  /** The group heading over the start columns (By team's reads "Games starting at"). */
  startingAt: 'Starting at',
  /** "Thursdays, Diamond 1": a weekly night, plural as every recurring-day line in the product says it (/marketing). */
  whereOne: (weekday: number, place: string) => `${weekdayPlural(weekday)}, ${place}`,
  /** A team that moves around more than two nights and places, week by week (the short time's turns). */
  whereMany: 'Different nights and places, week by week',
} as const;

/**
 * Each team's figures from the plan's rows. Null when the plan hands nothing out (no table: the lime is gone too).
 */
export function practiceFigures(p: {
  rows: readonly PlannedPractice[];
  slots: readonly PracticeTimeSlot[];
  teams: readonly PracticeTimeTeam[];
}): PracticeFigures | null {
  const { rows } = p;
  if (!rows.length) return null;
  const W = PRACTICE_FIGURES_WORDS;

  // Each slot's facts once (a season has thousands of rows over far fewer slots): its row's club day, week, and where.
  // A place's words are its facility's name, with its venue's when another venue has a facility of the same name.
  const keysOfName = new Map<string, Set<string>>();
  for (const s of p.slots) keysOfName.set(s.place, (keysOfName.get(s.place) ?? new Set()).add(s.placeKey));
  const facts = new Map(p.slots.map(s => {
    const place = (keysOfName.get(s.place)?.size ?? 1) > 1 && s.venue ? `${s.venue} ${s.place}` : s.place;
    return [s.id, { slot: s, week: mondayOfDay(s.day), whereKey: `${s.weekday}|${place}`, where: { weekday: s.weekday, place } }];
  }));
  // The plan's rows are built from these slots (planPractices), so every row has its slot's facts.
  const factsOf = (r: PlannedPractice) => facts.get(r.slotId)!;

  const { columns, columnOf } = startColumnsOf(rows.map((r, i) => ({ id: String(i), scheduledAt: r.scheduledAt, place: factsOf(r).slot.placeKey, day: factsOf(r).slot.day })));
  const width = columns.kind === 'times' ? columns.times.length : 3;

  let from = '';
  let to = '';
  const planWeeks = new Set<string>();
  const per = new Map(p.teams.map(t => [t.id, { n: 0, weeks: new Set<string>(), starts: Array.from({ length: width }, () => 0), where: new Map<string, { weekday: number; place: string }>() }]));
  rows.forEach((r, i) => {
    const f = factsOf(r);
    const team = per.get(r.teamId)!;
    if (!from || f.slot.day < from) from = f.slot.day;
    if (f.slot.day > to) to = f.slot.day;
    planWeeks.add(f.week);
    team.n += 1;
    team.weeks.add(f.week);
    team.starts[columnOf.get(String(i))!] += 1;
    team.where.set(f.whereKey, f.where);
  });

  const most = Math.max(...[...per.values()].map(t => t.n));
  const whereOf = (pairs: { weekday: number; place: string }[]) => {
    const sorted = [...pairs].sort((a, b) => a.weekday - b.weekday || byName(a.place, b.place));
    return sorted.length > 2 ? W.whereMany : joinWithAnd(sorted.map(x => W.whereOne(x.weekday, x.place)));
  };
  const teams = [...p.teams].sort((a, b) => byName(a.name, b.name) || a.id.localeCompare(b.id)).map(t => {
    const f = per.get(t.id)!;
    return {
      teamId: t.id, name: t.name, practices: f.n, weeksOff: planWeeks.size - f.weeks.size, starts: f.starts,
      // By team's test (lib/league-team-facts.ts `off.practices`): fewer than the team with the most.
      where: f.where.size ? whereOf([...f.where.values()]) : null, off: f.n < most,
    };
  });
  // The line shows only while it tells teams apart (S4·3): one diamond on one night says nothing a row needs.
  // (A team with no practice has no line, and is no reason to show the others'.)
  const lines = new Set(teams.flatMap(t => (t.where ? [t.where] : [])));
  if (lines.size <= 1) for (const t of teams) t.where = null;

  return { teams, columns, from, to, anyWeeksOff: teams.some(t => t.weeksOff > 0) };
}
