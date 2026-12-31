import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { practiceOutline } from '../../lib/practice-outline.ts';
import { emptyPracticePlan, planHasContent, sanitizePracticePlan, withPlainBlocks } from '../../lib/rep-practice-plan.ts';

// Practice plans Stage 1, rulings 6 and 7 (owner 2026-12-30): four names and four lengths, and nothing else.
const minutes = (length: number | null) => practiceOutline(length)?.map(b => b.minutes) ?? null;

describe('practiceOutline', () => {
  it('splits the practice as ruled', () => {
    assert.deepEqual(minutes(45), [5, 20, 15, 5]);
    assert.deepEqual(minutes(60), [10, 25, 20, 5]);
    assert.deepEqual(minutes(75), [10, 30, 25, 10]);
    assert.deepEqual(minutes(90), [15, 35, 30, 10]);
    assert.deepEqual(minutes(120), [20, 50, 40, 10]);
  });
  it('uses the 60-minute split when no end time is set', () => {
    assert.deepEqual(minutes(null), minutes(60));
  });
  it('names the four blocks and writes nothing in them', () => {
    const outline = practiceOutline(90)!;
    assert.deepEqual(outline.map(b => b.title), ['Warm-up', 'Skill work', 'Game play', 'Wrap-up']);
    for (const block of outline) assert.deepEqual(Object.keys(block).sort(), ['minutes', 'title']);
  });
  it('always adds up to the practice, with no block under five minutes', () => {
    for (let length = 20; length <= 600; length++) {
      const split = minutes(length)!;
      assert.equal(split.reduce((a, b) => a + b, 0), length, `${length}`);
      assert.ok(split.every(m => m >= 5), `${length}: ${split}`);
    }
  });
  it('is not offered under 20 minutes (1B ask 2, 2026-12-30)', () => {
    assert.equal(practiceOutline(19), null);
    assert.deepEqual(minutes(20), [5, 5, 5, 5]);
  });
});

describe('withPlainBlocks', () => {
  it('adds after the last block and keeps everything already there (ruling 4)', () => {
    const plan = { ...emptyPracticePlan(), goal: 'Cut-offs', blocks: [{ id: 'a', title: 'Meeting', duration: { minutes: 5 } }] };
    const next = withPlainBlocks(plan, practiceOutline(60)!);
    assert.equal(next.goal, 'Cut-offs');
    assert.deepEqual(next.blocks.map(b => b.title), ['Meeting', 'Warm-up', 'Skill work', 'Game play', 'Wrap-up']);
    assert.equal(new Set(next.blocks.map(b => b.id)).size, 5);
    assert.ok(planHasContent(next), 'the practice reads "Plan set"');
  });
  it('makes blocks the server stores exactly as they are', () => {
    const next = withPlainBlocks(emptyPracticePlan(), [{ title: 'Stations', minutes: 20, description: 'rotate every 7 min\nbring cones' }]);
    assert.deepEqual(sanitizePracticePlan(next)!.blocks, next.blocks);
  });
});
