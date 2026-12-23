import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { readCampReminder, sendCampRestReminder } from '@/lib/club-camp-reminder-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { ClubEvent } from '@/lib/club-events';

/**
 * C21 — SEND A REMINDER (Board Ready Stage 7 Session 5, second half). Anyone who opens Events, as every camp money press.
 * GET  — { open, families, lastOn }: whether the camp is inside its reminder window (7 days before the rest-due day until it
 *        starts), the families with an accepted child still owing, and the day the last reminder went.
 * POST — one email to each of those families, their Your sign-up link only; one a camp a day. { sent, failed }.
 * Reaches the held door only (`club-camp-reminder-server.ts`, every export behind `campsOpen()`).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

type Ctx = Exclude<Awaited<ReturnType<typeof requireEvents>>, { failure: Response }>['ctx'];
async function campOf(req: Request, params: Params['params']): Promise<{ failure: Response } | { ctx: Ctx; event: ClubEvent }> {
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const { eventId } = await params;
  if (!isUuid(eventId)) return { failure: notFound() };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event || !isCampKind(event.kind)) return { failure: notFound() };
  return { ctx: gate.ctx, event };
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await campOf(req, params);
    if ('failure' in at) return at.failure;
    const read = await readCampReminder(at.ctx.org.id, at.event);
    if (!read) return notFound();
    return NextResponse.json(read, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/reminder' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await campOf(req, params);
    if ('failure' in at) return at.failure;
    const r = await sendCampRestReminder(at.ctx.user.id, at.ctx.org, at.event);
    if (r.ok) return NextResponse.json(r.value);
    return r.status === 404 ? notFound() : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/reminder' });
