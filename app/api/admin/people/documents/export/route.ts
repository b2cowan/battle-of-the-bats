import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { actorOf } from '@/lib/club-people-server';
import { recordDocumentsExport } from '@/lib/club-people-documents-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';

/**
 * LOG THE DOCUMENTS EXPORT (Board Ready Stage 3, Session 2; ruling 8, /legal B4). The list is built in the browser from what
 * the page already holds (names, document names and dates; no file, no address). This writes the Audit log line FIRST; the
 * page makes no file unless it answers 200. Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const b = (await req.json().catch(() => null) ?? {}) as { rows?: unknown };
  const rows = typeof b.rows === 'number' && Number.isFinite(b.rows) ? Math.max(0, Math.min(100000, Math.floor(b.rows))) : 0;
  if (!(await recordDocumentsExport(await actorOf(gate.ctx), rows))) {
    return NextResponse.json({ error: W.docs.exportUnrecorded, code: 'unrecorded' }, { status: 503 });
  }
  return NextResponse.json({ ok: true });
}, { route: '/api/admin/people/documents/export' });
