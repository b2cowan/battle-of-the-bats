import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { campClubAdd } from '@/lib/club-camp-admin-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * "+ ADD A SIGN-UP" (Board Ready Stage 7 Session 3, second half; C5: the club adds a child by hand). Anyone who opens Events.
 * POST { children: [{ firstName, lastName, birthYear, sessions }], contact: { name, email, phone? }, sendLink? } — no born-years
 * check, no guardian tick, the phone optional; nothing is emailed unless `sendLink`. 400 { errors } names the fields.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as { children?: unknown; contact?: unknown; sendLink?: unknown } | null;
  if (!body) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind)) return notFound();
    const r = await campClubAdd({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, event, body, ctx.user.id);
    if (r.ok) return NextResponse.json({ ok: true, sent: r.sent });
    if (r.status === 404) return notFound();
    return NextResponse.json(r.errors ? { errors: r.errors, error: W.say.failed } : { error: r.error ?? W.say.failed }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups' });
