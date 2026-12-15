'use client';
import { useEffect, useRef } from 'react';
import { holdSideways, placePanel, type Edges, type Held } from '@/lib/panel-fit';

/** A floating panel's floor: one row. It has no window body to scroll it into reach, so it is never cut past the screen. */
const FLOAT_MIN_HEIGHT = 44;

/**
 * Close a `<details>` disclosure when a click lands outside it — the ONE behaviour the native
 * element doesn't provide (it already closes itself on repeat click and handles the keyboard).
 *
 * Extracted 2026-08-19 (/simplify on the Date pill): `MultiSelectDropdown` wrote this effect and
 * `DateRangeDropdown` copied it verbatim, which is exactly how an outside-click fix (Escape-to-
 * close, a pointer-event tweak) gets applied to one pill and silently not the other. Every
 * `<details>`-based pill takes its ref from here.
 *
 * ⚠ AND ITS PANEL OPENS WHERE IT FITS (/design 2026-10-01, owner "go ahead"; up and down, and inside a
 * window, owner 2026-11-29). A pill's panel hangs below the pill from its LEFT edge, so a pill near the
 * right of a phone — both Ledgers' Date pill — opened its panel past the screen's edge, and one near a
 * window's foot opened it where the window cut it off. `placePanel` (lib/panel-fit.ts) answers which
 * edge (`data-align="end"`), which side (`data-side="up"`) and, where neither side holds it, how tall;
 * FilterPill.module.css draws the two attributes on the `[data-pill="panel"]` child. Measured on mount,
 * on resize, on open and whenever its row changes, so a pill that already fits never moves, and the
 * layout sweep — which measures a closed panel too — sees which edge it will open from. One home, so
 * every pill gets it.
 * ⚠ AN OPEN PANEL DOES NOT SLIDE when its own pill changes width (`holdSideways`, owner 2026-12-07).
 * ⚠ It measures against what can be SEEN: the screen, narrowed by every ancestor that clips. A host
 * that still anchors its own panels (the practice plan's docked library) names `[data-align]` so its
 * rules always win (/review 2026-10-01). A panel wider than either side keeps the default left anchor.
 *
 * ⚖ IN A WINDOW THE OPEN LIST FLOATS OVER IT (owner, 2026-12-14: "Add a role for …", whose Role list was cut off behind
 * the buttons). A window's body scrolls, so a list held inside it has only the room between its field and the foot — in a
 * short window, less than `placePanel`'s four-row floor. So inside `[data-kit-dialog]` the panel is `position: fixed`
 * (`data-float`), fits the SCREEN (less a keyboard over its foot), and follows its pill: the body scrolls, and the window,
 * centred, re-centres as its content changes height. A pill scrolled out of sight closes.
 * ⚠ Nothing above a window may gain a `transform`/`filter`, or `fixed` re-anchors to it (SublinedChoice's own rule).
 */
function visibleBox(el: HTMLElement): Edges {
  const root = document.documentElement;
  const box = { left: 0, top: 0, right: root.clientWidth, bottom: root.clientHeight };
  for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
    const { overflowX, overflowY, position } = getComputedStyle(a);
    if (a.clientWidth && (overflowX !== 'visible' || overflowY !== 'visible')) {
      const r = a.getBoundingClientRect();
      const left = r.left + a.clientLeft;
      const top = r.top + a.clientTop;
      if (overflowX !== 'visible') { box.left = Math.max(box.left, left); box.right = Math.min(box.right, left + a.clientWidth); }
      if (overflowY !== 'visible') { box.top = Math.max(box.top, top); box.bottom = Math.min(box.bottom, top + a.clientHeight); }
    }
    if (position === 'fixed') break; // nothing above a fixed box clips it
  }
  return box;
}

/**
 * `enabled` — ask only where the answer is used (`useIsPhone`'s own rule): a pill drawn as a ROW of the
 * Ledgers' phone Filter sheet is not a `<details>`, so it opens no document listener and fits no panel.
 * ⚠ It must be false while the pill draws no `<details>` (a greyed pill), and turn true when it does: the
 * effects attach to the element that is there when they run.
 * `floatInWindow` — false for a panel that lays itself out with its own anchors (the Close a place tick menu).
 */
