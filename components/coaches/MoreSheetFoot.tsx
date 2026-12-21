'use client';
/**
 * MoreSheetFoot — the last row of every phone More sheet: Help, Send feedback, Download app, Sign out, in that order (the
 * nav standard's N7, owner 2026-10-17). ONE component for the club and tournament admin's sheet, the Premium coach's and
 * the free coach's, so the order — and the rules below — are written once rather than copied into three bars that had
 * already begun to differ.
 *
 *   · Download app shows only where a phone or tablet browser can install the app (`isInstallEligibleBrowser`, the ONE
 *     definition of install eligibility) — read after hydration, since the server cannot know. It asks the page's InstallAppPrompt to show itself; every shell that renders
 *     a sheet mounts one.
 *   · The feedback window is the BAR's, outside the sheet (`onFeedback`): the sheet unmounts as it closes, and the
 *     window must outlive it.
 * `children` follow Sign out: the admin's live-site door, where its nav has no Public site program (N4).
 */
import { useSyncExternalStore, type ReactNode } from 'react';
import IntentPrefetchLink from '@/components/shared/IntentPrefetchLink';
import { useRouter } from 'next/navigation';
import { HelpCircle, MessageSquarePlus, Download, LogOut } from 'lucide-react';
import { signOut } from '@/lib/auth';
import { isInstallEligibleBrowser } from '@/lib/device';
import { helpHrefWithBack } from '@/lib/help-door';
import { usePublicPathname } from '@/lib/use-public-pathname';
import styles from './CoachesBottomNav.module.css';

const noSubscribe = () => () => {};

export default function MoreSheetFoot({ idPrefix, helpHref, onClose, onFeedback, children }: {
  /** The bar's id family ('admin-mob', 'coaches-mob', 'free-mob') — tours and tests anchor on the rows' ids. */
  idPrefix: string;
  /** The guide for where you are, opened in this window with the way back here (One app C1-C, ask 6). */
  helpHref: string;
  /** Closes the sheet. */
  onClose: () => void;
  /** Opens the bar's feedback window. */
  onFeedback: () => void;
  children?: ReactNode;
}) {
  const router = useRouter();
  const canInstall = useSyncExternalStore(noSubscribe, isInstallEligibleBrowser, () => false);
  const phoneHelpHref = helpHrefWithBack(helpHref, usePublicPathname());

  async function handleSignOut() {
    await signOut();
    router.push('/auth/login');
  }

  return (
    <div className={styles.dropGrid} data-cols="2">
      {/* ⚖ Help opens in the SAME window, with the way back (One app C1-C, ask 6, owner 2026-12-19): this sheet shows only
          at phone width, where the guide now wears the workspace's bar and its arrow returns here (lib/help-door.ts). It
          was a new tab in a phone browser until then, and the same window only inside the store app.
          ⚠ The sheet closes IN the tap, like every other row. It holds a Back step (`useBackStep`): closed during the
          click, it sees the link leaving and lets the navigation push over its entry; closed a beat later it cannot, so it
          runs `history.back()` while the guide is still loading and cancels it (owner, 2026-12-14, twice: "More → Help,
          nothing happens"). */}
      <IntentPrefetchLink className={styles.dropItem} href={phoneHelpHref} role="menuitem" id={`${idPrefix}-help`} onClick={onClose}>
        <HelpCircle size={17} aria-hidden /><span>Help</span>
      </IntentPrefetchLink>
      <button type="button" className={styles.dropItem} role="menuitem" id={`${idPrefix}-feedback`} onClick={() => { onClose(); onFeedback(); }}>
        <MessageSquarePlus size={17} aria-hidden /><span>Send feedback</span>
      </button>
      {canInstall && (
        <button
          type="button"
          className={styles.dropItem}
          role="menuitem"
          id={`${idPrefix}-download-app`}
          onClick={() => { onClose(); window.dispatchEvent(new Event('flhq:show-install')); }}
        >
          <Download size={17} aria-hidden /><span>Download app</span>
        </button>
      )}
      {/* "Sign out", not "Logout": one name for one action everywhere a customer reads it (2026-09-01). */}
      <button type="button" className={styles.dropItem} role="menuitem" id={`${idPrefix}-logout`} onClick={handleSignOut}>
        <LogOut size={17} aria-hidden /><span>Sign out</span>
      </button>
      {children}
    </div>
  );
}
