import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized, forbidden } from '@/lib/api-auth';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability, captureAndJson } from '@/lib/observability';
import { hasOrgVenueLibrary } from '@/lib/plan-features';
import { canChangePermits, canSaveVenueLibrary, canOpenPermitDocument, canReadVenueLibrary } from '@/lib/venue-library';
import { canMoveClubMoney } from '@/lib/member-access';
import { PERMIT_WORDS as W } from '@/lib/permit-words';
import { isUuid } from '@/lib/utils';
import { checkDocumentUpload } from '@/lib/document-upload';
import { permitChangeOutsideGroups, permitFileOutsideGroups, PERMIT_OUTSIDE_GROUPS_WORDS } from '@/lib/permit-group-scope';

// ---------------------------------------------------------------------------
// A PERMIT'S DOCUMENT — the issuer's copy, kept with the permit (Club Tier Stage 10a; hub specimen 2: "Document — its name
// and size, opened by the signed link, replaced by a new upload").
//
// GET  ?orgSlug=&id=<permit>        — { url }: a ONE-HOUR signed link to read it. The storage path is never sent.
// POST ?orgSlug=&id=<permit>        — multipart `file`: PDF, JPEG, PNG or Word .docx, 10 MB at most. Replaces the one there (the old
//                                     file is removed once the new one is recorded).
//
// The private `org-permit-documents` bucket was made by mig 322 (never in the dashboard), with NO storage policies: this
// route reads and writes it with the service role, as `rep-team-documents` is used. Path:
// `${org.id}/permits/${permitId}/${uuid}-${name}`.
// WHO: the Venue library's savers and the seats that hold the club's money open it (a coach never does, and nor does a
// scorekeeper or a tournament-staff reader of the library: the file may state the fee their screens hide); its savers replace it.
// A member limited to some team groups opens their groups' teams' and the whole club's permits' files, and replaces only
// their groups' teams' (leftover calls 1 + 2, owner 2026-11-19; `lib/permit-group-scope.ts`).
// ---------------------------------------------------------------------------

const BUCKET = 'org-permit-documents';
const PERMIT_FILE_TYPE_REFUSAL = 'Upload a PDF, JPG, PNG or Word file.';
const MAX_SIZE = 10 * 1024 * 1024;

const refusal = (status: number, code: string, error: string) => NextResponse.json({ error, code }, { status });

type Gate =
  | { error: Response }
  | { ctx: NonNullable<Awaited<ReturnType<typeof getAuthContextWithRole>>>; permit: Permit };
type Permit = { id: string; org_id: string; document_path: string | null; held_for_team_id: string | null };

