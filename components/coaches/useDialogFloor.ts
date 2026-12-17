'use client';
import { useEffect, useRef, type RefObject } from 'react';
import { useLatestRef } from './useLatestRef';
import { escapeClaimed } from './escapeOwnership';
import { useBackStep } from './useBackStep';

/**
 * THE ACCESSIBILITY FLOOR every overlay stands on (List · Room · Question, D7, 2026-09-02): Escape
 * closes, Tab is trapped inside the panel, focus lands on the panel when it opens and returns to
 * the opener when it closes. Rooms get it from `RoomShell`; a Question modal calls it directly with
 * a ref to its panel (`QuestionShell`, the request window, the Record conversation). Before this,
 * exactly one money overlay had any of it.
 *
 * ⚠ A STACKED OVERLAY OWNS ITS OWN KEYS. The Record conversation and the confirm dialogs portal to
 * <body> and open OVER a room, so a document-level listener would close the room under them on
 * Escape. The handler only acts when the event comes from inside this panel — or from the bare
 * document, when nothing else holds focus.
 *
 * ⚠⚠ AN OPEN MENU INSIDE THE PANEL OWNS ESCAPE, AND IT SAYS SO IN THE DOM (§134 walk,
 * 2026-09-03 — the owner found the room closing when a Files-under suggestion list was dismissed).
 * A combobox's list is not an overlay and has no floor of its own, but Escape while it is open
 * means "close the list", never "close the record I am filling in". The picker already called
 * React's `stopPropagation()` and it could not work: in the App Router React delegates from
 * `document`, this floor listens on `document` too, and stopping propagation never stops a
 * SIBLING listener on the same node — only `stopImmediatePropagation` does, and that would depend
 * on which listener happened to register first.
 * ⚠⚠ AND THE OBVIOUS SECOND FIX FAILED TOO — a `data-escape-owner` attribute checked with
 * `closest()`. It is sound in principle and LOSES A RACE: `keydown` is a DISCRETE event, so React
 * 18 flushes the menu's own `setOpen(false)` SYNCHRONOUSLY at the end of its dispatch, and the
 * attribute is already gone by the time this listener runs. That version shipped and was
 * reproduced still failing in Chromium against the running app. **Do not re-derive it: a DOM
 * marker cannot describe a state the DOM has already left.**
 * So the claim rides on the native EVENT (`escapeClaimed`), which describes a moment rather than a
 * state of the tree — and the attribute survives beside it as the belt for the opposite listener
 * ordering. Both checks below, both deliberate; the reasoning lives in `escapeOwnership.ts`.
 * ⚠ Only Escape. Tab must still be trapped and the arrow keys still belong to the list's own
 * handler, which takes them by `preventDefault` in the ordinary way.
 *
 * ⚠⚠ AND THE BARE DOCUMENT BELONGS TO THE MOST RECENTLY OPENED FLOOR (Phase B, 2026-09-02 — the
 * first genuinely stacked pair, the drive's Record window over the drive's room). With two floors
 * armed, an Escape arriving with focus on <body> reached BOTH: the Question closed, and the room
 * closed underneath it. Every open floor now registers in `openFloors`, oldest first, and a bare
 * key is answered only by the last one in. Not an overlay stack in `lib/coaches-overlay` — that is
 * a counter for scroll-lock and nav-hiding and stays one; this is a list of who may answer a key.
 *
 * ⚠ THE TRAP HOLDS EVEN WHEN FOCUS HAS FALLEN OUT (`/review`, 2026-09-02). A room's Prev/Next swaps
 * the record while the panel stays open, and the button that had focus unmounts with the old
 * record — the browser then parks focus on <body>. A trap that only wraps at the panel's first and
 * last control would let the next Tab walk straight out of the dialog. So: a Tab that arrives with
 * focus outside the panel is pulled back to its first (or, shifted, its last) control, and
 * `focusKey` — the record the panel shows — re-seats focus on the panel whenever it changes.
 *
 * ⚠ CLOSE IS BUSY-GATED: while a write is in flight the panel refuses to be dismissed (the club
 * fold's /review lesson — a write surface must not be torn down under its own request).
 *
 * ⚠ THE PHONE'S BACK GESTURE IS THE FLOOR'S ESCAPE (owner, 2026-09-21). An open floor stands one
 * history entry deep (`useBackStep`), so Back — the gesture, or the browser's button — goes up ONE
 * level: `onBack` where the panel has a view behind it (the phone header's arrow makes the same
 * call), else `onClose`, the same guarded closer Escape makes. Busy holds; an unanswered INLINE
 * question (an `alertdialog` docked in the panel — `GuardedDelete`, the tag manager's confirm)
 * holds too, the walk's rule for the keys applied to the gesture: the coach answers it, and Back
 * means what it meant. The portaled confirm dialogs (`ConfirmProvider`, a `role="dialog"` this
 * check deliberately does not match) are steps of their OWN, so Back on one answers it safely
 * rather than reaching the floor beneath. Before this, Back left the PAGE from inside every sheet
 * in the portal, and from inside a dirty form it dropped the typing — the route guard never sees a
 * popstate.
 *
 * ⚠ A SHEET ON A LIVE BAR STANDS ON IT WITHOUT THE TRAP (`trap: false`, Sheet Frame step 4, owner
 * 2026-10-06). The phone's record sheets — the position picker, a read award — keep Escape, Back and
 * focus in and home, and give up only the hold on the keyboard: their bar is lit and tappable, so a
 * keyboard held inside them would be told the page has nothing else while a thumb reaches the bar.
 * Since step 5 that is every menu-layer sheet on the frame (Tools, Filter, the switchers, game day's
 * menus): the frame stands this floor for every sheet and holds the keyboard only in the form layer.
 *
 * `walk`, when given, binds ← / → to the room's Prev / Next — never while an input has focus.
 */
