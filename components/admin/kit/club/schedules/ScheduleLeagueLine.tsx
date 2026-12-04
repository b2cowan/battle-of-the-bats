'use client';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { LEAGUE_LINE_WORDS, type LeagueLine } from '@/lib/club-schedule-league-line';
import styles from './ScheduleLeagueLine.module.css';

/**
 * WHAT HOUSE LEAGUE DID WITH ITS TIME (Scheduling end to end Stage 7; S7·4, S7·10): one quiet line under the fair shares
 * band on a final schedule that holds house league time, for someone who can open house league. The page decides who sees it;
 * `leagueLine` (lib/club-schedule-league-line.ts) decides what it says. The door goes to the season list, not one season: two
 * seasons can divide the same time.
 */
export default function ScheduleLeagueLine({ line, href }: { line: LeagueLine; href: string }) {
  return (
    <p className={styles.line} data-league-line>
      <CalendarDays size={15} aria-hidden className={styles.icon} />
      <span>{line.words}<Link href={href} className={styles.door}>{LEAGUE_LINE_WORDS.door} ›</Link></span>
    </p>
  );
}
