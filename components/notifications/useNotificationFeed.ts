'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { asIs, QuietMiss, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import type { AppNotification } from '@/lib/types';
import { notificationCategory } from '@/lib/notification-labels';
import { DAY_ORDER, dayBucket, NOTIFICATION_DELETE_MAX_IDS } from '@/lib/notification-view';
import { bellBody, bellQuery, type BellSource } from '@/lib/notification-bell-scope';
import { announceNotificationsChanged } from '@/lib/use-notification-unread';

/**
 * useNotificationFeed — a notification list's state, in one place, so every surface wears it: the
 * admin's and the coach's Notifications pages, and (since Notifications Open in Place step 2,
 * 2026-10-06) the bell's drawer, which used to fetch its own 40 rows and keep its own copies of the
 * zone, Done and Mark all read.
 *
 * Split out of NotificationsPageContent on 2026-09-03 (coach-notifications review, R1): the admin
 * page and the coach page share the FEED (loading, paging, zones, bundling, mark-read) and own their
 * FRAMES (the admin title block; CoachPageHeader). The frame needs exactly two things from the feed
 * — whether "Mark all read" would do anything, and the handler — and the body needs the rest.
 *
 * Nothing here navigates (Notifications Open in Place step 3, 2026-10-06): every surface OPENS a
 * notification and reads it with `markSeen`; going on to its page is the opened message's own link, a
 * full document load (R8, client navigation on tap, stays deferred with its URL-state half). The old
 * admin tap — mark read, then `window.location` — went with `markRead` / `bundleClick`.
 */

export const FEED_PAGE_SIZE = 40;

/** How long a deleted notification can be brought back (owner ruling 2026-10-05, D3: "Undo for a
 *  few seconds, no confirmation"). The delete is sent when this ends — never before. */
export const UNDO_WINDOW_MS = 6000;

export type ZoneFilter = 'all' | 'needs' | 'activity';

/** Newest first — the order the server lists them in, restored after an Undo. */
function byNewest(a: AppNotification, b: AppNotification): number {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

function unreadIn(rows: AppNotification[]): number {
  return rows.filter(r => !r.readAt).length;
}

function postAction(body: Record<string, unknown>) {
  return fetch('/api/notifications', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(body),
    // The coach reader marks a row read WITHOUT awaiting it, and its onward link is a full-document
    // load — a coach who opens a notification and taps "Open …" at once would otherwise unload the
    // page with the mark-read still in flight and the browser free to cancel it (/review 2026-09-25).
    // `keepalive` lets the request outlive the page; the bodies here are a few bytes.
    keepalive: true,
  }).catch(console.error);
}

export interface FeedOptions {
  /** The list it opens on. The Notifications pages are an archive and open on All (the default); the
   *  bell's drawer is an inbox and opens on Unread (owner, 2026-10-06, step 2 Q3). */
  unreadOnly?: boolean;
  /** Rows to keep in the list under Unread although they are read — the caller's own choice of which.
   *  The drawer passes the rows its visitor opened or marked Done (D2: "a row read this visit stays in
   *  the list until the drawer closes, even under Unread"); the feed only honours the set. */
  keep?: ReadonlySet<string>;
}

/**
 * @param bell  Which bell the list is: a club's (`orgBell(id)`) or the free coach's (`TEAM_COACH_BELL`,
 *              Free coach header parity B3). Null/undefined reads nothing.
 */
