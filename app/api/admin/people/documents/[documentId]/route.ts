import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople } from '@/lib/club-people-auth';
import { actorOf } from '@/lib/club-people-server';
import { deleteDocument, deleteDocumentFile, updateDocumentDates } from '@/lib/club-people-documents-server';

/**
 * ONE DOCUMENT (Board Ready Stage 3, Session 2; ruling 5). PATCH changes its dates as they are edited (saves as it goes);
 * POST { action: 'delete_file' } deletes the saved file and keeps the record; DELETE deletes the document and its file. A
 * removal that fails is counted in the answer ("failed") so the screen says it, never swallowed (/legal B1). Dates: anyone who
 * opens People. Deleting a saved file, or a document that holds one, also needs "Open saved files" (403 no_files).
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ documentId: string }> };

export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { documentId } = await params;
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
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  if (b.action !== 'delete_file') return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  const out = await deleteDocumentFile(await actorOf(gate.ctx), documentId, gate.files);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...out.value });
}, { route: '/api/admin/people/documents/[documentId]' });

export const DELETE = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { documentId } = await params;
  const out = await deleteDocument(await actorOf(gate.ctx), documentId, gate.files);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...out.value });
}, { route: '/api/admin/people/documents/[documentId]' });