export default function useDetailsOutsideClick(enabled = true, floatInWindow = true) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (!enabled) return;
    function onDocClick(ev: MouseEvent) {
      const el = ref.current;
      // The click's PATH, not its target: React's own handler on the same document re-renders first, so a control that
      // swaps itself out on click (a calendar day, its month view) is already detached when this runs, and `contains`
      // would read a click inside the pill as outside it (/review, Themed Date Picker 2026-10-25).
      if (el && el.open && !ev.composedPath().includes(el)) el.open = false;
    }
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const details = ref.current;
    const panel = details?.querySelector<HTMLElement>(':scope > [data-pill="panel"]');
    if (!details || !panel) return;
    // Where the open panel is being held sideways; nothing while it is closed.
    let held: Held | null = null;
    // A pill in a window: its open panel floats over the window (the header).
    const floating = floatInWindow && details.closest('[data-kit-dialog]') !== null;
    const fit = () => {
      // Measured at the stylesheet's own height, so the cap of the last fit is lifted first — and the list's scroll,
      // which lifting it can move, is put back.
      const scrolled = panel.scrollTop;
      panel.style.maxHeight = '';
      panel.style.translate = '';
      const pill = details.getBoundingClientRect();
      const screen = document.documentElement;
      if (floating) {
        panel.dataset.float = '';
        panel.style.setProperty('--float-pill', `${pill.width}px`);
      }
      const vv = window.visualViewport;
      const spot = placePanel(pill, floating
        ? { left: 0, top: vv?.offsetTop ?? 0, right: screen.clientWidth,
            bottom: vv ? Math.min(screen.clientHeight, vv.offsetTop + vv.height) : screen.clientHeight }
        : visibleBox(details), {
        width: Math.max(panel.offsetWidth, parseFloat(getComputedStyle(panel).minWidth) || 0),
        height: details.open ? panel.offsetHeight : 0,
      }, floating ? FLOAT_MIN_HEIGHT : undefined);
      if (spot.end) panel.dataset.align = 'end';
      else delete panel.dataset.align;
      if (spot.up) panel.dataset.side = 'up';
      else delete panel.dataset.side;
      if (spot.maxHeight !== null) panel.style.maxHeight = `${spot.maxHeight}px`;
      if (floating) {
        // The same four anchors as the stylesheet's, measured off the screen (4px is its own gap).
        panel.style.left = spot.end ? 'auto' : `${pill.left}px`;
        panel.style.right = spot.end ? `${screen.clientWidth - pill.right}px` : 'auto';
        panel.style.top = spot.up ? 'auto' : `${pill.bottom + 4}px`;
        panel.style.bottom = spot.up ? `${screen.clientHeight - pill.top + 4}px` : 'auto';
      }
      panel.scrollTop = scrolled;
      if (!details.open) { held = null; return; }
      const hold = holdSideways(held, { left: panel.getBoundingClientRect().left, pillWidth: details.getBoundingClientRect().width });
      held = hold.held;
      if (hold.shift) panel.style.translate = `${hold.shift}px`;
    };
    // A new window width places the panel afresh.
    const refit = () => { held = null; fit(); };
    // ⚠ A pill MOVES without changing size: its row fills in after the page's data arrives (the coach
    // Ledger's Item pill is added BEFORE Date, pushing it 72px right) and a sibling's value grows. So the
    // ROW is watched — the nearest ancestor that draws a box (the coach strip wraps its pills in a
    // `display: contents` element, which has none, so a ResizeObserver on it never fires) — for its size
    // and for any pill added or changed inside it.
    let row: HTMLElement | null = details.parentElement;
    while (row && getComputedStyle(row).display === 'contents') row = row.parentElement;
    // Nothing carries a floating panel with its pill, and no one event says the pill moved (a scroll, a taller body, a
    // line in the foot). So while it is open, look where the pill is each frame and place it again when that changes.
    let frame = 0;
    let seen = '';
    const where = () => {
      const r = details.getBoundingClientRect();
      return `${r.left} ${r.top} ${r.width} ${window.visualViewport?.height}`;
    };
    const follow = () => {
      frame = 0;
      if (!details.open) return;
      const now = where();
      if (now !== seen) {
        seen = now;
        const pill = details.getBoundingClientRect();
        const box = visibleBox(details);
        if (pill.bottom < box.top || pill.top > box.bottom) { details.open = false; return; }
        fit();
      }
      frame = requestAnimationFrame(follow);
    };
    const startFollowing = () => {
      if (!floating || frame || !details.open) return;
      seen = where();
      frame = requestAnimationFrame(follow);
    };
    fit();
    startFollowing();
    window.addEventListener('resize', refit);
    const ro = new ResizeObserver(fit);
    ro.observe(details);
    const mo = new MutationObserver(() => { fit(); startFollowing(); });
    // ⚠ The open is watched on the ATTRIBUTE, never the `toggle` event: this runs before the browser draws the panel,
    // while `toggle` could arrive after, so a panel that opens upward flashed below first (owner, 2026-11-29).
    mo.observe(details, { attributeFilter: ['open'] });
    if (row) {
      ro.observe(row);
      mo.observe(row, { childList: true, subtree: true, characterData: true });
    }
    return () => {
      window.removeEventListener('resize', refit);
      cancelAnimationFrame(frame);
      ro.disconnect();
      mo.disconnect();
    };
  }, [enabled, floatInWindow]);

  return ref;
}
