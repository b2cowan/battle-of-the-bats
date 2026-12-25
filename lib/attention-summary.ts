/**
 * lib/attention-summary.ts — the club hub's two registration counts and the tryout count, for the person in `ctx`:
 * tournament registrations waiting (who can open Tournaments), house league registrations waiting and the season with
 * the oldest (who can work them), tryout applications waiting (who can open Rep Teams), and camp sign-ups to review (who can
 * open Events; Board Ready Stage 7 Session 3: a child in a session waiting for the club, on a camp not yet over).
 *
 * Lifted out of GET /api/admin/attention-summary unchanged (One app R1, Session 1, 2026-12-17) so Today's "Needs you"
 * reads the same counts as the club's "This morning": the route and Today both call this.
 */
import { supabaseAdmin } from '@/lib/supabase-admin';
import { canOpenModule } from '@/lib/member-access';
import { canHouseLeague } from '@/lib/house-league-access';
import { leagueRegistrationsWaitingLine } from '@/lib/league-registrations-waiting';
import { opensEvents } from '@/lib/club-events-place';
import { countCampToReview } from '@/lib/club-camp-signup-server';
import { countCampRestOwing, NO_CAMP_REST } from '@/lib/club-camp-reminder-server';
import { countFinishedCampsToSettle } from '@/lib/club-camp-money-club-server';
import { NOTHING_TO_SETTLE, type FinishedCampsToSettle } from '@/lib/club-camp-money';
import type { AuthContextWithRole } from '@/lib/api-auth';

const NO_LEAGUE_LINE = { count: 0, oldestSeasonId: null };

export interface AttentionSummary {
  pendingTournamentCount: number;
  pendingLeagueCount: number;
  openLeagueSeasonId: string | null;
  pendingTryoutCount: number;
  /** Board Ready Stage 7 Session 3 (C8): children in a camp session waiting for the club's review (Events › Sign-ups). */
  pendingCampCount: number;
  /** Session 5 second half (C21): families still owing on camps inside their reminder window, and the camp to open. */
  campRestOwing: { families: number; eventId: string | null };
  /** Session 6 (/legal O-1): refunds to send and requests to withdraw to answer on camps that are over. */
  finishedCamps: FinishedCampsToSettle;
  /** One of the counts above failed to read and answers 0: its line is left off, and Today says some of it didn't load. */
  missed: boolean;
}

/** `leagueOnly`: Today reads just the league and camp lines, so the tournament and tryout counts are not asked for (they answer 0). */
export async function readAttentionSummary(ctx: AuthContextWithRole, { leagueOnly = false } = {}): Promise<AttentionSummary> {
  const orgId = ctx.org.id;

  // The role holds the capability AND the plan carries the module — the one gate every route asks.
  // (Since D8 an admin holds the program capabilities by default, so a capability-only check here
  // counted a club's rep-team and league work for an org whose plan no longer carries them.)
  const canSeeTournaments = !leagueOnly && canOpenModule(ctx, ctx.org, 'module_tournaments');
  // House league's waiting registrations are counted for whoever can WORK them (the desk: the runners and the registrar),
  // the same answer the registration route gives (Club Tier Stage 13a, B2).
  const canSeeHouseLeague = canHouseLeague(ctx, ctx.org, 'register');
  const canSeeRepTeams    = !leagueOnly && canOpenModule(ctx, ctx.org, 'module_rep_teams');
  // Camp sign-ups to review (C8): whoever opens Events works them (the Sign-ups routes' own gate). Held camps answer 0.
  const canSeeCamps = opensEvents({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org);

  let missed = false;
  const [
    pendingTournamentCount,
    league,
    pendingTryoutCount,
    pendingCampCount,
    campRestOwing,
    finishedCamps,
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
      ? leagueRegistrationsWaitingLine(orgId).catch(e => { console.error('[attention-summary] league waiting read failed:', e); missed = true; return NO_LEAGUE_LINE; })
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

    // Camp sign-ups to review (Board Ready Stage 7 Session 3). A failed read leaves the line off, as the league's does.
    canSeeCamps
      ? countCampToReview(orgId).catch(e => { console.error('[attention-summary] camp review read failed:', e); missed = true; return 0; })
      : Promise.resolve(0),
    // C21: families still owing the rest, from 7 days before a camp's rest-due day. A failed read leaves the card off.
    canSeeCamps
      ? countCampRestOwing(orgId).catch(e => { console.error('[attention-summary] camp balance read failed:', e); missed = true; return NO_CAMP_REST; })
      : Promise.resolve(NO_CAMP_REST),
    // /legal O-1: what finished camps still wait on the club for. A failed read leaves the card off.
    canSeeCamps
      ? countFinishedCampsToSettle(orgId).catch(e => { console.error('[attention-summary] finished camps read failed:', e); missed = true; return NOTHING_TO_SETTLE; })
      : Promise.resolve(NOTHING_TO_SETTLE),
  ]);

  return {
    pendingTournamentCount,
    pendingLeagueCount: league.count,
    openLeagueSeasonId: league.oldestSeasonId,
    pendingTryoutCount,
    pendingCampCount,
    campRestOwing,
    finishedCamps,
    missed,
  };
}
