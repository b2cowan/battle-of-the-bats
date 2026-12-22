import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { outOfScope, requirePeople } from '@/lib/club-people-auth';
import { inPeopleScope } from '@/lib/club-people-scope';
import { actorOf } from '@/lib/club-people-server';
import { personHeldPage } from '@/lib/club-people-documents-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';

/**
 * WHAT THE CLUB HOLDS ABOUT {NAME} (Board Ready Stage 3, Session 2; ruling 9, /legal B4): one printable page, opened in its own
 * tab, listing the record, its roles and every document with its dates and who recorded it. Never a file or a file name.
 * The Audit log line is written first: no line, no page. Never cached. Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request, { params }: { params: Promise<{ personId: string }> }) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  // ⚖ Outside a level head's levels the page reads as gone, and no Audit log line is written (Club seats Stage 3, ruling 2).
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  const page = await personHeldPage(gate.ctx.org, gate.ctx.org.name, await actorOf(gate.ctx), personId);
  if (page === null) return NextResponse.json({ error: W.person.notFound, code: 'gone' }, { status: 404 });
  if (page === 'unrecorded') return NextResponse.json({ error: W.person.heldUnrecorded, code: 'unrecorded' }, { status: 503 });
  return new NextResponse(page, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
}, { route: '/api/admin/people/[personId]/held' });
