import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { ASKS_PER_DAY, DAY_MS } from './access-asks';

/**
 * TODAY'S LIMIT FOR ASKS (Club seats Stage 4, legal SHOULD): one person makes at most 5 asks in a rolling day, across every kind —
 * asks for access and asks for field time together — so one account can't fill the owners' bell. Throws on a failed read.
 */
export async function atTodaysAskLimit(userId: string, now = Date.now()): Promise<boolean> {
  const since = new Date(now - DAY_MS).toISOString();
  const [access, time] = await Promise.all([
    supabaseAdmin.from('org_access_asks').select('access', { count: 'exact', head: true }).eq('asked_by', userId).gt('asked_at', since),
    supabaseAdmin.from('rep_team_time_asks').select('team_id', { count: 'exact', head: true }).eq('asked_by', userId).gt('asked_at', since),
  ]);
  if (access.error) throw access.error;
  if (time.error) throw time.error;
  return (access.count ?? 0) + (time.count ?? 0) >= ASKS_PER_DAY;
}
