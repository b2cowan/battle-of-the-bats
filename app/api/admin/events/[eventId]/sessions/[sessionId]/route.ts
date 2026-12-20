import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { campClubSessionCancel } from '@/lib/club-camp-admin-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE SESSION OF A CAMP: CANCEL IT, OR PUT IT BACK (Board Ready Stage 7 Session 3, second half; C3; drawing tab 2). Anyone who
 * opens Events. POST { cancelled: boolean } — cancelled, it takes no sign-up and offers nothing, and its children keep their
 * places; put back, a spot freed meanwhile is offered under the switch. Each family with a child in it is emailed (no child
 * named); `notices` says how many went.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; sessionId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, sessionId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId) || !isUuid(sessionId)) return notFound();
  const body = await req.json().catch(() => null) as { cancelled?: unknown } | null;
  if (typeof body?.cancelled !== 'boolean') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind) || event.cancelledAt) return notFound();
    const r = await campClubSessionCancel(ctx.org.id, eventId, sessionId, body.cancelled, ctx.user.id);
    if (!r.ok) return notFound();
    return NextResponse.json({ ok: true, notices: r.notices });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/sessions/[sessionId]' });
