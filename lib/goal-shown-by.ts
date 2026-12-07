/**
 * ═══ A GOAL AND THE TEST THAT SHOWS IT (Coach Awards and Goals Stage 1, asks G1–G3 ruled 2026-12-06) ═══
 *
 * A goal may name ONE of the team's own tests or skills (`shownByTypeId`, mig 610). This module is
 * the one home for what that link says, read by three surfaces that must never disagree:
 *  · the open goal on the player's Skills & goals (the "Shown by" block),
 *  · the Review the goal sheet (the quiet block above "How it's going"),
 *  · the review POST, which keeps the result the sheet showed as a COPY on the review.
 *
 * ⚠ A LINK SHOWS AND NEVER GRADES (owner rulings 2026-09-16, restated by G1): no percent, no target
 * line, no "on track", no projected date, never "faster" or "better", and a result never moves a
 * goal's status. The change is the progress report's own sentence — arithmetic in the test's unit,
 * with the aim named beside it — so this module re-derives nothing: the latest result, the change
 * and the counts all come from `progressSeries` (the Player progress report's one series), the
 * whole season, the headline.
 *
 * A SKILL has no number: its result is an observation's rating word. "Latest rating" is the newest
 * observation of the skill that carries a word, with its date — an observation with a note alone
 * says nothing a single line could show.
 */
import { attemptCount, progressSeries, scopeLine, statedChangeParts, type ChangeParts } from './development-report.ts';
import { MAX_TYPE_NAME_LEN } from './development-input.ts';
import { aimSentence } from './measurable-definition.ts';
import { pluralize } from './utils.ts';
import type {
  RepDevelopmentGoalReviewShown, RepPlayerDevelopmentGoal, RepPlayerMeasurable, RepPlayerObservation, RepTeamMeasurableType,
} from './types';

export interface ShownByTest {
  kind: 'test';
  type: RepTeamMeasurableType;
  /** "higher is the aim" · "aim: 62–68 mph" · "record only" — the Metrics tab's words. */
  aim: string;
  /** The latest result in its own words ("79 km/h", "2 of 3 in range") and its date; null with nothing recorded. */
  latest: { result: string; on: string } | null;
  /** "4 km/h higher since Sep 10" — null with one result (a point is not a change) or none. */
  change: string | null;
  /** The same change in its parts, for the column and the phone row. */
  changeParts: ChangeParts | null;
  /** Recorded results (a session's attempts are ONE result) and the attempts behind them. */
  results: number;
  attempts: number;
  /** The progress report's scope line ("2 recorded results · 6 attempts · higher is the aim"); null with nothing recorded. */
  scope: string | null;
}

export interface ShownBySkill {
  kind: 'skill';
  type: RepTeamMeasurableType;
  /** The newest observation's rating word and its date; null when no observation carries one. */
  latest: { result: string; on: string } | null;
}

export type ShownByFacts = ShownByTest | ShownBySkill;

/** The type a goal names, looked up in the team's library (retired ones included) — or null. */
export function shownByType(
  goal: { shownByTypeId: string | null }, types: readonly RepTeamMeasurableType[],
): RepTeamMeasurableType | null {
  if (!goal.shownByTypeId) return null;
  return types.find(t => t.id === goal.shownByTypeId) ?? null;
}

/**
 * What the named test or skill says about this player, this season. `measurables` and
 * `observations` may be the player's whole lists; they are filtered to the type here.
 */
export function shownByFacts(
  type: RepTeamMeasurableType,
  measurables: readonly RepPlayerMeasurable[],
  observations: readonly RepPlayerObservation[],
): ShownByFacts {
  if (type.kind === 'skill') {
    const rated = observations
      .filter(o => o.measurableTypeId === type.id && o.descriptor?.trim())
      .sort((a, b) => b.observedOn.localeCompare(a.observedOn) || b.createdAt.localeCompare(a.createdAt));
    const newest = rated[0];
    return { kind: 'skill', type, latest: newest ? { result: newest.descriptor!.trim(), on: newest.observedOn } : null };
  }
  const readings = measurables.filter(m => m.measurableTypeId === type.id);
  const series = progressSeries(readings, type, { show: 'headline', compare: 'season' });
  const results = series.points.length;
  const newestPoint = series.points[results - 1];
  return {
    kind: 'test',
    type,
    aim: aimSentence(type),
    latest: series.answer ? { result: series.answer.value, on: series.answer.on } : null,
    change: results > 1 ? series.change : null,
    changeParts: results > 1 ? statedChangeParts(series.points[0], newestPoint, series.def, series.unit) : null,
    results,
    attempts: attemptCount(series),
    scope: results > 0 ? scopeLine(series) : null,
  };
}

/** The facts for the test or skill a goal names — null when it names none, or it is gone. */
export function goalShownFacts(
  goal: { shownByTypeId: string | null },
  types: readonly RepTeamMeasurableType[],
  measurables: readonly RepPlayerMeasurable[],
  observations: readonly RepPlayerObservation[],
): ShownByFacts | null {
  const type = shownByType(goal, types);
  return type ? shownByFacts(type, measurables, observations) : null;
}

/** The goals still being worked on that name this test or skill — Player progress's line. */
export function workingGoalsShownBy(
  goals: readonly RepPlayerDevelopmentGoal[], typeId: string,
): RepPlayerDevelopmentGoal[] {
  return goals.filter(g => g.status === 'working' && g.shownByTypeId === typeId);
}

/** The copy a review keeps (mig 610) — null when there is no result to keep. */
export function shownSnapshot(facts: ShownByFacts): RepDevelopmentGoalReviewShown | null {
  if (!facts.latest) return null;
  return {
    typeId: facts.type.id,
    // The columns' CHECKs (name ≤ 40, result ≤ 80) — the name already is; the result is held to it.
    typeName: facts.type.name.trim().slice(0, MAX_TYPE_NAME_LEN),
    result: facts.latest.result.slice(0, 80),
    on: facts.latest.on,
  };
}

/** "2 results" / "1 result" — the Recorded column's lead. */
export function resultsWord(n: number): string {
  return pluralize(n, 'result');
}

/** "6 attempts" — said only when there are more attempts than results (one attempt each says nothing more). */
export function attemptsWord(facts: ShownByTest): string | null {
  return facts.attempts > facts.results ? pluralize(facts.attempts, 'attempt') : null;
}

/** The first letter up — "Higher is the aim" under the test's name. */
export function firstUpper(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
