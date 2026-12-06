import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { updateRepTeamGroup, deleteRepTeamGroup, getRepTeamGroups } from '@/lib/db';
import { writeOrgAudit } from '@/lib/org-audit';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { pluralize } from '@/lib/utils';
import { withObservability } from '@/lib/observability';
import { memberDisplayName } from '@/lib/member-names';
import { LEVEL_LEAD_WORDS } from '@/lib/level-lead-words';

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
  // ⚖ Team Structure Stage 2a: a level someone is limited to is never deleted. Their limit rows go with the level (the
  // scope's foreign key cascades). It is refused by name, and the owner changes their levels in Manage member first. A failed
  // read refuses too (fail closed). The drawing (tab 6) asked for a warning; a refusal is the honest form of it.
  // ⚖ KEPT on purpose (walk §624 call 1), though since Stage 3a it is no longer the only thing between a delete and a
  // widening: "limited" is its own fact (`limited_to_levels`, mig 605), so a lead whose only level went would see NO teams,
  // not every team. The refusal now keeps a lead from silently losing their level, rather than from gaining the club.
  if (before) {
    const { data: scoped, error: scopedErr } = await supabaseAdmin
      .from('org_member_rep_group_scopes').select('member_id').eq('group_id', groupId);
    if (scopedErr) return NextResponse.json({ error: LEVEL_LEAD_WORDS.levelCheckFailed }, { status: 503 });
    if (scoped?.length) {
      const ids = scoped.map(s => s.member_id as string);
      const { data: people } = await supabaseAdmin.from('organization_members').select('user_id')
        .eq('organization_id', ctx!.org.id).in('id', ids);
      const names = (await Promise.all((people ?? []).map(p => memberDisplayName(ctx!.org.id, p.user_id as string))))
        .map(n => n ?? 'Someone');
      return NextResponse.json({
        error: LEVEL_LEAD_WORDS.levelHasPeople(before.name, names.length ? names : ['Someone']),
        code: 'level_has_people',
      }, { status: 409 });
    }
  }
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
