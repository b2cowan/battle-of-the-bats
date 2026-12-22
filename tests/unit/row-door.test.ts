/**
 * THE WHOLE-ROW SHORTCUT (TABLE_AND_LIST_STANDARD §3.6, 2026-12-22). A row that opens something is a pointer shortcut ON TOP
 * of its real control. The click opens the row's door unless it landed on a control inside the row, came through a portal
 * (a menu or window the row opened, which bubbles through React's tree but is not inside the row's DOM), or ended a text
 * selection. Runs without a DOM: the nodes below model only parenthood and "is a control".
 */
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { openRowLink, rowClickIsElsewhere, rowDoor } from '../../lib/row-door.ts';

type FakeNode = { parent: FakeNode | null; control: boolean; contains(n: FakeNode): boolean; closest(sel: string): FakeNode | null };
function node(parent: FakeNode | null, control = false): FakeNode {
  const self: FakeNode = {
    parent, control,
    contains(n) { for (let c: FakeNode | null = n; c; c = c.parent) if (c === self) return true; return false; },
    closest() { for (let c: FakeNode | null = self; c; c = c.parent) if (c.control) return c; return null; },
  };
  return self;
}

const g = globalThis as { window?: unknown };
const elsewhere = (row: FakeNode, target: FakeNode | null) => rowClickIsElsewhere(row as unknown as Element, target as unknown as EventTarget);
function selecting(text: string) { g.window = { getSelection: () => ({ toString: () => text }) }; }
afterEach(() => { delete g.window; });

describe('rowClickIsElsewhere', () => {
  const table = node(null);
  const row = node(table);
  const cell = node(row);
  const text = node(cell);

  it('opens on a plain cell or the text in it', () => {
    assert.equal(elsewhere(row, cell), false);
    assert.equal(elsewhere(row, text), false);
  });

  it('leaves a control inside the row to do its own thing — the name, a tick box, an action, a ⋯ trigger', () => {
    const name = node(cell, true);
    const icon = node(name); // the glyph inside a button
    assert.equal(elsewhere(row, name), true);
    assert.equal(elsewhere(row, icon), true);
  });

  it('leaves an open menu inside the row alone — a click on its padding is the menu\'s, not the row\'s', () => {
    const menu = node(cell, true); // role="menu" panel rendered in the row's last cell
    const menuGap = node(menu);
    assert.equal(elsewhere(row, menuGap), true);
  });

  it('ignores a click from a portal (a menu or window rendered outside the row)', () => {
    const portalItem = node(node(null), true);
    const portalPadding = node(node(null));
    assert.equal(elsewhere(row, portalItem), true);
    assert.equal(elsewhere(row, portalPadding), true);
  });

  it('still opens when the TABLE sits inside a control-like ancestor (a window, a label): only controls inside the row count', () => {
    const dialog = node(null, true);
    const innerRow = node(node(dialog));
    const innerCell = node(innerRow);
    assert.equal(elsewhere(innerRow, innerCell), false);
  });

  it('does not open when the click ends a text selection (a copy gesture)', () => {
    selecting('kim@example.com');
    assert.equal(elsewhere(row, cell), true);
  });

  it('treats a missing target as elsewhere', () => {
    assert.equal(elsewhere(row, null), true);
  });
});

describe('rowDoor', () => {
  it('runs the door for a click on the row, not for one on its control', () => {
    const row = node(null);
    const cell = node(row);
    const button = node(cell, true);
    let opened = 0;
    const onClick = rowDoor(() => { opened += 1; });
    onClick({ currentTarget: row, target: cell } as never);
    onClick({ currentTarget: row, target: button } as never);
    assert.equal(opened, 1);
  });
});

describe('openRowLink', () => {
  it("presses the row's own first link for a click on the row, and nothing for a click on a control", () => {
    let pressed = 0;
    const row = Object.assign(node(null), { querySelector: (sel: string) => (sel === 'a[href]' ? { click: () => { pressed += 1; } } : null) });
    const cell = node(row);
    const tick = node(cell, true);
    openRowLink({ currentTarget: row, target: cell } as never);
    openRowLink({ currentTarget: row, target: tick } as never);
    assert.equal(pressed, 1);
  });
});
