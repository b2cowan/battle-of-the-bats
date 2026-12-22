/**
 * The whole-row shortcut on a table row that opens something (TABLE_AND_LIST_STANDARD §3.6).
 *
 * The row is the pointer/touch shortcut ON TOP of a real control (the name's link or button, which a keyboard, a screen
 * reader and a new tab use); it is never the only way in. `rowDoor(open)` is the row's onClick. It runs `open` unless:
 *  - the click landed on a control inside the row that does its own thing — the name itself (so one gesture never opens
 *    twice), a tick box, an action button, a ⋯ menu trigger, a field;
 *  - the click came from outside the row's own DOM — a menu, drawer or confirm window rendered in a portal still bubbles
 *    through the React tree to the row, and must not open the record behind it;
 *  - the click ended a text selection (a copy gesture: a guardian's email, a coach's name).
 *
 * Only a control INSIDE the row counts, so a table that itself sits in a window or a label still opens.
 * Known limit, accepted by the standard: Ctrl/middle-click on the row's blank area does not open a new tab; the name does.
 */
import type { MouseEvent } from 'react';

// A menu, window or listbox rendered INSIDE the row (the ⋯ menu's panel is not portaled) counts as the row's own control too:
// a click on its padding or a separator must not open the record behind it (/review 2026-12-22).
const OWN_CONTROL = 'a, button, input, select, textarea, label, summary, [role="button"], [role="menuitem"], [role="checkbox"], [role="menu"], [role="dialog"], [role="listbox"]';

/** True when a click on `row` should NOT open the row's door. Exported for tests and for rows that compose their own handler. */
export function rowClickIsElsewhere(row: Pick<Element, 'contains'>, target: EventTarget | null): boolean {
  // Duck-typed rather than `instanceof Element`, so the rule runs (and is tested) without a DOM.
  const el = target as Element | null;
  if (!el || typeof el.closest !== 'function' || !row.contains(el)) return true;
  const control = el.closest(OWN_CONTROL);
  if (control && control !== row && row.contains(control)) return true;
  const selected = typeof window !== 'undefined' ? window.getSelection()?.toString() ?? '' : '';
  return selected.length > 0;
}

/** The onClick for a row that opens `open` — a window, a fold, a new tab: a door that is not the row's own link. */
export function rowDoor(open: () => void) {
  return (e: MouseEvent<HTMLElement>) => {
    if (rowClickIsElsewhere(e.currentTarget, e.target)) return;
    open();
  };
}

/**
 * The onClick for a row whose door is its name's LINK: it presses the row's own first link, so the row does exactly what
 * the name does (client navigation, an unsaved-changes question, the address) without repeating the href. Prefer this
 * over `rowDoor(() => router.push(href))` whenever the name is a link. Re-exported by the club kit as `openRowLink`.
 */
export function openRowLink(e: MouseEvent<HTMLElement>) {
  if (rowClickIsElsewhere(e.currentTarget, e.target)) return;
  e.currentTarget.querySelector<HTMLAnchorElement>('a[href]')?.click();
}
