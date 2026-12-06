'use client';
/**
 * lib/hooks/useVisibleClock.ts — "what time is it?" for a public score part's own display clock (a countdown, the dock's
 * live/next pick, the results strip's re-sort), re-read every `everyMs` while the tab is visible and at once when it comes
 * back, never while hidden (Club Website Stage 6C: these clocks kept ticking in a hidden tab). It reads nothing from the
 * server — the score checks' own rhythm lives in lib/public-score-check.ts.
 */
import { useEffect, useState } from 'react';

export function useVisibleClock(everyMs: number, enabled = true): number {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const stop = () => { if (timer !== null) clearInterval(timer); timer = null; };
    const start = () => { stop(); timer = setInterval(() => setNowMs(Date.now()), everyMs); };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') { setNowMs(Date.now()); start(); } else stop();
    };
    // Switched on (or mounted) while visible: read the time now, not one period later (Stage 6C /review) — the dock and
    // the rail card turn on after their first answer, which can be well after the page mounted.
    const first = document.visibilityState === 'visible' ? setTimeout(onVisibility, 0) : null;
    document.addEventListener('visibilitychange', onVisibility);
    return () => { if (first !== null) clearTimeout(first); stop(); document.removeEventListener('visibilitychange', onVisibility); };
  }, [everyMs, enabled]);
  return nowMs;
}
