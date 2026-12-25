import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { OWN_EMAIL_EVENTS } from './notification-labels';
import { filterUnpausedUsers } from './notification-pause';
import type { NotificationEventType } from './types';

/** How a notice reaches someone: its email and the bell, the bell alone (they turned the email off), or not at all (paused). */
export type NoticeReach = 'email' | 'bell' | 'held';

/**
 * HOW THE CLUB'S OWN EMAIL REACHES SOMEONE (owner 2026-12-24, Pause 2026-12-25). The notices in `OWN_EMAIL_EVENTS` go out as an
 * email their sender writes (with the slots, the bill, a reply address), beside the bell `notify()` rings. That email used to go
 * whatever the person's Email switch or Pause said, and turning the switch on sent a second one. Now a sender asks here before it
 * writes to anyone, and `notify()` never emails these itself.
 *
 * `held`: Pause notifications is on, so `notify()` rings no bell either. They heard nothing, and the sender tells the club so
 * (never why). `email` when ANY of the notices the email carries is still on: a final schedule's email that also carries the bill
 * goes while either switch is on. No saved choice = on. A failed read = not paused, and on (as `notify()` reads a failed Pause).
 */
export async function noticeReach(orgId: string, userIds: readonly string[]): Promise<(userId: string, ...notices: NotificationEventType[]) => NoticeReach> {
  const people = [...new Set(userIds)];
  const [off, paused] = await Promise.all([emailsOff(orgId, people), pausedAmong(people)]);
  return (userId, ...notices) => paused.has(userId) ? 'held' : notices.some(n => !off.has(`${userId}|${n}`)) ? 'email' : 'bell';
}

async function emailsOff(orgId: string, people: readonly string[]): Promise<ReadonlySet<string>> {
  try {
    const rows = await fetchAllIn<{ user_id: string; event_type: string }>(people, (ids, a, b) => supabaseAdmin
      .from('notification_preferences').select('user_id, event_type')
      .eq('org_id', orgId).eq('channel_email', false).in('event_type', [...OWN_EMAIL_EVENTS]).in('user_id', ids)
      .order('user_id').order('event_type').range(a, b));
    return new Set(rows.map(r => `${r.user_id}|${r.event_type}`));
  } catch (e) {
    console.error('[notice-email-choice] the Email switches could not be read; everyone is emailed:', e);
    return new Set();
  }
}

/** A few at a time: an `.in()` list rides in the address, and a big club's schedule names hundreds of people. */
const PAUSE_READ = 200;

/**
 * WHO OF THESE PAUSED NOTIFICATIONS, for the emails that have no Email switch of their own (owner 2026-12-25): the club's money
 * reminder, a place closed or reopened, a house-league team's schedule, game and practice changes, and a connected parent's
 * availability reminder and schedule change. A person with no account (null) can't have paused. The sender never says why someone
 * wasn't reached. A failed read = nobody is held.
 */
export async function pausedAmong(ids: readonly (string | null | undefined)[]): Promise<ReadonlySet<string>> {
  const people = [...new Set(ids.filter((id): id is string => !!id))];
  if (!people.length) return new Set();
  try {
    const chunks = Array.from({ length: Math.ceil(people.length / PAUSE_READ) }, (_, i) => people.slice(i * PAUSE_READ, (i + 1) * PAUSE_READ));
    const open = new Set((await Promise.all(chunks.map(filterUnpausedUsers))).flat());
    return new Set(people.filter(id => !open.has(id)));
  } catch (e) {
    console.error('[notice-email-choice] Pause could not be read; nobody is held:', e);
    return new Set();
  }
}
