import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { requireEvents } from '@/lib/club-events-auth';
import { readsEventHealth } from '@/lib/club-events-place';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { changeCampStaffSessions, removeCampStaff, resendCampInvite } from '@/lib/club-camp-staff-server';
import { actorOf } from '@/lib/club-people-server';
import { TOO_MANY } from '@/lib/public-form-throttle';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { STAFF_WORDS as S } from '@/lib/club-camp-staff-words';
import type { ClubEvent } from '@/lib/club-events';

/**
 * ONE INSTRUCTOR OR HELPER LINE ON A CAMP (Board Ready Stage 7 Session 5). Anyone who opens Events.
 * PATCH { act: 'sessions', sessionIds } — change the sessions; { act: 'send_again' } — a fresh 7-day invite (three an hour a line).
 * DELETE — Remove: an instructor's camp access ends at once; nobody is signed out (C23 as changed 2026-12-21).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; staffId: string }> };
const resendLimiter = new FixedWindowRateLimiter(60 * 60 * 1000, 3);
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

type Ctx = Exclude<Awaited<ReturnType<typeof requireEvents>>, { failure: Response }>['ctx'];
async function lineOf(req: Request, params: Params['params']): Promise<{ failure: Response } | { ctx: Ctx; event: ClubEvent; staffId: string }> {
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const { eventId, staffId } = await params;
  if (!isUuid(eventId) || !isUuid(staffId)) return { failure: notFound() };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event || !isCampKind(event.kind)) return { failure: notFound() };
  return { ctx: gate.ctx, event, staffId };
}

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await lineOf(req, params);
    if ('failure' in at) return at.failure;
    const body = await req.json().catch(() => null) as { act?: unknown; sessionIds?: unknown } | null;
    // Giving an instructor more sessions, or their invite again, needs a health reader (owner ruling 2026-12-23).
    const actor = { ...(await actorOf(at.ctx)), readsHealth: readsEventHealth({ role: at.ctx.role, capabilities: at.ctx.capabilities }, at.ctx.org) };
    if (body?.act === 'sessions') {
      const ids = Array.isArray(body.sessionIds) ? body.sessionIds.filter((x): x is string => typeof x === 'string').slice(0, 60) : [];
      const r = await changeCampStaffSessions(actor, at.event, at.staffId, ids);
      return r.ok ? NextResponse.json(r.value) : NextResponse.json({ error: r.error }, { status: r.status });
    }
    if (body?.act === 'send_again') {
      if (!resendLimiter.take(at.staffId)) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
      const r = await resendCampInvite(actor, { id: at.ctx.org.id, name: at.ctx.org.name }, at.event, at.staffId);
      return r.ok ? NextResponse.json(r.value) : NextResponse.json({ error: r.error }, { status: r.status });
    }
    return NextResponse.json({ error: S.say.failed }, { status: 400 });
  } catch (err) {
    return captureAndJson(err, { error: S.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-staff/[staffId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await lineOf(req, params);
    if ('failure' in at) return at.failure;
    const r = await removeCampStaff(await actorOf(at.ctx), at.event, at.staffId);
    return r.ok ? NextResponse.json(r.value) : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: S.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-staff/[staffId]' });
