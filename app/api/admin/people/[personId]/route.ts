import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { outOfScope, refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { inPeopleScope, whereInScope } from '@/lib/club-people-scope';
import { actorOf, addRole, readPerson, setPersonReminders, setPersonUnder18 } from '@/lib/club-people-server';
import { PEOPLE_WORDS as W } from '@/lib/club-people-words';
import { deletePerson, liveRoleEnds } from '@/lib/club-people-documents-server';

/**
 * ONE PERSON (Board Ready Stage 3, Session 1; drawing tabs 3 and 9). GET is their page (a joined row answers with the row it
 * was joined into); POST is "＋ Add a role" (ruling 16); DELETE removes the person and every file (ruling 9), refused while a
 * role is live (the answer names where each ends). DELETE needs People AND "Open saved files" (it deletes the files); the rest
 * is anyone who opens People.
 */
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ personId: string }> };

export const GET = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  // ⚖ A person outside a level head's levels reads as gone (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  const read = await readPerson(gate.ctx.org, personId);
  if (!read) return NextResponse.json({ error: W.person.notFound, code: 'gone' }, { status: 404 });
  // The answer also carries the whole list; a level head's carries only their levels' coaches, and no club-wide duplicate count.
  const scoped = gate.scope
    ? { people: read.people.filter(p => inPeopleScope(gate.scope, p.id)), duplicates: 0, where: whereInScope(gate.scope, read.where) }
    : {};
  // `canOpenFiles` lets the page hide "Delete this person" from someone who may not (the DELETE below refuses them too);
  // `canDelete` and `scoped` hide Delete file / Delete person / the club-wide writes from a level head.
  return NextResponse.json({ ...read, ...scoped, canOpenFiles: gate.files, canDelete: gate.deletes, scoped: !!gate.scope });
}, { route: '/api/admin/people/[personId]' });

export const POST = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Adding a role is club-wide: a level head never does (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  const { personId } = await params;
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : null);
  const out = await addRole(await actorOf(gate.ctx), personId, {
    roleNameId: str('roleNameId'), newRoleName: str('newRoleName'), where: str('where'), endsWithSeason: b.endsWithSeason !== false,
  });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value, { status: 201 });
}, { route: '/api/admin/people/[personId]' });

/** "Send {name} reminders" (Session 3, ruling 10): { remindersOn: boolean }; or "Under 18" (mig 670): { under18: boolean, email? }. */
export const PATCH = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  const { personId } = await params;
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  // ⚖ A level head turns a person's reminders on or off and nothing else: "Under 18" changes a record and its address
  // (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope && typeof b.remindersOn !== 'boolean') return scopedRefusal();
  // "Under 18" (mig 670): { under18: boolean, email? } — unticking needs the person's own address.
  if (typeof b.under18 === 'boolean' && !gate.scope) {
    const out = await setPersonUnder18(await actorOf(gate.ctx), personId, b.under18, typeof b.email === 'string' ? b.email : null);
    if (!out.ok) return refuseCode(out);
    return NextResponse.json(out.value);
  }
  if (typeof b.remindersOn !== 'boolean') return refuseCode({ status: 400, code: 'bad_setting' });
  const out = await setPersonReminders(await actorOf(gate.ctx), personId, b.remindersOn);
  if (!out.ok) return refuseCode(out);
  return NextResponse.json(out.value);
}, { route: '/api/admin/people/[personId]' });

export const DELETE = withObservability(async (req: Request, { params }: Ctx) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // Deleting a person deletes their saved files, so it needs "Open saved files" as well as People (walk §675, call 5).
  // ⚖ A level head never deletes, even with Open saved files on (`gate.deletes`; Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  if (!gate.deletes) return NextResponse.json({ error: W.person.deleteNeedsFiles, code: 'no_files' }, { status: 403 });
  const { personId } = await params;
  if (!inPeopleScope(gate.scope, personId)) return outOfScope();
  const live = await liveRoleEnds(gate.ctx.org, personId);
  if (!live) return NextResponse.json({ error: W.say.gone, code: 'gone' }, { status: 404 });
  if (live.ends.length > 0) return NextResponse.json({ error: W.person.deleteBlocked(live.name, live.ends), code: 'live_role' }, { status: 409 });
  const out = await deletePerson(gate.ctx.org, await actorOf(gate.ctx), personId);
  if (!out.ok) return out.code === 'live_role'
    ? NextResponse.json({ error: W.person.deleteBlocked(live.name, live.ends), code: 'live_role' }, { status: 409 })
    : refuseCode(out);
  return NextResponse.json({ name: live.name, failed: out.value.failed });
}, { route: '/api/admin/people/[personId]' });
