import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { GIVE_WORDS as G, TRADE_WORDS as W } from '@/lib/club-schedule-trade-words';

/** The amber waiting pill: "Trade offered" (the offering team) · "Trade offer" (the team asked). Its own file so the
 *  schedule's rows can wear it without importing the trade windows (which draw the calendar's date row). Stage 5: a give
 *  reads "Give offered" on the giving team's practice and "Practice offer" on the taker's dashed row. */
export function TradePill({ side, give }: { side: 'offered' | 'asked'; give?: boolean }) {
  const words = give ? (side === 'offered' ? G.offeredPill : G.offerPill) : (side === 'offered' ? W.offeredPill : W.offerPill);
  return <span className={`${styles.badge} ${styles.badgePending}`}>{words}</span>;
}
