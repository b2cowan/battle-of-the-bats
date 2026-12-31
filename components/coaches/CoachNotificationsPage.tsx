'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import CoachPageHeader from '@/components/coaches/CoachPageHeader';
import { CoachListToolbar, kit } from '@/components/coaches/kit';
import { entryMembers, FEED_EMPTY_COPY, TEAM_COACH_FEED_EMPTY, type ActivityEntry } from '@/lib/notification-view';
import NotificationFeedBody, { NotificationZones } from '@/components/notifications/NotificationFeedBody';
import NotificationReader from '@/components/notifications/NotificationReader';
import { useNotificationFeed } from '@/components/notifications/useNotificationFeed';
import { orgBell, TEAM_COACH_BELL } from '@/lib/notification-bell-scope';
import { COACHES_NOTIFICATIONS_PATH } from '@/lib/coaches-portal-routes';
import { FREE_PAGE_HELP } from '@/lib/coach-free-nav';
import { COACH_NOTIFICATIONS_TITLE } from '@/lib/coach-off-team-pages';
import { useOrg } from '@/lib/org-context';
import { usePageTitle } from '@/lib/usePageTitle';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import feedStyles from '@/components/notifications/notifications-page.module.css';

/**
 * The coach portal's Notifications page — the coach FRAME around the shared feed body
 * (coach-notifications review, owner-approved D1 2026-09-03; mockup artifact 56f7093f).
 *
 * Why a frame of its own: the coaches route used to render the admin page's component, whose
 * hand-rolled header had no responsive rules — at 361/390 the page scrolled sideways and "Mark all
 * read" sat past the edge with no scroller to reveal it. CoachPageHeader already owns the answer
 * for a computer (a phone's bar names the page, below). The feed body (zones, bundling,
 * paging, the three quiet states) stays shared with the admin page.
 *
 * On a phone this page is the coach's ONLY notifications surface — the bell lives in the desktop
 * strip and the More sheet opens this page — so it is built phone-first.
 *
 * ⚖ ONE ROW ABOVE THE LIST (owner ruling 2026-09-25, mockup "One Row for Notifications", option A).
 * A phone used to stack three rows over the first notification: the title, a row holding only the
 * gear, and a row holding only Unread / All. Two half-empty rows, ~56px. Each control now sits
 * where the portal puts its kind:
 *   · the settings gear, ON A COMPUTER, is the page's top row, drawn like the "?": a bare glyph, no
 *     button fill (owner, same day: "the same format as the help button"). ⚖ AT 900 AND UNDER it
 *     stands in the list's row of controls beside "Mark all read" and wears that button's look (Staff
 *     on a phone P4, owner 2026-12-24, replacing "in the title row beside the ?": the title row went
 *     when the top bar took the page's name and its "?"). Two elements, one shown: CSS at 900.
 *   · "Mark all read" acts on the LIST → the portal's list toolbar, pinned right, beside the read
 *     switch. (Option B put the gear there too; on a desktop that row then needs ~770px of 688 and
 *     wraps whenever something is unread.)
 *   · the read switch wears the portal's own segmented control — Roster's List | Depth chart
 *     (D1b). The admin feed's toggle, in the warm portal, painted its track the page's own colour.
 * Desktop keeps the zone pills in the same row, ahead of the switch (the 2026-09-06 ruling).
 *
 * The settings door carries the way home: AccountReturnBar reads `?back=` and pins
 * "← Back to your Coaches Portal" over the universal settings page (D2 = Option B, 2026-09-03).
 *
 * ⚖ A TAP OPENS THE NOTIFICATION (owner ruling 2026-09-25, D3 option B): the reader holds the whole
 * message and one button on to its page; opening it marks it read, so a coach can read one and
 * close it without leaving here. The admin's Notifications page opens them the same way, in the same
 * reader (Notifications Open in Place step 3, 2026-10-06). On a computer the bell is a drawer holding
 * this same list, and nothing there links here any more
 * (Notifications Open in Place D6, 2026-10-05): this page is the phone's home for notifications,
 * and the place an old link or a help article still lands.
 *
 * ⚖ READ, DONE, DELETE (owner ruling 2026-10-05, "Notifications Open in Place" D3/D8/D9): opening
 * reads; Done (the old Clear) takes a row out of Needs attention; the reader's trash deletes the
 * coach's own copy, with "Notification deleted · Undo" centred at the foot for a few seconds.
 * Mark all read marks everything read, Needs attention included — it never marks anything Done.
 *
 * ⚖ ONE PAGE FOR BOTH PORTALS (Free coach header parity, the phone step, owner 2026-10-15). The free portal's
 * Notifications (`/coaches/notifications`, More's first row on its team bar) is THIS component in its `free`
 * mode — never a copy. The mode changes only what the free portal is: its bell is the coach's own notices from
 * every host club (`TEAM_COACH_BELL`), its empty words are that bell's, its settings door has no workspace card
 * to focus (Pause governs that bell, P4), and its "?" is the free guide's. No team is named above it (RDC1): the list covers
 * every team the coach has. Its phone bar is the free shell's, so its header folds under that bar (`data-bar-named`).
 */
