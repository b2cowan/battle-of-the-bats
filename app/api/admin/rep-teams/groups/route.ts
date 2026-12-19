import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepTeamGroups, createRepTeamGroup } from '@/lib/db';
import { writeOrgAudit } from '@/lib/org-audit';
import { withObservability } from '@/lib/observability';
import { saveClubOrder } from '@/lib/club-team-route';
import { supabaseAdmin } from '@/lib/supabase-admin';

/**
 * The club's LEVELS (`rep_team_groups`, shown as "Level" since Team Structure Stage 1): list, add (at the end), reorder
 * (PUT { order: [ids] }, every level once). Writes owner or admin, scoped to the club, audited.
 */
function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  // ⚖ Reading the list is also for whoever manages members (owner ruling 2026-12-19, "everything in Manage"): Manage member's
  // level picker needs it, and a member manager may set someone's levels without opening Rep teams themselves. Writes keep the gate.
  const err = ctx && hasCapability(ctx.role, ctx.capabilities, 'manage_members') && hasModuleEntitlement(ctx.org, 'module_rep_teams')
    ? null : gate(ctx);
  if (err) return err;

  // A member limited to some levels is told of those levels only (Team Structure Stage 2a, owner ruling 2026-12-04).
  const limit = ctx!.repGroupIds ? new Set(ctx!.repGroupIds) : null;
  const groups = (await getRepTeamGroups(ctx!.org.id)).filter(g => !limit || limit.has(g.id));
  // `?counts=1` (Manage member's level picker, Stage 2a tab 4: "Select · 10 teams"): each level's teams, archived left out.
  // A failed count leaves the counts off; the list still answers.
  if (new URL(req.url).searchParams.get('counts') === '1' && groups.length) {
    const { data, error } = await supabaseAdmin.from('rep_teams').select('group_id')
      .eq('org_id', ctx!.org.id).eq('is_archived', false).in('group_id', groups.map(g => g.id));
    if (!error) {
      const counts = new Map<string, number>();
      for (const t of data ?? []) counts.set(t.group_id as string, (counts.get(t.group_id as string) ?? 0) + 1);
      return NextResponse.json({ groups: groups.map(g => ({ ...g, teamCount: counts.get(g.id) ?? 0 })) });
    }
  }
  return NextResponse.json({ groups });
}, { route: '/api/admin/rep-teams/groups' });

export const POST = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  if (ctx!.role !== 'owner' && ctx!.role !== 'admin') return forbidden();

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 50) {
    return NextResponse.json({ error: name ? 'Keep the name to 50 characters.' : 'Give the level a name.' }, { status: 400 });
  }

  try {
    // A new level goes at the end of the club's order.
    const existing = await getRepTeamGroups(ctx!.org.id);
    const displayOrder = existing.reduce((m, g) => Math.max(m, g.displayOrder + 1), 0);
    const group = await createRepTeamGroup(ctx!.org.id, name, displayOrder);
    await writeOrgAudit(ctx!.org.id, ctx!.user.id, group.id, 'rep_level_created', { name: group.name });
    return NextResponse.json({ group }, { status: 201 });
  } catch (e: any) {
    if (e?.code === '23505') {
      return NextResponse.json({ error: 'There’s already a level with that name.' }, { status: 409 });
    }
    throw e;
  }
}, { route: '/api/admin/rep-teams/groups' });

export const PUT = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;
  if (ctx!.role !== 'owner' && ctx!.role !== 'admin') return forbidden();

  const body = await req.json().catch(() => ({}));
  const saved = await saveClubOrder('rep_team_groups', ctx!.org.id, await getRepTeamGroups(ctx!.org.id), body?.order);
  if ('error' in saved) return saved.error;
  await writeOrgAudit(ctx!.org.id, ctx!.user.id, null, 'rep_levels_reordered', { order: saved.names });
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/groups' });
