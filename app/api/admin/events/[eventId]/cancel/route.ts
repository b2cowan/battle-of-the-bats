import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { openCampSpots, readClubEvent, setEventCancelled } from '@/lib/club-events-server';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import { sendEventNotices } from '@/lib/club-event-signup-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { cancelPaidEvent, eventHasMoney, putPaidEventBack } from '@/lib/club-event-refund-server';
import { eventHasTeamLists } from '@/lib/club-event-team-list-server';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { isCampKind } from '@/lib/club-event-camp';
import { eventDayLine } from '@/lib/club-events';
import { sendCampNotices, sendCampOffersQuietly } from '@/lib/club-camp-signup-server';

/**
 * CANCEL AN EVENT, OR PUT IT BACK (Board Ready Stage 5 Part 2, Session 2; ruling 11). Anyone who opens Events.
 * POST { cancelled: true }  — "Cancel the event": it stays on the list and the calendar, struck through, and its field time goes
 *                             back Open (mig 562).
 * POST { cancelled: false } — "Put it back": on again, without the field time.
 * Part 3 ruling 11 (Session 3B): the press that changes it emails each sign-up still coming ONE fixed notice about their own
 * sign-up (cancelled, or back on), and answers `notices` ({ sent, failed }: "Sent to 84. 2 couldn't be sent."), null when
 * nobody was to be told. An event with no one signed up emails nobody (round 1 ruling 9, restated by ruling 11). A sent
 * notice never makes the press fail: the event's change stands either way.
 * Board Ready Stage 7 Session 3: a camp or clinic takes no event sign-up (C1), so its families are told through its own camp
 * sign-ups instead (`sendCampNotices`: one email to each sign-up with a child still in it, naming no child).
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
  const org = { id: gate.ctx.org.id, name: gate.ctx.org.name, slug: gate.ctx.org.slug };
  // Session 4A (ruling 9): a paid event — any sign-up with a payment record — cancels and is put back through the money's own
  // door: refunds made, Refund by hand filled, every sign-up told by what its money did. Only while paid events are open.
  if (paidEventsOpen()) {
    const event = await readClubEvent(org.id, eventId);
    if (!event) return notFound();
    // Part 4: or a team sent a list (a free event's lists end, and each team is told).
    const money = await eventHasMoney(org.id, eventId);
    if (money || await eventHasTeamLists(org.id, eventId)) {
      const who = await actorOf(gate.ctx);
      const res = body.cancelled
        ? await cancelPaidEvent(org, event, { id: who.userId, name: who.name })
        : await putPaidEventBack(org, event);
      if ('ok' in res) return NextResponse.json({ error: res.ok ? W.say.failed : res.error }, { status: res.ok ? 500 : res.status });
      // A free event's families have no payment for the money's door to tell: they get the plain notice, as before (review).
      if (!money) {
        const sent = await sendEventNotices(org, res.event, body.cancelled ? 'cancelled' : 'back_on')
          .catch(e => { console.error('[events] notices failed', e instanceof Error ? e.message : String(e)); return null; });
        if (sent && sent.sent + sent.failed > 0) return NextResponse.json({ ...res, notices: sent });
      }
      return NextResponse.json(res);
    }
  }
  const done = await setEventCancelled(org.id, eventId, body.cancelled);
  if (done === 'paid') return NextResponse.json({ error: PAID_WORDS.refuse.cancel, code: 'paid_signups' }, { status: 409 });
  if (!done) return notFound();
  let notices: { sent: number; failed: number } | null = null;
  // A read that broke before any notice went: the page says the emails didn't go, so the club can tell people itself.
  let noticesFailed = false;
  if (done.changed && isCampKind(done.event.kind)) {
    const sent = await sendCampNotices(org.id, done.event.id, body.cancelled ? 'cancelled' : 'back_on', eventDayLine(done.event))
      .catch(e => { console.error('[events] camp notices failed', e instanceof Error ? e.message : String(e)); noticesFailed = true; return null; });
    notices = sent && sent.sent + sent.failed > 0 ? sent : null;
    // Put back: an offer that waited gets a fresh window, and its family the new day.
    if (!body.cancelled) await sendCampOffersQuietly(await openCampSpots(org.id, done.event.id, true));
  } else if (done.changed) {
    const sent = await sendEventNotices(org, done.event, body.cancelled ? 'cancelled' : 'back_on')
      .catch(e => { console.error('[events] notices failed', e instanceof Error ? e.message : String(e)); noticesFailed = true; return null; });
    notices = sent && sent.sent + sent.failed > 0 ? sent : null;
  }
  return NextResponse.json({ event: done.event, notices, noticesFailed });
}, { route: '/api/admin/events/[eventId]/cancel' });
