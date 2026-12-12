import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { requirePeople } from '@/lib/club-people-auth';
import { readDocumentsTab } from '@/lib/club-people-documents-server';

/**
 * PEOPLE › DOCUMENTS (Board Ready Stage 3, Session 2; ruling 8). The club's list: every person helping now who needs a
 * document or holds one, with its status from dates. No file, no address, no file name: a list for chasing, not a record.
 * Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  return NextResponse.json(await readDocumentsTab(gate.ctx.org));
}, { route: '/api/admin/people/documents' });
