'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import LoadingState, { type LoadingWords } from '@/components/shared/LoadingState';
import { BellOff, CheckCheck, ChevronRight } from 'lucide-react';
import type { AppNotification } from '@/lib/types';
import {
  canMarkDone,
  iconFor, notificationTime, BUNDLE_NOUN, groupActivityItems, FEED_CAUGHT_UP, FEED_EMPTY_COPY,
  type ActivityEntry, type FeedEmptyCopy,
} from '@/lib/notification-view';
import { NEEDS_ATTENTION_HINT } from '@/lib/needs-attention-words';
import type { NotificationFeed, ZoneFilter } from './useNotificationFeed';
import NoticeLineIcon, { phoneNoticeTitle } from './NoticeLineIcon';
import NotificationUndoNote from './NotificationUndoNote';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import ViewPills from '@/components/shared/ViewPills';
import styles from './notifications-page.module.css';

/**
 * NotificationFeedBody — a Notifications page below its header: the zones + Unread/All, the list
 * (Needs attention pinned over a date-grouped, bundled Activity feed), Load more, and the three
 * states the fixture used to hide (loading · failed · empty).
 *
 * Shared by the admin page (NotificationsPageContent) and the coach page (CoachNotificationsPage);
 * the FRAME above it is each shell's own — coach-notifications review R1, 2026-09-03. The zones,
 * day grouping and bundling come from lib/notification-view, the same functions the bell's drawer
 * uses, and the empty list's words are `FEED_EMPTY_COPY`, which the drawer says too — so the
 * surfaces cannot drift.
 *
 * ⚖ TWO ROW LAYOUTS, ONE LIST (One app C3-D, owner rulings 9 and 10 of 2026-12-23, asks of 2026-12-30). Where the phone's
 * bar shows (900 and under) a row is a line icon in the olive tile, the unread dot on the tile's corner, the whole title,
 * at most two lines of the message, and "Done" where it can be cleared. No chevron: every row opens, so one on each said
 * nothing and took room from the words (owner 2026-12-30, replacing ruling 9's). Needs attention shows its newest three,
 * then "Show all N" opens the rest in place. At phone width (640 and under) the list runs edge to edge, as a message list
 * does; a tablet keeps the card. A computer keeps its rows, emoji included. The width is read by the hook, not two hidden
 * copies: the rows only exist once the first read has landed, so the page never paints the other layout.
 */

const DEFAULT_EMPTY: FeedEmptyCopy = FEED_EMPTY_COPY.admin;

/** How many Needs attention rows a phone shows before "Show all N" (ruling 10). */
const NEEDS_FOLD = 3;

const ZONES: readonly { id: ZoneFilter; label: string }[] = [
  { id: 'all',      label: 'All' },
  { id: 'needs',    label: 'Needs attention' },
  { id: 'activity', label: 'Activity' },
];

/**
 * The zones (All · Needs attention · Activity) — THE ONE VIEW PILL (Toolbar Rules census C5, owner 2026-10-17): each
 * picks which list is read, so the rounded view pill on the toolbar's left, Needs attention with its count. Exported
 * because a frame that draws its OWN toolbar row (the coach page) still needs them — one copy, whichever row they sit
 * in; the admin's default row below wears the same. Hidden on phones by the stylesheet (owner, 2026-09-06), never by
 * the caller. They were the feed's own blue chips, the count in amber.
 */
export function NotificationZones({ feed }: { feed: NotificationFeed }) {
  const { filter, setFilter, needsCount } = feed;
  return (
    <div className={styles.zones}>
      <ViewPills
        label="Which notifications"
        views={ZONES.map(z => (z.id === 'needs' && needsCount > 0 ? { ...z, count: needsCount } : z))}
        value={filter}
        onChange={setFilter}
      />
    </div>
  );
}

