'use client';

/**
 * The staff tools' bottom furniture — the filter sub-bar (the scorekeeper and the gate) and the tab bar with its Account sheet
 * (those two and the camp instructor's My sessions, Staff on a phone S1-A, 2026-12-24).
 *
 * The shells mount the same components so they cannot drift. Each bar has its own width (see DayOfShell.module.css):
 *   · the TAB BAR and its Account sheet are the frame's, at 900 and under, as in every workspace (owner 2026-12-24, Staff on a
 *     phone P3); above 900 it is not drawn and the header keeps the doors;
 *   · the FILTER BAR is pinned at 640 and under only; above that it is a plain block sitting where it always sat.
 *
 * Owner decision 2026-08-07 (Option C, from mockup artifact 2bf781e7-…): a volunteer gets the
 * status buckets under their thumb AND their duties as tabs. The known price is the fixed bottom
 * chrome (130px since the common bar's 72px tab bar, One app C1-C, ruling A3, 2026-12-19: 72 + the kit's 58px
 * bucket bar; it was 120px at 62 + 58); it was chosen with that cost stated.
 */

import { useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ClipboardCheck, ClipboardList, Download, LogOut, MessageSquarePlus, UserCheck, UserRound, type LucideIcon } from 'lucide-react';
import { signOut } from '@/lib/auth';
import SheetFrame from '@/components/coaches/SheetFrame';
import FeedbackWidget from '@/components/feedback/FeedbackWidget';
import TodaySheetRow from '@/components/shared/TodaySheetRow';
import kit from '@/components/admin/kit/AdminKitFrame.module.css';
import { TapCover, TapSignal } from '@/components/shared/TapAnswer';
import { useTap } from '@/lib/tap-answer';
import { VOLUNTEER_LOADING } from '@/lib/bar-loading-words';
import { useInstallEligible } from '@/lib/device';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { subscribeUnsavedForms, unsavedForms } from '@/lib/unsaved-forms';
import { GATE_WORDS, INSTRUCTOR_WORDS, SCOREKEEPER_WORDS } from '@/lib/volunteer-words';
import styles from './DayOfShell.module.css';

/**
 * One pinned row of status buckets.
 *
 * Rendered in its NATURAL position in the page's flow — the media query lifts it. Rendering it
 * last and un-fixing it above 640px would drop the buckets to the bottom of a tablet's page.
 */
