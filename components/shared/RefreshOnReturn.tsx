'use client';
/**
 * RefreshOnReturn — `useFreshOnReturn` for what the SERVER draws (Account, the free coach's Overview and Tournaments, the coach
 * team bar's facts): asks the server for it again, and React swaps what changed in place. Draws nothing. `alone`: a layout's,
 * which touches nothing the page under it could be holding.
 */
import { useRouter } from 'next/navigation';
import { useFreshOnReturn } from '@/lib/hooks/useFreshOnReturn';

/** ⚠ With no signal the router answers a refresh by loading the whole page, which would swap a good screen for an error. A phone
 *  often wakes that way, so it asks for the smallest thing there is first (a HEAD of a static file: no page, no database, and
 *  the service worker answers only GETs). */
export function useServerRefreshOnReturn({ alone }: { alone?: boolean } = {}): void {
  const router = useRouter();
  useFreshOnReturn(quiet => {
    quiet(fetch('/sw.js', { method: 'HEAD', cache: 'no-store' })).then(() => router.refresh(), () => {});
  }, { alone });
}

export default function RefreshOnReturn({ alone }: { alone?: boolean }) {
  useServerRefreshOnReturn({ alone });
  return null;
}
