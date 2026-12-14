import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople } from '@/lib/club-people-auth';
import { actorOf, addRole, readPerson, setPersonReminders } from '@/lib/club-people-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { deletePerson, liveRoleEnds } from '@/lib/club-people-documents-server';

/**
 * ONE PERSON (Board Ready Stage 3, Session 1; drawing tabs 3 and 9). GET is their page (a joined row answers with the row it
 * was joined into); POST is "＋ Add a role" (ruling 16); DELETE removes the person and every file (ruling 9), refused while a
 * role is live (the answer names where each ends). Anyone who opens People.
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

/** "Send {name} reminders" (Session 3, ruling 10): { remindersOn: boolean }. */
export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  if (typeof b.remindersOn !== 'boolean') return refuseCode({ status: 400, code: 'bad_setting' });
  const out = await setPersonReminders(await actorOf(gate.ctx), personId, b.remindersOn);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value);
}, { route: '/api/admin/people/[personId]' });

export const DELETE = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  const live = await liveRoleEnds(gate.ctx.org, personId);
  if (!live) return NextResponse.json({ error: W.say.gone, code: 'gone' }, { status: 404 });
  if (live.ends.length > 0) return NextResponse.json({ error: W.person.deleteBlocked(live.name, live.ends), code: 'live_role' }, { status: 409 });
  const out = await deletePerson(gate.ctx.org, await actorOf(gate.ctx), personId);
  if (!out.ok) return out.code === 'live_role'
    ? NextResponse.json({ error: W.person.deleteBlocked(live.name, live.ends), code: 'live_role' }, { status: 409 })
    : refuseCode(out);
  return NextResponse.json({ name: live.name, failed: out.value.failed });
}, { route: '/api/admin/people/[personId]' });
