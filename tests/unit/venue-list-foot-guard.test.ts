import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';

/**
 * THE VENUE LIST NAMES EVERY MATCH, AND ITS ACTION STAYS IN REACH (owner, 2026-12-01): a list cut at eight read as a
 * venue never added, and with the cut gone an action at the true end could sit a hundred rows down. So the action is
 * pinned under the scrolling list — one row at a time, in both venue boxes.
 */
const css = readCode('components/venue/WhereField.module.css');
const field = readCode('components/venue/WhereField.tsx');
const picker = readCode('components/admin/kit/club/events/VenuePicker.tsx');

describe('the venue list’s foot row is pinned', () => {
  it('it sticks to the list’s own bottom edge, on the list’s ground', () => {
    assert.match(css, /\.foot \{\s*position: sticky; bottom: 0;[^}]*background:/);
    assert.match(css, /\.list:has\(> \.foot\) \{ padding-bottom: 0; scroll-padding-bottom: [\d.]+rem; \}/);
  });
  it('both boxes wrap their action in it, and the arrow keys never scroll the list to reach it', () => {
    for (const [name, src] of [['WhereField', field], ['VenuePicker', picker]] as const) {
      assert.match(src, /<div className=\{(styles|list)\.foot\} role="presentation" data-foot>/, `${name} pins its action`);
      assert.match(src, /!on\.closest\('\[data-foot\]'\)\) on\.scrollIntoView/, `${name} leaves the pinned row where it is`);
    }
  });
  it('a coach’s box offers one action at a time: Add while a new name is typed, else Manage places', () => {
    // A library-only field (the club's house league windows, Club seats 1C) offers "＋ Add a venue" instead; a coach's is as before.
    assert.match(field, /const foot: Opt \| null = libraryOnly\s*\? \(onAddVenue \? \{ kind: 'addVenue' \} : null\)\s*: canAdd \? \{ kind: 'add' \} : onManagePlaces \? \{ kind: 'manage' \} : null;/);
    assert.match(field, /\.\.\.\(foot \? \[foot\] : \[\]\),/);
  });
});
