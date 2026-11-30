import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { TRADE_WORDS as W } from '@/lib/club-schedule-trade-words';

/** The amber waiting pill: "Trade offered" (the offering team) · "Trade offer" (the team asked). Its own file so the
 *  schedule's rows can wear it without importing the trade windows (which draw the calendar's date row). */
export function TradePill({ side }: { side: 'offered' | 'asked' }) {
  return <span className={`${styles.badge} ${styles.badgePending}`}>{side === 'offered' ? W.offeredPill : W.offerPill}</span>;
}
