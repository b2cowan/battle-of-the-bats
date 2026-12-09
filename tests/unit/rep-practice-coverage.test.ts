import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COVERAGE_MIN_PLANS,
  summarizePlanCoverage,
  uncoveredFocusTags,
} from '../../lib/rep-practice-coverage.ts';
import type { PracticePlan } from '../../lib/types.ts';

/**
 * What the season's plans were about — Practice Plans Phase 3.
 *
 * ⚠ These tests are as much about what the module must NOT produce as what it must. Each case
 * corresponds to a §4 rule that would otherwise be enforced only by whoever last edited the page.
 */

const plan = (blocks: PracticePlan['blocks']): PracticePlan => ({ version: 1, blocks });

describe('summarizePlanCoverage — what the plans were about', () => {
  it('collects covered tags from the practice, its drill stations, and legacy free text', () => {
    const coverage = summarizePlanCoverage([
      { plan: plan([]), tagNames: ['Hitting'] },
      { plan: plan([{ id: 'b', title: 'B', duration: { minutes: 5 }, stations: [{ id: 's', name: 'Tees', drillTags: ['Fielding'] }] }]) },
      // ⚠ Read, never written and never migrated: a plan typed before tags existed still counts as
      // being about what it said it was about.
      { plan: { version: 1, practiceTypes: ['Pitching'], blocks: [] } },
    ]);
    assert.deepEqual([...coverage.coveredTagNames].sort(), ['fielding', 'hitting', 'pitching']);
  });

  it('⚠ reports nothing about WHO was in a plan (owner removal, 2026-12-08)', () => {
    const coverage = summarizePlanCoverage([
      { plan: plan([{ id: 'b', title: 'A', duration: { minutes: 10 }, playerIds: ['p1'] }]) },
    ]);
    assert.deepEqual(Object.keys(coverage).sort(), ['coveredTagNames', 'planCount']);
  });
});

describe('uncoveredFocusTags — tags, never focus areas and never players', () => {
  const coverage = summarizePlanCoverage([
    { plan: plan([]), tagNames: ['Hitting'] },
    { plan: plan([]), tagNames: ['Fielding'] },
    { plan: plan([]) },
  ]);

  it('lists tags a plan never covered, alphabetically', () => {
    const out = uncoveredFocusTags([
      { tagId: 't-pitch', tagName: 'Pitching' },
      { tagId: 't-bunt', tagName: 'Bunting' },
      { tagId: 't-hit', tagName: 'Hitting' },
    ], coverage);
    assert.deepEqual(out.map(t => t.name), ['Bunting', 'Pitching']);
  });

  it('matches case-insensitively, so a re-cased tag is never falsely reported as a gap', () => {
    assert.deepEqual(uncoveredFocusTags([{ tagId: 't', tagName: 'hitting' }], coverage), []);
  });

  it('⚠ never reports an UNTAGGED focus area — absence of data is not absence of need', () => {
    assert.deepEqual(uncoveredFocusTags([
      { tagId: null, tagName: null },
      { tagId: 't-x', tagName: null },
      { tagId: null, tagName: 'Orphan' },
    ], coverage), []);
  });

  it('⚠ says NOTHING until the season has enough plans to judge by', () => {
    // One plan tagged "Fielding" and a player working on "Hitting" is not evidence that hitting is
    // being neglected — it is evidence the season just started.
    const thin = summarizePlanCoverage([{ plan: plan([]), tagNames: ['Fielding'] }]);
    assert.equal(thin.planCount, 1);
    assert.deepEqual(uncoveredFocusTags([{ tagId: 't-hit', tagName: 'Hitting' }], thin), []);
  });

  it('⚠ says nothing when the practices read FAILED, rather than blaming the coach for it', () => {
    // The board route swallows a failed practices read (`.catch(() => [])`) so the rest of the
    // report survives. Without the gate, that empty result would look exactly like "you have
    // planned nothing" and every active focus tag would be listed as a gap — a confident wrong
    // answer manufactured out of an error, which is the worst thing this surface can do.
    const readFailed = summarizePlanCoverage([]);
    assert.deepEqual(uncoveredFocusTags([{ tagId: 't-hit', tagName: 'Hitting' }], readFailed), []);
  });

  it('answers once there ARE enough plans', () => {
    const enough = Array.from({ length: COVERAGE_MIN_PLANS }, () => ({ plan: plan([]), tagNames: ['Fielding'] }));
    assert.deepEqual(
      uncoveredFocusTags([{ tagId: 't-hit', tagName: 'Hitting' }], summarizePlanCoverage(enough)).map(t => t.name),
      ['Hitting'],
    );
  });

  it('de-duplicates by tag, so a tag five players share appears once', () => {
    const shared = Array.from({ length: 5 }, () => ({ tagId: 't-bunt', tagName: 'Bunting' }));
    assert.deepEqual(uncoveredFocusTags(shared, coverage).length, 1);
  });

  it('⚠ orders by NAME, never by how many players share a tag', () => {
    // Sorting by share count would rank areas against each other and, one step on, the children
    // behind them. Two tags, the rarer one alphabetically first, must stay first.
    const goals = [
      { tagId: 't-z', tagName: 'Zone coverage' },
      { tagId: 't-z', tagName: 'Zone coverage' },
      { tagId: 't-z', tagName: 'Zone coverage' },
      { tagId: 't-a', tagName: 'Arm care' },
    ];
    assert.deepEqual(uncoveredFocusTags(goals, coverage).map(t => t.name), ['Arm care', 'Zone coverage']);
  });
});
