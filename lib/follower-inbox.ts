import 'server-only';
import { randomUUID } from 'crypto';
import { supabaseAdmin } from './supabase-admin';
import { chunked } from './supabase-paging';
import { captureError } from './observability';
import { followerAlertNotice, keptWords, planFollowerAlertRows, FOLLOWER_ALERT_KEEP_DAYS, type FollowerAlertMessage, type FollowerAlertRow } from './follower-inbox-plan';
import type { AppNotification } from './types';

/**
 * lib/follower-inbox.ts — a signed-in follower's alerts, KEPT in their Inbox (One app R1 Session 2, mig 661)
 *
 * lib/fan-notify.ts sends a follower's alert to their devices and forgets it. Beside each send it calls `saveFollowerAlerts`
 * with the same people the send chose (signed-in followers of the teams, not paused, the category switch on), so the alert
 * is also listed in the person's Inbox, whether or not they turned phone alerts on (owner ruling 2026-12-18). The rows live
 * in `follower_alerts`, never in `notifications`: no portal bell reads them, so a club's staff never sees a follower's alert
 * in the club's bell or count (the build prompt's test). The Inbox reads them through `readFollowerInbox` below.
 *
 * ⚠ ONE COPY PER PERSON. Someone who already gets the same message in a bell the Inbox shows gets no follower copy
 * (`excludeUserIds`): the club's own staff for its announcements, a free coach for their own team's game changes and the
 * announcements emailed to their team. The Inbox would otherwise list one message twice.
 *
 * Best-effort, like the send: it never throws, so a failed write can never break a score being posted. Callers await it
 * (the host drops work left running after a reply).
 */

const WRITE_CHUNK = 500;

/** Keep a copy of one alert for each of these people. Returns how many rows it wrote or replaced. Never throws. */
export async function saveFollowerAlerts(
  userIds: readonly string[],
  message: FollowerAlertMessage,
  excludeUserIds: Iterable<string> = [],
): Promise<number> {
  try {
    const rows = planFollowerAlertRows(userIds, message, new Set(excludeUserIds), new Date(), randomUUID);
    // A newer score for the same game REPLACES the person's row (group_key 'score:<game>'): it moves to the top and is
    // unread again, so a game counts once on the badge. Every other kind carries a fresh key and only ever inserts. The
    // chunks go together: a score being posted waits on this.
    const results = await Promise.all(chunked(rows, WRITE_CHUNK).map(part =>
      supabaseAdmin.from('follower_alerts').upsert(part, { onConflict: 'user_id,group_key' })));
    const failed = results.find(r => r.error);
    if (failed?.error) throw failed.error;
    return rows.length;
  } catch (err) {
    console.error(`[follower-inbox] ${message.kind} copies failed (non-fatal):`, err);
    await captureError(err, {
      route: 'lib/follower-inbox (save)',
      severity: 'warning',
      title: 'A follower alert could not be kept in the Inbox',
      requestContext: { kind: message.kind },
    });
    return 0;
  }
}

/**
 * A club deleted an announcement (a soft delete: it leaves the site). Its copies leave every follower's Inbox at once, so a
 * club's words (which may name a player) are not kept against its wish (/legal MUST 4). Restoring the post does not bring
 * them back, as it does not send the alert again. Throws, so the delete reports a failure rather than leave the copies.
 */
export async function removeFollowerCopiesOfAnnouncement(announcementId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('follower_alerts').delete().eq('announcement_id', announcementId);
  if (error) throw error;
}

/**
 * A club edited an announcement's words. Its copies take the new words, so a correction (a player's name taken out)
 * reaches every follower's Inbox too; they keep their place and read state, as the alert is not sent again. Throws, so
 * the edit reports a failure rather than leave the old words.
 */
export async function rewordFollowerCopiesOfAnnouncement(announcementId: string, words: { title: string; body: string }): Promise<void> {
  const kept = keptWords(words.title, words.body);
  if (!kept.title) return;
  const { error } = await supabaseAdmin.from('follower_alerts').update(kept).eq('announcement_id', announcementId);
  if (error) throw error;
}

// ── The Inbox's read ─────────────────────────────────────────────────────────────

const COLUMNS = 'id, org_id, kind, title, body, link, created_at, read_at';

/** The oldest moment the Inbox lists: the clock's own (the nightly sweep deletes past it; until it runs, nothing shows). */
function keptSince(): string {
  return new Date(Date.now() - FOLLOWER_ALERT_KEEP_DAYS * 86_400_000).toISOString();
}

/**
 * One page of the person's follower alerts, newest first, older than `before` when given, and their unread count —
 * shaped as notices so the Inbox merges them with its bells' rows. `limit: 0` reads the count alone (the badge). Never
 * throws: a failed read lists none.
 */
export async function readFollowerInbox(
  userId: string,
  opts: { limit: number; before?: string | null; unreadOnly?: boolean },
): Promise<{ notices: AppNotification[]; unread: number; full: boolean }> {
  const since = keptSince();
  let list = supabaseAdmin
    .from('follower_alerts')
    .select(COLUMNS)
    .eq('user_id', userId)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(opts.limit);
  if (opts.unreadOnly) list = list.is('read_at', null);
  if (opts.before) list = list.lt('created_at', opts.before);
  const listed = opts.limit > 0 ? list : Promise.resolve({ data: [], error: null });
  const count = supabaseAdmin
    .from('follower_alerts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', since)
    .is('read_at', null);
  const [rows, unread] = await Promise.all([listed, count]);
  if (rows.error) console.error('[follower-inbox] list failed:', rows.error.message);
  if (unread.error) console.error('[follower-inbox] count failed:', unread.error.message);
  const data = (rows.error ? [] : rows.data ?? []) as FollowerAlertRow[];
  return {
    notices: data.map(followerAlertNotice),
    unread: unread.error ? 0 : unread.count ?? 0,
    full: opts.limit > 0 && data.length === opts.limit,
  };
}

/** Mark the person's own follower alerts read: these ids, or every unread one (Mark all read). */
export async function markFollowerAlertsRead(userId: string, ids: readonly string[] | 'all', at: string): Promise<string | null> {
  let q = supabaseAdmin.from('follower_alerts').update({ read_at: at }).eq('user_id', userId).is('read_at', null);
  if (ids !== 'all') q = q.in('id', ids as string[]);
  const { error } = await q;
  return error ? error.message : null;
}

/** The person deleted these from their Inbox: their own rows only. */
export async function deleteFollowerAlerts(userId: string, ids: readonly string[]): Promise<string | null> {
  const { error } = await supabaseAdmin.from('follower_alerts').delete().eq('user_id', userId).in('id', ids as string[]);
  return error ? error.message : null;
}
