import { bornYearsOf, cutoffFor } from './born-years';
import { supabaseAdmin } from './supabase-admin';
import { teamAgeGroup } from './team-age-group';
import { isAgeListChecked, loadAgeList } from './team-age-group-server';

/**
 * The age group each PAST season was in (Team Structure Stage 1): once the club has checked its age list, each past season
 * reads ITS OWN birth years against it, never the team's current ones and never its name. `checked` false: nothing to show
 * yet. Read by Past seasons and by one team's History, so the two tables say the same thing (Club seats Stage 5B).
 */
export async function pastSeasonAgeGroups(
  org: Parameters<typeof isAgeListChecked>[0] & { id: string; birthdayCutoffs?: Parameters<typeof cutoffFor>[0] },
  years: readonly { id: string; teamId: string; year: number }[],
): Promise<{ checked: boolean; ageGroups: Record<string, string | null> }> {
  const checked = isAgeListChecked(org);
  const ageGroups: Record<string, string | null> = {};
  if (!checked || years.length === 0) return { checked, ageGroups };
  const [list, { data: seasonRows, error: sErr }, { data: teamRows, error: tErr }] = await Promise.all([
    loadAgeList(org.id),
    supabaseAdmin.from('rep_program_years').select('id, born_from_year, born_to_year')
      .eq('org_id', org.id).in('id', years.map(y => y.id)),
    supabaseAdmin.from('rep_teams').select('id, sport')
      .eq('org_id', org.id).in('id', [...new Set(years.map(y => y.teamId))]),
  ]);
  if (sErr) throw sErr;
  if (tErr) throw tErr;
  const sportOf = new Map((teamRows ?? []).map(t => [t.id as string, t.sport as string]));
  const bornOf = new Map((seasonRows ?? []).map(r => [r.id as string, bornYearsOf(r)]));
  for (const y of years) {
    const c = cutoffFor(org.birthdayCutoffs, sportOf.get(y.teamId));
    const age = teamAgeGroup(list, bornOf.get(y.id) ?? { from: null, to: null }, y.year, c);
    ageGroups[y.id] = age.group?.name ?? null;
  }
  return { checked, ageGroups };
}
