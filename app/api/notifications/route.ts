import { NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/api-auth';
import { withObservability } from '@/lib/observability';
import { supabaseAdmin } from '@/lib/supabase-admin';
import type { AppNotification } from '@/lib/types';
import { ALL_BELL, allBellOrFilter, bellFromRequest, bellReadFilter, type BellSource } from '@/lib/notification-bell-scope';
import { NOTIFICATION_DELETE_MAX_IDS } from '@/lib/notification-view';
import { clearSettledForReader, settledLines, type NoticeRow } from '@/lib/needs-attention';
import { withoutMoneyFacts } from '@/lib/notification-money-facts';
import { NEEDS_ATTENTION_KINDS } from '@/lib/notification-labels';
import { getUserAccessContextsCached } from '@/lib/user-contexts';
import { inboxReach } from '@/lib/inbox-reach';
import { deleteFollowerAlerts, markFollowerAlertsRead, readFollowerInbox } from '@/lib/follower-inbox';
import { mergeInboxPages } from '@/lib/follower-inbox-plan';
import { isUuid } from '@/lib/utils';

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * WHICH ROWS A BELL READS — one rule for the list, the count and Mark all read (`bellReadFilter`):
 *   · a club's bell (`orgId`): that club's rows, minus chat ("talk" — it has the Chat badge,
 *     Notification Center Rework P3) and minus a free coach's own notices, which are filed under the
 *     host club but are never the club's (Free coach header parity, 2026-10-13, B1);
 *   · the free coach's bell (`scope=team-coach`, B3): ONLY those notices, from every club.
 * Applied to a query that is already scoped to the caller (`user_id`), so it can only narrow.
 */
// Loose on purpose: the count and the list are different builder types, and both carry these three.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function scopeToBell<Q extends { eq: any; in: any; not: any; or: any }>(query: Q, bell: BellSource, inbox: string | null): Q {
  const { orgId, only, exclude } = bellReadFilter(bell);
  let q = query;
  if (orgId) q = q.eq('org_id', orgId);
  if (only) q = q.in('event_type', only);
  if (exclude.length > 0) q = q.not('event_type', 'in', `(${exclude.map(e => `"${e}"`).join(',')})`);
  // The Inbox (One app R1): only the clubs the person can open today, plus their free coach's bell (`allBellOrFilter`).
  // With no filter it reads NOTHING, never everything: both callers answer early, and this holds if one forgets.
  if (bell === ALL_BELL) q = q.or(inbox ?? 'id.is.null');
  return q;
}

/**
 * The Inbox's filter for this person, or null when they hold no bell at all (then it reads nothing). Read from the same
 * access contexts that draw their workspace cards, so a club they were removed from is gone from it at once.
 */
async function inboxFilterFor(user: { id: string; email?: string | null }): Promise<string | null> {
  const contexts = await getUserAccessContextsCached(user.id, user.email ?? '');
  return allBellOrFilter(inboxReach(contexts));
}

/** Each row's sender, by the name of the club (or organizer) it is filed under — the Inbox's rows only. */
async function senderNames(orgIds: readonly string[]): Promise<Map<string, string>> {
  const ids = [...new Set(orgIds)].filter(Boolean);
  if (ids.length === 0) return new Map();
  const { data, error } = await supabaseAdmin.from('organizations').select('id, name').in('id', ids);
  if (error) console.error('[notifications GET senders]', error.message);
  return new Map((data ?? []).map(o => [o.id as string, o.name as string]));
}

// Every id must be a uuid (`isUuid`), so a malformed one is a 400 here rather than a failed cast (a 500) below.

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

function mapRow(row: any): AppNotification {
  return {
    id:        row.id,
    orgId:     row.org_id,
    eventType: row.event_type,
    title:     row.title,
    body:      row.body      ?? null,
    link:      row.link      ?? null,
    readAt:    row.read_at    ?? null,
    clearedAt: row.cleared_at ?? null,
    createdAt: row.created_at,
    metadata:  row.metadata   ?? {},
  };
}

// ── GET — list notifications + unread count ───────────────────────────────────

