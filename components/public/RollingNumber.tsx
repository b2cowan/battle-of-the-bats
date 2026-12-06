'use client';
/**
 * components/public/RollingNumber.tsx
 * Scoreboard "odometer" for a single numeric value. When `value` changes the old
 * number slides up and out while the new one rolls in from below — the marquee
 * score treatment used on broadcast cards, the scorebug, and the My-Team dock.
 *
 * Stable by design: the component persists across live polling (it lives inside a
 * stable-key row), tracks the previous value in a ref, and only animates on an
 * actual change — so a check that returns the same score does nothing.
 *
 * ROLLS UP ONLY (Club Website Stage 6, S8): a number that goes DOWN — a staff correction — swaps at once, no roll; the
 * card's ring says it changed. Under reduced motion every change is an instant swap. This component is shared (the public
 * pages, the My Team dock, the coaches' live schedule), so all of them follow.
 */
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '@/lib/public-motion';
import styles from './RollingNumber.module.css';

interface Props {
  value: number | null | undefined;
  /** Applied to the outer wrapper (use for color/size, e.g. a winner tint). */
  className?: string;
}

export default function RollingNumber({ value, className }: Props) {
  const next = value ?? 0;
  const prevRef = useRef(next);
  const [rolling, setRolling] = useState(false);
  const [outgoing, setOutgoing] = useState(next);

  useEffect(() => {
    if (next === prevRef.current) return;
    // Down (a correction) or reduced motion: swap at once. The settled value below is already the new one. A roll still
    // running is dropped with it: its timer was just cleared with the last run, so leaving `rolling` set would stick.
    if (next < prevRef.current || prefersReducedMotion()) { prevRef.current = next; setRolling(false); return; }
    // Capture the value we're rolling away from, then trigger the slide. Guarded
    // by the equality check above, so it only runs on an actual score change.
    setOutgoing(prevRef.current);
    setRolling(true);
    prevRef.current = next;
    const timer = window.setTimeout(() => setRolling(false), 380);
    return () => window.clearTimeout(timer);
  }, [next]);

  return (
    <span className={`${styles.roll} ${className ?? ''}`}>
      {rolling ? (
        <span className={styles.viewport} aria-hidden="true">
          <span className={styles.outgoing}>{outgoing}</span>
          <span className={styles.incoming}>{next}</span>
        </span>
      ) : null}
      {/* Always render the settled value for layout width + screen readers. */}
      <span className={rolling ? styles.hiddenValue : undefined}>{next}</span>
    </span>
  );
}
