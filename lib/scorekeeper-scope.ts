/**
 * lib/scorekeeper-scope.ts — WHICH EVENTS A SCOREKEEPER SCORES.
 *
 * Lifted out of the scorekeeper's score read (app/api/official/[orgSlug]/score/get-score.ts) unchanged (One app R1,
 * Session 1, 2026-12-17) so Today's "Needs you" counts the games the scorekeeper's own screen lists under "To score":
 *   · events — the ones they are assigned to; with no assignment rows (null), every ACTIVE event of the club. Never an
 *     archived one. (An empty assignment list means none: the caller answers that before asking.) An assigned event that is
 *     FINISHED stays in it: Field scores lists its games closed, and Today does not count them (One app C7-A, 2026-12-30).
 * Which of their games are still to score: lib/scorekeeper-buckets.ts (client-safe, the screen reads it).
 */
import { supabaseAdmin } from '@/lib/supabase-admin';

export function scorekeeperTournamentsQuery(ctx: { org: { id: string }; assignedTournamentIds: string[] | null }) {
  let q = supabaseAdmin
    .from('tournaments')
    .select('id, name, slug, year, status, require_score_finalization, settings')
    .eq('org_id', ctx.org.id)
    .neq('status', 'archived')
    .order('year', { ascending: false })
    .order('name', { ascending: true });
  if (ctx.assignedTournamentIds !== null) q = q.in('id', ctx.assignedTournamentIds);
  else q = q.eq('status', 'active');
  return q;
}
