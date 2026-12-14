import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readsEventHealth } from '@/lib/club-events-place';
import { readClubEvent } from '@/lib/club-events-server';
import { readWhosComing } from '@/lib/club-event-signup-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readRefundList } from '@/lib/club-event-refund-server';
import { bothListNames, readClubTeamSide } from '@/lib/club-event-team-list-server';
import { readSignupDisputes } from '@/lib/online-dispute-read';
import { canRefundEventOnline } from '@/lib/online-payment-access';

/**
 * WHO'S COMING (Board Ready Stage 5 Part 3 Session 3B; ruling 5, drawing tab 7). Anyone who opens Events.
 * GET — the people coming, the club's questions, and every sign-up that still has names (coming and Can't come anymore),
 *       with the contact, the people and the club's own answers that aren't about health. A health answer is NEVER here:
 *       `health.readable` says whether this person may open them (Events and Registrations), through `./health`.
 *       Online payments Stage 3 Session B3 (Ask 1): a sign-up whose card payment the bank is disputing carries its dispute, as on
 *       tournaments and house league: "Copy the facts" for whoever refunds event payments (whoever opens Events) and the owner.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId)) return notFound();
  try {
    const { ctx } = gate;
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event) return notFound();
    // Session 4A (ruling 4A-10): the event's Refund by hand list, only while paid events are open (none can exist otherwise).
    // Part 5 Session 2 (ruling 57): the team lists — a sent list's people, every offered team's answer — and the both-lists
    // warning (ruling 41: by name only, never merged). A saved, unsent list's names never come here. The three reads are apart.
    // Online payments Stage 3 Session B3 (Ask 1): each sign-up's card dispute, read beside the list. A screen: a failed dispute read
    // leaves the list as it was (no block, the money's own pill), never a broken card.
    const noDisputes: Awaited<ReturnType<typeof readSignupDisputes>> = {};
    const [whosComing, refunds, teams, disputes] = await Promise.all([
      readWhosComing(event, readsEventHealth({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org), ctx.org.id),
      paidEventsOpen() ? readRefundList(ctx.org.id, event.id) : Promise.resolve([]),
      readClubTeamSide(ctx.org.id, event, ctx.repGroupIds ?? null),
      paidEventsOpen()
        ? readSignupDisputes({
          orgId: ctx.org.id, eventId: event.id,
          viewer: { userId: ctx.user.id, canCopy: canRefundEventOnline({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org) },
        }).catch(e => {
          console.error('[events/signups] the dispute read failed:', e instanceof Error ? e.message : String(e));
          return noDisputes;
        })
        : Promise.resolve(noDisputes),
    ]);
    for (const s of whosComing.signups) if (disputes[s.id]) s.dispute = disputes[s.id];
    const both = bothListNames(teams.teams, whosComing.signups.filter(s => s.state === 'coming')
      .map(s => ({ contactName: s.contactName, people: s.people.map(p => ({ firstName: p.firstName, lastName: p.lastName, coming: p.coming })) })));
    return NextResponse.json({ whosComing, refunds, teams, both }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: W.list.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/signups' });