export default function CoachNotificationsPage(props: { orgSlug: string; free?: never } | { free: true; orgSlug?: never }) {
  const { currentOrg } = useOrg();
  usePageTitle(COACH_NOTIFICATIONS_TITLE);
  const free = props.free === true;
  const feed = useNotificationFeed(free ? TEAM_COACH_BELL : orgBell(currentOrg?.id));
  const { unreadOnly, setUnreadOnly, markSeen } = feed;
  const [reading, setReading] = useState<ActivityEntry | null>(null);
  // The row that opened the reader — focus goes home to it.
  const readingFromRef = useRef<HTMLElement | null>(null);

  function openEntry(entry: ActivityEntry, from: HTMLElement) {
    readingFromRef.current = from;
    setReading(entry);
    void markSeen(entryMembers(entry));
  }

  const here = free ? COACHES_NOTIFICATIONS_PATH : `/${props.orgSlug}/coaches/notifications`;
  const settingsHref = free
    ? `/account/notifications?back=${encodeURIComponent(here)}`
    : `/account/notifications?focus=coach-${props.orgSlug}&back=${encodeURIComponent(here)}`;
  const help = free
    ? FREE_PAGE_HELP[COACHES_NOTIFICATIONS_PATH]
    : {
        module: 'coaches' as const,
        sectionIds: ['premium-portal-tour'],
        subtopicId: 'premium-portal-tour-bell',
        fullGuideHref: `/${props.orgSlug}/coaches/help#premium-portal-tour-bell`,
      };

  const settingsDoor = { href: settingsHref, 'aria-label': 'Notification settings', title: 'Notification settings' };
  const header = (
    <CoachPageHeader
      icon={Bell}
      title={COACH_NOTIFICATIONS_TITLE}
      actions={<Link {...settingsDoor} className={feedStyles.settingsDoor}><Settings size={20} aria-hidden /></Link>}
      actionsDeskOnly
      helpLabel="Notifications"
      help={help}
    />
  );

  return (
    // The Premium portal pads its pages at the sides and the free one does not; the list runs edge to edge in both.
    <div className={free ? `${feedStyles.page} ${feedStyles.freeCoachPage}` : `${feedStyles.page} ${feedStyles.pageInGutter} ${feedStyles.coachPage}`}>
      {free ? <div data-bar-named="">{header}</div> : header}
      <NotificationFeedBody
        feed={feed}
        onOpen={openEntry}
        toolbar={
          /* Which list on the left — the zones, the one view pill (hidden on a phone); Unread · All narrows it, so it
             sits right of the gap, before Mark all read (Toolbar Rules census C5 — Stage 3, 2026-10-19). The zones leave at
             768 (owner 2026-09-06): a tablet keeps the toggle at the right, a phone (≤640) at the left, as it was. */
          <CoachListToolbar
            actions={(
              <>
                {/* The phone's settings door, in its neighbour's look (P4, 2026-12-24). A computer's is the page's top row. */}
                <Link {...settingsDoor} className={`${styles.btnSecondary} ${feedStyles.settingsBtn} ${feedStyles.phoneOnly}`}>
                  <Settings size={14} aria-hidden />
                </Link>
                {feed.anyUnread && (
                  <button type="button" className={styles.btnSecondary} onClick={feed.markAllRead} aria-label="Mark all read">
                    <CheckCheck size={14} aria-hidden /> <span className={styles.headerBtnLabel}>Mark all read</span>
                  </button>
                )}
              </>
            )}
            // With nothing unread a computer has no button here: the box goes too, so its gap does not move Unread · All.
            actionsClassName={feed.anyUnread ? undefined : feedStyles.phoneOnly}
            filters={(
              <div className={`${styles.segChoice} ${kit.toolbarView}`} role="group" aria-label="Read filter">
                <button type="button" aria-pressed={unreadOnly}
                  className={`${styles.segBtn}${unreadOnly ? ' ' + styles.segBtnNarrowOn : ''}`}
                  onClick={() => setUnreadOnly(true)}>Unread</button>
                <button type="button" aria-pressed={!unreadOnly}
                  className={`${styles.segBtn}${!unreadOnly ? ' ' + styles.segBtnNarrowOn : ''}`}
                  onClick={() => setUnreadOnly(false)}>All</button>
              </div>
            )}
          >
            <NotificationZones feed={feed} />
          </CoachListToolbar>
        }
        // The free bell's own empty words (the strip's drawer says the same): a free team has no assistants
        // asking to join and no weekly review.
        emptyCopy={free ? TEAM_COACH_FEED_EMPTY : FEED_EMPTY_COPY.coach}
      />
      {reading && (
        <NotificationReader entry={reading} portal="coach" feed={feed} onClose={() => setReading(null)} opener={readingFromRef} />
      )}
    </div>
  );
}
