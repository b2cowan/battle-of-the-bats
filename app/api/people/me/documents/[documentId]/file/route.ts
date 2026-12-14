import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { openOwnDocumentFile } from '@/lib/club-people-own-server';
import { YOURS } from '@/lib/club-people-reminder-words';

/**
 * "Open" on Your documents (Board Ready Stage 3, Session 3; ruling 12): a signed-in person's OWN saved file, never anyone
 * else's. Written on the club's Audit log first, like any open; no line, no link. POST → { url } (a one-hour download link).
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ documentId: string }> };

export const POST = withObservability(async (_req: Request, { params }: Ctx) => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user) return NextResponse.json({ error: YOURS.loadFailed, code: 'signed_out' }, { status: 401 });
  const { documentId } = await params;
  const url = await openOwnDocumentFile(user.id, documentId);
  if (url === 'unrecorded') return NextResponse.json({ error: YOURS.notRecorded, code: 'unrecorded' }, { status: 503 });
  if (!url) return NextResponse.json({ error: YOURS.openFailed, code: 'not_found' }, { status: 404 });
  return NextResponse.json({ url }, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/people/me/documents/[documentId]/file' });
