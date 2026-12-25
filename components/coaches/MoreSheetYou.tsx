'use client';
/**
 * MoreSheetYou — the "You" group of every phone More sheet: Account, What's new, Today, in that order (the nav standard's
 * N7; owner 2026-12-24, Staff on a phone P5: one You, one order, the free coach's sheet too). ONE component for the club and
 * tournament admin's sheet, the Premium coach's and the free coach's, as `MoreSheetFoot` is for the foot below it.
 *
 * `children` follow Today: the doors to the other portals and Plan & billing (Premium, admin), Scores (the free portal). The
 * host keeps what stands around the group (its dividers, the free sheet's section).
 */
import type { ReactNode } from 'react';
import { User } from 'lucide-react';
import IntentPrefetchLink from '@/components/shared/IntentPrefetchLink';
import TodaySheetRow from '@/components/shared/TodaySheetRow';
import WhatsNewSheetRow from '@/components/whats-new/WhatsNewSheetRow';
import { usePublicPathname } from '@/lib/use-public-pathname';
import styles from './CoachesBottomNav.module.css';

export default function MoreSheetYou({ idPrefix, onClose, plainAccount = false, children }: {
  /** The bar's id family ('admin-mob', 'coaches-mob', 'free-mob') — tours and tests anchor on the rows' ids. */
  idPrefix: string;
  /** Closes the sheet. */
  onClose: () => void;
  /** Account opens without the way back. The admin sheet only, and only until Staff on a phone S1-D's step 2, which waits for
   *  Club seats' Session 4B (owner 2026-12-25). Then this prop goes. */
  plainAccount?: boolean;
  children?: ReactNode;
}) {
  const here = usePublicPathname();
  return (
    <>
      <div className={styles.dropSectionLabel}>You</div>
      <div className={styles.dropGrid} data-cols="2">
        {/* `?back=` is where Account's arrow returns to: this screen ("Back to your Coaches Portal", lib/consumer-page-bar.ts). */}
        <IntentPrefetchLink
          href={plainAccount ? '/account' : `/account?back=${encodeURIComponent(here)}`}
          className={styles.dropItem}
          role="menuitem"
          id={`${idPrefix}-account`}
          onClick={onClose}
        >
          <User size={17} aria-hidden /><span>Account</span>
        </IntentPrefetchLink>
        <WhatsNewSheetRow itemClass={styles.dropItem} id={`${idPrefix}-whats-new`} onClose={onClose} />
        <TodaySheetRow className={styles.dropItem} role="menuitem" id={`${idPrefix}-today`} onClose={onClose} />
        {children}
      </div>
    </>
  );
}