export function DayOfFilterBar({ label, children, inline = false, className }: {
  label: string;
  children: React.ReactNode;
  /**
   * The organizer's Check-in wears the gate's bar at the top of its board, never pinned (Tournament
   * admin redesign G7, 2026-09-29): the admin already has its own bottom nav. The gate's bar is unchanged.
   */
  inline?: boolean;
  /**
   * The host's placement — the Check-in board's, which shows the bar on a phone only (on a desk its buckets are the
   * one view pill, Toolbar Rules Rule 6, census C1). The bar itself never changes face: the Scorekeeper wears it too.
   */
  className?: string;
}) {
  return (
    <div className={`${styles.filterBar}${inline ? ` ${styles.filterBarInline}` : ''}${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      {children}
    </div>
  );
}

/**
 * One bucket. `count` leads on a phone (where this bar is the only place the numbers live, the
 * counter tiles having been retired) and folds into the label above 640px, where the bar is a
 * filter row rather than a summary.
 *
 * `waiting` (Stage 6, A28 — the 1 October ruling): the count is something waiting on someone, so it
 * wears the rail's amber pill while it is above zero (the scorekeeper's Review — scores the organizer
 * has not finalized). The pill IS the count, never a second number beside it; at zero it is plain.
 */
export function DayOfFilterButton({
  label, count, active, onClick, waiting = false,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
  waiting?: boolean;
}) {
  const pill = waiting && count != null && count > 0 ? ` ${kit.count} ${styles.barWaiting}` : '';
  return (
    <button type="button" className={styles.barBtn} aria-pressed={active} onClick={onClick}>
      {count != null && <span className={`${styles.barCount}${pill}`}>{count}</span>}
      <span>
        {label}
        {count != null && <span className={`${styles.barBtnInline}${pill}`}>{count}</span>}
      </span>
    </button>
  );
}

/** The tabs a staff tool can hold. My sessions wears the clipboard with a tick, the icon of its card on Today. */
const TABS = {
  score: { page: 'scorekeeper', label: 'Score', Icon: ClipboardList, title: SCOREKEEPER_WORDS.title },
  gate: { page: 'check-in', label: 'Gate', Icon: UserCheck, title: GATE_WORDS.title },
  sessions: { page: 'instructor', label: INSTRUCTOR_WORDS.title, Icon: ClipboardCheck, title: INSTRUCTOR_WORDS.title },
} as const satisfies Record<string, { page: string; label: string; Icon: LucideIcon; title: string }>;
export type DayOfTab = keyof typeof TABS;

export interface DayOfTabBarProps {
  orgSlug: string;
  /** Which shell is mounting this — decides the current tab. */
  current: DayOfTab;
  /** The tabs this person holds here, in order; Account always follows. A door they cannot open is ABSENT, never disabled. */
  tabs: readonly DayOfTab[];
  /** Who is signed in — the first question the Account sheet exists to answer. */
  displayName: string;
  email: string;
  /** What they hold here, in plain words, for the same reason. */
  duties: string[];
  orgName: string;
}

/**
 * The tab bar, plus the Account sheet behind its last tab.
 *
 * ⚠ A person holding ONE job sees two tabs (their screen + Account), not three. A permanently disabled tab teaches nothing and
 * invites a tap that does nothing; absence is the honest form. Someone who scores and also instructs has each tool with its own
 * bar, and Today lists both places (owner 2026-12-24).
 *
 * The Account sheet is the Sheet Frame's MENU (Stage 6 V4, A30): it acts and closes, so it sits ON TOP
 * of the tab bar and leaves the bar live — a second tap on Account, or another tab, closes it (today's
 * dim covered the very tabs it was opened from). Its small-capitals label is its head; no ×. The frame
 * answers Escape and the phone's Back and hands focus back to the tab — this component answers neither.
 *
 * ⚖ Its rows (owner 2026-12-24, Staff on a phone P2): who is signed in and what they hold, then Today, Send feedback, Download app
 * (a browser that can install only) and Sign out, last. Help joins when a help topic exists for volunteers and instructors.
 */
export default function DayOfTabBar({
  orgSlug, current, tabs, displayName, email, duties, orgName,
}: DayOfTabBarProps) {
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const canInstall = useInstallEligible();
  // The sheet goes with its bar: a tablet turned on its side with Account open crosses 900, and the frame has no look above it.
  const isPhoneNav = useIsPhoneNav();
  // Something on the page isn't sent: its leave question opens OVER this sheet, which must stand until it is answered, because
  // "Leave" replays the press on the sheet's own row (UnsavedChangesGuard).
  const unsent = useSyncExternalStore(subscribeUnsavedForms, unsavedForms, () => 0) > 0;

  const close = () => setOpen(false);

  // A tapped tab lights before its screen arrives (One app C2-A; lib/tap-answer.ts).
  const tap = useTap();

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
    router.replace('/auth/login');
    router.refresh();
  }

  return (
    <>
      <TapCover />
      <nav className={styles.tabBar} aria-label="Staff sections">
        {tabs.map(key => {
          const { page, label, Icon, title } = TABS[key];
          const path = `/${orgSlug}/${page}`;
          const on = tap ? tap.path === path : current === key;
          return (
            <Link key={key} href={path} className={styles.tab} aria-current={on ? 'page' : undefined} onClick={close}>
              <span className={styles.iconWrap}>
                <Icon size={22} strokeWidth={on ? 2.5 : 1.8} aria-hidden />
                {on && <span className={styles.activeDot} />}
              </span>
              <span>{label}</span>
              <TapSignal path={path} words={VOLUNTEER_LOADING[key]} title={title} />
            </Link>
          );
        })}
        <button
          type="button"
          ref={triggerRef}
          className={styles.tab}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
        >
          <span className={styles.iconWrap}>
            <UserRound size={22} strokeWidth={open ? 2.5 : 1.8} aria-hidden />
          </span>
          <span>Account</span>
        </button>
      </nav>

      {open && isPhoneNav && (
        <SheetFrame label="Account" role="dialog" aria-label="Account" onClose={close} opener={triggerRef} windowOver={unsent}>
          <div className={styles.account}>
            {/* Identity first. At a gate the phone is often borrowed or shared, and "who am I
                signed in as, and what am I allowed to do?" is the question that matters most. */}
            <div className={styles.who}>
              <span className={styles.whoName}>{displayName}</span>
              {email && email !== displayName && <span className={styles.whoLine}>{email}</span>}
              <span className={styles.whoLine}>
                {duties.length > 0 ? `${duties.join(' · ')} — ${orgName}` : orgName}
              </span>
            </div>

            <TodaySheetRow className={styles.menuRow} iconSize={19} onClose={close} />

            <button type="button" className={styles.menuRow} onClick={() => { close(); setFeedbackOpen(true); }}>
              <MessageSquarePlus size={19} aria-hidden />
              Send feedback
            </button>

            {/* The install prompt is mounted by every shell and listens for this event —
                no second copy of the platform detection lives here. */}
            {canInstall && (
              <button
                type="button"
                className={styles.menuRow}
                // Inside the store app there is nothing to install (lib/app-shell.ts).
                data-store-hidden=""
                onClick={() => {
                  close();
                  window.dispatchEvent(new CustomEvent('flhq:show-install'));
                }}
              >
                <Download size={19} aria-hidden />
                Download app
              </button>
            )}

            {/* ⚠ NO "open the public site" row here, deliberately (owner call 2026-08-07): the club's
                public HOME is a marketing surface, and a person working a shift has no errand there. The
                door a volunteer might want is a specific EVENT's public schedule, which the scorekeeper's
                ⇄ pill already resolves to. It also dead-ended at a private club (404 by design). */}

            <button
              type="button"
              className={styles.menuRow}
              data-leaves-page=""
              onClick={handleSignOut}
              disabled={signingOut}
            >
              <LogOut size={19} aria-hidden />
              {signingOut ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </SheetFrame>
      )}
      {/* Outside the sheet: the sheet unmounts as it closes, and the window outlives it. */}
      {feedbackOpen && <FeedbackWidget open onClose={() => setFeedbackOpen(false)} />}
    </>
  );
}