export const GET = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();

  const url        = new URL(req.url);
  // A club's bell names its club; the free coach's bell names its scope (B3) — and nothing reads without one.
  const bell       = bellFromRequest(url.searchParams.get('scope'), url.searchParams.get('orgId'));
  const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
  // The badges read the count alone (lib/use-notification-unread.ts): no list, no pinned rows, no names.
  const countOnly  = url.searchParams.get('countOnly') === 'true';
  const limit      = countOnly ? 0 : Math.min(Math.max(parseInt(url.searchParams.get('limit') ?? '20', 10) || 20, 1), 50);
  // Cursor for the "See all" page's Load more — return rows OLDER than this created_at.
  const before     = url.searchParams.get('before');

  if (!bell) return NextResponse.json({ notifications: [], unreadCount: 0, hasMore: false });
  const isInbox = bell === ALL_BELL;
  // With no bell at all (a follower only) the Inbox's bell queries read nothing (`scopeToBell`), and its follower alerts
  // still list.
  const inbox = isInbox ? await inboxFilterFor(user) : null;
  // A follower's kept alerts (One app R1 Session 2, mig 661): the Inbox's own second source, never a portal bell's. Read
  // beside the bells and merged by time below.
  const followerRead = isInbox ? readFollowerInbox(user.id, { limit, before, unreadOnly }) : null;

  // NEEDS ATTENTION CLEARS ITSELF (owner 2026-10-16): anything this reader was asked to do that is no longer
  // waiting leaves Needs attention and stops counting as unread — BEFORE the count and the list are read, so neither
  // ever shows a settled one as waiting. Never throws.
  if (!isInbox || inbox) await clearSettledForReader(user.id, bell);

  // Unread count (always returned regardless of unreadOnly flag) — the same rows the list reads.
  const countQuery = scopeToBell(
    supabaseAdmin
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('read_at', null),
    bell,
    inbox,
  );

  if (countOnly) {
    const [{ count }, followers] = await Promise.all([countQuery, followerRead]);
    return NextResponse.json({ notifications: [], unreadCount: (count ?? 0) + (followers?.unread ?? 0), hasMore: false });
  }

  // Notification list — the same bell rule as the count (single source → no divergence).
  let listQuery = scopeToBell(
    supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('user_id', user.id),
    bell,
    inbox,
  )
    .order('created_at', { ascending: false })
    .limit(limit);
  if (unreadOnly) listQuery = listQuery.is('read_at', null);
  if (before) listQuery = listQuery.lt('created_at', before);

  // EVERYTHING STILL WAITING ON THE PERSON, on the Inbox's first page (One app R1): the list pins every open Needs-
  // attention row, but it can only pin what it has loaded, and an old one sat past the first page until Load more found
  // it. The Inbox gathers many clubs, so it asks for them all up front (the list merges them without duplicates). The
  // portals' bells are unchanged.
  const sendsPinned = isInbox && !before && !unreadOnly;
  const pinnedQuery = sendsPinned
    ? scopeToBell(
        supabaseAdmin
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .is('cleared_at', null)
          .in('event_type', NEEDS_ATTENTION_KINDS),
        bell,
        inbox,
      )
        .order('created_at', { ascending: false })
        .limit(100)
    : null;

  const [{ count }, { data, error }, open, followers] = await Promise.all([countQuery, listQuery, pinnedQuery, followerRead]);

  if (error) {
    console.error('[notifications GET]', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  if (open?.error) console.error('[notifications GET pinned]', open.error.message);

  // A club's money in an opened notice is checked again at this read (Club schedules Stage 5, Session 5D; /legal).
  const rows = await withoutMoneyFacts(data ?? [], user.id);
  // The page: the bells' rows, and on the Inbox its follower alerts too — the newest `limit` of the two by time
  // (lib/follower-inbox-plan.ts; a portal's bell has only the first). A full source or a cut page means more to load.
  const page = mergeInboxPages(rows.map(mapRow), followers?.notices ?? [], limit, rows.length === limit, followers?.full ?? false);
  // Pinned: every waiting row not already on this page (so one the merge cut is pinned now, not after Load more).
  const onPage = new Set(page.notices.map(n => n.id));
  const pinnedRaw = (open?.data ?? []).filter(r => !onPage.has(r.id));
  const pinnedRows = pinnedRaw.length > 0 ? await withoutMoneyFacts(pinnedRaw as never[], user.id) : [];

  // A settled Needs-attention notification says what happened (A2), read live from its record for this reader. Only a
  // CLEARED row can be settled — the pass above just cleared every settled one — so the rest (and the count call, whose
  // unread rows are never cleared) cost nothing here.
  const lines = await settledLines((rows as NoticeRow[]).filter(r => r.cleared_at), user.id);
  const pinned = pinnedRows.map(mapRow);
  // Each Inbox row names its sender (a follower alert by the club whose tournament sent it); a portal's bell names none.
  const senders = isInbox ? await senderNames([...page.notices, ...pinned].map(n => n.orgId)) : null;
  const shape = (n: AppNotification): AppNotification => {
    const settled = lines.get(n.id);
    const withSettled = settled ? { ...n, settled } : n;
    return senders ? { ...withSettled, senderName: senders.get(n.orgId) ?? null } : withSettled;
  };
  return NextResponse.json({
    notifications: page.notices.map(shape),
    ...(sendsPinned ? { pinned: pinned.map(shape) } : {}),
    // Every unread notice, the bells' and (on the Inbox) the follower alerts' (ruling 5).
    unreadCount:   (count ?? 0) + (followers?.unread ?? 0),
    hasMore:       page.hasMore,
  });
}, { route: '/api/notifications' });

// ── POST — mark-read | mark-all-read | clear | delete ────────────────────────

