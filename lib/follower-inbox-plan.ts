import type { AppNotification, FollowerAlertEventType } from './types';

/**
 * lib/follower-inbox-plan.ts — the pure half of a follower's kept alerts (One app R1 Session 2, mig 661): which rows one
 * alert writes, and how a row reads in the Inbox. The writes and reads are lib/follower-inbox.ts.
 */

export type FollowerAlertKind = 'score' | 'schedule_change' | 'playoffs' | 'champions' | 'announcement';

/** The clock (owner ruling 2026-12-18; Privacy §4 and §9; the nightly sweep of mig 662 uses the same number). */
export const FOLLOWER_ALERT_KEEP_DAYS = 90;

export interface FollowerAlertMessage {
  orgId: string;
  tournamentId: string;
  kind: FollowerAlertKind;
  title: string;
  body: string | null;
  link: string | null;
  /** A score's game (one row per game). A single game's schedule change names it too. */
  gameId?: string | null;
  /** An announcement's own row: its copies go when the club deletes it. */
  announcementId?: string | null;
}

export interface FollowerAlertInsert {
  user_id: string;
  org_id: string;
  tournament_id: string;
  kind: FollowerAlertKind;
  game_id: string | null;
  announcement_id: string | null;
  group_key: string;
  title: string;
  body: string | null;
  link: string | null;
  created_at: string;
  read_at: null;
}

export interface FollowerAlertRow {
  id: string;
  org_id: string;
  kind: FollowerAlertKind;
  title: string;
  body: string | null;
  link: string | null;
  created_at: string;
  read_at: string | null;
}

/** Half an emoji (a cut through a surrogate pair — the alert's own 160-character cut can make one) is refused by the
 *  database, and with it every follower's copy in that write; it is dropped instead. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;
const cap = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s).replace(LONE_SURROGATE, '');

/** The words a kept copy stores, within the table's bounds — for a new copy and for an edited announcement's copies. */
export function keptWords(title: string, body: string | null | undefined): { title: string; body: string | null } {
  return { title: cap(title.trim(), 300), body: body ? cap(body, 2000) : null };
}

/**
 * The rows one alert writes: one per person, minus anyone excluded (they hear it in a bell the Inbox already shows). A
 * score's key is its game, so a newer score replaces the person's row; `created_at` is now and `read_at` null on every
 * row, which is what makes a replaced score new and unread again. A score with no game writes nothing (the table refuses
 * it). Every other kind gets a fresh key per send.
 */
export function planFollowerAlertRows(
  userIds: readonly string[],
  message: FollowerAlertMessage,
  exclude: ReadonlySet<string>,
  now: Date,
  newKey: () => string,
): FollowerAlertInsert[] {
  if (message.kind === 'score' && !message.gameId) return [];
  if (message.kind === 'announcement' && !message.announcementId) return [];
  const { title, body } = keptWords(message.title, message.body);
  if (!title) return [];
  const sendKey = message.kind === 'score' ? `score:${message.gameId}` : `${message.kind}:${newKey()}`;
  const createdAt = now.toISOString();
  const people = [...new Set(userIds)].filter(id => id && !exclude.has(id));
  return people.map(userId => ({
    user_id: userId,
    org_id: message.orgId,
    tournament_id: message.tournamentId,
    kind: message.kind,
    game_id: message.gameId ?? null,
    announcement_id: message.announcementId ?? null,
    group_key: sendKey,
    title,
    body,
    link: message.link,
    created_at: createdAt,
    read_at: null,
  }));
}

/** The Inbox's notice kind for a follower alert (lib/types.ts `follower_*`). */
const FOLLOWER_ALERT_EVENT: Record<FollowerAlertKind, FollowerAlertEventType> = {
  score: 'follower_score',
  schedule_change: 'follower_schedule_change',
  playoffs: 'follower_playoffs',
  champions: 'follower_champions',
  announcement: 'follower_announcement',
};

/** A kept row, as the Inbox lists it: a plain notice, never "Needs you" (nothing to do), never cleared. */
export function followerAlertNotice(row: FollowerAlertRow): AppNotification {
  return {
    id: row.id,
    orgId: row.org_id,
    eventType: FOLLOWER_ALERT_EVENT[row.kind],
    title: row.title,
    body: row.body,
    link: row.link,
    readAt: row.read_at,
    clearedAt: null,
    createdAt: row.created_at,
    metadata: {},
  };
}

/**
 * The Inbox's page from two sources, newest first: the bells' rows and the follower rows, each already a page of `limit`
 * older than the same cursor. Takes the newest `limit` of the two; the next page's cursor (the last row's time) finds the
 * rest. More may follow when either source filled its page or the merge cut rows off.
 */
export function mergeInboxPages(
  bells: AppNotification[],
  followers: AppNotification[],
  limit: number,
  bellsFull: boolean,
  followersFull: boolean,
): { notices: AppNotification[]; hasMore: boolean } {
  const all = [...bells, ...followers].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  const notices = all.slice(0, limit);
  return { notices, hasMore: all.length > limit || bellsFull || followersFull };
}
