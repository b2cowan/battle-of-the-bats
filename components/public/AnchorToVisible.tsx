'use client';

import { useEffect } from 'react';

/**
 * A page drawn twice — a phone list and a computer table, one hidden at each width (the club's Teams and Tryouts pages) —
 * holds each place it can be opened at twice. The phone's copy carries the `id`, so the browser finds it on its own; the
 * computer's carries `data-anchor` with the same value. When the address names a place whose `id` is hidden at this width,
 * this scrolls its visible twin into view instead (Team Structure Stage 4, S4-1: the home's level lines open the Teams
 * page at that level). Draws nothing.
 */
export default function AnchorToVisible() {
  useEffect(() => {
    const go = () => {
      // As typed, not decoded: our anchors are plain, and decoding a broken link ending ("#%") throws.
      const id = window.location.hash.slice(1);
      if (!id) return;
      const own = document.getElementById(id);
      if (own && own.getClientRects().length > 0) return;
      const twin = [...document.querySelectorAll<HTMLElement>(`[data-anchor="${CSS.escape(id)}"]`)]
        .find(el => el.getClientRects().length > 0);
      twin?.scrollIntoView({ block: 'start' });
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);
  return null;
}
