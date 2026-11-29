/** Where a drop pill's panel opens (lib/panel-fit.ts): inside what can be seen, without scrolling. */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placePanel } from '../../lib/panel-fit.ts';

describe('the hook that places it', () => {
  it('waits for a greyed pill to become a pill: attached at mount, it would find nothing', () => {
    const src = readFileSync('components/coaches/MultiSelectDropdown.tsx', 'utf8');
    assert.match(src, /useDetailsOutsideClick\(group\?\.mode !== 'row' && !disabled\)/);
  });
});

/** A window's scrolling body, and a 120×36 pill at a given spot in it. */
const BOX = { left: 30, top: 200, right: 820, bottom: 940 };
const pill = (left: number, top: number) => ({ left, top, right: left + 120, bottom: top + 36 });
const PANEL = { width: 200, height: 320 };

describe('placePanel', () => {
  it('opens below, from the left edge, where it fits', () => {
    assert.deepEqual(placePanel(pill(100, 300), BOX, PANEL), { end: false, up: false, maxHeight: null });
  });
  it('hangs from the right edge when it would run past the window, though the screen has room', () => {
    assert.equal(placePanel(pill(690, 300), BOX, PANEL).end, true);
  });
  it('keeps the left edge when it fits neither way', () => {
    assert.equal(placePanel(pill(60, 300), { ...BOX, right: 200 }, PANEL).end, false);
  });
  it('opens upward at the window\'s foot', () => {
    assert.deepEqual(placePanel(pill(690, 806), BOX, PANEL), { end: true, up: true, maxHeight: null });
  });
  it('takes the roomier side and is cut to it when neither holds the whole list', () => {
    const short = { ...BOX, top: 400, bottom: 700 };
    assert.deepEqual(placePanel(pill(100, 600), short, PANEL), { end: false, up: true, maxHeight: 188 });
    assert.deepEqual(placePanel(pill(100, 440), short, PANEL), { end: false, up: false, maxHeight: 212 });
  });
  it('is never cut to a sliver', () => {
    assert.equal(placePanel(pill(100, 450), { ...BOX, top: 420, bottom: 520 }, PANEL).maxHeight, 160);
  });
  it('a closed panel is only given its edge', () => {
    assert.deepEqual(placePanel(pill(690, 900), BOX, { width: 200, height: 0 }), { end: true, up: false, maxHeight: null });
  });
});
