import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { requireEvents } from '@/lib/club-events-auth';
import { readsEventHealth } from '@/lib/club-events-place';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { campClubSendLink, openCampRecordForClub } from '@/lib/club-camp-admin-server';
import { actorOf } from '@/lib/club-people-server';
import { TOO_MANY } from '@/lib/public-form-throttle';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { ClubEvent } from '@/lib/club-events';

/**
 * ONE CAMP SIGN-UP, OPENED (Board Ready Stage 7 Session 3, second half). Anyone who opens Events.
 * GET — the guardian (name, email, phone, the guardian line's tick), each child ("10 this year") and the answers to the club's
 *   questions. A health answer only for staff who may read an event's (`readsEventHealth`); `health` says whether it was read.
 *   Their opening is recorded first (C12c, Session 5; the list of openings left the window 2026-12-22); unrecorded, `record.healthUnrecorded`.
 * POST { act: 'send_link' } — Send the link again. At most three an hour for one sign-up (the event's rule).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string }> };
const againLimiter = new FixedWindowRateLimiter(60 * 60 * 1000, 3);

async function eventOf(req: Request, params: Params['params']):
  Promise<{ failure: Response } | { ctx: Exclude<Awaited<ReturnType<typeof requireEvents>>, { failure: Response }>['ctx']; event: ClubEvent; signupId: string }> {
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const { eventId, signupId } = await params;
  if (!isUuid(eventId) || !isUuid(signupId)) return { failure: NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 }) };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event || !isCampKind(event.kind)) return { failure: NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 }) };
  return { ctx: gate.ctx, event, signupId };
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await eventOf(req, params);
    if ('failure' in at) return at.failure;
    const health = readsEventHealth({ role: at.ctx.role, capabilities: at.ctx.capabilities }, at.ctx.org);
    // C12c: a health reader's opening is recorded first (and listed); unrecorded, the health answers stay closed.
    const name = health ? (await actorOf(at.ctx)).name : '';
    const record = await openCampRecordForClub({ orgId: at.ctx.org.id, eventId: at.event.id, signupId: at.signupId, health, userId: at.ctx.user.id, name });
    if (!record) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
    return NextResponse.json({ record, health }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const at = await eventOf(req, params);
    if ('failure' in at) return at.failure;
    const body = await req.json().catch(() => null) as { act?: unknown } | null;
    if (body?.act !== 'send_link') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
    if (!againLimiter.take(at.signupId)) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
    const r = await campClubSendLink({ id: at.ctx.org.id, name: at.ctx.org.name, slug: at.ctx.org.slug }, at.event, at.signupId, at.ctx.user.id);
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]' });
