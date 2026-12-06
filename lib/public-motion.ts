/**
 * THE QUIET MOTION'S NUMBERS (Club Website Stage 6, Pass 2; owner rulings S5, S6, S8, 2026-12-05). One home, so a surface
 * never invents its own length. Nothing here slides: a changed score rolls up (or swaps), a changed card rings, a changed
 * standings row washes, a filled bracket slot washes — each once, for as long as it takes to notice, then it is gone.
 *
 * Under "Reduce motion" a change is still marked, but STILL: the same ring or wash, not animated, held for `STEADY_MS` and
 * then dropped at once. (Before this, reduced motion meant a changed card had no marker at all.)
 */
export const RING_MS = 1600;      // a changed game's ring and a row's or a slot's wash (the CSS animation lengths; kept in step by hand)
export const ARROW_MS = 2400;     // the standings ▲ / ▼
export const STEADY_MS = 3000;    // reduced motion: a steady marker, held this long, then dropped at once

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** How long a marker lasts right now: its own length, or the steady 3 seconds under reduced motion. */
export function markMs(ms: number): number {
  return prefersReducedMotion() ? STEADY_MS : ms;
}
