import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { shownByFacts, shownByType, shownSnapshot, attemptsWord, resultsWord } from '../../lib/goal-shown-by.ts';
import { goalTimeline, nextReviewSuggestion, shownLine } from '../../lib/development-goal-history.ts';
import { readGoalExtrasInput, readGoalPatchInput } from '../../lib/development-input.ts';
import type {
  RepDevelopmentGoalReview, RepPlayerMeasurable, RepPlayerObservation, RepTeamMeasurableType,
} from '../../lib/types.ts';

/**
 * Coach Awards and Goals Stage 1 — a goal names the test or skill that shows it (G1–G3 ruled
 * 2026-12-06). The facts are the progress report's own series; a review keeps the result it showed;
 * a link shows and never grades.
 */

const exitVelo: RepTeamMeasurableType = {
  id: 'T1', orgId: 'o', teamId: 't', name: 'Exit velocity off the tee', kind: 'test', unit: 'km/h', aim: 'higher',
  rangeFrom: null, rangeTo: null, method: null, attemptsPerSession: 3, headline: 'best', descriptors: [], forPositions: [], sortOrder: 0,
  isActive: true, createdBy: null, createdAt: '2026-09-01T00:00:00Z', updatedAt: '2026-09-01T00:00:00Z',
} as RepTeamMeasurableType;
const groundBalls: RepTeamMeasurableType = {
  ...exitVelo, id: 'S1', name: 'Fielding ground balls', kind: 'skill', unit: null, aim: 'record', headline: 'last',
  attemptsPerSession: 1, descriptors: ['Not yet', 'With a reminder', 'Steady'],
} as RepTeamMeasurableType;

let n = 0;
const reading = (recordedOn: string, sessionId: string, attemptNo: number, value: number): RepPlayerMeasurable => ({
  id: `m${++n}`, orgId: 'o', teamId: 't', playerId: 'p', measurableTypeId: 'T1', value, unit: 'km/h', recordedOn, note: null,
  sessionId, attemptNo, correctedFrom: null, correctedAt: null, correctedBy: null, createdBy: null,
  createdAt: `${recordedOn}T18:00:0${attemptNo}Z`, updatedAt: `${recordedOn}T18:00:0${attemptNo}Z`,
} as RepPlayerMeasurable);
// Two sessions, three attempts each: best 75 on Sep 10, best 79 on Nov 22 (the drawing's figures).
const readings = [
  reading('2026-09-10', 's1', 1, 72), reading('2026-09-10', 's1', 2, 74), reading('2026-09-10', 's1', 3, 75),
  reading('2026-11-22', 's2', 1, 77), reading('2026-11-22', 's2', 2, 79), reading('2026-11-22', 's2', 3, 78),
];
const obs = (id: string, observedOn: string, descriptor: string | null, createdAt = `${observedOn}T18:00:00Z`): RepPlayerObservation => ({
  id, orgId: 'o', teamId: 't', playerId: 'p', measurableTypeId: 'S1', observedOn, note: 'Watched in the drill.', descriptor,
  goalId: null, sessionId: null, createdBy: null, createdAt, updatedAt: createdAt,
});

