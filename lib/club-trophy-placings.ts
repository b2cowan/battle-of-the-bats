import 'server-only';
/**
 * What the club's trophy case says about a team's outside tournaments, for the coach's own card (owner 2026-12-07; mig 614).
 *
 * ⚖ The coach reads the CLUB's saved finish, never their own answer repeated back: the club may change it before or after adding,
 *   and may remove the trophy. A trophy points at its tournament by `source_event_id` (a coach's report, or "Add it yourself").
 * ⚖ Read only, and only the finish: no who, no hidden reason, no name confirmation. A trophy hidden from the website is still in
 *   the club's trophy case, so its finish still reads.
 * ⚖ Its own module, not the desk: the desk imports the reports module, which reads this.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import type { TrophyPlacing } from './trophy-report-rules';

type Row = { source_event_id: string; finish: TrophyPlacing['finish']; finish_text: string | null };

/** The club's placing for each of these tournaments that has a trophy, by event id. */
export async function trophyPlacingsByEvent(orgId: string, eventIds: readonly string[]): Promise<Map<string, TrophyPlacing>> {
  const rows = await fetchAllIn<Row>(eventIds, (chunk, from, to) =>
    supabaseAdmin.from('club_trophies').select('source_event_id, finish, finish_text')
      .eq('org_id', orgId).in('source_event_id', chunk).order('source_event_id').range(from, to));
  return new Map(rows.map(r => [r.source_event_id, { finish: r.finish, finishText: r.finish_text }]));
}
