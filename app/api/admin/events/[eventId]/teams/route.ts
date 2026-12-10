import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readClubEvent } from '@/lib/club-events-server';
import { remindTeam, takeTeamPersonOff, tellOfferedTeams } from '@/lib/club-event-team-list-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { TEAM_SIGNUP_WORDS as T } from '@/lib/club-event-team-words';

/**
 * AN EVENT'S TEAMS, THE CLUB'S PRESSES (Board Ready Stage 5 Part 5 Session 2; rulings 35, 57). Anyone who opens Events.
 * POST { act: 'tell' } — the window's Done editing (or its close, or Add event): each team newly offered is told once (a bell and
 *                        an email to its head coaches). Never again for a team already told.
 * POST { act: 'remind', teamId } — Remind the coach: the same notice again to one offered team, at most once a club day.
 * POST { act: 'take_off_person', signupId, personId } — Remove a name from a sent team list (free: no money moves). The name
 *                        stays on the team's list, unticked and marked; its spot opens. No email is sent.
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
  const body = await req.json().catch(() => null) as { act?: unknown; teamId?: unknown; signupId?: unknown; personId?: unknown } | null;
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event) return notFound();
    const org = { id: ctx.org.id, name: ctx.org.name, slug: ctx.org.slug };
    if (body?.act === 'tell') {
      // A level-limited member tells only the teams of their levels (ruling 54): the listing they could write holds only those,
      // and every team on it is told by whoever finishes editing; nothing more to scope here.
      return NextResponse.json({ told: await tellOfferedTeams(org, event.id, ctx.user.id) });
    }
    if (body?.act === 'remind' && typeof body.teamId === 'string' && isUuid(body.teamId)) {
      const out = await remindTeam(org, event.id, body.teamId, ctx.user.id, ctx.repGroupIds ?? null);
      return out.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: out.error }, { status: out.status });
    }
    if (body?.act === 'take_off_person' && typeof body.signupId === 'string' && typeof body.personId === 'string') {
      const done = await takeTeamPersonOff(ctx.org.id, event.id, body.signupId, body.personId);
      return done ? NextResponse.json({ ok: true }) : NextResponse.json({ error: W.whosComing.say.gone }, { status: 404 });
    }
    return NextResponse.json({ error: T.list.say.failed, code: 'bad_request' }, { status: 400 });
  } catch (err) {
    return captureAndJson(err, { error: W.say.failed, code: 'failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/teams' });

/** A level-limited member reminds only its levels' teams (ruling 54). */
