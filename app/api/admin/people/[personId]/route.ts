import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople } from '@/lib/club-people-auth';
import { actorOf, addRole, readPerson } from '@/lib/club-people-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';

/**
 * ONE PERSON (Board Ready Stage 3, Session 1; drawing tabs 3 and 9). GET is their page (a joined row answers with the row it
 * was joined into); POST is "＋ Add a role" (ruling 16). Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ personId: string }> };

export const GET = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  const read = await readPerson(gate.ctx.org, personId);
  if (!read) return NextResponse.json({ error: W.person.notFound, code: 'gone' }, { status: 404 });
  return NextResponse.json(read);
}, { route: '/api/admin/people/[personId]' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : null);
  const out = await addRole(await actorOf(gate.ctx), personId, {
    roleNameId: str('roleNameId'), newRoleName: str('newRoleName'), where: str('where'), endsWithSeason: b.endsWithSeason !== false,
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people/[personId]' });