export function useNotificationFeed(
  bell: BellSource | null | undefined,
  { unreadOnly: opensOnUnread = false, keep }: FeedOptions = {},
) {
  const [items,       setItems]       = useState<AppNotification[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore,     setHasMore]     = useState(false);
  // A failed read is a STATE, not an empty feed (review B6): a phone at a rink is the ordinary case.
  const [error,       setError]       = useState(false);
  const [unreadOnly,  setUnreadOnly]  = useState(opensOnUnread);
  const [filter,      setFilter]      = useState<ZoneFilter>('all');
  // ⚖ THE UNREAD COUNT, for the bell the drawer sits under (step 2 — the build prompt: "the bell's
  // count must follow the drawer"). The server counts EVERY unread row; the list holds a page of them.
  // So the count is (unread rows not loaded) + (unread rows on the list): the first is fixed at load and
  // shrinks as Load more brings them in (or Mark all read reads them), the second moves with every
  // read, Done, delete and Undo on its own — a row trash CAN delete an unread row. Null until loaded.
  const [unreadBeyond, setUnreadBeyond] = useState<number | null>(null);
  // The delete waiting out its Undo window — what the "Notification deleted · Undo" note shows.
  const [pendingDelete, setPendingDelete] = useState<AppNotification[] | null>(null);
  const pendingRef = useRef<{ members: AppNotification[]; timer: ReturnType<typeof setTimeout> } | null>(null);
  // Where the server's last page ended — Load more's cursor. Kept apart from `items` because a delete
  // takes rows out of `items`: read off the list, the cursor moved, and once every loaded row was
  // deleted there was no row left to read it from and Load more did nothing (/review 2026-10-05).
  const cursorRef = useRef<string | null>(null);
  // The list as it stands, for Load more's duplicate check without making it re-create on every change.
  const itemsRef = useRef<AppNotification[]>([]);
  useEffect(() => { itemsRef.current = items; }, [items]);

  // A row deleted but not yet sent stays gone when the list is fetched again inside its window, and so does one just sent (a phone
  // waking sends an overdue delete and reads the list again in the same moment).
  const sentRef = useRef(new Set<string>());
  const withoutPending = useCallback((rows: AppNotification[]) => {
    const waiting = new Set(pendingRef.current?.members.map(m => m.id));
    return rows.filter(r => !waiting.has(r.id) && !sentRef.current.has(r.id));
  }, []);

  // ── Load (initial, the Try-again retry, and `quiet`: the Inbox back after a minute away, lib/hooks/useFreshOnReturn) ──
  const load = useCallback(async (quiet?: QuietRead) => {
    if (!bell) return;
    if (!quiet) {
      setLoading(true);
      setError(false);
    }
    const before = itemsRef.current;
    try {
      const res = await (quiet ?? asIs)(fetch(`/api/notifications?${bellQuery(bell)}&limit=${FEED_PAGE_SIZE}`));
      if (!res.ok) throw new Error(`notifications ${res.status}`);
      const data = await res.json();
      const rows: AppNotification[] = data.notifications ?? [];
      const edge = rows.length > 0 ? rows[rows.length - 1].createdAt : null;
      // The Inbox's first page also carries every open Needs-attention row older than the page (`pinned`, One app R1),
      // so the zone holds all of them, not only what is loaded. Merged in date order; Load more skips them later.
      const pinned: AppNotification[] = data.pinned ?? [];
      // A quiet read keeps the older rows "Load more" brought in, while the new page still reaches them (more new rows than a
      // page would leave a gap, so then the list starts from this page). A pinned row no longer sent is finished with, so it goes.
      const cursor = cursorRef.current;
      const have = new Set([...rows, ...pinned].map(r => r.id));
      const keep = !!quiet && cursor !== null && edge !== null && cursor < edge && before.some(r => r.createdAt >= edge && have.has(r.id));
      const older = keep ? before.filter(r => r.createdAt < edge! && r.createdAt >= cursor! && !have.has(r.id)) : [];
      const all = pinned.length + older.length > 0 ? [...rows, ...pinned, ...older].sort(byNewest) : rows;
      // The cursor is the PAGE's last row, never a pinned one: those are older rows sent ahead.
      if (!keep) {
        cursorRef.current = edge;
        setHasMore(Boolean(data.hasMore));
      }
      setItems(withoutPending(all));
      setUnreadBeyond(Math.max(0, (data.unreadCount ?? 0) - unreadIn(all)));
      setError(false);
    } catch (e) {
      if (!(e instanceof QuietMiss)) setError(true);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [bell, withoutPending]);

  useEffect(() => { load(); }, [load]);

  // ── Load more (older rows via the created_at cursor) ─────────────────────────
  const loadMore = useCallback(async () => {
    const oldest = cursorRef.current;
    if (!bell || loadingMore || !oldest) return;
    setLoadingMore(true);
    try {
      const res  = await fetch(
        `/api/notifications?${bellQuery(bell)}&limit=${FEED_PAGE_SIZE}&before=${encodeURIComponent(oldest)}`,
      );
      if (!res.ok) throw new Error(`notifications ${res.status}`);
      const data = await res.json();
      const page: AppNotification[] = data.notifications ?? [];
      if (page.length > 0) cursorRef.current = page[page.length - 1].createdAt;
      // A row already on the list (a pinned one the first page sent ahead) is not added twice.
      const have = new Set(itemsRef.current.map(x => x.id));
      const rows = page.filter(r => !have.has(r.id));
      // In date order, not appended: the Inbox's pinned rows are older than the page that follows them.
      setItems(prev => [...prev, ...withoutPending(rows)].sort(byNewest));
      setHasMore(Boolean(data.hasMore));
      // The page's unread rows were counted as not loaded; they are on the list now.
      const fresh = unreadIn(rows);
      setUnreadBeyond(b => (b === null ? null : Math.max(0, b - fresh)));
    } catch {
      /* the rows already on screen stay; the button stays too, so the coach can try again */
    } finally {
      setLoadingMore(false);
    }
  }, [bell, loadingMore, withoutPending]);

  // ── Mark read WITHOUT leaving (the reader, owner ruling 2026-09-25; every surface since step 3) ──
  // Opening a notification reads it; going on to its page is a second, separate choice. One call
  // for a single row and a bundle alike — a bundle is read when it is opened.
  const markSeen = useCallback(async (members: AppNotification[]) => {
    const unreadIds = members.filter(m => !m.readAt).map(m => m.id);
    if (unreadIds.length === 0) return;
    const idSet = new Set(unreadIds);
    const now = new Date().toISOString();
    setItems(prev => prev.map(x => (idSet.has(x.id) ? { ...x, readAt: now } : x)));
    await Promise.all(unreadIds.map(id => postAction({ action: 'mark-read', id })));
    // Every count on the page re-reads (the phone bar's More, the strip's bell) — once, after ALL have landed.
    if (bell) announceNotificationsChanged(bell);
  }, [bell]);

  // ── Clear — "I am finished with this one" (2026-09-06, mockup 9427bc24) ──────
  // The customer's word is DONE (owner ruling 2026-10-05, D8: beside a trash, "Clear" read as
  // delete); the action and `cleared_at` keep their names.
  // The ONLY thing that takes a row out of "Needs attention". Opening one no longer does, which
  // is the whole change: the zone used to answer "have you looked at it?" while its heading
  // promised "have you dealt with it?". Also stamps read, because a row you are finished with
  // should not sit unread — the server does the same, guarded, so a reload agrees.
  const clearRow = useCallback(async (row: AppNotification) => {
    // The LIVE row, not the caller's copy (as `deleteRows` below): an opened notification was read after it
    // was handed over, and the rollback restores the row it holds — a failed Done must not put a read
    // notification back to unread (/review 2026-09-25, once fixed in the reader alone; every caller now).
    const n = items.find(x => x.id === row.id) ?? row;
    if (n.clearedAt) return;
    const now = new Date().toISOString();
    setItems(prev => prev.map(x =>
      x.id === n.id ? { ...x, clearedAt: now, readAt: x.readAt ?? now } : x,
    ));
    const res = await postAction({ action: 'clear', id: n.id });
    if (bell) announceNotificationsChanged(bell); // Done also stamps read
    // ⚠ CLEAR IS THE ONE ACTION HERE THAT ROLLS BACK, and the asymmetry is deliberate (review,
    // 2026-09-06). Its siblings post fire-and-forget: a lost mark-read costs a coach a bold row.
    // A lost CLEAR costs them the decision itself — the row vanishes from the triage list while
    // `cleared_at` was never written, which is precisely "an unmade decision looks handled", the
    // failure this whole zone exists to prevent. A `.catch()` alone does not cover it either,
    // since an HTTP 401/500 RESOLVES; the status has to be read. So the row goes back.
    if (!res?.ok) {
      setItems(prev => prev.map(x =>
        x.id === n.id ? { ...x, clearedAt: null, readAt: n.readAt } : x,
      ));
    }
  }, [bell, items]);

  // ── Mark all read — EVERYTHING (owner ruling 2026-10-05, D9) ────────────────
  // Needs attention included: a row leaves that zone on Done (`cleared_at`), never on read, so
  // reading it hides nothing. ⚠ It must never touch `clearedAt` — read is "seen", Done is "dealt
  // with", and a mark-all that wrote Done would empty the triage list in one gesture. The server
  // applies the same rule.
  const markAllRead = useCallback(async () => {
    if (!bell) return;
    const now = new Date().toISOString();
    setItems(prev => prev.map(x => (x.readAt ? x : { ...x, readAt: now })));
    setUnreadBeyond(b => (b === null ? null : 0)); // the rows not loaded are read too
    // …and so are the rows waiting out a delete's Undo window: the delete has not been sent, so the
    // server marks them read, and an Undo must bring them back read (/review 2026-10-06).
    const p = pendingRef.current;
    if (p) pendingRef.current = { ...p, members: p.members.map(m => (m.readAt ? m : { ...m, readAt: now })) };
    await postAction({ action: 'mark-all-read', ...bellBody(bell) });
    announceNotificationsChanged(bell);
  }, [bell]);

  // ── Delete — "I do not want it at all" (owner ruling 2026-10-05, D3) ────────
  // No confirmation: the rows leave at once, the note offers Undo for UNDO_WINDOW_MS, and the
  // request goes when the window ends — or at once, with `keepalive`, when the surface closes or the
  // page unloads (below). A second delete inside the window sends the first one straight away: one
  // Undo at a time, for the last thing deleted. A lost request leaves the row where it was, which is
  // harmless, so there is no rollback (contrast Clear above, whose loss is NOT harmless).
  /** Ends the Undo window and hands back what was waiting in it (null when nothing was). */
  const takePending = useCallback(() => {
    const p = pendingRef.current;
    if (!p) return null;
    clearTimeout(p.timer);
    pendingRef.current = null;
    setPendingDelete(null);
    return p;
  }, []);

  // In batches the route accepts: an opened bundle can hold more rows than one request may name, and
  // a refused delete is NOT benign — the rows are already gone from the list (/review 2026-10-05).
  const sendPendingDelete = useCallback(() => {
    const p = takePending();
    if (!p) return;
    const ids = p.members.map(m => m.id);
    ids.forEach(id => sentRef.current.add(id));
    const sent: Promise<unknown>[] = [];
    for (let i = 0; i < ids.length; i += NOTIFICATION_DELETE_MAX_IDS) {
      const batch = ids.slice(i, i + NOTIFICATION_DELETE_MAX_IDS);
      // A delete that did not go through: the rows are the server's again, so the next read shows them.
      const forget = () => batch.forEach(id => sentRef.current.delete(id));
      sent.push(postAction({ action: 'delete', ids: batch }).then(res => { if (!res?.ok) forget(); }, forget));
    }
    // A deleted row can be an unread one. (On a page that is going away nobody is left to hear it.)
    if (bell) void Promise.all(sent).then(() => announceNotificationsChanged(bell));
  }, [bell, takePending]);

  const deleteRows = useCallback((members: AppNotification[]) => {
    if (members.length === 0) return;
    sendPendingDelete();
    const ids = new Set(members.map(m => m.id));
    // The LIVE rows, not the caller's copy: an opened notification was read after it was handed
    // over, and an Undo must bring back the read row, not the unread snapshot.
    const removed = members.map(m => items.find(x => x.id === m.id) ?? m);
    setItems(prev => prev.filter(x => !ids.has(x.id)));
    pendingRef.current = { members: removed, timer: setTimeout(sendPendingDelete, UNDO_WINDOW_MS) };
    setPendingDelete(removed);
  }, [items, sendPendingDelete]);

  const undoDelete = useCallback(() => {
    const p = takePending();
    if (!p) return;
    setItems(prev => {
      const back = new Set(p.members.map(m => m.id));
      return [...prev.filter(x => !back.has(x.id)), ...p.members].sort(byNewest);
    });
  }, [takePending]);

  // A delete never waits on a surface that is going away: leaving the page (the onward button is a
  // full-document load), unmounting the feed, or switching bell (an Undo must never bring one
  // org's notification into another's list) sends it now. `postAction` is `keepalive`, so the
  // browser lets it finish after the page is gone.
  useEffect(() => {
    window.addEventListener('pagehide', sendPendingDelete);
    return () => {
      window.removeEventListener('pagehide', sendPendingDelete);
      sendPendingDelete();
    };
  }, [bell, sendPendingDelete]);

  // ── Derive the view — same zones as the dropdown ─────────────────────────────
  const view = useMemo(() => {
    // ⚠ ONE CLOCK PER GROUPING PASS, AND THE ROWS MUST READ THE SAME ONE (review, 2026-09-06).
    // This memo only re-runs when items/unreadOnly/filter change, but a row's label is computed
    // fresh on every render. Left to their own `new Date()` calls the two drift apart the moment a
    // day boundary passes without the items changing — tap "Load more" just after midnight and the
    // memo still says "Today" while the labels below it have already moved on. That is the very
    // contradiction this whole change exists to remove, coming back through the side door. So the
    // clock is stamped ONCE here and handed to the body as `groupedAt`; a label may go a few
    // minutes stale, which nobody can see, but it can never disagree with the heading above it.
    const now = new Date();
    // ⚠ "Needs attention" IS COMPUTED OVER EVERYTHING, NOT OVER THE UNREAD FILTER, and that is
    // deliberate. A row now stays until it is CLEARED, so it can be read and still owed a decision
    // — and under "Unread" the filter would hide exactly the rows the zone exists to keep in front
    // of the coach. The Unread/All toggle therefore filters the ACTIVITY feed; the triage list is
    // not a slice of time or of read state, and is never filtered out from under itself.
    const needsAttention = items.filter(n => !n.clearedAt && notificationCategory(n.eventType) === 'act');
    const naIds = new Set(needsAttention.map(n => n.id));
    // Under Unread, a row the caller keeps stays — read, but still where it was (the drawer's visit).
    const visible = unreadOnly ? items.filter(n => !n.readAt || keep?.has(n.id)) : items;
    const activity = visible.filter(n => !naIds.has(n.id));
    const activityGroups = DAY_ORDER
      .map(label => ({ label, items: activity.filter(n => dayBucket(n.createdAt, now) === label) }))
      .filter(g => g.items.length > 0);
    const showNeeds    = (filter === 'all' || filter === 'needs')    && needsAttention.length > 0;
    const showActivity = (filter === 'all' || filter === 'activity') && activityGroups.length > 0;
    // The chip's count is the zone's own length now that the zone ignores the read filter.
    const needsCount = needsAttention.length;
    // "Mark all read" appears only when it would do something: any unread row (D9 — Needs attention
    // included, since it now marks those too).
    const anyUnread = items.some(n => !n.readAt);
    const unreadCount = unreadBeyond === null ? null : unreadBeyond + unreadIn(items);
    return { needsAttention, activityGroups, showNeeds, showActivity, needsCount, anyUnread, unreadCount, groupedAt: now };
  }, [items, unreadOnly, filter, keep, unreadBeyond]);

  const isEmpty = !loading && !error && !view.showNeeds && !view.showActivity;

  return {
    items, loading, loadingMore, hasMore, error, isEmpty,
    unreadOnly, setUnreadOnly, filter, setFilter,
    reload: () => load(), refresh: load, loadMore, markSeen, markAllRead, clearRow,
    deleteRows, undoDelete, pendingDelete,
    ...view,
  };
}

export type NotificationFeed = ReturnType<typeof useNotificationFeed>;