export const POST = withObservability(async (req: Request) => {
  const user = await getAuthenticatedUser();
  if (!user) return unauthorized();

  const body = await req.json().catch(() => null);
  if (!body?.action) {
    return NextResponse.json({ error: 'Missing action.' }, { status: 400 });
  }

  const now = new Date().toISOString();

  // ── mark-read ──────────────────────────────────────────────────────────────
  if (body.action === 'mark-read') {
    if (!body.id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
    if (!isUuid(body.id)) return NextResponse.json({ error: 'Invalid id.' }, { status: 400 });

    const { data: marked, error } = await supabaseAdmin
      .from('notifications')
      .update({ read_at: now })
      .eq('id', body.id)
      .eq('user_id', user.id) // safety: only own notifications
      .select('id');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    // Not a bell's notice: on the Inbox it may be one of the person's kept follower alerts (One app R1 Session 2).
    if (!marked?.length) {
      const followerError = await markFollowerAlertsRead(user.id, [body.id], now);
      if (followerError) return NextResponse.json({ error: followerError }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  // ── mark-all-read — EVERYTHING, Needs attention included (owner ruling 2026-10-05, D9) ─────
  // Reverses the 2026-09-03 rule that left Needs-attention rows unread. Its reason ended on 09-06,
  // when a row stopped leaving the zone on read: only `cleared_at` (Done) moves it out now, so
  // reading a decision no longer makes it look handled. ⚠ THE LINE THAT STILL HOLDS: this must never
  // write `cleared_at`. Read is "seen", Done is "dealt with" — a mark-all that wrote Done would empty
  // the triage list in one gesture, which is exactly what the zone exists to prevent.
  if (body.action === 'mark-all-read') {
    // Marks the bell it was pressed in, and only that one: a club's Mark all read never reads a free
    // coach's notices filed under the club, nor the reverse (B1/B3).
    const bell = bellFromRequest(body.scope, body.orgId);
    if (!bell) return NextResponse.json({ error: 'Missing orgId.' }, { status: 400 });
    // The Inbox's Mark all read marks what the Inbox lists, and nothing it does not (a club the person has left).
    const isInbox = bell === ALL_BELL;
    const inbox = isInbox ? await inboxFilterFor(user) : null;

    // The Inbox also lists the person's follower alerts (One app R1 Session 2): its Mark all read marks them too. A portal's
    // bell never lists them, so its Mark all read never touches them. With no bell at all, only those.
    const [bellResult, followerError] = await Promise.all([
      !isInbox || inbox
        ? scopeToBell(
            supabaseAdmin
              .from('notifications')
              .update({ read_at: now })
              .eq('user_id', user.id)
              .is('read_at', null),
            bell,
            inbox,
          )
        : Promise.resolve({ error: null }),
      isInbox ? markFollowerAlertsRead(user.id, 'all', now) : Promise.resolve(null),
    ]);

    const error = bellResult.error?.message ?? followerError;
    if (error) return NextResponse.json({ error }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  // ── delete — "I do not want it at all" (owner ruling 2026-10-05, D3) ────────
  // Removes the caller's OWN copy. Rows are written one per recipient (`notify()`), so nobody else's
  // copy is touched, and the request or payment a notice was about keeps its facts on its own page.
  // Nothing references a notification row. The client sends this only after its Undo window ends,
  // so a delete that never arrives leaves the row where it was — the benign failure, and the reason
  // no soft-delete column was added.
  if (body.action === 'delete') {
    const ids: unknown[] = Array.isArray(body.ids) ? body.ids : body.id ? [body.id] : [];
    if (ids.length === 0 || ids.length > NOTIFICATION_DELETE_MAX_IDS || !ids.every(isUuid)) {
      return NextResponse.json({ error: 'Missing or invalid ids.' }, { status: 400 });
    }

    const { data: gone, error } = await supabaseAdmin
      .from('notifications')
      .delete()
      .in('id', ids as string[])
      .eq('user_id', user.id) // safety: only own notifications
      .select('id');

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    // The rest may be the person's kept follower alerts, listed in the Inbox (One app R1 Session 2).
    const deleted = new Set((gone ?? []).map(r => r.id as string));
    const rest = (ids as string[]).filter(id => !deleted.has(id));
    const followerError = rest.length > 0 ? await deleteFollowerAlerts(user.id, rest) : null;
    if (followerError) return NextResponse.json({ error: followerError }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  // ── clear — "I am finished with this one" (mig 278) — the customer's word is DONE (D8) ──────
  // The READER's writer of cleared_at. Deliberately per-row: there is no clear-all, because the
  // whole point of the zone is that emptying it is a series of decisions, not one gesture. The platform's
  // writer is lib/needs-attention.ts: it clears a notification for everyone once its request is settled.
  if (body.action === 'clear') {
    if (!body.id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ cleared_at: now })
      .eq('id', body.id)
      .eq('user_id', user.id); // safety: only own notifications

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // A row you are finished with should not also sit unread. Guarded on `read_at is null` rather
    // than written unconditionally so clearing an old row never rewrites when it was first seen.
    const { error: readError } = await supabaseAdmin
      .from('notifications')
      .update({ read_at: now })
      .eq('id', body.id)
      .eq('user_id', user.id)
      .is('read_at', null);

    // The clear itself landed; a failed read stamp is cosmetic and must not report failure.
    if (readError) console.error('[notifications clear → read]', readError.message);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
}, { route: '/api/notifications' });
