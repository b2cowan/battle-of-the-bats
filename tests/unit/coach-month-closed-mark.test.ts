/**
 * Club Website loose ends, Session B (owner 2026-12-21, "option A on both"): the coach's month view shows a game at a closed place.
 * The desk cell, which shows no state words, gets an amber outline on the game's chip and the week's own hover words; the phone's
 * dot gets an amber ring and its cell says "needs a new date". A cancelled game never wears it (the list and week agree).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const views = read('components/coaches/ScheduleCalendarViews.tsx');
const css = read('app/[orgSlug]/coaches/coaches.module.css');

describe('the coach month view marks a game at a closed place', () => {
  it('the desk chip is outlined and carries the week chip\'s hover words, never on a cancelled game', () => {
    assert.match(views, /const placeClosed = !!decor\.closureMarks\?\.\[e\.id\] && !cancelled;/);
    assert.match(views, /placeClosed \? \(decor\.clubSourceOf\?\.\(e\) \? CLUB_TIME_WORDS\.closedChip : MARK_WORDS\.chipTitle\) : null,/);
    assert.match(views, /closed=\{placeClosed\}/);
    assert.match(views, /closed && styles\.calChipClosed/);
    assert.match(css, /\.calChipClosed, \.calChipClosed:hover \{ box-shadow: inset 0 0 0 1\.5px var\(--warning\); \}/);
  });
  it('the desk cell still shows no state word (the outline is its only cue)', () => {
    assert.match(css, /\.calMonthDayEvents \.calChipStates,\s*\n\.calMonthDayEvents \.calChipFlag \{ display: none; \}/);
  });
  it('the phone dot wears an amber ring apart from the offer\'s dashed one, and the cell says it', () => {
    assert.match(views, /const closed = !!decor\.closureMarks\?\.\[e\.id\] && e\.status !== 'cancelled';/);
    assert.match(views, /closed \? ` \$\{styles\.calMonthDotClosed\}` : ''/);
    assert.match(css, /\.calMonthDotClosed \{ outline: 1\.5px solid var\(--warning\); outline-offset: 1px;/);
    assert.match(views, /\$\{needDate \? `, \$\{needDate\} \$\{needDate === 1 \? 'needs' : 'need'\} a new date` : ''\}/);
  });
});
