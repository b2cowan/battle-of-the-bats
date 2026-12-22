import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople } from '@/lib/club-people-auth';
import { actorOf, addPerson, readPeople } from '@/lib/club-people-server';

/**
 * PEOPLE — THE LIST, AND ADD A PERSON (Board Ready Stage 3, Session 1; rulings 1, 15, 16). GET brings People up to date with
 * the club's seats and lists everyone; POST adds a person with a role the club names, or adds the role to the person whose
 * address it already holds. Anyone who opens People (ruling 2).
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  return NextResponse.json(await readPeople(gate.ctx.org));
}, { route: '/api/admin/people' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : undefined);
  const out = await addPerson(await actorOf(gate.ctx), {
    first: str('first'), last: str('last'), email: str('email'), under18: b.under18 === true, roleNameId: str('roleNameId') ?? null,
    newRoleName: str('newRoleName') ?? null, where: str('where') ?? null, endsWithSeason: b.endsWithSeason !== false,
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people' });
