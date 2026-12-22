import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { refuseCode, requirePeople, scopedRefusal } from '@/lib/club-people-auth';
import { actorOf, joinPeople, notSamePerson, readDuplicates, undoJoin } from '@/lib/club-people-server';

/**
 * PEOPLE › DUPLICATES (Board Ready Stage 3, ruling 1). A close name is a question, never a fact. GET lists the open
 * questions; POST answers one: { action: 'join', keepId, otherId } ("Join as one person"), { action: 'not_same', aId, bId }
 * ("Not the same person"), or { action: 'undo', keepId, otherId } (Undo after joining — exact: it takes back only that join, never a
 * later one). A pair no longer asked about answers 409. Anyone who opens People.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  // ⚖ Duplicates are the whole club's register: closed to a level head (Club seats Stage 3, ruling 2, owner 2026-12-21).
  if (gate.scope) return scopedRefusal();
  const pairs = await readDuplicates(gate.ctx.org.id);
  return NextResponse.json({ pairs });
}, { route: '/api/admin/people/duplicates' });

export const POST = withObservability(async (req: Request) => {
  const gate = await requirePeople(req);
  if ('failure' in gate) return gate.failure;
  if (gate.scope) return scopedRefusal(); // ⚖ see GET (Club seats Stage 3, ruling 2)
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;
  const id = (k: string) => (typeof b[k] === 'string' ? (b[k] as string) : '');
  const actor = await actorOf(gate.ctx);
  const out = b.action === 'join' ? await joinPeople(actor, id('keepId'), id('otherId'))
    : b.action === 'not_same' ? await notSamePerson(actor, id('aId'), id('bId'))
    : b.action === 'undo' ? await undoJoin(actor, id('keepId'), id('otherId'))
    : null;
  if (!out) return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  if (!out.ok) return refuseCode(out);
  return NextResponse.json({ ok: true, ...(out.value ?? {}) });
}, { route: '/api/admin/people/duplicates' });
