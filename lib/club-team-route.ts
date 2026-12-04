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

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB'S GATE FOR ONE TEAM — shared by the Stage 2 club routes (seasons, coaches, invitations).
 *
 * Every rep-teams admin route hand-declares the same five steps (org from the query's orgSlug,
 * fail-closed; the Rep Teams capability; the plan's Rep Teams module; the team belongs to this
 * org; the member's team-group limit). The Stage 2 routes share one copy instead of adding four
 * more, and state the write rule once:
 *
 *   `write: true` → the OWNER, or an ADMIN with Rep Teams — never a treasurer (Club Tier Stage 2,
 *   Ask 1: the rep-teams write gate). A treasurer who holds Rep Teams still reads.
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
  if (opts.write && ctx.role !== 'owner' && ctx.role !== 'admin') return { error: forbidden() };

  const t = await clubTeamFor(ctx, teamId);
  if ('error' in t) return t;
  return { ctx, team: t.team };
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
  const scoped = repGroupScopeGuard(ctx, team.groupId);
  if (scoped) return { error: scoped };
  return { team };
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
 */
export async function refuseTeamOutsideClub(ctx: AuthContextWithRole, teamId: string): Promise<Response | null> {
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) {
    return NextResponse.json({ error: 'That team isn’t one of this club’s.', code: 'team_not_in_club' }, { status: 400 });
  }
  return repGroupScopeGuard(ctx, team.groupId);
}
