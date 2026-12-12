import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { actorOf } from '@/lib/club-people-server';
import { openDocumentFile } from '@/lib/club-people-documents-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';

/**
 * OPEN A SAVED FILE (Board Ready Stage 3, Session 2; ruling 2, /legal B4 and B6). ONLY a member who holds "Open saved files"
 * (the owner and admins, and anyone the club named). The open is written on the owner's Audit log FIRST: no line, no link, and
 * the answer says so ('unrecorded'). The link is a one-hour download link. No staff screen of FieldLogicHQ reaches this.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ documentId: string }> };

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  if (!gate.files) return NextResponse.json({ error: W.docs.openFailed, code: 'no_files' }, { status: 403 });
  const { documentId } = await params;
  const url = await openDocumentFile(await actorOf(gate.ctx), documentId);
  if (url === 'unrecorded') return NextResponse.json({ error: W.docs.notRecorded, code: 'unrecorded' }, { status: 503 });
  if (!url) return NextResponse.json({ error: W.docs.openFailed, code: 'doc_gone' }, { status: 404 });
  return NextResponse.json({ url });
}, { route: '/api/admin/people/documents/[documentId]/file' });
