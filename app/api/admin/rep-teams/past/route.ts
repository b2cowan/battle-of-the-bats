import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepPastProgramYears } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { cutoffFor, bornYearsOf } from '@/lib/born-years';
import { teamAgeGroup } from '@/lib/team-age-group';
import { isAgeListChecked, loadAgeList } from '@/lib/team-age-group-server';
import { compareTeamPlaces, placeOr } from '@/lib/team-order';
import { readTeamPlacesByIds } from '@/lib/team-order-server';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  let scopeTeamIds: string[] | undefined;
  if (ctx!.repGroupIds) {
    // An empty list (a limited member whose levels have no teams, or none at all) filters to NO past season (Stage 3a); a
    // failed read is an error, never "no teams, so every season".
    const { data: scopedTeams, error: scopedErr } = await supabaseAdmin
      .from('rep_teams')
      .select('id')
      .eq('org_id', ctx!.org.id)
      .in('group_id', ctx!.repGroupIds);
    if (scopedErr) throw scopedErr;
    scopeTeamIds = (scopedTeams ?? []).map((t: any) => t.id as string);
  }

  // Newest year first, then the club's one order inside a year (Team Structure Stage 3b, tab 6): the page shows each team
  // where its newest season first lands. A failed place read costs the order inside a year, never the list.
  const unordered = await getRepPastProgramYears(ctx!.org.id, scopeTeamIds);
  const placed = await readTeamPlacesByIds(ctx!.org, unordered.map(y => y.teamId), { levelScope: ctx!.repGroupIds });
  const years = [...unordered].sort((a, b) => b.year - a.year
    || compareTeamPlaces(placeOr(placed.places, a.teamId, a.teamName), placeOr(placed.places, b.teamId, b.teamName), placed.ordered));

  // Team Structure Stage 1: once the club has checked its age list, each past season reads ITS OWN birth years against it
  // (never the team's current ones, never its name) — { seasonId: age group's name | null }. Before that nothing new shows.
  const checked = isAgeListChecked(ctx!.org);
  const ageGroups: Record<string, string | null> = {};
  if (checked && years.length > 0) {
    const [list, { data: seasonRows, error: sErr }, { data: teamRows, error: tErr }] = await Promise.all([
      loadAgeList(ctx!.org.id),
      supabaseAdmin.from('rep_program_years').select('id, born_from_year, born_to_year')
        .eq('org_id', ctx!.org.id).in('id', years.map(y => y.id)),
      supabaseAdmin.from('rep_teams').select('id, sport')
        .eq('org_id', ctx!.org.id).in('id', [...new Set(years.map(y => y.teamId))]),
    ]);
    if (sErr) throw sErr;
    if (tErr) throw tErr;
    const sportOf = new Map((teamRows ?? []).map((t: any) => [t.id as string, t.sport as string]));
    const bornOf = new Map((seasonRows ?? []).map((r: any) => [r.id as string, bornYearsOf(r)]));
    for (const y of years) {
      const c = cutoffFor(ctx!.org.birthdayCutoffs, sportOf.get(y.teamId));
      const age = teamAgeGroup(list, bornOf.get(y.id) ?? { from: null, to: null }, y.year, c);
      ageGroups[y.id] = age.group?.name ?? null;
    }
  }
  return NextResponse.json({ years, ageGroupsChecked: checked, ageGroups });
}, { route: '/api/admin/rep-teams/past' });
