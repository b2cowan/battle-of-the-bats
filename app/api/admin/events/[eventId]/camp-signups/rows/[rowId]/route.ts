import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { isCampKind } from '@/lib/club-event-camp';
import { CAMP_DECIDE_ACTS, campClubDecide, campClubMove, type CampDecideAct } from '@/lib/club-camp-admin-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';

/**
 * ONE CHILD IN ONE SESSION, THE CLUB'S PRESSES (Board Ready Stage 7 Session 3, second half; drawing tab 5; C8, C9, C22).
 * Anyone who opens Events.
 * POST { act: 'approve' | 'decline' | 'waitlist' | 'offer' | 'more_time' | 'take_back' | 'take_off' } — the screen asks first; Approve and
 *   Decline email the family (naming the session, never the child); a spot any press frees goes to the next child.
 * POST { act: 'move', sessionId } — Move to another session (the back of its line when it is full or anyone waits).
 * `tell: true` with waitlist or move: "Email the family" was ticked (owner 2026-12-25). `told` in the answer: whether it went (absent: not asked).
 *   A move that leaves the family owing more is always emailed (owner 2026-12-30). `asked: true` with move: the family asked for it.
 * Once the session has started only Approve and Decline on a child still waiting for review are taken, until the camp ends,
 *   and Take off on a child who is in and paid nothing.
 * 409 { error } when the row changed under the screen ("This sign-up changed…"), there's no spot, or it isn't first in line.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string; rowId: string }> };

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  const { eventId, rowId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId) || !isUuid(rowId)) return notFound();
  const body = await req.json().catch(() => null) as { act?: unknown; sessionId?: unknown; tell?: unknown; asked?: unknown } | null;
  const act = body?.act;
  const move = act === 'move' && typeof body?.sessionId === 'string' && isUuid(body.sessionId);
  if (!move && !CAMP_DECIDE_ACTS.includes(act as CampDecideAct)) return NextResponse.json({ error: W.say.failed, code: 'bad_request' }, { status: 400 });
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event || !isCampKind(event.kind)) return notFound();
    const org = { id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug };
    const r = move
      ? await campClubMove(ctx.org, event, rowId, body!.sessionId as string, ctx.user.id, body!.tell === true, body!.asked === true)
      : await campClubDecide(org, event, rowId, act as CampDecideAct, ctx.user.id, body?.tell === true);
    return r.ok ? NextResponse.json({ ok: true, told: r.told }) : NextResponse.json({ error: r.error }, { status: r.status });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/camp-signups/rows/[rowId]' });
