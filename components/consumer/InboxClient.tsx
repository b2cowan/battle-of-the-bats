'use client';
import { useRef, useState } from 'react';
import { useFreshOnReturn } from '@/lib/hooks/useFreshOnReturn';
import { APP_LOADING } from '@/lib/bar-loading-words';
import Link from 'next/link';
import { CheckCheck, Settings } from 'lucide-react';
import { entryMembers, inboxPortalFor, INBOX_FEED_EMPTY, type ActivityEntry } from '@/lib/notification-view';
import NotificationFeedBody, { NotificationZones } from '@/components/notifications/NotificationFeedBody';
import NotificationReader from '@/components/notifications/NotificationReader';
import { useNotificationFeed } from '@/components/notifications/useNotificationFeed';
import { ALL_BELL } from '@/lib/notification-bell-scope';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { BAR_ACTIONS } from '@/lib/consumer-page-bar';
import feedStyles from '@/components/notifications/notifications-page.module.css';
import warm from './warmTheme.module.css';
import styles from './InboxClient.module.css';

/**
 * The Inbox (One app R1, Session 1 — drawing ONE_APP_R1_TODAY_INBOX_DRAWING.html, ruled 2026-12-16): ONE list of what
 * every club and tournament sent this person, plus the free coach's notices. It is the portals' own notification list
 * — the same feed, the same pinned zone, the same opened notice, read, Done and delete — reading every bell at once
 * (`ALL_BELL`). Nothing here decides what a notice says, whether it still waits, or where it leads: those are the
 * shared list's rules, so the Inbox and the portals' bells can never disagree about one notice.
 *
 * What the Inbox adds: each row names its sender; a bundle holds one sender's rows; the opened notice names its onward
 * page in the words of the portal it leads into (`inboxPortalFor`); the settings gear opens the alert settings and
 * comes back here. The portals' bars, bells and counts are unchanged.
 *
 * Wears the portal marker (`coachWarmAttr`) so the shared list's portal tokens take the warm colours here as they do in
 * the Coaches Portal; under Dark the dark ramp is native to both.
 */
export default function InboxClient() {
  const feed = useNotificationFeed(ALL_BELL);
  const { unreadOnly, setUnreadOnly, markSeen } = feed;
  const [reading, setReading] = useState<ActivityEntry | null>(null);
  // Back after a minute away (One app C2-A): the notices are read again in place. An opened notice holds it off.
  useFreshOnReturn(quiet => void feed.refresh(quiet), { enabled: !feed.loading, paused: !!reading || feed.loadingMore });
  // The row that opened the notice — focus goes back to it when it closes.
  const readingFromRef = useRef<HTMLElement | null>(null);

  function openEntry(entry: ActivityEntry, from: HTMLElement) {
    readingFromRef.current = from;
    setReading(entry);
    void markSeen(entryMembers(entry));
  }

  const lead = reading ? entryMembers(reading)[0] : null;

  return (
    <div className={`${warm.warmTab} ${styles.ground}`} {...coachWarmAttr} data-app-floor="">
      <div className={`${feedStyles.page} ${styles.page}`}>
        {/* At phone width the app's top bar carries the name and the gear (One app C1-A). */}
        <div className={styles.titleRow} data-bar-named="">
          <h1 className={styles.title}>Inbox</h1>
          <Link
            href={BAR_ACTIONS.alerts.href}
            className={styles.iconDoor}
            aria-label={BAR_ACTIONS.alerts.label}
            title={BAR_ACTIONS.alerts.title}
          >
            <Settings size={20} aria-hidden />
          </Link>
        </div>
        <NotificationFeedBody
          feed={feed}
          onOpen={openEntry}
          senders
          emptyCopy={INBOX_FEED_EMPTY}
          loadingWords={APP_LOADING['/inbox']}
          toolbar={
            <div className={styles.toolbar}>
              <NotificationZones feed={feed} />
              <div className={feedStyles.segToggle} role="group" aria-label="Read filter">
                <button type="button" aria-pressed={unreadOnly}
                  className={`${feedStyles.segBtn} ${styles.tap} ${unreadOnly ? feedStyles.segBtnActive : ''}`}
                  onClick={() => setUnreadOnly(true)}>Unread</button>
                <button type="button" aria-pressed={!unreadOnly}
                  className={`${feedStyles.segBtn} ${styles.tap} ${!unreadOnly ? feedStyles.segBtnActive : ''}`}
                  onClick={() => setUnreadOnly(false)}>All</button>
              </div>
              {feed.anyUnread && (
                <button type="button" className={styles.markAll} onClick={feed.markAllRead}>
                  <CheckCheck size={16} aria-hidden /> Mark all read
                </button>
              )}
            </div>
          }
        />
        {reading && lead && (
          <NotificationReader
            entry={reading}
            portal={inboxPortalFor(lead.link)}
            feed={feed}
            onClose={() => setReading(null)}
            opener={readingFromRef}
          />
        )}
      </div>
    </div>
  );
}
