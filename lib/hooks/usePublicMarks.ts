'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { markMs, RING_MS } from '@/lib/public-motion';

const NONE: ReadonlySet<string> = new Set();

/**
 * The ids a page is marking right now (a ring, a wash, a hold). `mark(ids)` adds them and restarts one timer; when it
 * runs out the whole set drops at once — `RING_MS`, or the steady 3 seconds under reduced motion (`markMs`). A mark that is
 * already showing keeps its own animation (the attribute never leaves), so a second change inside the window does not
 * replay the first. Nothing is marked on a check that found nothing.
 */
export function usePublicMarks() {
  const [marked, setMarked] = useState<ReadonlySet<string>>(NONE);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const mark = useCallback((ids: Iterable<string>) => {
    const added = [...ids];
    if (!added.length) return;
    if (timer.current) clearTimeout(timer.current);
    setMarked(held => new Set([...held, ...added]));
    timer.current = setTimeout(() => setMarked(NONE), markMs(RING_MS));
  }, []);

  return { marked, mark };
}
