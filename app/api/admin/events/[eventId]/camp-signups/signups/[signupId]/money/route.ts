import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { campsOpen } from '@/lib/camps-open';
import type { AuthContextWithRole } from '@/lib/api-auth';
import type { ClubEvent } from '@/lib/club-events';
import { requireEvents } from '@/lib/club-events-auth';
import { canRefundEventOnline } from '@/lib/online-payment-access';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { readCampClubMoney } from '@/lib/club-camp-money-club-server';
import { markCampReceived, undoCampReceived } from '@/lib/club-camp-money-server';
import { declineCampWithdraw, markCampRefunded, refundCampSignup } from '@/lib/club-camp-refund-server';
import { sendCampOffersQuietly } from '@/lib/club-camp-signup-server';
import { readCampSignupDisputes } from '@/lib/online-dispute-read';
import { actorOf } from '@/lib/club-sponsorship-deal-actions';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE CAMP SIGN-UP'S MONEY, THE CLUB'S SIDE (Board Ready Stage 7 Session 4; drawing tab 6; C10, C11). Anyone who opens Events (event
 * money follows Events); behind the camps hold.
 * GET — what is owed, every payment, refund and receipt, an open request to withdraw, and a bank's dispute. `money` null: a free camp.
 * POST { act: 'received', cents, on, method, reference } — Mark received, all or part.
 *      { act: 'undo', payment } — undo a Mark received.
 *      { act: 'refund', lines, cents, heldCents, off, request? } — refund, take the children off when `off`, and answer yes when `request`.
 *      { act: 'no', request, note } — say no to a request to withdraw.
 *      { act: 'refunded', part, on, method } — a refund the club sent itself.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; signupId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

type At = { failure: Response } | { ctx: AuthContextWithRole; event: ClubEvent; signupId: string };
async function at(req: Request, params: Params['params']): Promise<At> {
  if (!campsOpen()) return { failure: notFound() };
  const gate = await requireEvents(req);
  if ('failure' in gate) return { failure: gate.failure };
  const { eventId, signupId } = await params;
  if (!isUuid(eventId) || !isUuid(signupId)) return { failure: notFound() };
  const event = await readClubEvent(gate.ctx.org.id, eventId);
  if (!event || !isCampKind(event.kind)) return { failure: notFound() };
  return { ctx: gate.ctx, event, signupId };
}

export const GET = withObservability(async (req: Request, { params }: Params) => {
  try {
    const a = await at(req, params);
    if ('failure' in a) return a.failure;
    const { ctx, event, signupId } = a;
    const [money, disputes] = await Promise.all([
      readCampClubMoney(ctx.org.id, event, signupId),
      readCampSignupDisputes({ orgId: ctx.org.id, eventId: event.id, viewer: { userId: ctx.user.id, canCopy: canRefundEventOnline({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org) } }),
    ]);
    return NextResponse.json({ money, dispute: disputes[signupId] ?? null }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]/money' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  try {
    const a = await at(req, params);
    if ('failure' in a) return a.failure;
    const { ctx, event, signupId } = a;
    const body = await req.json().catch(() => null) as Record<string, unknown> | null;
    const org = { id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug };
    const who = await actorOf(ctx);
    const actor = { id: who.userId, name: who.name };
    let r: { ok: true; offered?: string[] } | { ok: false; status: number; error: string };
    switch (body?.act) {
      case 'received': r = await markCampReceived(org, event.id, signupId, body, actor); break;
      case 'undo': r = typeof body.payment === 'string' && isUuid(body.payment)
        ? await undoCampReceived(org, event.id, signupId, body.payment, actor) : { ok: false, status: 400, error: W.say.failed }; break;
      case 'refund': r = await refundCampSignup(org, event.id, signupId, body, actor); break;
      case 'no': r = await declineCampWithdraw(org, event.id, signupId, body, actor); break;
      case 'refunded': r = await markCampRefunded(org, event.id, signupId, body, actor); break;
      default: return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
    }
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: r.status });
    // A spot a refund freed: the next child's family is emailed its offer.
    if (r.offered?.length) await sendCampOffersQuietly(r.offered);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/signups/[signupId]/money' });
