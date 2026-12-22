import type { FreshnessView } from '@/lib/public-freshness';
import styles from './PublicParts.module.css';

/**
 * THE FRESHNESS LINE's two pieces (Club Website loose ends ask 7, ruled 2026-12-21; words and rule in
 * lib/public-freshness.ts). Each page places them as drawn: the club home puts the line at its games heading's right end
 * and the sentence between the heading and the list; the Schedule puts both at the end of its toolbar, above the games.
 *
 * The line is plain text, never a live region: a time moving every minute would interrupt someone listening to the scores.
 * The sentence is `role="status"` (polite) and rendered only while checks fail, so it is announced once when it appears.
 */
export function PublicFreshnessLine({ view, className }: { view: FreshnessView; className?: string }) {
  // The club home renders it on the server too; its day prefix reads the club's today, which can turn between the server's
  // render and the browser's at midnight.
  return <span className={className ? `${styles.fresh} ${className}` : styles.fresh} data-warn={view.warn || undefined}
    data-public-freshness suppressHydrationWarning>{view.text}</span>;
}

export function PublicFreshnessSay({ view }: { view: FreshnessView }) {
  if (!view.say) return null;
  return <p className={styles.freshSay} role="status">{view.say}</p>;
}
