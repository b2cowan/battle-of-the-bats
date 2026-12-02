import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { FixedWindowRateLimiter } from '@/lib/rate-limit';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { sendLinkAgain, takeSignupOff } from '@/lib/club-event-signup-server';
import { TOO_MANY } from '@/lib/public-form-throttle';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { markReceived, undoReceived } from '@/lib/club-event-money-server';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { afterTakenBackOff, refundAndTakeOff } from '@/lib/club-event-refund-server';

/**
 * ONE SIGN-UP, THE CLUB'S PRESSES (Board Ready Stage 5 Part 3 Session 3B; ruling 5, 3B question 3). Anyone who opens Events.
 * POST { act: 'take_off' } — Take off the list (the window asks first): the answers go at once, the people and contact stay on the list until the clean-up (mig 586); no email is sent.
 * POST { act: 'send_again' } — Send the link again: the same confirmation to the same address with the same link. At most three
 *                            an hour for one sign-up, so a family's inbox is never a button's to fill.
 * Part 4 Session 2 (rulings 2, 7, 8), ONLY while paid events are open — anyone who opens Events (event money follows Events):
 * POST { act: 'received', on, method, reference? } — Mark received: the whole amount, the day, how; the books' lines are written
 *                            and who is recorded. A sign-up whose hold ran out goes back on only while spots remain.
 * POST { act: 'undo_received' } — a mistaken Mark received undone by a visible entry (the lines voided, kept), never deleted.
 * Session 4A (ruling 8; 4A-5, 4A-6, 4A-9, 4A-11, 4A-12), only while paid events are open:
 * POST { act: 'refund_take_off' } — Refund and take off the list: card and bank back the way they came (the sign-up comes off once
 *                            Stripe accepts or refuses), a recorded payment onto Refund by hand (it comes off now); its names stay (mig 586); one email to the contact.
 * POST { act: 'take_off' } on a payment taken back: off the list with nothing to refund, and the family's one email.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string }> };

const againLimiter = new FixedWindowRateLimiter(60 * 60 * 1000, 3);

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, signupId } = await params;
  const gone = () => NextResponse.json({ error: W.whosComing.say.gone, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId) || !isUuid(signupId)) return gone();
  const body = await req.json().catch(() => null) as { act?: unknown; on?: unknown; method?: unknown; reference?: unknown } | null;
  const money = body?.act === 'received' || body?.act === 'undo_received' || body?.act === 'refund_take_off';
  // No paid route answers while paid events are closed.
  if (money && !paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (body?.act !== 'take_off' && body?.act !== 'send_again' && !money) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event) return NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
    if (body.act === 'send_again' && !againLimiter.take(signupId)) return NextResponse.json({ error: TOO_MANY }, { status: 429 });
    if (money) {
      // Every money act records who and when (/legal AMEND 3): the member's name as it is now, kept on the mark.
      const who = await actorOf(ctx);
      const actor = { id: who.userId, name: who.name };
      // Session 4A (ruling 8; 4A-5, 4A-6, 4A-12): card and bank back the way they came, a recorded payment on Refund by hand.
      if (body.act === 'refund_take_off') {
        const refunded = await refundAndTakeOff({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, event.id, signupId, actor);
        return refunded.ok ? NextResponse.json({ ok: true, status: refunded.status ?? null }) : NextResponse.json({ error: refunded.error }, { status: refunded.status });
      }
      const acted = body.act === 'received'
        ? await markReceived(ctx.org.id, event.id, signupId, body, actor)
        : await undoReceived(ctx.org.id, event.id, signupId, actor);
      return acted.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: acted.error }, { status: acted.status });
    }
    // Mig 586 (ruling 7 of 2026-12-02): the plain take-off keeps who pressed it, the name as it is now.
    const done = body.act === 'take_off'
      ? await takeSignupOff(ctx.org.id, event.id, signupId, (await actorOf(ctx)).name)
      : await sendLinkAgain({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, event, signupId);
    // Session 4A (ruling 4A-11): a sign-up whose payment was taken back, taken off with nothing to refund, tells the family once.
    if (done.ok && body.act === 'take_off' && paidEventsOpen()) {
      await afterTakenBackOff({ id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug }, signupId)
        .catch(e => console.error('[events] the taken-off email did not go', e instanceof Error ? e.message : String(e)));
    }
    return done.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: done.error }, { status: done.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/signups/[signupId]' });
