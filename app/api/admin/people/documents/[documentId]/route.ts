import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { outOfScope, refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { inPeopleScope } from '@/lib/club-people-scope';
import { actorOf } from '@/lib/club-people-server';
import { deleteDocument, deleteDocumentFile, readDoc, updateDocumentDates } from '@/lib/club-people-documents-server';

/**
 * ONE DOCUMENT (Board Ready Stage 3, Session 2; ruling 5). PATCH changes its dates as they are edited (saves as it goes);
 * POST { action: 'delete_file' } deletes the saved file and keeps the record; DELETE deletes the document and its file. A
 * removal that fails is counted in the answer ("failed") so the screen says it, never swallowed (/legal B1). Dates: anyone who
 * opens People. Deleting a saved file, or a document, needs "Open saved files" AND no level limit (`gate.deletes`).
 * ⚖ A document is the PERSON's: one outside a level head's levels reads as gone for every method (Club seats Stage 3, ruling 2,
 * owner 2026-12-21). A level head changes dates and never deletes, even with Open saved files on.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ documentId: string }> };

/** The document's person is inside the member's scope, or the answer is "gone". Null = go on. */
async function scopeRefusal(gate: { ctx: { org: { id: string } }; scope: Parameters<typeof inPeopleScope>[0] }, documentId: string) {
  if (!gate.scope) return null;
  const doc = await readDoc(gate.ctx.org.id, documentId);
  return doc && inPeopleScope(gate.scope, doc.helper_id) ? null : outOfScope();
}

export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { documentId } = await params;
  const out0 = await scopeRefusal(gate, documentId);
  if (out0) return out0;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const has = (k: string) => Object.prototype.hasOwnProperty.call(b, k);
  const out = await updateDocumentDates(await actorOf(gate.ctx), documentId, {
    ...(has('receivedOn') ? { receivedOn: b.receivedOn } : {}),
    ...(has('expiresOn') ? { expiresOn: b.expiresOn } : {}),
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/people/documents/[documentId]' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { documentId } = await params;
  const out0 = await scopeRefusal(gate, documentId);
  if (out0) return out0;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  if (b.action !== 'delete_file') return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  // ⚖ A level head never deletes, even with Open saved files on: `gate.deletes` is false for them (the lib refuses with 'no_files').
  if (gate.scope) return scopedRefusal();
  const out = await deleteDocumentFile(await actorOf(gate.ctx), documentId, gate.deletes);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...out.value });
}, { route: '/api/admin/people/documents/[documentId]' });

export const DELETE = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { documentId } = await params;
  const out0 = await scopeRefusal(gate, documentId);
  if (out0) return out0;
  if (gate.scope) return scopedRefusal();
  const out = await deleteDocument(await actorOf(gate.ctx), documentId, gate.deletes);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...out.value });
}, { route: '/api/admin/people/documents/[documentId]' });
