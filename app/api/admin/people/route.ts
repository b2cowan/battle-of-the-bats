import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { inPeopleScope, whereInScope } from '@/lib/club-people-scope';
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
  const read = await readPeople(gate.ctx.org);
  // ⚖ A level head reads THEIR LEVELS' coaches only (Club seats Stage 3, ruling 2, owner 2026-12-21). The count of close names
  // is club-wide, so it is not theirs to read: Duplicates is closed to them (`scopedRefusal`).
  if (!gate.scope) return NextResponse.json(read);
  return NextResponse.json({
    ...read, people: read.people.filter(p => inPeopleScope(gate.scope, p.id)), duplicates: 0, where: whereInScope(gate.scope, read.where),
  });
}, { route: '/api/admin/people' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Adding a person is club-wide (Club seats Stage 3, ruling 2, owner 2026-12-21): a level head never does.
  if (gate.scope) return scopedRefusal();
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : undefined);
  const out = await addPerson(await actorOf(gate.ctx), {
    first: str('first'), last: str('last'), email: str('email'), under18: b.under18 === true, roleNameId: str('roleNameId') ?? null,
    newRoleName: str('newRoleName') ?? null, where: str('where') ?? null, endsWithSeason: b.endsWithSeason !== false,
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people' });
