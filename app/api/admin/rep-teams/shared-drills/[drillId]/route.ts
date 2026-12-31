import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getOrgSharedDrills, updateRepTeamDrill } from '@/lib/db';
import { withObservability } from '@/lib/observability';
import { MAX_SHARED_DRILLS_PER_ORG, validateDrillInput, type DrillInput } from '@/lib/rep-drills';

/**
 * Edit, retire or restore ONE of the club's shared drills.
 *
 * ⚠ No DELETE — retiring keeps every practice plan that already used it working untouched, and a
 * plan renders from its own copy of the words regardless.
 *
 * ⚠ The update is scoped to `teamId: null` in the query, so this route can only ever reach SHARED
 * rows: an org admin cannot rename or retire a coach's private team drill through it, even by id.
 */
function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();
  return null;
}

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ drillId: string }> },) => {
  const { drillId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const scope = { orgId: ctx!.org.id, teamId: null };
  const drills = await getOrgSharedDrills(ctx!.org.id, { includeRetired: true });
  const stored = drills.find(d => d.id === drillId);
  if (!stored) return NextResponse.json({ error: 'Shared drill not found' }, { status: 404 });
  let name = stored.name;

  try {
    // Retire/restore travels alone — a state change, not an edit.
    if (typeof body.isActive === 'boolean' && Object.keys(body).length === 1) {
      // The limit counts what coaches can pick from, so bringing a retired drill back is held to it like adding one.
      if (body.isActive && !stored.isActive && drills.filter(d => d.isActive).length >= MAX_SHARED_DRILLS_PER_ORG) {
        return NextResponse.json(
          { error: `You can share up to ${MAX_SHARED_DRILLS_PER_ORG} drills. Retire one to bring this one back.` }, { status: 400 },
        );
      }
      const drill = await updateRepTeamDrill(drillId, scope, { isActive: body.isActive });
      if (!drill) return NextResponse.json({ error: 'Shared drill not found' }, { status: 404 });
      return NextResponse.json({ drill });
    }

    // ⚠ ONLY WHAT WAS SENT CHANGES (Club seats Stage 5B). The validator answers with every field, blank where the body
    // said nothing, so a rename used to wipe the drill's minutes, words and tags. The name it needs is the stored one
    // when the caller didn't send one; every field the caller left out stays as it is.
    const parsed = validateDrillInput({ ...body, name: body.name ?? stored.name });
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const sent = Object.fromEntries(Object.entries(parsed.drill).filter(([key]) => body[key] !== undefined)) as Partial<DrillInput>;
    if (Object.keys(sent).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    name = parsed.drill.name;
    const drill = await updateRepTeamDrill(drillId, scope, sent);
    if (!drill) return NextResponse.json({ error: 'Shared drill not found' }, { status: 404 });
    return NextResponse.json({ drill });
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === '23505') {
      return NextResponse.json({ error: `A shared drill called “${name}” already exists.` }, { status: 409 });
    }
    throw error;
  }
}, { route: '/api/admin/rep-teams/shared-drills/[drillId]' });
