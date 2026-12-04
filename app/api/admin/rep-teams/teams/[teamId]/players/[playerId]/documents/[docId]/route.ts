import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden, repGroupScopeGuard } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import {
  getRepTeam,
  getRepRosterPlayer,
  getRepPlayerDocumentById,
  deleteRepPlayerDocument,
} from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { refuseUnlessMayChangeTeam } from '@/lib/club-team-route';
import { auditClubTeam } from '@/lib/club-team-audit';

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

async function resolveContext(teamId: string, playerId: string, docId: string, orgSlug: string | undefined) {
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return { error: err };

  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx!.org.id) {
    return { error: NextResponse.json({ error: 'Team not found' }, { status: 404 }) };
  }
  const groupErr = repGroupScopeGuard(ctx!, team.groupId);
  if (groupErr) return { error: groupErr };

  const player = await getRepRosterPlayer(playerId);
  if (!player || player.teamId !== teamId || player.orgId !== ctx!.org.id) {
    return { error: NextResponse.json({ error: 'Player not found' }, { status: 404 }) };
  }

  const doc = await getRepPlayerDocumentById(docId);
  if (!doc || doc.playerId !== playerId || doc.orgId !== ctx!.org.id) {
    return { error: NextResponse.json({ error: 'Document not found' }, { status: 404 }) };
  }

  return { ctx: ctx!, team, doc };
}

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ teamId: string; playerId: string; docId: string }> },) => {
  const { teamId, playerId, docId } = await params;
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const resolved = await resolveContext(teamId, playerId, docId, orgSlug);
  if ('error' in resolved) return resolved.error!;
  const { doc } = resolved;

  const { data, error } = await supabaseAdmin.storage
    .from('rep-team-documents')
    .createSignedUrl(doc.storagePath, 3600);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'Failed to generate download link' }, { status: 500 });
  }

  const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString();
  return NextResponse.json({ url: data.signedUrl, expiresAt });
}, { route: '/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/[docId]' });

export const DELETE = withObservability(async (_req: Request,
  { params }: { params: Promise<{ teamId: string; playerId: string; docId: string }> },) => {
  const { teamId, playerId, docId } = await params;
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const resolved = await resolveContext(teamId, playerId, docId, orgSlug);
  if ('error' in resolved) return resolved.error!;
  const { ctx, team, doc } = resolved;
  // Deleting a player's compliance document is a club write (audit J4-004): the one rule (Team Structure Stage 2a) — the
  // owner, an admin, or someone who runs this team's level. gate() only checks the module cap, which other roles can hold.
  const mayNot = refuseUnlessMayChangeTeam(ctx, team);
  if (mayNot) return mayNot;

  await supabaseAdmin.storage.from('rep-team-documents').remove([doc.storagePath]);
  await deleteRepPlayerDocument(docId);
  await auditClubTeam(ctx, team, 'club_team_document_removed');

  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/[docId]' });