describe('shownByFacts — a test, through the progress report’s one series', () => {
  it('reads the drawing: latest 79 km/h Nov 22, 4 km/h higher since Sep 10, 2 results 6 attempts', () => {
    const f = shownByFacts(exitVelo, readings, []);
    assert.equal(f.kind, 'test');
    if (f.kind !== 'test') return;
    assert.equal(f.aim, 'higher is the aim');
    assert.deepEqual(f.latest, { result: '79 km/h', on: '2026-11-22' });
    assert.equal(f.change, '4 km/h higher since Sep 10');
    assert.equal(f.results, 2);
    assert.equal(f.attempts, 6);
    assert.equal(resultsWord(f.results), '2 results');
    assert.equal(attemptsWord(f), '6 attempts');
    assert.equal(f.scope, '2 recorded results · 6 attempts · higher is the aim');
  });
  it('the change comes in parts, and a range test’s never joins two facts with a dot', () => {
    const band = { ...exitVelo, aim: 'range', headline: 'in_range', rangeFrom: 62, rangeTo: 68 } as RepTeamMeasurableType;
    const movedOut = [reading('2026-09-10', 's1', 1, 65), reading('2026-11-22', 's2', 1, 70)];
    const f = shownByFacts(band, movedOut, []);
    assert.ok(f.kind === 'test');
    assert.deepEqual(f.changeParts, { lead: 'moved out of the range', since: 'since Sep 10 (1 of 1)', extra: '2 km/h above the range' });
    assert.equal(f.change, 'moved out of the range since Sep 10 (1 of 1) · 2 km/h above the range');
  });
  it('one result is a point, not a change', () => {
    const f = shownByFacts(exitVelo, readings.slice(0, 3), []);
    assert.ok(f.kind === 'test' && f.change === null && f.results === 1 && f.latest?.result === '75 km/h');
  });
  it('nothing recorded: no latest, no scope, nothing to keep', () => {
    const f = shownByFacts(exitVelo, [], []);
    assert.ok(f.kind === 'test' && f.latest === null && f.scope === null && f.results === 0);
    assert.equal(shownSnapshot(f), null);
  });
  it('reads only the named test', () => {
    const other = readings.map(r => ({ ...r, measurableTypeId: 'T2' }));
    const f = shownByFacts(exitVelo, other, []);
    assert.equal(f.latest, null);
  });
});

describe('shownByFacts — a skill shows its latest rating word and its date', () => {
  it('the newest observation that carries a word; a note alone is passed over', () => {
    const f = shownByFacts(groundBalls, [], [
      obs('o1', '2026-10-01', 'Not yet'), obs('o2', '2026-11-20', 'With a reminder'), obs('o3', '2026-11-28', null),
    ]);
    assert.deepEqual(f.latest, { result: 'With a reminder', on: '2026-11-20' });
  });
  it('two on one day: the one written last', () => {
    const f = shownByFacts(groundBalls, [], [
      obs('o1', '2026-11-20', 'Not yet', '2026-11-20T17:00:00Z'), obs('o2', '2026-11-20', 'Steady', '2026-11-20T19:00:00Z'),
    ]);
    assert.equal(f.latest?.result, 'Steady');
  });
  it('no word yet: no latest', () => {
    assert.equal(shownByFacts(groundBalls, [], [obs('o1', '2026-11-20', null)]).latest, null);
  });
});

describe('shownByType — the goal’s named definition, retired ones included', () => {
  it('finds it, or says nothing', () => {
    assert.equal(shownByType({ shownByTypeId: 'T1' }, [{ ...exitVelo, isActive: false }])?.id, 'T1');
    assert.equal(shownByType({ shownByTypeId: null }, [exitVelo]), null);
    assert.equal(shownByType({ shownByTypeId: 'gone' }, [exitVelo]), null);
  });
});

describe('shownSnapshot — the copy a review keeps (mig 610)', () => {
  it('the name, the result in its own words and the RESULT’s date', () => {
    assert.deepEqual(shownSnapshot(shownByFacts(exitVelo, readings, [])), {
      typeId: 'T1', typeName: 'Exit velocity off the tee', result: '79 km/h', on: '2026-11-22',
    });
  });
  it('the history line reads the drawing', () => {
    assert.equal(shownLine({ typeId: 'T1', typeName: 'Exit velocity off the tee', result: '79 km/h', on: '2026-11-22' }),
      'Exit velocity off the tee: 79 km/h on Nov 22');
  });
});

