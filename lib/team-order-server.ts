import 'server-only';
/**
 * lib/team-order-server.ts — each team's PLACE in the one order, read from the database (Team Structure Stage 3b, ruling ag),
 * and who runs each level ("Run by", ruling ao). The order itself is the pure lib/team-order.ts; this file only loads what it
 * needs, scoped to the club (every read `.eq('org_id', …)` or the club's member rows).
 *
 * ⚠ THE CALLER NARROWS FIRST: hand in only the teams the reader may see (a lead's list is cut to their levels before this
 * runs, ✔ `getRepTeams(…, ctx.repGroupIds)`). Nothing here reads a team it wasn't given.
 * ⚠ Until the club checks its age list, no age group, label or birth years are read into a place (ruling ah).
 */
import { supabaseAdmin } from './supabase-admin';
import { cutoffFor, bornLine } from './born-years';
import { bornOfAges } from './team-age-group';
import { isAgeListChecked, loadTeamLabels, readClubTeamAges, type AgeOrg, type TeamAgeRow } from './team-age-group-server';
import { GROUP_UNSCOPED_ROLES, isLimitedToLevels } from './member-access';
import { waitingBoardRole } from './waiting-board-role';
import { memberPersonName } from './member-names';
import { getRepTeamGroups } from './db';
import type { OrgRole } from './types';
import { orderTeams, pickAges, placeOr, type PlaceLevel, type TeamPicks, type TeamPlace } from './team-order';
import type { RunByPerson } from './team-list-words';

export type PlaceTeam = { id: string; name: string; groupId: string | null; labelId: string | null; createdAt?: string | null };

/** The rep_teams columns a team's place needs; read them with `placeTeamOf` (add a column to a place here, once). */
export const PLACE_TEAM_COLUMNS = 'id, name, group_id, label_id, created_at';

/** A rep_teams row read with `PLACE_TEAM_COLUMNS` (or more) as a `PlaceTeam`. */
export function placeTeamOf(row: Record<string, unknown>): PlaceTeam {
  return {
    id: row.id as string, name: row.name as string, groupId: (row.group_id as string | null) ?? null,
    labelId: (row.label_id as string | null) ?? null, createdAt: (row.created_at as string | null) ?? null,
  };
}

export type TeamPlaces = {
  /** The club has checked its age list (the stored fact; the check line and Add team read it). */
  ageGroupsChecked: boolean;
  /** The order runs its age and label steps: checked AND the age read answered. A failed read orders as before checking. */
  ordered: boolean;
  /** The club's levels in its order (all of them: the No level band needs to know the club has any), cut to `levelScope` for
   *  a lead, so a list can't hand a lead another level's name by forgetting to narrow. */
  levels: PlaceLevel[];
  places: Map<string, TeamPlace>;
};

/** The club's levels in its order (the one levels read, `getRepTeamGroups`). */
export async function loadPlaceLevels(orgId: string): Promise<PlaceLevel[]> {
  return (await getRepTeamGroups(orgId)).map(g => ({ id: g.id, name: g.name, order: g.displayOrder ?? 0 }));
}

/**
 * Every given team's place. One read each of the levels and labels; once checked, the age read (`readClubTeamAges`, the
 * board's season rule). A failed age read costs the age step, never the list: it orders level then name, as before checking.
 *
 * `levelScope`: the reader's levels when they are limited (`ctx.repGroupIds`), null otherwise. The returned `levels` are cut
 * to it; the teams must already be (see the file's head).
 */
