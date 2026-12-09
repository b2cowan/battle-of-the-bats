/**
 * What a season's practice PLANS were about, for the Development report's list of focus-area tags
 * no plan covered (Practice Plans Phase 3, frames 08–09).
 *
 * ⚰ This used to answer a second, per-player question ("In a plan", plus a count banner). REMOVED
 * (owner, 2026-12-08): it only measured whether a coach had typed names into a plan. Nothing here
 * reads who is in a plan, and it should not start again.
 *
 *  1. **PLANNED, never done (§4).** This reads what a coach INTENDED. Nothing records what was
 *     actually run (D4).
 *  2. **Absence of data is never absence of need.** An UNTAGGED focus area can't be matched
 *     against anything, so it is never reported as uncovered. Only tags a coach actually chose are
 *     compared, and never against a child's name.
 */
import type { PracticePlan } from './rep-practice-plan';

/**
 * How many practice plans a season needs before "haven't appeared in a plan" means anything.
 *
 * ⚠ The same instinct as `insight-findings.ts`'s DEV_MIN_USAGE: a rule that fires on thin data
 * erodes trust in the whole surface. One plan into a season, nearly every tag is legitimately
 * unplanned and saying so is noise about the calendar, not a fact about coaching.
 */
export const COVERAGE_MIN_PLANS = 3;

export interface PlanCoverage {
  /** How many practice plans the season holds. A fact about the SEASON, never about a player. */
  planCount: number;
  /**
   * Every tag name any plan in the season was about, lower-cased — the plans' own tags, the tag
   * names snapshotted onto drill-backed stations, and the legacy free-text "kind of practice".
   *
   * ⚠ Names, not ids, and that is what lets a merged-away tag still read correctly: a practice
   * already written carries the words it carried at the time.
   */
  coveredTagNames: Set<string>;
}

/**
 * Walk a season's practice plans once and collect what they were about.
 *
 * @param practices the season's practices that have a plan, each with the tag NAMES on the event.
 */
export function summarizePlanCoverage(
  practices: readonly { plan: PracticePlan | null; tagNames?: readonly string[] }[],
): PlanCoverage {
  const coveredTagNames = new Set<string>();
  let planCount = 0;

  for (const { plan, tagNames } of practices) {
    if (!plan) continue;
    planCount += 1;
    for (const name of tagNames ?? []) {
      const t = name.trim().toLowerCase();
      if (t) coveredTagNames.add(t);
    }
    // The drill tags snapshotted onto each station — what the practice was about, derived from
    // what is actually in it rather than from one more field a coach had to fill in.
    for (const block of plan.blocks) {
      for (const station of block.stations ?? []) {
        for (const name of station.drillTags ?? []) {
          const t = name.trim().toLowerCase();
          if (t) coveredTagNames.add(t);
        }
      }
    }
    // Legacy free-text "kind of practice" (slice 1a). ⚠ Read, never written and never migrated —
    // a plan written before tags existed must keep counting as being about what it said it was.
    for (const name of plan.practiceTypes ?? []) {
      const t = name.trim().toLowerCase();
      if (t) coveredTagNames.add(t);
    }
  }

  return { planCount, coveredTagNames };
}

/**
 * Focus-area tags no planned practice was about — the report's second new section.
 *
 * ⚠ **TAGS, never focus areas and never players.** A focus area is the coach's own specific words
 * about one child ("loading their back hip"); printing those in a list of gaps would put a
 * paraphrased judgement about a named minor on a report page. The tag is the grouping handle, and
 * grouping is all this section needs.
 *
 * ⚠ **An UNTAGGED focus area is never reported.** The product cannot tell whether tonight's
 * hitting practice covered "loading their back hip" if nobody said what that area is about, and
 * absence of data must not read as absence of need — the same rule that keeps an untagged area at
 * full strength in the focus rail.
 *
 * ⚠ **SILENT UNTIL THE SEASON HAS ENOUGH PLANS TO JUDGE BY** (`COVERAGE_MIN_PLANS`). One plan
 * into a season, every tag a coach has not yet planned around is "uncovered", and saying so is
 * noise about the calendar rather than a fact about coaching.
 *
 * ⚠ It also closes a worse case: the practices read is deliberately non-fatal (`.catch(() => [])`
 * on a pre-migration database), and without this gate a SWALLOWED READ FAILURE would produce an
 * empty covered-set and confidently list EVERY active focus tag as a gap. A confident wrong answer
 * built out of an error is the worst thing this surface can do.
 *
 * @param goals ACTIVE focus areas across the roster; the caller has already filtered by status.
 */
export function uncoveredFocusTags(
  goals: readonly { tagId: string | null; tagName: string | null }[],
  coverage: PlanCoverage,
): { id: string; name: string }[] {
  if (coverage.planCount < COVERAGE_MIN_PLANS) return [];
  const out = new Map<string, { id: string; name: string }>();
  for (const goal of goals) {
    if (!goal.tagId || !goal.tagName) continue;
    const key = goal.tagName.trim().toLowerCase();
    if (!key || coverage.coveredTagNames.has(key)) continue;
    if (!out.has(goal.tagId)) out.set(goal.tagId, { id: goal.tagId, name: goal.tagName });
  }
  // Alphabetical — an ORDER OF WORDS, not of need. Sorting by how many players share a tag would
  // rank areas against each other and, one step on, the children behind them.
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}
