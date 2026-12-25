import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { OWN_EMAIL_EVENTS } from './notification-labels';
import type { NotificationEventType } from './types';

/**
 * WHO WANTS THE CLUB'S OWN EMAIL (owner 2026-12-24). The notices in `OWN_EMAIL_EVENTS` go out as an email their sender writes
 * (with the slots, the bill, a reply address), beside the bell `notify()` rings. That email used to go whatever the person's
 * Email switch said, and turning the switch on sent a second one. Now the switch is this email's: it starts on, off stops it,
 * and `notify()` never emails these itself. A sender asks here before it writes to anyone.
 *
 * Answers "does this person want an email that carries any of these notices?": a schedule's email that also carries the bill
 * goes while either switch is on. No saved choice = yes. A failed read = yes (the email went before there was a choice).
 */
export async function noticeEmailChoices(orgId: string, userIds: readonly string[]): Promise<(userId: string, ...notices: NotificationEventType[]) => boolean> {
  let off = new Set<string>();
  try {
    const rows = await fetchAllIn<{ user_id: string; event_type: string }>(userIds, (ids, a, b) => supabaseAdmin
      .from('notification_preferences').select('user_id, event_type')
      .eq('org_id', orgId).eq('channel_email', false).in('event_type', [...OWN_EMAIL_EVENTS]).in('user_id', ids)
      .order('user_id').order('event_type').range(a, b));
    off = new Set(rows.map(r => `${r.user_id}|${r.event_type}`));
  } catch (e) {
    console.error('[notice-email-choice] the Email switches could not be read; everyone is emailed:', e);
  }
  return (userId, ...notices) => notices.some(n => !off.has(`${userId}|${n}`));
}
