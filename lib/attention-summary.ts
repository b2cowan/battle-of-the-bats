/**
 * lib/attention-summary.ts — the club hub's two registration counts and the tryout count, for the person in `ctx`:
 * tournament registrations waiting (who can open Tournaments), house league registrations waiting and the season with
 * the oldest (who can work them), tryout applications waiting (who can open Rep Teams).
 *
 * Lifted out of GET /api/admin/attention-summary unchanged (One app R1, Session 1, 2026-12-17) so Today's "Needs you"
 * reads the same counts as the club's "This morning": the route and Today both call this.
 */
import { supabaseAdmin } from '@/lib/supabase-admin';
import { canOpenModule } from '@/lib/member-access';
import { canHouseLeague } from '@/lib/house-league-access';
import { leagueRegistrationsWaitingLine } from '@/lib/league-registrations-waiting';
import type { AuthContextWithRole } from '@/lib/api-auth';

const NO_LEAGUE_LINE = { count: 0, oldestSeasonId: null };

export interface AttentionSummary {
  pendingTournamentCount: number;
  pendingLeagueCount: number;
  openLeagueSeasonId: string | null;
  pendingTryoutCount: number;
  /** Which of the counts this person may work at all — a 0 they cannot act on is not theirs. */
  can: { tournaments: boolean; houseLeague: boolean; repTeams: boolean };
}

export async function readAttentionSummary(ctx: AuthContextWithRole): Promise<AttentionSummary> {
  const orgId = ctx.org.id;

  // The role holds the capability AND the plan carries the module — the one gate every route asks.
  // (Since D8 an admin holds the program capabilities by default, so a capability-only check here
  // counted a club's rep-team and league work for an org whose plan no longer carries them.)
  const canSeeTournaments = canOpenModule(ctx, ctx.org, 'module_tournaments');
  // House league's waiting registrations are counted for whoever can WORK them (the desk: the runners and the registrar),
  // the same answer the registration route gives (Club Tier Stage 13a, B2).
  const canSeeHouseLeague = canHouseLeague(ctx, ctx.org, 'register');
  const canSeeRepTeams    = canOpenModule(ctx, ctx.org, 'module_rep_teams');

  const [
    pendingTournamentCount,
    league,
    pendingTryoutCount,
  ] = await Promise.all([
    // Pending tournament team registrations
    (async () => {
      if (!canSeeTournaments) return 0;
      const { data: tList } = await supabaseAdmin
        .from('tournaments')
        .select('id')
        .eq('org_id', orgId)
        .in('status', ['draft', 'active']);
      const ids = (tList ?? []).map((t: any) => t.id);
      if (ids.length === 0) return 0;
      const { count } = await supabaseAdmin
        .from('teams')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending')
        .in('tournament_id', ids);
      return count ?? 0;
    })(),

    // House league registrations waiting for review and the season holding the oldest (the line's door), in one query;
    // the club brief's count reads the same rule (lib/league-registrations-waiting.ts). A failed read leaves the line off
    // (it shows only above 0) rather than taking the tournament count down with it.
    canSeeHouseLeague
      ? leagueRegistrationsWaitingLine(orgId).catch(e => { console.error('[attention-summary] league waiting read failed:', e); return NO_LEAGUE_LINE; })
      : Promise.resolve(NO_LEAGUE_LINE),

    // Pending rep team tryout applications
    (async () => {
      if (!canSeeRepTeams) return 0;
      // A member limited to some levels counts only those levels' tryouts (Team Structure Stage 2a, owner ruling 2026-12-04).
      let teamsQ = supabaseAdmin
        .from('rep_teams')
        .select('id')
        .eq('org_id', orgId);
      if (ctx.repGroupIds) teamsQ = teamsQ.in('group_id', ctx.repGroupIds);
      const { data: teams } = await teamsQ;
      const teamIds = (teams ?? []).map((t: any) => t.id);
      if (teamIds.length === 0) return 0;
      const { data: years } = await supabaseAdmin
        .from('rep_program_years')
        .select('id')
        .in('team_id', teamIds);
      const yearIds = (years ?? []).map((y: any) => y.id);
      if (yearIds.length === 0) return 0;
      const { count } = await supabaseAdmin
        .from('rep_tryout_registrations')
        .select('*', { count: 'exact', head: true })
        // `pending_review` is the waiting state (mig 168's CHECK has no 'pending'). This asked for
        // 'pending' and so always answered 0 — the hub never showed a tryout waiting (found 2026-09-25).
        .eq('status', 'pending_review')
        .in('program_year_id', yearIds);
      return count ?? 0;
    })(),
  ]);


  return {
    pendingTournamentCount,
    pendingLeagueCount: league.count,
    openLeagueSeasonId: league.oldestSeasonId,
    pendingTryoutCount,
    can: { tournaments: canSeeTournaments, houseLeague: canSeeHouseLeague, repTeams: canSeeRepTeams },
  };
}
