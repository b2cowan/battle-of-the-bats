import 'server-only';
import { NextResponse } from 'next/server';
import {
  getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard, type AuthContextWithRole,
} from './api-auth';
import { hasCapability } from './roles';
import { hasModuleEntitlement } from './module-entitlements';
import { getActiveRepProgramYear, getRepTeam } from './db';
import { isLiveSeasonStatus } from './season-live';
import { supabaseAdmin } from './supabase-admin';
import type { RepProgramYear, RepTeam } from './types';
import { possessive } from './utils';
import { mayChangeClubTeam } from './club-team-access';
import { LEVEL_LEAD_WORDS } from './level-lead-words';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB'S GATE FOR ONE TEAM — shared by the Stage 2 club routes (seasons, coaches, invitations).
 *
 * Every rep-teams admin route hand-declares the same five steps (org from the query's orgSlug,
 * fail-closed; the Rep Teams capability; the plan's Rep Teams module; the team belongs to this
 * org; the member's team-group limit). The Stage 2 routes share one copy instead of adding four
 * more, and state the write rule once:
 *
 *   `write: true` → `mayChangeClubTeam` (lib/club-team-access.ts, Team Structure Stage 2a): the OWNER, an ADMIN with Rep
 *   Teams, or a member who RUNS this team's level — never a treasurer (Club Tier Stage 2, Ask 1). A treasurer who holds
 *   Rep Teams still reads. ⚠ A write that stays owner or admin on a team (a coach's two-step reset, archive) keeps its
 *   OWN role check after this.
 *
 * A team from another org is a 404, never a 403 — the caller must not learn it exists.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export async function resolveClubTeam(
  req: Request,
  teamId: string,
  opts: { write: boolean },
): Promise<{ error: Response } | { ctx: AuthContextWithRole; team: RepTeam }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return { error: forbidden() };
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return { error: forbidden() };

  const t = await clubTeamFor(ctx, teamId);
  if ('error' in t) return t;
  if (opts.write) {
    const refused = refuseUnlessMayChangeTeam(ctx, t.team);
    if (refused) return { error: refused };
  }
  return { ctx, team: t.team };
}

/**
 * The write half of the one rule, for a route that already holds the team (an inline route, or one that finds the team
 * from a body or a record). Null when the member may change it; otherwise a coded 403 (`access_changed`) the screens
 * read as "Your access changed" (drawing tab 6, edges) — a Look-only member never sees a write door, so the only way to
 * reach this from a screen is a limit or Run choice that changed mid-visit.
 */
export function refuseUnlessMayChangeTeam(
  ctx: AuthContextWithRole,
  team: Pick<RepTeam, 'groupId'>,
): Response | null {
  if (mayChangeClubTeam(ctx, team.groupId)) return null;
  // Someone never limited (a treasurer, unlimited Staff) never had a write door: a plain refusal, as before Stage 2a.
  if (!ctx.repGroupIds) return forbidden();
  return NextResponse.json(
    { error: LEVEL_LEAD_WORDS.accessChanged, code: 'access_changed' },
    { status: 403 },
  );
}

/**
 * The same gate for a CLUB-wide Rep Teams setting with no team in it — the levels, the age list and the labels (Team
 * Structure Stage 1). `write: true` → owner or admin only; every read and write behind it is scoped to `ctx.org.id`.
 */
export async function resolveClubRepTeams(
  req: Request,
  opts: { write: boolean },
): Promise<{ error: Response } | { ctx: AuthContextWithRole }> {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return { error: forbidden() };
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return { error: forbidden() };
  if (opts.write && ctx.role !== 'owner' && ctx.role !== 'admin') return { error: forbidden() };
  return { ctx };
}

/**
 * A club list's new order (Team Structure Stage 1: levels and labels, PUT { order: [ids] }). `order` must name every
 * row exactly once, or the list changed under the screen (409 `stale_order`). Writes `display_order` 0…n scoped to the
 * club and answers the names in their new order, for the caller's audit.
 */
export async function saveClubOrder(
  table: 'rep_team_groups' | 'rep_team_labels',
  orgId: string,
  rows: readonly { id: string; name: string }[],
  order: unknown,
): Promise<{ error: Response } | { names: string[] }> {
  if (!Array.isArray(order) || order.length !== rows.length || new Set(order).size !== order.length
    || !order.every(id => typeof id === 'string' && rows.some(r => r.id === id))) {
    return { error: NextResponse.json({ error: 'The list changed. Refresh to see it.', code: 'stale_order' }, { status: 409 }) };
  }
  const ids = order as string[];
  await Promise.all(ids.map(async (id, i) => {
    const { error } = await supabaseAdmin.from(table).update({ display_order: i }).eq('id', id).eq('org_id', orgId);
    if (error) throw error;
  }));
  return { names: ids.map(id => rows.find(r => r.id === id)!.name) };
}

/**
 * One of THIS club's teams, inside the member's team-group limit (B11): another org's team is a 404
 * (the caller must not learn it exists), a team outside the member's groups a 403. Shared by the
 * Rep Teams gate above and the club-money gate (lib/club-money-route.ts).
 */
export async function clubTeamFor(
  ctx: AuthContextWithRole,
  teamId: string,
): Promise<{ error: Response } | { team: RepTeam }> {
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  if (repGroupScopeGuard(ctx, team.groupId)) return { error: await notYourLevel(ctx, team) };
  return { team };
}

/**
 * The refusal for one of THIS club's teams outside the member's levels (ruling ab, 2026-12-04): still a 403, and it
 * names the team and its level so the screen can show the shipped "isn't one of your pages" card ("… is in Rep. You run
 * Select…"). Only ever for a same-club team (another club's stays a plain 404, above). The member's own level names come
 * back too, for the card's "Back to Select's teams". A failed level read leaves the names out; it never opens the team.
 */
async function notYourLevel(ctx: AuthContextWithRole, team: RepTeam): Promise<Response> {
  const ids = [...new Set([...(team.groupId ? [team.groupId] : []), ...(ctx.repGroupIds ?? [])])];
  const { data } = ids.length
    ? await supabaseAdmin.from('rep_team_groups').select('id, name, display_order')
      .eq('org_id', ctx.org.id).in('id', ids).order('display_order')
    : { data: [] as { id: string; name: string }[] };
  const rows = (data ?? []) as { id: string; name: string }[];
  return NextResponse.json({
    error: LEVEL_LEAD_WORDS.notYourLevelError,
    code: 'not_your_level',
    teamName: team.name,
    levelName: rows.find(r => r.id === team.groupId)?.name ?? null,
    yourLevels: rows.filter(r => ctx.repGroupIds?.includes(r.id)).map(r => r.name),
    runs: ctx.runsRepGroups,
  }, { status: 403 });
}

/**
 * A club write that belongs to ONE season — its tryouts, its tryouts-open switch — refuses unless
 * that season is the team's LIVE season (Club Tier B07, Stage 2: tryouts run on the working season).
 * The club's old tryout page acted on whatever season its URL named, so an admin could add or
 * accept a player on a finished season, or open sign-ups on one. Null when the write may go ahead;
 * otherwise a coded 409 in words (`season_not_live`).
 *
 * ⚠ FAILS CLOSED: `getActiveRepProgramYear` reads a failed query as "no live season", which
 * refuses — the safe direction for a write.
 */
export async function refuseUnlessLiveSeason(
  team: Pick<RepTeam, 'id' | 'name'>,
  programYear: Pick<RepProgramYear, 'id' | 'name' | 'status'>,
  consequence: string,
  /** The team's live season when the caller has already read it; read here when left out. */
  liveSeason?: Pick<RepProgramYear, 'id'> | null,
): Promise<Response | null> {
  const live = liveSeason !== undefined ? liveSeason : await getActiveRepProgramYear(team.id);
  if (live && live.id === programYear.id) return null;
  const error = isLiveSeasonStatus(programYear.status)
    ? `The ${programYear.name} isn’t ${possessive(team.name)} current season, so ${consequence}.`
    : `The ${programYear.name} is closed, so ${consequence}.`;
  return NextResponse.json(
    { error, code: 'season_not_live', seasonName: programYear.name },
    { status: 409 },
  );
}

/**
 * The team ids a group-limited member may see, or null when they may see every team (owner, admin,
 * treasurer, or a member with no group limit). For reads that list many teams' records at once —
 * a single team's route uses `repGroupScopeGuard` instead.
 */
export async function teamIdsInScope(ctx: AuthContextWithRole): Promise<Set<string> | null> {
  if (!ctx.repGroupIds) return null;
  const { data, error } = await supabaseAdmin
    .from('rep_teams').select('id').eq('org_id', ctx.org.id).in('group_id', ctx.repGroupIds);
  if (error) throw error;
  return new Set((data ?? []).map((t: { id: string }) => t.id));
}

/**
 * May this member read this book? A TEAM's book is one more of that team's records, so a member
 * limited to some team groups reads only their groups' books (Club Tier B11): the ledger list leaves
 * the rest out and a direct address is a 404. The club's own books (General, a tournament's, a league
 * season's) are no team's and stay open to them. `scope` is `teamIdsInScope(ctx)`.
 */
export function bookInScope(
  ledger: { entityType: string; entityId: string | null },
  scope: Set<string> | null,
): boolean {
  return !scope || ledger.entityType !== 'team' || (ledger.entityId !== null && scope.has(ledger.entityId));
}

/**
 * Is `teamId` one of THIS org's teams, and one the member may act on? For a write that names a
 * team in its body (a document template's "applies to", Club Tier B11 / J4-009): the old create
 * wrote any id it was handed, including another club's team. Null when it may go ahead.
 * Every caller WRITES, so the team must also be one the member may change (`mayChangeClubTeam`, Stage 2a): a level lead
 * names only their own level's teams.
 */
export async function refuseTeamOutsideClub(ctx: AuthContextWithRole, teamId: string): Promise<Response | null> {
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return NextResponse.json({ error: 'That team isn’t one of this club’s.', code: 'team_not_in_club' }, { status: 400 });
  }
  return repGroupScopeGuard(ctx, team.groupId) ?? refuseUnlessMayChangeTeam(ctx, team);
}
