import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { requireEvents } from '@/lib/club-events-auth';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readPaidSetup } from '@/lib/club-event-money-server';
import { readEventCardClub } from '@/lib/club-event-card-server';
import { isUuid } from '@/lib/utils';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { hasPlanFeature } from '@/lib/plan-features';
import { payoutsPath } from '@/lib/online-payment-account';
import { canOpenGstHst, canOpenMoneySetup, moneySetupHref, moneySetupPath } from '@/lib/money-setup';

/**
 * GET /api/admin/events/paid-setup?orgSlug=…[&eventId=…] — what the event window's price section reads (Board Ready Stage 5
 * Part 4 Session 2, ruling 5): the club's refund policy and whether this person writes it (ruling 4), whether the club is
 * registered for GST/HST today and its rate (ruling 10), and the people coming with a price (the window's "keep the price"
 * line). Anyone who opens Events (ruling 2). Not found while paid events are closed.
 */
export const dynamic = 'force-dynamic';

export const GET = withObservability(async (req: Request) => {
  if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const eventId = new URL(req.url).searchParams.get('eventId');
  try {
    // Session 3 (ruling 3): how this club is paid — a connected club takes the money at the press (and needs no How families
    // pay); one that can't now (paused, or the event-tickets terms not agreed) says what it waits for.
    const [setup, way] = await Promise.all([
      readPaidSetup(ctx.org, ctx.role, eventId && isUuid(eventId) ? eventId : null),
      readEventCardClub(ctx.org.id),
    ]);
    // Stage 3 Session B (U2 A): the owner of a club that could take cards but hasn't connected gets a door to the Payouts card.
    const setUpHref = way.kind === 'records' && setup.isOwner && onlinePaymentsOn() && hasPlanFeature(ctx.org.planId, 'online_payments')
      ? payoutsPath(ctx.org) : null;
    // Club seats Stage 2 (rulings 2 and 6): where the GST/HST answer and the refund policy are set, for someone who can open it.
    const moneySetup = canOpenMoneySetup(ctx, ctx.org)
      ? { path: moneySetupPath(ctx.org), refundHref: moneySetupHref(ctx.org, 'refund'), gstHref: canOpenGstHst(ctx, ctx.org) ? moneySetupHref(ctx.org, 'gst-hst') : null } : null;
    return NextResponse.json({ ...setup, moneySetup, way: way.kind === 'records' ? { kind: 'records', setUpHref }
      : { kind: 'card', ready: way.ready, why: way.ready ? null : way.why, feePayer: way.feePayer, bank: way.bank } });
  } catch (err) {
    return captureAndJson(err, { error: 'That didn’t load. Try again.' }, 500);
  }
}, { route: '/api/admin/events/paid-setup' });
