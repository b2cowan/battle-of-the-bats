import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  firstReviewOn, firstReviewHint, FIRST_REVIEW_DEFAULT, FIRST_REVIEW_OPTIONS,
  attentionNames, undatedGoalsLine, hasDatedWorkingGoal, lastReviewedWords, NOT_REVIEWED_YET, goalDatePatchAfterReviewEdit,
} from '../../lib/development-goal-review-dates.ts';
import { formatShortDate } from '../../lib/measurable-format.ts';

/**
 * Coach Awards and Goals Stage 3 — goals that cannot go quiet (L1–L4 ruled 2026-12-06; owner calls 1–3, 2026-12-08).
 * The overview's amber line and green label, the window's First review, and Coverage's Last reviewed.
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');
const PAGE = 'app/[orgSlug]/coaches/teams/[teamId]/development/page.tsx';
const SHEET = 'components/coaches/GoalSheet.tsx';
const PANEL = 'app/[orgSlug]/coaches/teams/[teamId]/history/development/panel.tsx';
const PLAYER = 'components/coaches/PlayerDevelopmentSection.tsx';
const BOARD = 'app/api/coaches/[orgSlug]/teams/[teamId]/development/board/route.ts';

const goal = (status: string, reviewOn: string | null = null) => ({ status, reviewOn });

describe('First review (L2)', () => {
  it('opens on "In a month" and offers the three answers in order', () => {
    assert.equal(FIRST_REVIEW_DEFAULT, 'month');
    assert.deepEqual(FIRST_REVIEW_OPTIONS.map(o => o.label), ['In two weeks', 'In a month', 'No date']);
  });

  it('counts from the given local day, across a month and a year end', () => {
    assert.equal(firstReviewOn('twoWeeks', '2026-12-08'), '2026-12-22');
    assert.equal(firstReviewOn('month', '2026-12-08'), '2027-01-08');
    assert.equal(firstReviewOn('month', '2027-01-31'), '2027-02-28');
    assert.equal(firstReviewOn('none', '2026-12-08'), null);
  });

  it('says the day it means, and nothing under "No date"', () => {
    assert.match(firstReviewHint('2027-01-06') ?? '', /^Review on .+\. Change it later on the goal\.$/);
    assert.equal(firstReviewHint(null), null);
  });
});

describe('Edit wording never sends a date (the PATCH carries the whole values object)', () => {
  const sheet = read(SHEET);
  it('hands a date over only with an add: the wording values never hold one', () => {
    const values = /export interface GoalSheetValues \{[\s\S]*?\n\}/.exec(sheet)?.[0] ?? '';
    assert.ok(values, 'GoalSheetValues not found');
    assert.doesNotMatch(values, /reviewOn/);
    assert.match(sheet, /editing \? null : \{ playerId: askPlayer \? playerId : null, reviewOn: firstReviewDate \}/);
    assert.match(read(PLAYER), /body: JSON\.stringify\(add \? \{ \.\.\.v, reviewOn: add\.reviewOn \} : v\),/);
  });
  it('shows First review only while adding', () => {
    assert.match(sheet, /\{!editing && \(\s*<div[^>]*>\s*<span className=\{styles\.label\} id=\{firstReviewLabel\}>First review<\/span>/);
  });
  it('asks Player only from the overview, never on an edit', () => {
    assert.match(sheet, /const askPlayer = !editing && !!players;/);
  });
});

describe('The date set by hand (owner 2026-12-08: only typing moves it)', () => {
  it('stays when a correction leaves that review\'s Next review alone', () => {
    assert.deepEqual(goalDatePatchAfterReviewEdit(null, null), {});
    assert.deepEqual(goalDatePatchAfterReviewEdit('2027-01-08', '2027-01-08'), {});
  });
  it('takes what the coach entered when they change it, including nothing', () => {
    assert.deepEqual(goalDatePatchAfterReviewEdit('2027-01-08', '2027-02-01'), { reviewOn: '2027-02-01' });
    assert.deepEqual(goalDatePatchAfterReviewEdit(null, '2027-02-01'), { reviewOn: '2027-02-01' });
    assert.deepEqual(goalDatePatchAfterReviewEdit('2027-01-08', null), { reviewOn: null });
  });
  it('is never moved by removing a review', () => {
    const db = read('lib/db.ts');
    const remove = db.slice(db.indexOf('export async function deleteRepDevelopmentGoalReview('));
    const body = remove.slice(0, remove.indexOf('return { goal };'));
    assert.ok(body.includes('recomputeRepPlayerDevelopmentGoalFromReviews(goalId, teamId, playerId);'));
    assert.doesNotMatch(body, /reviewOn/);
  });
  it('is saved as the date alone, so no review goes on the history', () => {
    assert.match(read(PLAYER), /body: JSON\.stringify\(\{ reviewOn \}\),/);
  });
});

describe('Review goal keeps a date still ahead (owner 2026-12-08)', () => {
  const dialog = read('components/coaches/ReviewGoalDialog.tsx');
  it('carries the goal\'s own date only while it is after today, on a working goal', () => {
    assert.ok(dialog.includes("const carried = !editing && goal.reviewOn && goal.reviewOn > today ? goal.reviewOn : '';"));
    assert.ok(dialog.includes("goal.status === 'working' ? carried : ''"));
  });
  it('takes the carried date out again when the review closes or parks the goal', () => {
    assert.ok(dialog.includes("next === 'working' ? on || carried : on === carried ? '' : on"));
  });
});

describe('The amber line (L3)', () => {
  const rows = (n: number, perPlayer = 1) => Array.from({ length: n }, (_, i) => ({
    name: `P${i + 1}`, goals: Array.from({ length: perPlayer }, () => goal('working')),
  }));

  it('is gone at zero, and never counts a dated, achieved or parked goal', () => {
    assert.equal(undatedGoalsLine([]), null);
    assert.equal(undatedGoalsLine([{ name: 'A', goals: [goal('working', '2027-01-08'), goal('achieved'), goal('parked')] }]), null);
  });

  it('says one goal in the singular', () => {
    assert.deepEqual(undatedGoalsLine(rows(1)), { headline: '1 goal has no review date', names: 'P1' });
  });

  it('names four or fewer players in full, roster order', () => {
    assert.equal(undatedGoalsLine(rows(2))?.names, 'P1 and P2');
    assert.equal(undatedGoalsLine(rows(4))?.names, 'P1, P2, P3 and P4');
  });

  it('counts GOALS in the headline and PLAYERS in "and N more"', () => {
    const line = undatedGoalsLine(rows(10));
    assert.deepEqual(line, { headline: '10 goals have no review date', names: 'P1, P2, P3, P4 and 6 more' });
    const two = undatedGoalsLine(rows(5, 2));
    assert.deepEqual(two, { headline: '10 goals have no review date', names: 'P1, P2, P3, P4 and 1 more' });
  });

  it('skips players whose goals all have a date, keeping roster order', () => {
    const line = undatedGoalsLine([
      { name: 'A', goals: [goal('working')] },
      { name: 'B', goals: [goal('working', '2027-01-08')] },
      { name: 'C', goals: [goal('working')] },
    ]);
    assert.equal(line?.names, 'A and C');
  });
});

describe('A coach without Internal notes, and the two amber lines (walk §644 answers)', () => {
  const page = read(PAGE);
  it('is told the goals are hidden: no count, no door, no review wording in the all-clear', () => {
    assert.match(page, /goalsHidden=\{caps \? !canViewDevelopmentGoals\(caps\) : false\}/);
    assert.match(page, /boardReady && !goalsHidden \? <>\{working\.length\}/);
    assert.match(page, /goalsHidden \? 'Goals are hidden from you\. They need Internal notes\.'/);
    assert.match(page, /\{!goalsHidden && \(\s*<div className=\{kit\.foot\}>\s*<Link href=\{focusHref\}/);
    assert.match(page, /\{goalsHidden \? '' : 'no review is due, '\}every player has a result/);
  });
  it('joins names the same way under both lines', () => {
    assert.equal(attentionNames(['Ana', 'Ben', 'Cy']), 'Ana, Ben and Cy');
    assert.equal(attentionNames(['A', 'B', 'C', 'D', 'E', 'F']), 'A, B, C, D and 2 more');
    assert.match(page, /<small>\{attentionNames\(unmeasured\.map\(playerName\)\)\}<\/small>/);
  });
});

describe('The green label needs a dated working goal (L3)', () => {
  it('reads the working goals only', () => {
    assert.equal(hasDatedWorkingGoal([goal('working'), goal('working')]), false);
    assert.equal(hasDatedWorkingGoal([goal('achieved', '2027-01-08')]), false);
    assert.equal(hasDatedWorkingGoal([goal('working'), goal('working', '2027-01-08')]), true);
  });

  it('the overview gates the green chip on it, and counts the amber line in Needs attention', () => {
    const page = read(PAGE);
    assert.match(page, /hasDatedWorkingGoal\(working\)\s*\?\s*<CoachChip tone="good">no reviews due<\/CoachChip>/);
    assert.match(page, /\+ \(undated \? 1 : 0\);/);
    assert.match(page, /<b>\{undated\.headline\}<\/b>[\s\S]{0,200}href=\{focusHref\}/, 'the amber line opens Current focus');
  });
});

describe('Add goal from the overview (L1)', () => {
  const page = read(PAGE);
  it('is gated on the goals permission and on a roster with someone in it', () => {
    assert.match(page, /const canAddGoal = caps \? canWriteDevelopmentGoals\(caps\) : false;/);
    assert.match(page, /canAddGoal && goalPlayers\?\.length \?/);
  });
  it('says so on both getting-started cards, which draw nothing from the board', () => {
    assert.equal((page.match(/\{goalAddedLine\}/g) ?? []).length, 2);
  });
});

describe('Last reviewed (L4; owner call 3)', () => {
  const g = (status: string, lastReviewedOn: string | null) => ({ status, lastReviewedOn });
  it('a dash with no working goal', () => {
    assert.equal(lastReviewedWords([]), null);
    assert.equal(lastReviewedWords([g('achieved', '2026-11-01')]), null);
  });
  it('"Not reviewed yet" when any working goal never was', () => {
    assert.equal(lastReviewedWords([g('working', '2026-12-01'), g('working', null)]), NOT_REVIEWED_YET);
    assert.equal(NOT_REVIEWED_YET, 'Not reviewed yet');
  });
  it('otherwise the OLDEST of the latest reviews, so a fresh review cannot hide a quiet goal', () => {
    assert.equal(lastReviewedWords([g('working', '2026-12-06'), g('working', '2026-10-02')]), formatShortDate('2026-10-02'));
    assert.equal(lastReviewedWords([g('achieved', '2026-01-02'), g('working', '2026-12-06')]), formatShortDate('2026-12-06'));
  });
  it('the board sends the dates on the Coverage read only, behind the goals gate', () => {
    const board = read(BOARD);
    assert.match(board, /const withReviewDates = withPlans && showGoals;/);
    assert.match(read(PANEL), /const showLastReviewed = focus && !!data\.showReviewDates;/);
  });
});

describe('Never a grade or a threshold in what the coach reads', () => {
  it('no "overdue" or "stale" on the overview, the window or the shared rules', () => {
    for (const p of [PAGE, SHEET, 'lib/development-goal-review-dates.ts']) {
      const prose = read(p).split('\n').filter(l => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l)).join('\n');
      assert.doesNotMatch(prose, /\b(overdue|stale|on track)\b/i, `${p} shows a forbidden word`);
    }
  });
});