export async function readTeamPlaces(
  org: AgeOrg, teams: readonly PlaceTeam[], opts: { levelScope?: readonly string[] | null } = {},
): Promise<TeamPlaces> {
  const checked = isAgeListChecked(org);
  // Every read here is the ORDER's, never the list's: a failed one costs its step (no bands, no labels, no ages), not the
  // page — Accounting's lists did not depend on these tables before Stage 3b (/review).
  const [levels, labels, ages] = await Promise.all([
    loadPlaceLevels(org.id).catch(e => { console.error('[team-order] levels read failed:', e); return [] as PlaceLevel[]; }),
    checked
      ? loadTeamLabels(org.id).catch(e => { console.error('[team-order] labels read failed:', e); return [] as Awaited<ReturnType<typeof loadTeamLabels>>; })
      : Promise.resolve([]),
    checked && teams.length > 0
      ? readClubTeamAges(org, { teamIds: teams.map(t => t.id), includeArchived: true })
        .catch(e => { console.error('[team-order] age read failed:', e); return null; })
      : Promise.resolve(new Map<string, TeamAgeRow>()),
  ]);
  const ordered = checked && ages !== null;
  const scope = opts.levelScope ?? null;
  // A scoped read never names a level outside the scope, even for a team a caller forgot to narrow (/review): that team
  // keeps its place by name and reads as having no level.
  const levelById = new Map((scope ? levels.filter(l => scope.includes(l.id)) : levels).map(l => [l.id, l]));
  const labelById = new Map(labels.map(l => [l.id, { id: l.id, name: l.name, order: l.displayOrder }]));
  const places = new Map<string, TeamPlace>();
  for (const t of teams) {
    const read = ordered ? ages!.get(t.id) : undefined;
    const c = read ? cutoffFor(org.birthdayCutoffs, read.sport) : null;
    const group = read?.age.group ?? null;
    places.set(t.id, {
      name: t.name,
      createdAt: t.createdAt ?? null,
      level: (t.groupId && levelById.get(t.groupId)) || null,
      age: group && read && c ? {
        id: group.id, name: group.name, youngestAge: group.youngestAge,
        born: read.seasonYear != null ? bornLine(bornOfAges(group, read.seasonYear, c), c) : null,
      } : null,
      ageNotSet: ordered && !group ? (read && !read.age.group ? read.age.reason : null) : null,
      label: ordered && t.labelId ? labelById.get(t.labelId) ?? null : null,
      born: read && c ? bornLine(read.years, c) : null,
    });
  }
  return { ageGroupsChecked: checked, ordered, levels: scope ? levels.filter(l => scope.includes(l.id)) : levels, places };
}

/**
 * The places of teams a list holds only by id (a filter's teams, a worklist's, a strip's): one read of those teams' level,
 * label and added day, then `readTeamPlaces`. Same rules: the caller hands in only ids its reader may see. A failed read
 * costs the order, never the list (the places come back empty and each row sits by its name, `placeOr`).
 */
export async function readTeamPlacesByIds(
  org: AgeOrg, ids: Iterable<string>, opts: { levelScope?: readonly string[] | null } = {},
): Promise<TeamPlaces> {
  const unique = [...new Set(ids)].filter(Boolean);
  let teams: PlaceTeam[] = [];
  if (unique.length > 0) {
    const { data, error } = await supabaseAdmin
      .from('rep_teams').select(PLACE_TEAM_COLUMNS).eq('org_id', org.id).in('id', unique);
    if (error) {
      // The order's read, never the list's: no places, ordered as before checking (each row sits by its name, `placeOr`),
      // so a list draws no Age column or "Age not set" band off a read that never answered (/review).
      console.error('[team-order] teams read failed:', error);
      const scope = opts.levelScope ?? null;
      const levels = await loadPlaceLevels(org.id).catch(() => [] as PlaceLevel[]);
      return { ageGroupsChecked: isAgeListChecked(org), ordered: false, levels: scope ? levels.filter(l => scope.includes(l.id)) : levels, places: new Map() };
    }
    teams = (data ?? []).map(placeTeamOf);
  }
  return readTeamPlaces(org, teams, opts);
}

/** A picker's teams (`TeamPicks`): the given teams, already narrowed to the reader, in the one order with their level. */
export async function teamPicks(
  org: AgeOrg, teams: readonly PlaceTeam[], levelScope: readonly string[] | null = null,
): Promise<TeamPicks> {
  return picksOf(teams, await readTeamPlaces(org, teams, { levelScope }));
}

/** The given teams as picks, in the one order with their level, from their places. A team the read missed keeps its
 *  place by name, so a picker never drops a choice. */
