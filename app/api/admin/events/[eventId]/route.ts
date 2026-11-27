import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { changeClubEvent, deleteClubEvent, readClubEvent, readEventVenues } from '@/lib/club-events-server';
import type { ClubEventDraft } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE EVENT (Board Ready Stage 5, Part 1). Anyone who opens Events.
 * GET    — the event and the Where list's venues (its page, and its window already editing).
 * PATCH  — the window's change, saved as you go (ask 3): the whole draft, proved whole; a refused field comes back keyed by
 *          field and nothing is written.
 * DELETE — "Delete the event" (ask 4: delete only in Part 1).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  try {
    const orgId = gate.ctx.org.id;
    const [event, venues] = await Promise.all([readClubEvent(orgId, eventId), readEventVenues(orgId)]);
    return event ? NextResponse.json({ event, venues }) : notFound();
  } catch (err) {
    return captureAndJson(err, { error: W.list.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as ClubEventDraft | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: W.say.failed }, { status: 400 });
  const saved = await changeClubEvent(gate.ctx.org.id, eventId, body);
  if (!saved.ok) {
    if ('notFound' in saved) return notFound();
    return NextResponse.json({ error: Object.values(saved.errors)[0] ?? W.say.failed, fieldErrors: saved.errors }, { status: 400 });
  }
  return NextResponse.json({ event: saved.event });
}, { route: '/api/admin/events/[eventId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  return (await deleteClubEvent(gate.ctx.org.id, eventId)) ? NextResponse.json({ ok: true }) : notFound();
}, { route: '/api/admin/events/[eventId]' });