describe('goalTimeline — a review that kept a result is a review, even with no words', () => {
  const kept = { typeId: 'T1', typeName: 'Exit velocity off the tee', result: '79 km/h', on: '2026-11-22' };
  const review = (id: string, on: string, note: string | null, shown: RepDevelopmentGoalReview['shown'], nextReviewOn: string | null = null): RepDevelopmentGoalReview => ({
    id, goalId: 'g', playerId: 'p', reviewedOn: on, status: 'working', note, nextReviewOn,
    evidenceMeasurableIds: [], evidenceObservationIds: [], shown, createdBy: 'u', createdAt: `${on}T10:00:00Z`,
  });
  const goal = { id: 'g', createdAt: '2026-09-01T10:00:00Z', createdBy: 'u', origin: 'coach' as const };
  it('a wordless review with a kept result reads "Reviewed · Working on it" and carries the result', () => {
    const [ev] = goalTimeline(goal, [review('r1', '2026-11-25', null, kept)], []);
    assert.equal(ev.kind, 'review');
    assert.equal(ev.title, 'Reviewed · Working on it');
    assert.deepEqual(ev.shown, kept);
  });
  it('a wordless review with nothing kept stays a quiet status line (the pick never keeps one)', () => {
    const [ev] = goalTimeline(goal, [review('r1', '2026-11-25', null, null)], []);
    assert.equal(ev.kind, 'status');
  });
  it('the next-review cadence counts a review that kept a result as a sitting-down review', () => {
    const reviews = [
      review('r1', '2026-11-01', null, kept, '2026-11-15'),
      review('r2', '2026-11-05', null, null),
    ];
    assert.equal(nextReviewSuggestion({ id: 'g' }, reviews, '2026-12-01'), '2026-12-15');
  });
  it('and when it is the latest with no next date, no date is suggested — a review left open on purpose', () => {
    const reviews = [
      review('r1', '2026-11-01', 'Looked at it.', null, '2026-11-15'),
      review('r2', '2026-11-20', null, kept),
    ];
    assert.equal(nextReviewSuggestion({ id: 'g' }, reviews, '2026-12-01'), null);
  });
});

describe('the goal readers accept "Shown by" on add and on edit', () => {
  it('an id is named, null or empty clears it, anything else is refused', () => {
    const r = readGoalExtrasInput({ shownByTypeId: ' T1 ' });
    assert.ok('fields' in r && r.fields.shownByTypeId === 'T1');
    const cleared = readGoalExtrasInput({ shownByTypeId: null });
    assert.ok('fields' in cleared && cleared.fields.shownByTypeId === null);
    const blank = readGoalExtrasInput({ shownByTypeId: '' });
    assert.ok('fields' in blank && blank.fields.shownByTypeId === null);
    assert.ok('error' in readGoalExtrasInput({ shownByTypeId: 7 }));
    const absent = readGoalExtrasInput({});
    assert.ok('fields' in absent && !('shownByTypeId' in absent.fields));
  });
  it('an edit that changes only "Shown by" is something to update', () => {
    const r = readGoalPatchInput({ shownByTypeId: null });
    assert.ok('fields' in r && r.fields.shownByTypeId === null);
  });
});

/**
 * ⚠ A LINK SHOWS AND NEVER GRADES (owner rulings 2026-09-16, BUSINESS_DECISIONS.md G7; restated by
 * G1 2026-12-06). Until now only a comment on the development page held this on goal screens. The
 * new goal surfaces' COPY (comments stripped, so the rule's own explanation can name the words) never
 * says "on track", a percent, "faster" or "better".
 */
describe('the new goal surfaces never grade', () => {
  const root = join(import.meta.dirname, '..', '..');
  const files = [
    'components/coaches/GoalShownBy.tsx',
    'components/coaches/GoalSheet.tsx',
    'components/coaches/ReviewGoalDialog.tsx',
    'lib/goal-shown-by.ts',
  ];
  const stripComments = (src: string) => src
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/ .*$/gm, '');
  for (const file of files) {
    it(file, () => {
      const code = stripComments(readFileSync(join(root, file), 'utf8'));
      for (const banned of [/on track/i, /\bfaster\b/i, /\bbetter\b/i, /\bworse\b/i, /\d\s*%|%\s*(complete|done)|percent/i, /\btarget (line|number|value)\b/i, /projected/i]) {
        assert.ok(!banned.test(code), `${file} says ${banned}`);
      }
    });
  }
});