function picksOf(teams: readonly { id: string; name: string }[], placed: TeamPlaces): TeamPicks {
  const placeOf = (t: { id: string; name: string }) => placeOr(placed.places, t.id, t.name);
  const ages = pickAges(teams, t => t.id, placeOf, placed.ordered);
  return {
    headed: placed.levels.length > 0 || teams.some(t => placeOf(t).level),
    teams: orderTeams(teams, placeOf, placed.ordered)
      .map(t => ({ id: t.id, name: t.name, levelId: placeOf(t).level?.id ?? null, level: placeOf(t).level?.name ?? null, ...ages.get(t.id) })),
  };
}

/** A filter's teams (`TeamPicks`) when the list holds only ids and names (a worklist's, a request list's): their places
 *  read by id, then the one order. */
export async function teamPicksByIds(
  org: AgeOrg, teams: readonly { id: string; name: string }[], levelScope: readonly string[] | null = null,
): Promise<TeamPicks> {
  const unique = [...new Map(teams.map(t => [t.id, t])).values()];
  return picksOf(unique, await readTeamPlacesByIds(org, unique.map(t => t.id), { levelScope }));
}

// ── Run by (ruling ao) ─────────────────────────────────────────────────────────────────────────────────────────────────

/** One person on a level's "Run by" line: the words file's own type, so the screen and the read can't drift. */
export type LevelRunner = RunByPerson;

/**
 * Who runs each of these levels: members limited to the level who may Run its teams (Stage 2a's `runs_rep_groups`),
 * ACCEPTED (active, signed in at least once, no board role still waiting) — never someone who may only look, never a
 * waiting invitation. Names only (the name they gave the club, else the name on their account; never an email: a member
 * with no name is left out), with their Title. By name, so two readers read the same line.
 *
 * `hideRunBy`: the levels the reader runs themselves — their own band says nothing (ruling ao).
 * Best-effort: a failed read returns no runners and the bands say nothing, never the page.
 */
export async function readLevelRunners(
  orgId: string, levelIds: readonly string[], hideRunBy: readonly string[] = [],
): Promise<Record<string, LevelRunner[]>> {
  const wanted = levelIds.filter(id => !hideRunBy.includes(id));
  if (wanted.length === 0) return {};
  try {
    const { data: scopes, error } = await supabaseAdmin
      .from('org_member_rep_group_scopes').select('member_id, group_id').in('group_id', [...wanted]);
    if (error) throw error;
    const memberIds = [...new Set((scopes ?? []).map(s => s.member_id as string))];
    if (memberIds.length === 0) return {};
    const { data: members, error: e2 } = await supabaseAdmin
      .from('organization_members')
      .select('id, user_id, role, status, accepted_at, display_name, title, pending_role, limited_to_levels, runs_rep_groups')
      .eq('organization_id', orgId).in('id', memberIds).eq('runs_rep_groups', true).eq('status', 'active');
    if (e2) throw e2;
    const levelsOf = new Map<string, string[]>();
    for (const s of scopes ?? []) levelsOf.set(s.member_id as string, [...(levelsOf.get(s.member_id as string) ?? []), s.group_id as string]);
    const runners = (members ?? []).filter(m => m.accepted_at && !waitingBoardRole(m)
      && !GROUP_UNSCOPED_ROLES.includes(m.role as OrgRole)
      && isLimitedToLevels(m.limited_to_levels as boolean | null, levelsOf.get(m.id as string)?.length ?? 0));
    const named = await Promise.all(runners.map(async m => {
      const name = await memberPersonName(m.display_name as string | null, m.user_id as string | null);
      return name ? { id: m.id as string, name, title: (m.title as string | null)?.trim() || null } : null;
    }));
    const out: Record<string, LevelRunner[]> = {};
    for (const p of named) {
      if (!p) continue;
      for (const levelId of levelsOf.get(p.id) ?? []) {
        if (!wanted.includes(levelId)) continue;
        (out[levelId] ??= []).push({ name: p.name, title: p.title });
      }
    }
    for (const list of Object.values(out)) list.sort((a, b) => a.name.localeCompare(b.name, 'en-CA'));
    return out;
  } catch (e) {
    console.error('[team-order] run-by read failed:', e);
    return {};
  }
}
