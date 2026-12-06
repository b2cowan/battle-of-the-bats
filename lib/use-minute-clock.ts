'use client';

import { useVisibleClock } from '@/lib/hooks/useVisibleClock';

/**
 * "What time is it, to the minute?" — the clock a screen reads to decide a time-bound state:
 * the Practice plans hub's card (the ±3h run window), the practice sheet ("How it went" appears
 * once the practice has started), the coaches portal's live schedule ("Playing now").
 *
 * Snapshotted in state so the render body stays pure (the Lineups rule), and re-read once a
 * minute so a tab left open through an afternoon changes its mind at the right moment rather
 * than on the next reload (/review, 2026-09-14). One clock rather than a copy per screen: since
 * Club Website Stage 6C it is `useVisibleClock`, so it rests while the tab is hidden and reads
 * the time again the moment the tab comes back.
 */
export function useMinuteClock(): number {
  return useVisibleClock(60_000);
}
