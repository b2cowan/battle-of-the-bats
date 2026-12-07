'use client';
import Link from 'next/link';
import { formatShortDate } from '@/lib/measurable-format';
import { aimShort } from '@/lib/measurable-definition';
import { GOAL_STATUS_LABELS, shownLine } from '@/lib/development-goal-history';
import { possessive } from '@/lib/utils';
import { attemptsWord, firstUpper, resultsWord, type ShownByFacts } from '@/lib/goal-shown-by';
import type { RepDevelopmentGoalReviewShown, RepPlayerDevelopmentGoal } from '@/lib/types';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import css from './PlayerDevelopment.module.css';

/**
 * ═══ "SHOWN BY" — a goal and the test or skill that shows it (Coach Awards and Goals Stage 1) ═══
 * Drawn on the deep dive's Stage 1 tab (drawings 1 and 3, ruled G1 2026-12-06). The facts come from
 * `lib/goal-shown-by` (the progress report's own series), so this file only lays them out.
 *
 * ⚠ A LINK SHOWS AND NEVER GRADES: no percent, no target line, no "on track", no projected date,
 * never "faster" or "better" — the change is arithmetic in the test's unit with the aim beside it
 * (owner rulings 2026-09-16; `tests/unit/goal-shown-by.test.ts` holds the words).
 *
 * On the goal: four facts in four columns — what shows it and its aim, the latest result and its
 * date, the change and the date it is counted from, and how many results stand behind it. A
 * computer reads them as a table with headings; a phone reads label/value rows (drawing 1's phone
 * frame: Shown by · Aim · Latest · Change · Recorded). With one result there is no change; a skill
 * shows its latest rating word and its date. Both renderings are in the tree and the stylesheet
 * shows one (the portal's figure-rows pattern).
 */
export function GoalShownByBlock({ facts, progressHref, firstName }: {
  facts: ShownByFacts;
  /** Player progress for this player and this test or skill; null when the report cannot show them. */
  progressHref: string | null;
  /** The possessive in the link: "Ava’s progress on this test →". */
  firstName: string;
}) {
  const latest = facts.latest;
  const aim = facts.kind === 'test' ? firstUpper(facts.aim) : 'Skill';
  const change = facts.kind === 'test' ? facts.changeParts : null;
  const recorded = facts.kind === 'test' && facts.results > 0
    ? { lead: resultsWord(facts.results), sub: attemptsWord(facts) }
    : null;
  const noun = facts.kind === 'skill' ? 'skill' : 'test';

  return (
    <div className={css.shownBy}>
      {/* ── a computer: one row of facts under their headings ── */}
      <table className={css.shownTable}>
        <thead>
          <tr>
            <th scope="col">Shown by</th>
            <th scope="col">Latest</th>
            {change && <th scope="col">Change</th>}
            {recorded && <th scope="col">Recorded</th>}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><b>{facts.type.name}</b><small>{aim}</small></td>
            <td>
              {latest ? <><b>{latest.result}</b><small>{formatShortDate(latest.on)}</small></> : <span className={css.shownNone}>{noneYet(facts)}</span>}
            </td>
            {change && (
              <td><b>{change.lead}</b>{change.since && <small>{change.since}</small>}{change.extra && <small>{change.extra}</small>}</td>
            )}
            {recorded && <td><b>{recorded.lead}</b>{recorded.sub && <small>{recorded.sub}</small>}</td>}
          </tr>
        </tbody>
      </table>

      {/* ── a phone: label on the left, value on the right ── */}
      <dl className={css.shownRows}>
        <div><dt>Shown by</dt><dd>{facts.type.name}</dd></div>
        {facts.kind === 'test' && <div><dt>Aim</dt><dd>{firstUpper(aimShort(facts.type))}</dd></div>}
        <div>
          <dt>Latest</dt>
          <dd>{latest ? resultOn(latest) : <span className={css.shownNone}>{noneYet(facts)}</span>}</dd>
        </div>
        {change && (
          <div>
            <dt>Change</dt>
            <dd>{change.since ? `${change.lead} ${change.since}` : change.lead}{change.extra && <><br />{change.extra}</>}</dd>
          </div>
        )}
        {recorded && <div><dt>Recorded</dt><dd>{recorded.lead}</dd></div>}
      </dl>

      {progressHref && <Link href={progressHref} className={styles.insightsOpsLink}>{possessive(firstName)} progress on this {noun} →</Link>}
    </div>
  );
}

