import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { setEventCancelled } from '@/lib/club-events-server';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import { sendEventNotices } from '@/lib/club-event-signup-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * CANCEL AN EVENT, OR PUT IT BACK (Board Ready Stage 5 Part 2, Session 2; ruling 11). Anyone who opens Events.
 * POST { cancelled: true }  — "Cancel the event": it stays on the list and the calendar, struck through, and its field time goes
 *                             back Open (mig 562).
 * POST { cancelled: false } — "Put it back": on again, without the field time.
 * Part 3 ruling 11 (Session 3B): the press that changes it emails each sign-up still coming ONE fixed notice about their own
 * sign-up (cancelled, or back on), and answers `notices` ({ sent, failed }: "Sent to 84. 2 couldn't be sent."), null when
 * nobody was to be told. An event with no one signed up emails nobody (round 1 ruling 9, restated by ruling 11). A sent
 * notice never makes the press fail: the event's change stands either way.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as { cancelled?: unknown } | null;
  if (typeof body?.cancelled !== 'boolean') return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  const { org } = gate.ctx;
  const done = await setEventCancelled(org.id, eventId, body.cancelled);
  if (done === 'paid') return NextResponse.json({ error: PAID_WORDS.refuse.cancel, code: 'paid_signups' }, { status: 409 });
  if (!done) return notFound();
  let notices: { sent: number; failed: number } | null = null;
  // A read that broke before any notice went: the page says the emails didn't go, so the club can tell people itself.
  let noticesFailed = false;
  if (done.changed) {
    const sent = await sendEventNotices({ id: org.id, name: org.name, slug: org.slug }, done.event, body.cancelled ? 'cancelled' : 'back_on')
      .catch(e => { console.error('[events] notices failed', e instanceof Error ? e.message : String(e)); noticesFailed = true; return null; });
    notices = sent && sent.sent + sent.failed > 0 ? sent : null;
  }
  return NextResponse.json({ event: done.event, notices, noticesFailed });
}, { route: '/api/admin/events/[eventId]/cancel' });
