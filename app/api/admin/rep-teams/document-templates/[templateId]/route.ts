import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import {
  getRepDocumentTemplateById,
  updateRepDocumentTemplate,
  deleteRepDocumentTemplate,
} from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { refuseTeamOutsideClub, teamIdsInScope } from '@/lib/club-team-route';
import { isDocumentValidity, type DocumentValidity } from '@/lib/forms-coverage';
import type { AuthContextWithRole } from '@/lib/api-auth';
import { auditClubTeam } from '@/lib/club-team-audit';
import { getRepTeam } from '@/lib/db';

/**
 * Who may CHANGE (switch off, re-point, remove) this template (Team Structure Stage 2a): a club-wide one (no team) stays the
 * owner's and an admin's — a lead reads it and never changes it (the gate's leak finding); a team's one follows the one rule
 * (the owner, an admin, or someone who runs that team's level). Null when the change may go ahead.
 */
async function refuseTemplateChange(ctx: AuthContextWithRole, teamId: string | null): Promise<Response | null> {
  if (!teamId) return ctx.role === 'owner' || ctx.role === 'admin' ? null : forbidden();
  return refuseTeamOutsideClub(ctx, teamId);
}

/** The team a template names, for its audit row (null = every team). */
async function templateTeam(teamId: string | null) {
  return teamId ? getRepTeam(teamId) : null;
}

/** A group-limited member reaches a club-wide template or one of their groups' teams' — no other. */
async function refuseOutOfScope(ctx: AuthContextWithRole, teamId: string | null): Promise<Response | null> {
  const inScope = await teamIdsInScope(ctx);
  if (!inScope) return null;
  return !teamId || inScope.has(teamId) ? null : forbidden();
}

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

async function resolveTemplate(templateId: string, orgId: string) {
  const template = await getRepDocumentTemplateById(templateId);
  if (!template || template.orgId !== orgId) {
    return { error: NextResponse.json({ error: 'Template not found' }, { status: 404 }) };
  }
  return { template };
}

export const GET = withObservability(async (_req: Request,
  { params }: { params: Promise<{ templateId: string }> },) => {
  const { templateId } = await params;
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const resolved = await resolveTemplate(templateId, ctx!.org.id);
  if ('error' in resolved) return resolved.error!;
  const { template } = resolved;
  const outOfScope = await refuseOutOfScope(ctx!, template.teamId);
  if (outOfScope) return outOfScope;

  const { data, error } = await supabaseAdmin.storage
    .from('rep-team-documents')
    .createSignedUrl(template.storagePath, 3600);

  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'Failed to generate download link' }, { status: 500 });
  }

  const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString();
  return NextResponse.json({ url: data.signedUrl, expiresAt });
}, { route: '/api/admin/rep-teams/document-templates/[templateId]' });

export const PATCH = withObservability(async (req: Request,
  { params }: { params: Promise<{ templateId: string }> },) => {
  const { templateId } = await params;
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const resolved = await resolveTemplate(templateId, ctx!.org.id);
  if ('error' in resolved) return resolved.error!;

  const outOfScope = await refuseOutOfScope(ctx!, resolved.template.teamId);
  if (outOfScope) return outOfScope;
  const mayNot = await refuseTemplateChange(ctx!, resolved.template.teamId);
  if (mayNot) return mayNot;

  const body = await req.json();
  const fields: { isActive?: boolean; teamId?: string | null; validity?: DocumentValidity } = {};
  if (typeof body.isActive === 'boolean') fields.isActive = body.isActive;
  // Club Tier Stage 14 S4 (Ask 10 A): the club decides, per document, whether it is signed each season.
  if ('validity' in body) {
    if (!isDocumentValidity(body.validity)) {
      return NextResponse.json({ error: 'Choose whether it is signed each season or good until replaced.' }, { status: 400 });
    }
    fields.validity = body.validity;
  }
  // "Applies to" (Club Tier Stage 2, specimen 8's team picker): a team of THIS club, or null for
  // every team — checked exactly as the create checks it (B11 / J4-009).
  if ('teamId' in body) {
    const teamId = body.teamId === null || body.teamId === '' ? null
      : typeof body.teamId === 'string' ? body.teamId : undefined;
    if (teamId === undefined) return NextResponse.json({ error: 'Choose a team, or every team.' }, { status: 400 });
    // The new "applies to" must be a team they may change, or (owner and admin only) every team.
    const refused = await refuseTemplateChange(ctx!, teamId);
    if (refused) return refused;
    fields.teamId = teamId;
  }
  if (Object.keys(fields).length === 0) {
    return NextResponse.json({ error: 'isActive (boolean), teamId or validity is required' }, { status: 400 });
  }

  const updated = await updateRepDocumentTemplate(templateId, fields);
  await auditClubTeam(ctx!, await templateTeam(updated.teamId), 'club_team_template_changed', { template: updated.name });
  const { storagePath: _sp, ...rest } = updated;
  return NextResponse.json({ template: rest });
}, { route: '/api/admin/rep-teams/document-templates/[templateId]' });

export const DELETE = withObservability(async (_req: Request,
  { params }: { params: Promise<{ templateId: string }> },) => {
  const { templateId } = await params;
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  const resolved = await resolveTemplate(templateId, ctx!.org.id);
  if ('error' in resolved) return resolved.error!;
  const { template } = resolved;
  const outOfScope = await refuseOutOfScope(ctx!, template.teamId);
  if (outOfScope) return outOfScope;
  const mayNot = await refuseTemplateChange(ctx!, template.teamId);
  if (mayNot) return mayNot;

  await supabaseAdmin.storage.from('rep-team-documents').remove([template.storagePath]);
  await deleteRepDocumentTemplate(templateId);
  await auditClubTeam(ctx!, await templateTeam(template.teamId), 'club_team_template_removed', { template: template.name });

  return NextResponse.json({ ok: true });
}, { route: '/api/admin/rep-teams/document-templates/[templateId]' });