export default function NotificationFeedBody({
  feed,
  emptyCopy = DEFAULT_EMPTY,
  toolbar,
  onOpen,
  senders = false,
  loadingWords = 'Loading notifications…',
}: {
  feed: NotificationFeed;
  /** The sentence while the first read is on its way: the page's own name for what is coming. */
  loadingWords?: LoadingWords;
  /** Each row names who sent it, and a bundle holds one sender's rows only — the Inbox (One app R1), which gathers every
   *  club's bell into one list. A portal's list is one club's and names none. */
  senders?: boolean;
  emptyCopy?: FeedEmptyCopy;
  /**
   * The row above the list, when the frame draws its own. The coach page does (one-row ruling,
   * owner 2026-09-25): it puts the read switch and "Mark all read" in the portal's list toolbar,
   * so a phone carries one row there instead of a gear row plus a switch row. Omitted → the admin
   * frame's default row: pills, the toggle, "Mark all read" (one row since 2026-12-30, owner).
   */
  toolbar?: ReactNode;
  /**
   * A tap OPENS the notification rather than going to its page (the coach reader, owner ruling
   * 2026-09-25 — D3 option B: "open, read, close" without leaving the page; the admin's page too since
   * Notifications Open in Place step 3, 2026-10-06, D5). The frame owns the reader; the row only says
   * which entry was opened, and announces a dialog. Required: no row on either page leaves on a tap —
   * the old admin tap (mark read, then a full load of a page it never named) is gone with it.
   * `from` is the row itself — where the reader hands focus back (a tap on iOS never focuses it).
   */
  onOpen: (entry: ActivityEntry, from: HTMLElement) => void;
}) {
  const {
    items, loading, loadingMore, hasMore, error, isEmpty,
    unreadOnly, setUnreadOnly,
    reload, loadMore, clearRow,
    needsAttention, activityGroups, showNeeds, showActivity, groupedAt, filter,
  } = feed;
  const phone = useIsPhoneNav();
  // Where focus lands when the Undo note leaves while holding it (a delete's row is gone).
  const listRef = useRef<HTMLDivElement>(null);
  // Needs attention's fold, a phone's. Opened once, it stays open: a quiet refresh, Load more and an opened notice leave
  // this component standing. It folds the All view only: with "Needs attention" picked (769 to 900 still shows the
  // zones, and a choice outlives turning the tablet) the list IS that zone, so it is all there.
  const [needsOpen, setNeedsOpen] = useState(false);
  const folded = phone && !needsOpen && filter === 'all' && needsAttention.length > NEEDS_FOLD;
  // The "Show all" button leaves as the rows arrive: the first one it revealed takes the focus it held.
  const revealedRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (needsOpen) revealedRef.current?.focus({ preventScroll: true });
  }, [needsOpen]);

  // A tap opens the frame's reader — a single notification, or a bundle as its members.
  const openOne = (n: AppNotification, from: HTMLElement) => onOpen({ kind: 'item', notification: n }, from);
  const openBundle = (eventType: string, members: AppNotification[], from: HTMLElement) => onOpen({ kind: 'bundle', eventType, members }, from);

  // The sender, ahead of the time, where the list names one ("Cedar Valley Minor Ball, 9:05 a.m.").
  const from = (n: AppNotification, time: string) => (senders && n.senderName ? `${n.senderName}, ${time}` : time);

  // ── Row renderers ─────────────────────────────────────────────────────────────
  const unreadDot = <span className={styles.dot} aria-label="Unread" />;
  /** What leads a row: on a phone the line icon in its olive tile, the unread dot on the tile's corner (where it takes no
   *  width from the title); on a computer the kind's emoji, its dot at the row's end. */
  const mark = (eventType: string, unread: boolean) => phone
    ? <span className={styles.tile}><NoticeLineIcon eventType={eventType} />{unread && unreadDot}</span>
    : <span className={styles.icon}>{iconFor(eventType)}</span>;

  function row(n: AppNotification, isAct: boolean, firstRevealed = false) {
    const isUnread = !n.readAt;
    const time = from(n, notificationTime(n.createdAt, groupedAt, isAct ? { withDay: true } : undefined));
    /* Done (the customer's word for clear since 2026-10-05, D8). Both handlers stop propagation — the row itself is a
       button that opens the notification, and finishing with something is not the same gesture as opening it. */
    const done = isAct && canMarkDone(n.eventType) && (
      <button
        type="button"
        className={styles.clearBtn}
        aria-label={`Mark “${n.title}” done`}
        onClick={e => { e.stopPropagation(); clearRow(n); }}
        onKeyDown={e => e.stopPropagation()}
      >
        Done
      </button>
    );
    return (
      <div
        key={n.id}
        ref={firstRevealed ? revealedRef : undefined}
        className={`${styles.item} ${isUnread ? styles.unread : styles.read}${isAct ? ` ${styles.actItem}` : ''}`}
        onClick={e => openOne(n, e.currentTarget)}
        role="button"
        aria-haspopup="dialog"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && openOne(n, e.currentTarget)}
      >
        {mark(n.eventType, isUnread)}
        <div className={styles.content}>
          <p className={styles.itemTitle}>{phone ? phoneNoticeTitle(n) : n.title}</p>
          {n.body && <p className={styles.itemBody}>{n.body}</p>}
          {isAct && !phone ? (
            /* On a computer Done rides the meta line rather than the row's right edge: it costs no width, so a two-line
               body never squeezes to make room for it (mockup 9427bc24, plate 04-C). */
            <div className={styles.meta}>
              <span className={styles.itemTime}>{time}</span>
              {done}
            </div>
          ) : (
            <p className={styles.itemTime}>{time}</p>
          )}
        </div>
        {phone ? done : isUnread && unreadDot}
      </div>
    );
  }

  function bundleRow(eventType: string, members: AppNotification[]) {
    const anyMemberUnread = members.some(m => !m.readAt);
    const newest = members[0];
    return (
      <div
        key={`bundle-${eventType}-${newest.id}`}
        className={`${styles.item} ${anyMemberUnread ? styles.unread : styles.read}`}
        onClick={e => openBundle(eventType, members, e.currentTarget)}
        role="button"
        aria-haspopup="dialog"
        tabIndex={0}
        onKeyDown={e => e.key === 'Enter' && openBundle(eventType, members, e.currentTarget)}
      >
        {mark(eventType, anyMemberUnread)}
        <div className={styles.content}>
          <p className={styles.itemTitle}>{members.length} {BUNDLE_NOUN[eventType] ?? 'notifications'}</p>
          <p className={styles.itemTime}>{from(newest, notificationTime(newest.createdAt, groupedAt))}</p>
        </div>
        {!phone && (
          <>
            <ChevronRight size={16} className={styles.bundleChevron} aria-hidden />
            {anyMemberUnread && unreadDot}
          </>
        )}
      </div>
    );
  }

  // ── The three quiet states ────────────────────────────────────────────────────
  function emptyState() {
    // Nothing at all vs. nothing in THIS view — two different sentences.
    if (items.length === 0) {
      return (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}><BellOff size={20} aria-hidden /></span>
          <div className={styles.emptyText}>
            <p className={styles.emptyHeadline}>{emptyCopy.headline}</p>
            {emptyCopy.description && <p className={styles.emptyDesc}>{emptyCopy.description}</p>}
            {emptyCopy.note && <p className={styles.emptyNote}>{emptyCopy.note}</p>}
          </div>
        </div>
      );
    }
    if (unreadOnly) {
      return (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}><CheckCheck size={20} aria-hidden /></span>
          <div className={styles.emptyText}>
            <p className={styles.emptyHeadline}>{FEED_CAUGHT_UP.headline}</p>
            <p className={styles.emptyDesc}>{FEED_CAUGHT_UP.lead} <strong>{FEED_CAUGHT_UP.view}</strong> {FEED_CAUGHT_UP.tail}</p>
          </div>
        </div>
      );
    }
    return (
      <div className={styles.empty}>
        <span className={styles.emptyIcon}><BellOff size={20} aria-hidden /></span>
        <div className={styles.emptyText}>
          <p className={styles.emptyHeadline}>Nothing in this view</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* The zones on the left; Unread · All — a narrowing — at the right, square at every width (Toolbar Rules,
          Rules 2 and 4). */}
      {toolbar ?? <div className={styles.toolbar}>
        <NotificationZones feed={feed} />
        <div className={styles.segToggle} role="group" aria-label="Read filter">
          <button
            type="button"
            aria-pressed={unreadOnly}
            className={`${styles.segBtn} ${unreadOnly ? styles.segBtnActive : ''}`}
            onClick={() => setUnreadOnly(true)}
          >
            Unread
          </button>
          <button
            type="button"
            aria-pressed={!unreadOnly}
            className={`${styles.segBtn} ${!unreadOnly ? styles.segBtnActive : ''}`}
            onClick={() => setUnreadOnly(false)}
          >
            All
          </button>
        </div>
        {feed.anyUnread && (
          <button type="button" className={styles.markAllBtn} onClick={feed.markAllRead}>
            <CheckCheck size={15} aria-hidden /> Mark all read
          </button>
        )}
      </div>}

      <div ref={listRef} tabIndex={-1} className={styles.list}>
        {loading ? (
          <LoadingState label={loadingWords} />
        ) : error ? (
          <div className={styles.empty}>
            <span className={styles.emptyIcon}><BellOff size={20} aria-hidden /></span>
            <div className={styles.emptyText}>
              <p className={styles.errorRow} role="alert">
                Couldn’t load your notifications.{' '}
                <button type="button" className={styles.retryBtn} onClick={reload}>Try again</button>
              </p>
              <p className={styles.emptyNote}>Nothing was marked read.</p>
            </div>
          </div>
        ) : isEmpty ? (
          emptyState()
        ) : (
          <>
            {showNeeds && (
              <>
                <div className={`${styles.sectionHeader} ${styles.sectionHeaderAct}`}>
                  <span>Needs attention</span>
                  <span className={styles.sectionCount}>{needsAttention.length}</span>
                  {/* The zone's promise, in the zone. Visible on phones since 2026-09-06 — removing
                      the filter pills is what made room for it, which is why those two changes
                      shipped together rather than as separate tidy-ups. */}
                  <span className={styles.sectionHint}>{NEEDS_ATTENTION_HINT}</span>
                </div>
                {(folded ? needsAttention.slice(0, NEEDS_FOLD) : needsAttention)
                  .map((n, i) => row(n, true, i === NEEDS_FOLD))}
                {folded && (
                  <button type="button" className={styles.showAll} onClick={() => setNeedsOpen(true)}>
                    Show all {needsAttention.length}
                  </button>
                )}
              </>
            )}
            {showActivity && activityGroups.map(g => (
              <div key={g.label}>
                <div className={styles.dateHeader}>{g.label}</div>
                {groupActivityItems(g.items, senders).map(entry =>
                  entry.kind === 'bundle'
                    ? bundleRow(entry.eventType, entry.members)
                    : row(entry.notification, false),
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {!loading && !error && hasMore && (
        <div className={styles.loadMoreWrap}>
          <button type="button" className={styles.loadMoreBtn} onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        </div>
      )}

      {/* "Notification deleted · Undo" (D3) — centred under this column, at the window's foot. */}
      <NotificationUndoNote feed={feed} returnFocusTo={() => listRef.current?.focus()} />
    </>
  );
}