export interface DialogWalk {
  prev: string | null;
  next: string | null;
  onSelect: (id: string) => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), summary, input, select, textarea, [tabindex]:not([tabindex="-1"])';
const EDITABLE = 'input, textarea, select, [contenteditable="true"]';

/** Every floor currently open, oldest first. A key from the bare document is the last one's. */
const openFloors: symbol[] = [];

/**
 * ⚠ WHAT OPENED THE PANEL IS NOT ALWAYS WHAT HAS FOCUS WHEN THE FLOOR ARMS. An `autoFocus` field
 * inside the panel takes focus during React's commit — BEFORE any effect runs — so reading
 * `document.activeElement` in the effect recorded the dialog's OWN input and "returned" focus to
 * a detached node on close (found on "Save as template…", practices stage 2, 2026-09-15; every
 * floor with an autoFocus field had it). Reading it at render time is refused by the hooks lint
 * (refs during render), so the floor keeps a short focus history from one document listener.
 *
 * ⚠ AND SOMETIMES NOTHING HAS FOCUS. A dialog opened from a `CoachToolbarMenu` item is opened by
 * a button that UNMOUNTS on select (the menu closes), so `document.activeElement` is `<body>` when
 * the floor arms — and the menu's own rescue yields to a self-focusing dialog, by design. A
 * two-deep history recorded `<body>` as the opener and handed focus to nowhere on close (/review
 * of the event form's move onto the floor, 2026-09-21). So the history is a few entries deep and
 * the opener is the NEWEST element it still finds in the document, outside the panel: for a mouse
 * that is the menu's trigger one step back; for a keyboard that walked three items, three steps.
 */
const FOCUS_HISTORY_DEPTH = 6;
const focusHistory: HTMLElement[] = []; // oldest first
let focusHistoryArmed = false;
function armFocusHistory(): void {
  if (focusHistoryArmed || typeof document === 'undefined') return;
  focusHistoryArmed = true;
  document.addEventListener('focusin', event => {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!target || target === focusHistory[focusHistory.length - 1]) return;
    focusHistory.push(target);
    if (focusHistory.length > FOCUS_HISTORY_DEPTH) focusHistory.shift();
  }, true);
}
function openerOf(panel: HTMLElement | null): HTMLElement | null {
  const active = document.activeElement as HTMLElement | null;
  const inside = Boolean(panel && active && panel.contains(active));
  const bare = !active || active === document.body || active === document.documentElement;
  if (!inside && !bare) return active;
  for (let i = focusHistory.length - 1; i >= 0; i--) {
    const el = focusHistory[i];
    if (el.isConnected && !(panel && panel.contains(el))) return el;
  }
  return bare ? null : active;
}
// Armed when the module loads in the browser — a floor that mounts only while open would
// otherwise arm it in the same commit as its own autoFocus, one `focusin` too late.
armFocusHistory();

