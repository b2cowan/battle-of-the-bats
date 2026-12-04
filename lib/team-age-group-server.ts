import 'server-only';
/**
 * lib/team-age-group-server.ts — the club's age list, labels and each team's READ age group, from the database (Team
 * Structure Stage 1). The rule itself is the pure lib/team-age-group.ts; this file only loads what it needs, scoped to the
 * club (every read `.eq('org_id', …)`).
 *
 * ⚠ Until the club checks its list (organizations.age_groups_checked_at), nothing new shows anywhere (ruling r): a reader
 * that SHOWS an age group calls `shownAgeGroup` or tests `isAgeListChecked` first.
 */
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { cutoffFor, bornYearsOf, type BornYears, type Cutoff } from './born-years';
import {
  readSeasonOf, teamAgeGroup, agesOf, byAge, labelClash,
  type AgeGroup, type AgeSpan, type TeamAge,
} from './team-age-group';

export type TeamLabel = { id: string; name: string; displayOrder: number };

/** What every age reader needs about the club: the org's own record carries the cut-offs and the checked mark. */
export type AgeOrg = { id: string; birthdayCutoffs?: Record<string, Cutoff>; ageGroupsCheckedAt?: string | null };

export function isAgeListChecked(org: Pick<AgeOrg, 'ageGroupsCheckedAt'>): boolean {
  return !!org.ageGroupsCheckedAt;
}

export async function loadAgeList(orgId: string): Promise<AgeGroup[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_age_groups').select('id, name, youngest_age, oldest_age').eq('org_id', orgId);
  if (error) throw error;
  return byAge((data ?? []).map(r => ({
    id: r.id as string, name: r.name as string, youngestAge: r.youngest_age as number, oldestAge: r.oldest_age as number,
  })));
}

export async function loadTeamLabels(orgId: string): Promise<TeamLabel[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_labels').select('id, name, display_order').eq('org_id', orgId)
    .order('display_order').order('name');
  if (error) throw error;
  return (data ?? []).map(r => ({ id: r.id as string, name: r.name as string, displayOrder: r.display_order as number }));
}

/**
 * What a window that types birth years needs (Team details, Start next season): the checked mark, the club's age list
 * (empty while unchecked — nothing reads it then), its labels and the team's sport cut-off.
 */
export async function loadAgeSetup(org: AgeOrg, sport: string | null) {
  const checked = isAgeListChecked(org);
  const [list, labels] = await Promise.all([checked ? loadAgeList(org.id) : Promise.resolve([]), loadTeamLabels(org.id)]);
  return { checked, list, labels: labels.map(l => ({ id: l.id, name: l.name })), cutoff: cutoffFor(org.birthdayCutoffs, sport) };
}

/** One team as the age readers see it: its read season, birth years, the ages they hold and its age group (or reason). */
export type TeamAgeRow = {
  teamId: string;
  name: string;
  sport: string;
  groupId: string | null;
  labelId: string | null;
  seasonYear: number | null;
  /** False when the read season is a closed one ("No live season"). */
  live: boolean;
  years: BornYears;
  span: AgeSpan | null;
  age: TeamAge;
};

export type SeasonPick = { team_id: string; status: string; year: number; created_at: string; born_from_year: number | null; born_to_year: number | null };

/** Every season of these teams with what the age read needs, by team (paged: a big club passes 1,000 rows). */
export async function loadSeasonPicks(orgId: string, teamIds: readonly string[]): Promise<Map<string, SeasonPick[]>> {
  const out = new Map<string, SeasonPick[]>();
  const rows = await fetchAllIn<SeasonPick>(teamIds, (chunk, a, b) => supabaseAdmin
    .from('rep_program_years')
    .select('team_id, status, year, created_at, born_from_year, born_to_year')
    .eq('org_id', orgId).in('team_id', chunk).order('created_at').range(a, b));
  for (const r of rows) out.set(r.team_id, [...(out.get(r.team_id) ?? []), r]);
  return out;
}

/** A team's read season (live, newest created; else the latest closed) from its picks — the board's rule. */
export function readSeasonPick(picks: readonly SeasonPick[] | undefined) {
  return readSeasonOf((picks ?? []).map(s => ({ ...s, createdAt: s.created_at })));
}

/**
 * Every team of the club (or the given ones), read. `list` defaults to the club's stored list; the check window passes a
 * proposal instead. Archived teams are left out unless asked for.
 */
