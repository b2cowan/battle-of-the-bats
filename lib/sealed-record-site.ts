import 'server-only';
import { supabaseAdmin } from '@/lib/supabase-admin';

/**
 * TAKING A SEALED RECORD OFF THE CLUB'S SITE, AND PUTTING IT BACK — the one writer (Club Website Stage 8 follow-ups,
 * Phase E; mig 636). Read by the switch route (app/api/admin/sealed-record-site) and the tournament delete that takes
 * its record off in the same step (E2). What "off" means to the public is decided in lib/sealed-record-public.ts.
 *
 * A hide, never an erase: only `taken_off_site_at` / `taken_off_by` move (mig 618's trigger keeps the sealed content).
 * Idempotent: a record already in the asked state is left as it is (the first "when" and "who" stand), and nothing is
 * refused for a repeat. Always this club's rows only. Nothing is sent to anyone, on or off (/legal 2026-12-09).
 */
export type RecordMatch = { archiveId: string } | { tournamentId: string };

/** Switch this club's matching record; returns the ids it actually changed (a repeat changes none). Throws on a failed write. */
export async function switchSealedRecord(orgId: string, match: RecordMatch, onSite: boolean, userId: string | null): Promise<string[]> {
  let query = supabaseAdmin
    .from('tournament_archives')
    .update(onSite ? { taken_off_site_at: null, taken_off_by: null } : { taken_off_site_at: new Date().toISOString(), taken_off_by: userId })
    .eq('org_id', orgId);
  query = 'archiveId' in match ? query.eq('id', match.archiveId) : query.eq('tournament_id', match.tournamentId);
  query = onSite ? query.not('taken_off_site_at', 'is', null) : query.is('taken_off_site_at', null);
  const { data, error } = await query.select('id');
  if (error) throw error;
  return (data ?? []).map(r => r.id as string);
}
