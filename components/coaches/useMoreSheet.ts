'use client';
/**
 * useMoreSheet — when a phone bar's More sheet opens and closes, the same for the Premium coach's bar, the free coach's and
 * the admin's (Staff on a phone S1-D, 2026-12-25; each held its own copy). It closes on a tap outside, on Escape, on Back, when
 * the page changes, and when the bar itself goes.
 *
 * ⚠ THE SHEET GOES WITH ITS BAR. A tablet turned on its side crosses 900, where the stylesheet hides the bar and the sheet in it.
 * Left open, the sheet kept its Back step while nobody could see it: the next Back did nothing, and turning the tablet back
 * showed the sheet again.
 */
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useDismissable } from '@/lib/overlay-hooks';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { useBackStep } from './useBackStep';

export function useMoreSheet() {
  const pathname = usePathname();
  const barDrawn = useIsPhoneNav();
  const [moreOpen, setMoreOpen] = useState(false);
  /** Goes on the wrapper that holds the More button AND the sheet, so a tap in either counts as inside. */
  const moreRef = useRef<HTMLDivElement>(null);

  useDismissable(moreOpen, moreRef, () => setMoreOpen(false)); // Escape too
  // Back closes the sheet first, on a phone browser, the installed app and the store app alike (One app, Android session 1,
  // 2026-12-12): the shared step every other sheet and window already stands on.
  useBackStep(moreOpen, () => setMoreOpen(false));
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMoreOpen(false));
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, barDrawn]);

  return { moreOpen, setMoreOpen, moreRef };
}
