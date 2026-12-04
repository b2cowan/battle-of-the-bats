import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { hasCapability } from '@/lib/roles';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { getRepDocumentTemplates, createRepDocumentTemplate } from '@/lib/db';
import { supabaseAdmin } from '@/lib/supabase-admin';
import type { RepDocumentType } from '@/lib/types';
import { withObservability } from '@/lib/observability';
import { refuseTeamOutsideClub, teamIdsInScope } from '@/lib/club-team-route';
import { auditClubTeam } from '@/lib/club-team-audit';
import { getRepTeam } from '@/lib/db';
import { DOCUMENT_TYPE_ORDER, isDocumentValidity } from '@/lib/forms-coverage';
import { checkDocumentUpload, DOCUMENT_TYPE_REFUSAL } from '@/lib/document-upload';

const MAX_SIZE = 10 * 1024 * 1024;

function gate(ctx: Awaited<ReturnType<typeof getAuthContextWithRole>>) {
  if (!ctx) return unauthorized();
  if (!hasCapability(ctx.role, ctx.capabilities, 'module_rep_teams')) return forbidden();
  if (!hasModuleEntitlement(ctx.org, 'module_rep_teams')) return forbidden();
  return null;
}

export const GET = withObservability(async (_req: Request,) => {
  const orgSlug = new URL(_req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  // A member limited to team groups sees the club-wide templates and those of the teams in their
  // groups — never another group's team forms (Club Tier Stage 2, B11).
  const [templates, inScope] = await Promise.all([getRepDocumentTemplates(ctx!.org.id), teamIdsInScope(ctx!)]);
  const withoutPaths = templates
    .filter(t => !inScope || !t.teamId || inScope.has(t.teamId))
    .map(({ storagePath: _sp, ...rest }) => rest);
  return NextResponse.json({ templates: withoutPaths });
}, { route: '/api/admin/rep-teams/document-templates' });

export const POST = withObservability(async (req: Request,) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  const err = gate(ctx);
  if (err) return err;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid multipart form data' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  const name = (formData.get('name') as string | null)?.trim();
  const documentType = formData.get('documentType') as string | null;
  const teamId = (formData.get('teamId') as string | null) || null;
  // Club Tier Stage 14 S4 (Ask 10 A): signed each season, or good until replaced. Absent = the type's default.
  const validityRaw = (formData.get('validity') as string | null) || null;
  if (validityRaw !== null && !isDocumentValidity(validityRaw)) {
    return NextResponse.json({ error: 'Choose whether it is signed each season or good until replaced.' }, { status: 400 });
  }

  if (!file) return NextResponse.json({ error: 'file is required' }, { status: 400 });
  if (!name) return NextResponse.json({ error: 'name is required' }, { status: 400 });
  if (!documentType || !DOCUMENT_TYPE_ORDER.includes(documentType as RepDocumentType)) {
    return NextResponse.json({ error: 'Invalid documentType' }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File exceeds 10 MB limit' }, { status: 400 });
  }
  // The team it applies to must be ONE OF THIS CLUB'S (Club Tier B11 / J4-009) — this wrote any id it
  // was handed, another club's team included — and one the member may change (the one rule, Team Structure Stage 2a: the
  // owner, an admin, or someone who runs the team's level). A CLUB-WIDE template stays the owner's and an admin's.
  if (teamId) {
    const refused = await refuseTeamOutsideClub(ctx!, teamId);
    if (refused) return refused;
  } else if (ctx!.role !== 'owner' && ctx!.role !== 'admin') {
    return forbidden();
  }

  // Trust close-out 6: the type is what the bytes are, never the browser's claim; the key carries a cleaned name.
  const bytes = await file.arrayBuffer();
  const upload = checkDocumentUpload(bytes, file.name);
  if (!upload) {
    return NextResponse.json({ error: DOCUMENT_TYPE_REFUSAL }, { status: 400 });
  }
  const scope = teamId ? `teams/${teamId}` : 'org-wide';
  const storagePath = `${ctx!.org.id}/templates/${scope}/${crypto.randomUUID()}-${upload.storedName}`;

  const { error: storageError } = await supabaseAdmin.storage
    .from('rep-team-documents')
    .upload(storagePath, bytes, { contentType: upload.contentType });

  if (storageError) {
    return NextResponse.json({ error: 'Storage upload failed' }, { status: 500 });
  }

  const template = await createRepDocumentTemplate({
    orgId: ctx!.org.id,
    teamId: teamId || null,
    name,
    documentType: documentType as RepDocumentType,
    storagePath,
    fileName: upload.displayName,
    fileSize: file.size,
    validity: validityRaw ?? undefined,
    publishedBy: ctx!.user.id,
  });

  const team = teamId ? await getRepTeam(teamId) : null;
  await auditClubTeam(ctx!, team, 'club_team_template_added', { template: name });
  const { storagePath: _sp, ...rest } = template;
  return NextResponse.json({ template: rest }, { status: 201 });
}, { route: '/api/admin/rep-teams/document-templates' });