export async function readClubTeamAges(
  org: AgeOrg,
  opts: { teamIds?: readonly string[]; includeArchived?: boolean; list?: readonly AgeGroup[] } = {},
): Promise<Map<string, TeamAgeRow>> {
  let q = supabaseAdmin.from('rep_teams').select('id, name, sport, group_id, label_id').eq('org_id', org.id);
  if (opts.teamIds) {
    if (opts.teamIds.length === 0) return new Map();
    q = q.in('id', [...opts.teamIds]);
  }
  if (!opts.includeArchived) q = q.eq('is_archived', false);
  const [{ data: teams, error }, list] = await Promise.all([q, opts.list ? Promise.resolve([...opts.list]) : loadAgeList(org.id)]);
  if (error) throw error;
  const seasons = await loadSeasonPicks(org.id, (teams ?? []).map(t => t.id as string));
  const out = new Map<string, TeamAgeRow>();
  for (const t of teams ?? []) {
    const read = readSeasonPick(seasons.get(t.id as string));
    const years = bornYearsOf(read?.season);
    const seasonYear = read?.season.year ?? null;
    const c = cutoffFor(org.birthdayCutoffs, t.sport as string);
    out.set(t.id as string, {
      teamId: t.id as string,
      name: t.name as string,
      sport: t.sport as string,
      groupId: (t.group_id as string | null) ?? null,
      labelId: (t.label_id as string | null) ?? null,
      seasonYear,
      live: read?.live ?? false,
      years,
      span: seasonYear == null ? null : agesOf(years, seasonYear, c),
      age: teamAgeGroup(list, years, seasonYear, c),
    });
  }
  return out;
}

/** One team, read (the team page, coach Team settings). Null when the team is not the club's. */
export async function readTeamAge(org: AgeOrg, teamId: string): Promise<TeamAgeRow | null> {
  return (await readClubTeamAges(org, { teamIds: [teamId], includeArchived: true })).get(teamId) ?? null;
}

/** What a reader shows: the age group's name once the list is checked, else nothing (today's screen, ruling r). */
export function shownAgeGroup(org: Pick<AgeOrg, 'ageGroupsCheckedAt'>, row: TeamAgeRow | null | undefined): string | null {
  if (!isAgeListChecked(org) || !row) return null;
  return row.age.group?.name ?? null;
}

export type LabelRefusal = { status: 400 | 409; body: { error: string; code: 'label_not_found' | 'label_clash'; field?: 'labelId' } };

/**
 * THE LABEL CHECK — one rule for Add team, Team details (a label picked, or a team moved to another level) and Start next
 * season. The label must be the club's own (400); then, once the club's list is checked and the team has an age group for
 * `seasonYear`, no OTHER team of the same level, label and age group in that same season year (409, named). Teams in
 * another year are left out: a team not yet rolled will roll itself. Null = the label may go on.
 */
export async function refuseLabel(org: AgeOrg, p: {
  labelId: string;
  teamId?: string;
  groupId: string | null;
  sport: string | null;
  /** Where the team lands: its birth years and the season year they are read for (null = no season, nothing to check). */
  years: BornYears | null;
  seasonYear: number | null;
}): Promise<LabelRefusal | null> {
  const { data: label, error } = await supabaseAdmin
    .from('rep_team_labels').select('id, name').eq('id', p.labelId).eq('org_id', org.id).maybeSingle();
  if (error) throw error;
  if (!label) return { status: 400, body: { error: 'That label isn’t one of this club’s.', code: 'label_not_found' } };
  if (!isAgeListChecked(org) || !p.years || p.seasonYear == null) return null;

  // Only teams carrying this label in this level can clash: read those, not the whole club.
  let q = supabaseAdmin.from('rep_teams').select('id').eq('org_id', org.id).eq('label_id', p.labelId).eq('is_archived', false);
  q = p.groupId ? q.eq('group_id', p.groupId) : q.is('group_id', null);
  const [{ data: sameLabel, error: e2 }, list] = await Promise.all([q, loadAgeList(org.id)]);
  if (e2) throw e2;
  const lands = teamAgeGroup(list, p.years, p.seasonYear, cutoffFor(org.birthdayCutoffs, p.sport));
  const ids = (sameLabel ?? []).map(t => t.id as string).filter(id => id !== p.teamId);
  if (!lands.group || ids.length === 0) return null;
  const others = [...(await readClubTeamAges(org, { teamIds: ids, list })).values()]
    .filter(r => r.seasonYear === p.seasonYear)
    .map(r => ({ id: r.teamId, name: r.name, groupId: r.groupId, labelId: r.labelId, ageGroupId: r.age.group?.id ?? null }));
  const clash = labelClash({ id: p.teamId, groupId: p.groupId, labelId: p.labelId, ageGroupId: lands.group.id }, others);
  if (!clash) return null;
  const level = p.groupId
    ? (await supabaseAdmin.from('rep_team_groups').select('name').eq('id', p.groupId).eq('org_id', org.id).maybeSingle()).data?.name as string | undefined
    : undefined;
  return {
    status: 409,
    body: {
      error: `${[lands.group.name, level].filter(Boolean).join(' ')} already has a ${label.name as string} team (${clash.name}).`,
      code: 'label_clash', field: 'labelId',
    },
  };
}