export function useDialogFloor(
  open: boolean,
  panelRef: RefObject<HTMLElement | null>,
  opts: {
    onClose: () => void; onBack?: () => void; busy?: boolean; walk?: DialogWalk | null; focusKey?: string | null; address?: string | null;
    /** `false`: no history entry, so Back LEAVES the page — a panel a link dropped the reader onto
     *  (`arrivedByLink`). Escape, the trap and focus all stand. */
    backStep?: boolean;
    /**
     * What opened the panel, when the caller KNOWS — focus goes back to it on close. Without it the floor
     * reads its focus history, which is right for a keyboard and for a mouse, and can be wrong for a TAP:
     * iOS Safari does not focus a button it taps, so the history never saw the opener and the newest entry
     * is whatever was focused before. The shared sheet frame names its opener (Sheet Frame step 3).
     */
    opener?: RefObject<HTMLElement | null>;
    /**
     * `false`: the keyboard is NOT held (Sheet Frame step 4, owner 2026-10-06 — a sheet on top of a live
     * bottom bar is never modal, D1). Escape, Back, focus in on open and home on close all stand; Tab past
     * the last control (or Shift+Tab before the first) CLOSES the panel instead of wrapping, with focus sent
     * home first so the browser's own Tab carries on from the opener — the Tools menu's rule for its Tab.
     * Walking on with the panel still open would put focus under its dim. Read on every key, so a panel
     * may change it while open (the Award sheet holds the keyboard only while it is being edited).
     */
    trap?: boolean;
  },
): void {
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  /** What held focus inside the panel when the floor last stood down with the panel still in the page —
   *  handed back if it stands up again over the same panel (below). */
  const heldRef = useRef<HTMLElement | null>(null);
  // The latest options, so the one keydown effect (keyed on `open`) never re-binds on render churn
  // and never calls a stale closer or walks a stale list.
  const optsRef = useLatestRef(opts);

  // Back goes up one level — see the header. The step's callback reads the LATEST options.
  // `address`, where a floor names a place, also puts the open panel in the URL bar, so Back from
  // a page the coach walked out to through one of the panel's own doors returns to the PANEL and
  // not to the page underneath it (`useBackStep`). A floor that names an address must be
  // reopenable from it on a cold load — that is the whole contract.
  useBackStep(open && opts.backStep !== false, () => {
    const { onClose, onBack, busy } = optsRef.current;
    if (busy) return;
    if (document.querySelector('[role="alertdialog"]')) return;
    (onBack ?? onClose)();
  }, opts.address ?? null);

  useEffect(() => {
    if (!open) return;
    const token = Symbol('dialog-floor');
    openFloors.push(token);
    // The opener's REF is kept, not its node: the hand-back reads the node as the panel closes.
    const openerRef = optsRef.current.opener;
    const named = openerRef?.current;
    restoreFocusRef.current = named?.isConnected ? named : openerOf(panelRef.current);

    function onKey(event: KeyboardEvent) {
      const panel = panelRef.current;
      if (!panel) return;
      const target = event.target instanceof Node ? event.target : null;
      const inside = target !== null && panel.contains(target);
      const bare = target === document.body || target === document.documentElement;
      if (!inside && !bare) return;
      // ⚠ A WINDOW NESTED INSIDE THIS PANEL OWNS ITS OWN KEYS (One Window Stage 2a /review, 2026-10-19). A form may
      // mount another window inside its own body — the event form's Add a place and Places — and that window's keys
      // are "inside" this panel too: one Escape closed the place AND asked the event form "Close without saving?"
      // behind it. The innermost window answers; this floor stands aside.
      if (inside && target instanceof Element) {
        const nearest = target.closest('[role="dialog"][aria-modal="true"]');
        if (nearest && nearest !== panel && panel.contains(nearest)) return;
      }
      // Nothing has focus: only the floor that opened LAST may answer, or a stacked Question's
      // Escape would also close the room beneath it.
      if (bare && openFloors[openFloors.length - 1] !== token) return;

      const { onClose, busy, walk } = optsRef.current;
      if (event.key === 'Escape') {
        /* A menu inside this panel already answered this Escape: it closes, the record stays open.
           TWO checks for two listener orderings, and the first is the one that actually fires here
           — see `escapeOwnership.ts` for why the DOM marker alone lost the race. */
        if (escapeClaimed(event)) return;
        // A marker on the panel ITSELF is this floor's own claim (the sheet frame marks its sheet, so a
        // floor it opens over yields to it — Sheet Frame step 5); only a marker between the key and the
        // panel belongs to something else.
        const owner = target instanceof Element ? target.closest('[data-escape-owner]') : null;
        if (owner && owner !== panel) return;
        if (!busy) onClose();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (!walk || busy) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (target instanceof Element && target.closest(EDITABLE)) return;
        /* ⚠⚠ AN UNANSWERED QUESTION SUSPENDS THE WALK (`/review`, 2026-09-04). A confirmation
           docked in a room's foot — "Remove the $200.00 payment?", "Delete this bill?" — is a
           question about the record ON SCREEN. Stepping to the next record answers it by
           abandoning it: the dialog vanishes, nothing is written, and nothing tells the coach their
           question was dropped. The foot's own CSS hides the arrows while a question owns the band,
           which takes them out of the tap and tab order; this is the same rule for the KEYS, which
           no stylesheet can reach.
           ⚠ It reads the DOM rather than a flag because the question can belong to the shell's
           consumer (a payment's Remove) or to a control INSIDE the foot that owns its own state
           (`GuardedDelete`) — an `alertdialog` in the panel is the one fact both share. */
        if (panel.querySelector('[role="alertdialog"]')) return;
        const dest = event.key === 'ArrowLeft' ? walk.prev : walk.next;
        if (dest) {
          event.preventDefault();
          walk.onSelect(dest);
        }
        return;
      }
      if (event.key !== 'Tab') return;
      // ⚠ ONLY WHAT IS RENDERED (Admin Design Continuity slice 6, found putting the club windows on
      // this floor). A control hidden by a media query — a phone-only ← at desktop width — still
      // matches the selector but cannot take focus: as the LAST it made Tab stick, as the FIRST it let
      // Shift+Tab walk out behind the panel (80 presses in a club window: 34 landed outside it).
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
        .filter(el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
      const held = optsRef.current.trap !== false;
      /** Not held: leaving closes the panel (see `trap`). Home FIRST — the default Tab then moves on from
       *  there — and the close's own hand-back is spent, or it would pull focus back from where Tab went. */
      const leave = () => {
        if (busy) { event.preventDefault(); return; }
        const home = restoreFocusRef.current;
        restoreFocusRef.current = null;
        home?.focus?.({ preventScroll: true });
        onClose();
      };
      if (focusables.length === 0) {
        if (!held) { leave(); return; }
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (!(active instanceof Node) || !panel.contains(active)) {
        // Focus fell out of the panel (a control unmounted under it) — pull it back in.
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      const leaving = event.shiftKey ? active === first || active === panel : active === last;
      if (!leaving) return;
      if (!held) { leave(); return; }
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }

    document.addEventListener('keydown', onKey);
    // Seat focus on the panel — unless a field inside it already took it (an `autoFocus` input
    // mounts before this effect runs, and the coach's cursor belongs there, not on the frame).
    // ⚠ AND HAND BACK WHAT THE PANEL HELD. A floor that stands down and up again over the same panel
    // returns focus to the control inside that had it, not to the frame. In development that is EVERY
    // window: React's strict mode runs each new effect twice (up, down, up), and the "down" hands focus
    // home — so a window's `autoFocus` field lost its cursor on every dev open (measured on the practice
    // plan's Save as template… at 390 and 1280, Sheet Frame step 5 /review), which a walk in dev reads as
    // the product's behaviour.
    const panel = panelRef.current;
    const active = document.activeElement;
    const held = heldRef.current;
    heldRef.current = null;
    if (panel && !(active instanceof Node && panel.contains(active))) {
      (held?.isConnected && panel.contains(held) ? held : panel).focus();
    }
    return () => {
      const at = openFloors.indexOf(token);
      if (at >= 0) openFloors.splice(at, 1);
      document.removeEventListener('keydown', onKey);
      // Home — unless focus already went somewhere real on its own. A pick in a sheet that opens a window
      // closes the sheet and mounts the window in ONE commit, and the window's `autoFocus` field takes focus
      // during that commit, BEFORE this cleanup: pulled back to the opener here, the window's own floor then
      // seats focus on its frame, not its field (the practice plan's Tools › Save as template… on a phone,
      // Sheet Frame step 5 /review). A panel that is gone leaves focus on `<body>`; one still mounted, inside.
      // The opener is read NOW, so a button that re-rendered while the panel was open is the live node.
      // Without scrolling: the opener is where the coach left it, and since the sheet frame's menus close
      // on a tap on the bar (Sheet Frame step 4) this also runs while the coach is reaching elsewhere.
      const now = document.activeElement;
      heldRef.current = now instanceof HTMLElement && panel?.contains(now) ? now : null;
      const captured = restoreFocusRef.current;
      if (!captured) return;
      const went = now instanceof HTMLElement && now !== document.body && now !== document.documentElement
        && !(panel && panel.contains(now));
      if (went) return;
      const named = openerRef?.current;
      (named?.isConnected ? named : captured).focus?.({ preventScroll: true });
    };
  }, [open, panelRef, optsRef]);

  // The record changed while the panel stayed open (Prev/Next): if the control that had focus went
  // with the old record, seat focus on the panel again so the trap and the arrow keys keep working.
  const focusKey = opts.focusKey ?? null;
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const active = document.activeElement;
    if (panel && !(active instanceof Node && panel.contains(active))) panel.focus();
  }, [open, focusKey, panelRef]);
}