async function gate(req: Request): Promise<Gate> {
  const params = new URL(req.url).searchParams;
  const ctx = await getAuthContextWithRole({ orgSlug: params.get('orgSlug') ?? undefined, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (!hasOrgVenueLibrary(ctx.org.planId)) return { error: refusal(403, 'plan_lacks_permits', W.planLocked) };
  // The permits' readers only (trust close-out 2): a coach, a scorekeeper, staff and a registrar are refused before the
  // permit is even looked up. The GET's own check below is the same set today; it stays as the file's rule.
  if (!canReadVenueLibrary(ctx, ctx.org)) return { error: forbidden() };
  const id = params.get('id') ?? '';
  if (!isUuid(id)) return { error: refusal(404, 'permit_not_found', 'That permit isn’t there any more. Reload the page.') };
  // The tenant wall (supabaseAdmin bypasses row security).
  const { data: permit, error } = await supabaseAdmin.from('org_permits')
    .select('id, org_id, document_path, held_for_team_id').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!permit || permit.org_id !== ctx.org.id) return { error: refusal(404, 'permit_not_found', 'That permit isn’t there any more. Reload the page.') };
  return { ctx, permit: permit as Permit };
}

export const GET = withObservability(async (req: Request) => {
  try {
    const g = await gate(req);
    if ('error' in g) return g.error;
    if (!canOpenPermitDocument(canSaveVenueLibrary(g.ctx.role, g.ctx.capabilities), canMoveClubMoney(g.ctx, g.ctx.org))) return forbidden();
    // A member limited to some team groups opens only their groups' teams' and the whole club's permits (leftover call 2).
    if (await permitFileOutsideGroups(g.ctx, g.ctx.org.id, g.permit.held_for_team_id)) return forbidden();
    if (!g.permit.document_path) return refusal(404, 'no_document', 'This permit has no document.');
    const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrl(g.permit.document_path, 3600);
    if (error || !data?.signedUrl) return refusal(502, 'document_unavailable', 'The document couldn’t be opened just now. Try again.');
    return NextResponse.json({ url: data.signedUrl });
  } catch (err) {
    return captureAndJson(err, { error: 'The document couldn’t be opened just now. Try again.', code: 'document_failed' }, 500);
  }
}, { route: '/api/admin/org/permits/document' });

export const POST = withObservability(async (req: Request) => {
  try {
    const g = await gate(req);
    if ('error' in g) return g.error;
    // ⚖ S6·5 (owner 2026-11-30): only an owner or an admin changes a permit, its file included.
    // ⚖ Club seats Stage 3, ruling 13 (owner 2026-12-21): the Fields and permits switch's holder changes permits too.
    if (!canChangePermits(g.ctx)) {
      return refusal(403, 'no_venue_permission', 'Your role can’t change the club’s permits. Ask your club’s owner or an admin.');
    }
    // Replacing the file changes the permit: the save's team-group rule (leftover call 1; the whole club's is outside a limit).
    if (await permitChangeOutsideGroups(g.ctx, g.ctx.org.id, [g.permit.held_for_team_id])) {
      return refusal(403, 'permit_team_group', PERMIT_OUTSIDE_GROUPS_WORDS);
    }
    // Refused before the body is read: an upload past the limit (with the form's own few bytes) never fills the server.
    if (Number(req.headers.get('content-length') ?? 0) > MAX_SIZE + 64 * 1024) {
      return refusal(413, 'file_size', 'The file is over 10 MB. Upload a smaller copy.');
    }
    let form: FormData;
    try { form = await req.formData(); } catch { return refusal(400, 'bad_upload', 'That upload didn’t arrive whole. Try again.'); }
    const file = form.get('file');
    if (!(file instanceof File)) return refusal(400, 'no_file', 'Choose the permit’s file to upload.');
    if (file.size > MAX_SIZE) return refusal(400, 'file_size', 'The file is over 10 MB. Upload a smaller copy.');
    // ⚖ Leftover call 10 (owner 2026-11-19; trust call 6's checker): the type is read from the file's own bytes, never the
    // browser's claim, and is the type it is stored and served with; the key and the shown name are cleaned. A permit takes
    // the checker's four types: PDF, JPEG, PNG and, since the owner's yes 2026-11-19 (P8b; mig 507 lets the bucket hold
    // it), a Word .docx, which the window's Open downloads rather than shows.
    const bytes = await file.arrayBuffer();
    const checked = checkDocumentUpload(bytes, file.name);
    if (!checked) return refusal(400, 'file_type', PERMIT_FILE_TYPE_REFUSAL);

    const path = `${g.ctx.org.id}/permits/${g.permit.id}/${crypto.randomUUID()}-${checked.storedName}`;
    const { error: upErr } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: checked.contentType });
    if (upErr) return refusal(502, 'upload_failed', 'The document couldn’t be saved just now. Try again.');
    const addedAt = new Date().toISOString();
    const { data: took, error } = await supabaseAdmin.from('org_permits').update({
      document_path: path, document_name: checked.displayName, document_size: file.size, document_type: checked.contentType,
      document_added_at: addedAt, updated_at: addedAt, updated_by: g.ctx.user.id,
    }).eq('id', g.permit.id).eq('org_id', g.ctx.org.id).select('id');
    if (error || !took?.length) {
      // The row didn't take it (or the permit went meanwhile): the new file is an orphan — take it back.
      await supabaseAdmin.storage.from(BUCKET).remove([path]);
      if (error) throw error;
      return refusal(404, 'permit_not_found', 'That permit isn’t there any more. Reload the page.');
    }
    if (g.permit.document_path) {
      const { error: rmErr } = await supabaseAdmin.storage.from(BUCKET).remove([g.permit.document_path]);
      if (rmErr) console.error('[permits] the replaced document stayed behind:', rmErr);
    }
    return NextResponse.json({ success: true, document: { name: checked.displayName, size: file.size, addedAt, type: checked.contentType } });
  } catch (err) {
    return captureAndJson(err, { error: 'The document couldn’t be saved just now. Try again.', code: 'document_failed' }, 500);
  }
}, { route: '/api/admin/org/permits/document' });
