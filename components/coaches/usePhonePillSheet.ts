'use client';
import { useEffect, useRef, useState, type MouseEvent, type RefObject } from 'react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';

/**
 * Runs `then` once a closing sheet's Back step has landed. The frame stands one history entry while a sheet is open, and
 * closing it consumes that entry with `history.back()` once the press settles (`useBackStep`); a navigation still
 * fetching when that Back lands is dropped by the router's traversal (/review 2026-10-18, High). So: its popstate, or a
 * short wait when there was no entry to consume. Returns a cancel, for a pill that goes away in the wait.
 */
export function afterSheetBack(then: () => void): () => void {
  let timer = 0;
  const cancel = () => {
    window.removeEventListener('popstate', settle);
    window.clearTimeout(timer);
  };
  // A task after the popstate, so the router has finished answering the traversal before the caller moves the address.
  function settle() {
    cancel();
    window.setTimeout(then, 0);
  }
  window.addEventListener('popstate', settle);
  timer = window.setTimeout(settle, 800);
  return cancel;
}

/**
 * ON A PHONE A PILL'S CHOICES RISE IN THE PORTAL'S SHEET (owner 2026-10-18: "we have a standard convention") — the one
 * home for how a `<details>` pill does it, shared by `SingleSelectDropdown` and `MultiSelectDropdown`.
 *
 * At ≤640 (`useIsPhone`, the Filter and Tools sheets' band) the `<details>` stays the pill and never opens: the summary's
 * click is taken before it toggles, and a second tap closes the sheet (the pill is the frame's opener, so the frame's
 * outside tap leaves it alone). Spread `summaryProps` on the summary and `frameProps` on a `SheetFrame` rendered BESIDE
 * the `<details>` while `asSheet`. What a pick does stays with each pill.
 *
 * `enabled` — false for a pill that never raises a sheet (a row of a `FilterGroup` sheet, a greyed pill): it subscribes
 * to nothing.
 *
 * A field that is a button and its own floating list (`PickField`, the permit and schedule tick list — the team picker
 * standard, Stage 3b item 4) uses it too: `summaryProps` on the button, and on a phone (`isPhone`) the click is the
 * sheet's, so the field leaves its floating list shut. Its ref is the field's wrap: only a `<details>` has an `open`.
 */
export default function usePhonePillSheet(detailsRef: RefObject<HTMLElement | null>, enabled: boolean) {
  const summaryRef = useRef<HTMLElement>(null);
  const isPhone = useIsPhone(enabled);
  const [sheetOpen, setSheetOpen] = useState(false);
  /* Opened from inside a full-screen window (the Payees window's Year pill, a KitDialog form): the window already took
     the bar, so the sheet sits at the screen's foot above it (`SheetFrame`'s `overWindow`), and the window's own foot —
     Previous · Next — is never left lit under it for a tap off the sheet to land on (/review 2026-10-18). Read from the
     pill's place in the page as it opens; it stays a menu, rendered inside the window's own DOM. */
  const [overWindow, setOverWindow] = useState(false);
  /* The sheet belongs to the phone band (FilterGroup's rule): a width that leaves it closes the sheet rather
     than leaving it open, unseen, to reappear on the way back. */
  const [wasPhone, setWasPhone] = useState(isPhone);
  if (wasPhone !== isPhone) {
    setWasPhone(isPhone);
    if (!isPhone) setSheetOpen(false);
  }
  // A panel opened at a desk width (or by a tap before hydration) never stays open into the phone band, where the
  // summary only opens the sheet and could no longer close it (/review 2026-10-18).
  useEffect(() => {
    const el = detailsRef.current;
    if (isPhone && el instanceof HTMLDetailsElement) el.removeAttribute('open');
  }, [isPhone, detailsRef]);

  const close = () => setSheetOpen(false);

  return {
    asSheet: sheetOpen && isPhone,
    isPhone,
    close,
    summaryProps: {
      ref: summaryRef,
      'aria-haspopup': isPhone ? 'dialog' as const : undefined,
      'aria-expanded': isPhone ? sheetOpen : undefined,
      onClick: (ev: MouseEvent<HTMLElement>) => {
        if (!isPhone) return;
        ev.preventDefault();
        setOverWindow(ev.currentTarget.closest('[data-kit-dialog], [aria-modal="true"]') != null);
        setSheetOpen(v => !v);
      },
    },
    frameProps: { opener: summaryRef, overWindow, onClose: close },
  };
}
