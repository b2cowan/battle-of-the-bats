'use client';

/**
 * ConsumerBarParent — A PAGE TELLS THE APP'S TOP BAR WHERE ITS ARROW GOES, when the address alone cannot (One app C1-A,
 * /review 2026-12-19). The bar's map (`lib/consumer-page-bar.ts`) decides from the address; a few pages only know their way
 * back once they have read the person's records — a family's team page leads to "Your family" only when the family has
 * more than one team (with one, "Your family" opens this very team, so the map's default, Today, stands). The page renders
 * this with the place it would have linked to, and the bar's arrow follows it.
 *
 * Swapping the target moves nothing on screen: the arrow is the same icon, only its address and spoken name change, so the
 * server's first paint (the map's default) and the hydrated one look the same. Tied to the address it was set on, so a
 * stale target can never follow the person to the next page.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { usePublicPathname } from '@/lib/use-public-pathname';
import type { BarLink } from '@/lib/consumer-page-bar';

let current: { path: string; link: BarLink } | null = null;
const listeners = new Set<() => void>();
function set(next: typeof current) {
  current = next;
  listeners.forEach(fn => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

/** The bar reads it: the page's own parent for this address, or null (the map's stands). */
export function useBarParent(pathname: string): BarLink | null {
  const value = useSyncExternalStore(subscribe, () => current, () => null);
  return value && value.path === pathname ? value.link : null;
}

/** The page renders it with the place its way back leads. Renders nothing. */
export default function ConsumerBarParent({ href, label }: BarLink) {
  const path = usePublicPathname();
  useEffect(() => {
    set({ path, link: { href, label } });
    return () => { if (current?.path === path) set(null); };
  }, [path, href, label]);
  return null;
}
