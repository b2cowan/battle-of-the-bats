import { NextRequest, NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import type { OrgPdfSettings } from '@/lib/export/pdf';
import { resolveOrgPdfSettings } from '@/lib/export/resolve-pdf-settings';
import { captureAndJson, withObservability } from '@/lib/observability';
import { mergePdfSettings, pdfSettingsPatch, unchangedSince } from '@/lib/pdf-settings-save';

/**
 * GET /api/admin/org/pdf-settings
 * Two callers, two shapes (D4):
 * - Default: the RAW pdf_settings JSONB (or {}) — the settings form edits stored values, so
 *   it must never see derived ones (a resolved logo round-tripping through the form would be
 *   saved as if the admin had uploaded it).
 * - `?resolve=1`: `{ settings }` — the settings ADMIN paper is generated with: org-name
 *   header fallback, the org's uploaded logo derived into a print-ready data URL, FieldLogicHQ's
 *   own line always on. Export surfaces use this.
 * Any authenticated org member may read (styling-only, not sensitive); writes stay owner/admin.
 */
export const GET = withObservability(async (req: NextRequest) => {
  const orgSlug = req.nextUrl.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();

  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select('pdf_settings')
    .eq('id', ctx.org.id)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const stored = (data?.pdf_settings as Record<string, unknown> | null) ?? {};

  if (req.nextUrl.searchParams.get('resolve') === '1') {
    const settings = await resolveOrgPdfSettings({
      id: ctx.org.id,
      name: ctx.org.name,
      planId: ctx.org.planId,
      logoUrl: ctx.org.logoUrl ?? null,
      pdfSettings: stored,
    });
    return NextResponse.json({ settings });
  }

  // Raw for the form — the derived-logo cache is internal plumbing, not a stored setting.
  delete stored.logoDerived;
  return NextResponse.json(stored as Partial<OrgPdfSettings>);
}, { route: '/api/admin/org/pdf-settings' });

const SAVE_FAILED = 'Couldn’t save this. Please try again.';

/**
 * POST /api/admin/org/pdf-settings
 * Saves the part of the settings the request carries INTO what is stored (lib/pdf-settings-save.ts): the page saves one
 * row at a time, so a key left out is kept. Owner and admin only. Answers with the stored settings as the page reads them.
 */
export const POST = withObservability(async (req: NextRequest) => {
  const orgSlug = req.nextUrl.searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  if (ctx.role !== 'owner' && ctx.role !== 'admin') return forbidden();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const patch = pdfSettingsPatch(body);
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: 'There was nothing to save.' }, { status: 400 });
  }

  // Merged into what is stored, never over it. Two people saving at once: the write lands only if the settings still read as they
  // did here (`unchangedSince`), else it reads again and merges into theirs, so nobody's answer is put back.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error: readError } = await supabaseAdmin
      .from('organizations').select('pdf_settings').eq('id', ctx.org.id).single();
    if (readError) return captureAndJson(readError, { error: SAVE_FAILED }, 500);
    const stored = data?.pdf_settings as Record<string, unknown> | null;
    const next = mergePdfSettings(stored, patch);

    let write = supabaseAdmin.from('organizations').update({ pdf_settings: next }).eq('id', ctx.org.id);
    for (const [column, value] of unchangedSince(stored)) write = value === null ? write.is(column, null) : write.eq(column, value);
    const { data: landed, error } = await write.select('id');
    if (error) return captureAndJson(error, { error: SAVE_FAILED }, 500);
    if (landed?.length) {
      const settings = { ...next };
      delete settings.logoDerived;
      return NextResponse.json({ ok: true, settings });
    }
  }
  return NextResponse.json({ error: SAVE_FAILED }, { status: 409 });
}, { route: '/api/admin/org/pdf-settings' });
