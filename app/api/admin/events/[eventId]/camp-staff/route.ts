import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { addCampStaff, readCampStaff, type AddStaffInput } from '@/lib/club-camp-staff-server';
import { actorOf } from '@/lib/club-people-server';
import { readsEventHealth } from '@/lib/club-events-place';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { STAFF_WORDS as S } from '@/lib/club-camp-staff-words';

/**
 * A CAMP'S INSTRUCTORS AND HELPERS (Board Ready Stage 7 Session 5; drawing tab 8, C12a, C12b, C19). Anyone who opens Events;
 * an INSTRUCTOR is added only by staff who may read event health answers (owner ruling 2026-12-23, `readsEventHealth`).
 * GET — the lines, the People the window picks from, and C19's count of health answers no instructor may see.
 * POST { kind, personId? | add?, sessionIds } — put a person on the camp; an instructor is invited by one email.
 * Reaches the held doors only (`club-camp-staff-server.ts`, every export behind `campsOpen()`).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  try {
    const gate = await requireEvents(req);
    if ('failure' in gate) return gate.failure;
    const { eventId } = await params;
    if (!isUuid(eventId)) return notFound();
    const event = await readClubEvent(gate.ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind)) return notFound();
    const read = await readCampStaff(gate.ctx.org.id, event, readsEventHealth({ role: gate.ctx.role, capabilities: gate.ctx.capabilities }, gate.ctx.org));
    if (!read) return notFound();
    return NextResponse.json(read, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-staff' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const gate = await requireEvents(req);
    if ('failure' in gate) return gate.failure;
    const { eventId } = await params;
    if (!isUuid(eventId)) return notFound();
    const event = await readClubEvent(gate.ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind)) return notFound();
    const body = await req.json().catch(() => null) as Partial<AddStaffInput> | null;
    if (!body) return NextResponse.json({ error: S.say.failed }, { status: 400 });
    const actor = { ...(await actorOf(gate.ctx)), readsHealth: readsEventHealth({ role: gate.ctx.role, capabilities: gate.ctx.capabilities }, gate.ctx.org) };
    const r = await addCampStaff(actor, { id: gate.ctx.org.id, name: gate.ctx.org.name }, event, {
      kind: body.kind as AddStaffInput['kind'],
      personId: typeof body.personId === 'string' ? body.personId : null,
      add: body.add && typeof body.add === 'object' ? {
        first: typeof body.add.first === 'string' ? body.add.first : '', last: typeof body.add.last === 'string' ? body.add.last : '',
        email: typeof body.add.email === 'string' ? body.add.email : '', under18: body.add.under18 === true,
      } : null,
      sessionIds: Array.isArray(body.sessionIds) ? body.sessionIds.filter((x): x is string => typeof x === 'string').slice(0, 60) : [],
    });
    return r.ok ? NextResponse.json(r.value, { status: 201 }) : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: S.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-staff' });
