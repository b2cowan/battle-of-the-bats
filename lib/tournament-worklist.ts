/**
 * lib/tournament-worklist.ts — an event's two "needs you" counts: teams waiting to be accepted or declined, and games
 * with a score in that wait for the organizer to finalize. Lifted out of GET /api/admin/tournament-worklist unchanged
 * (One app R1, Session 1, 2026-12-17) so Today's "Needs you" counts what the admin's nav badges count: both call this.
 * Two head counts. The caller decides who may see them (the route: Tournaments capability, entitlement, event scope).
 */
import { supabaseAdmin } from '@/lib/supabase-admin';

export async function tournamentWorklistCounts(tournamentId: string): Promise<{ registrations: number; results: number }> {
  const [pendingRes, finalizeRes] = await Promise.all([
    supabaseAdmin
      .from('teams')
      .select('id', { count: 'exact', head: true })
      .eq('tournament_id', tournamentId)
      .eq('status', 'pending'),
    supabaseAdmin
      .from('games')
      .select('id', { count: 'exact', head: true })
      .eq('tournament_id', tournamentId)
      .eq('status', 'submitted'),
  ]);
  const err = pendingRes.error ?? finalizeRes.error;
  if (err) throw err;
  return { registrations: pendingRes.count ?? 0, results: finalizeRes.count ?? 0 };
}