/**
 * The Review the goal sheet's block (drawing 3): a quiet block with a rule at its left, above
 * "How it's going", so it never looks like a field to fill in. The same two lines the progress
 * report prints, word for word: the answer with its change, then the scope line. Nothing to tick —
 * the review keeps the result it shows (the server works it out at save, from the same record).
 */
export function ReviewShownByBlock({ facts }: { facts: ShownByFacts }) {
  const latest = facts.latest;
  let answer: string;
  if (!latest) answer = noneYet(facts);
  // dot-join-ok: the progress report's own answer line, word for word (drawing 3) — two items, a quiet block.
  else if (facts.kind === 'test' && facts.change) answer = `${resultOn(latest)} · ${facts.change}`;
  else answer = resultOn(latest);
  return (
    <div className={css.shownQuiet} role="group" aria-label={`The result this review keeps: ${facts.type.name}`}>
      <b>{facts.type.name}</b>
      <span>{answer}</span>
      {facts.kind === 'test' && facts.scope && <small>{facts.scope}</small>}
    </div>
  );
}

/** An existing review's sheet: the result THAT review kept, in the words it was kept in. */
export function KeptResultBlock({ shown }: { shown: RepDevelopmentGoalReviewShown }) {
  return (
    <div className={css.shownQuiet} role="group" aria-label="The result this review kept">
      <span>{shownLine(shown)}</span>
    </div>
  );
}

/**
 * Insights › Development › Player progress (drawing 4): one quiet line between the answer and the
 * chart, only when a WORKING goal names the test being read — the goal's words, its status as the
 * coach last set it, and a door to the player's goals. It says nothing about whether the result is
 * enough. Several working goals naming one test are one row each (roster order: the goals' own).
 */
export function ProgressGoalLine({ goals, firstName, goalsHref }: {
  goals: readonly Pick<RepPlayerDevelopmentGoal, 'id' | 'focusArea' | 'status'>[];
  firstName: string;
  /** The player's Goals view, opened on this goal, with the way back to this report. */
  goalsHref: (goalId: string) => string;
}) {
  if (goals.length === 0) return null;
  return (
    <div className={css.shownBy}>
      <table className={css.shownTable}>
        <thead>
          <tr>
            <th scope="col">Goal this test shows</th>
            <th scope="col">Status</th>
            <th scope="col"><span className={styles.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {goals.map(g => (
            <tr key={g.id}>
              <td><b>{g.focusArea}</b></td>
              <td><b>{GOAL_STATUS_LABELS[g.status]}</b></td>
              <td><Link href={goalsHref(g.id)} className={styles.devReportRowLink}>{possessive(firstName)} goals →</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      {goals.map(g => (
        <div key={g.id} className={css.shownPhoneOnly}>
          <dl className={css.shownRows}>
            <div><dt>Goal this test shows</dt><dd>{g.focusArea}</dd></div>
            <div><dt>Status</dt><dd>{GOAL_STATUS_LABELS[g.status]}</dd></div>
          </dl>
          <Link href={goalsHref(g.id)} className={styles.insightsOpsLink}>{possessive(firstName)} goals →</Link>
        </div>
      ))}
    </div>
  );
}

function noneYet(facts: ShownByFacts): string {
  return facts.kind === 'skill' ? 'No rating yet' : 'No result recorded yet';
}

/** "79 km/h on Nov 22". */
function resultOn(latest: { result: string; on: string }): string {
  return `${latest.result} on ${formatShortDate(latest.on)}`;
}
