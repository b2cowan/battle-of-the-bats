import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { updateRepTeamGroup, deleteRepTeamGroup, getRepTeamGroups } from '@/lib/db';
import { writeOrgAudit } from '@/lib/org-audit';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pluralize } from '@/lib/utils';
import { withObservability } from '@/lib/observability';

/**
 * One LEVEL (a `rep_team_groups` row, shown as "Level" since Team Structure Stage 1): rename it, or delete it while it holds
 * no team. Owner or admin; scoped to the club (ask w: another club's group is not found); audited (Stage 1).
 */
function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();
  return null;
}

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ groupId: string }> },) => {
  const { groupId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const body = await req.json().catch(() => ({}));
  const fields: { name?: string; displayOrder?: number } = {};
  if (typeof body.name === 'string') fields.name = body.name.trim();
  if (typeof body.displayOrder === 'number') fields.displayOrder = body.displayOrder;

  if (!fields.name && fields.displayOrder === undefined) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }
  if (fields.name !== undefined && (!fields.name || fields.name.length > 50)) {
    return NextResponse.json({ error: 'Keep the name to 50 characters.' }, { status: 400 });
  }

  const before = (await getRepTeamGroups(ctx!.org.id)).find(g => g.id === groupId);
  try {
    // Scoped to this club (ask w): another club's group is not found.
    const group = await updateRepTeamGroup(ctx!.org.id, groupId, fields);
    if (!group) return NextResponse.json({ error: 'Level not found' }, { status: 404 });
    await writeOrgAudit(ctx!.org.id, ctx!.user.id, groupId, 'rep_level_changed', {
      before: before ? { name: before.name, displayOrder: before.displayOrder } : null,
      after: { name: group.name, displayOrder: group.displayOrder },
    });
    return NextResponse.json({ group });
  } catch (e: any) {
    if (e?.code === '23505') {
      return NextResponse.json({ error: 'There’s already a level with that name.' }, { status: 409 });
    }
    throw e;
  }
}, { route: '/api/admin/rep-teams/groups/[groupId]' });

export const DELETE = withObservability(async (_req: Request,
  { params }: { params: Promise<{ groupId: string }> },) => {
  const { groupId } = await params;
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const before = (await getRepTeamGroups(ctx!.org.id)).find(g => g.id === groupId);
  try {
    await deleteRepTeamGroup(ctx!.org.id, groupId);
    await writeOrgAudit(ctx!.org.id, ctx!.user.id, groupId, 'rep_level_deleted', { name: before?.name ?? null });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    if (e?.code === 'GROUP_NOT_FOUND') {
      return NextResponse.json({ error: 'Level not found' }, { status: 404 });
    }
    if (e?.code === 'GROUP_HAS_TEAMS') {
      // Archived teams count too: they still carry the level.
      const { count } = await supabaseAdmin
        .from('rep_teams').select('id', { count: 'exact', head: true }).eq('org_id', ctx!.org.id).eq('group_id', groupId);
      return NextResponse.json({
        error: `${before?.name ?? 'This level'} has ${pluralize(count ?? 0, 'team')}. Move ${count === 1 ? 'it' : 'them'} to another level first.`,
        code: 'level_has_teams',
      }, { status: 409 });
    }
    throw e;
  }
}, { route: '/api/admin/rep-teams/groups/[groupId]' });
