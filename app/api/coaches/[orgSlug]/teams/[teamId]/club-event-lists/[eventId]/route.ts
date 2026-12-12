import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { resolveCoachTeamRead } from '@/lib/coach-team-read';
import { resolveLiveCoachTeamContext } from '@/lib/coach-route-context';
import { canViewSchedule, denyUnless, hasRecordAccess } from '@/lib/coach-capabilities';
import { clubEventsOn } from '@/lib/club-events-server';
import { readCoachTeamList, saveCoachTeamList, takeBackTeamRequest, type ListAct } from '@/lib/club-event-team-list-server';
import { resolveCoachUserIdentities } from '@/lib/db';
import { TEAM_SIGNUP_WORDS as T } from '@/lib/club-event-team-words';

// ---------------------------------------------------------------------------
// A TEAM'S LIST FOR A CLUB EVENT (Board Ready Stage 5 Part 5 Session 2; drawing tab 3; rulings 36, 37, 40, 54).
//
// GET  — the list window: the roster's players, the family contacts (only for staff who see them on the roster, /legal S13),
//        the team's staff, anyone added by name, the ticks, the spots this list may hold, who sends.
// POST { act: 'save' | 'send' | 'not_coming', people: [{ key, first?, last?, child? }], answers: { key: { questionId: choiceId } },
//        expect?: { total, tax, policy, when } } (a send: what its question showed; part 2a)
//        — saves as you tick ('save'); a head coach sends or answers not coming, and only a head coach changes a sent list.
//        Part 3: a sent list on a priced event saves a DRAFT (any staff) until a head coach's Send the changes; expect also carries
//        { sent, draft } (what the window knew), so a second head coach's send or a crossing edit is refused, never merged.
// POST { act: 'take_back_request' } — part 3: a head coach takes back the team's open take-off request (ruling 79).
//
// ⚖ WHO: any staff of the team with the schedule and the roster builds; a HEAD COACH sends (any head coach, if two). The club's
// plan must carry Events. A write needs the team's live season.
// ---------------------------------------------------------------------------

type Params = { params: Promise<{ orgSlug: string; teamId: string; eventId: string }> };
const ACTS: readonly ListAct[] = ['save', 'send', 'not_coming'];

export const GET = withObservability(async (_req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveCoachTeamRead(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, team, capabilities, isReadOnly } = resolved;
  const denied = denyUnless(canViewSchedule(capabilities) && hasRecordAccess(capabilities), 'You do not have access to the team’s list.');
  if (denied) return denied;
  const gate = await clubEventsOn(ctx.org.id);
  if (isReadOnly || !gate.on) return NextResponse.json({ error: T.list.say.gone }, { status: 404 });
  const view = await readCoachTeamList({ orgId: ctx.org.id, org: ctx.org, clubName: gate.clubName || ctx.org.name, team: { id: team.id, name: team.name }, eventId, capabilities, withSendBill: true });
  if (!view) return NextResponse.json({ error: T.list.say.gone }, { status: 404 });
  return NextResponse.json({ list: view });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/club-event-lists/[eventId]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const { orgSlug, teamId, eventId } = await params;
  const resolved = await resolveLiveCoachTeamContext(orgSlug, teamId);
  if ('error' in resolved) return resolved.error;
  const { ctx, team, assignment } = resolved;
  const capabilities = assignment.capabilities;
  const denied = denyUnless(canViewSchedule(capabilities) && hasRecordAccess(capabilities), 'You do not have access to the team’s list.');
  if (denied) return denied;
  const gate = await clubEventsOn(ctx.org.id);
  if (!gate.on) return NextResponse.json({ error: T.list.say.gone }, { status: 404 });
  const body = (await req.json().catch(() => null)) as { act?: unknown; people?: unknown; answers?: unknown; expect?: unknown } | null;
  if (body?.act === 'take_back_request') {
    if (!capabilities.isHeadCoach) return NextResponse.json({ error: T.list.aHeadCoachSends }, { status: 403 });
    const out = await takeBackTeamRequest(ctx.org.id, eventId, team.id);
    if (!out.ok) return NextResponse.json({ error: out.error }, { status: out.status });
    const view = await readCoachTeamList({ orgId: ctx.org.id, org: ctx.org, clubName: gate.clubName || ctx.org.name, team: { id: team.id, name: team.name }, eventId, capabilities, withSendBill: true });
    return NextResponse.json({ list: view });
  }
  const act = ACTS.find(a => a === body?.act);
  if (!act) return NextResponse.json({ error: T.list.say.failed }, { status: 400 });
  const me = (await resolveCoachUserIdentities(ctx.org.id, [ctx.user.id])).get(ctx.user.id);
  const out = await saveCoachTeamList({
    orgId: ctx.org.id, org: ctx.org, orgSlug: ctx.org.slug, clubName: gate.clubName || ctx.org.name, team: { id: team.id, name: team.name }, eventId,
    capabilities, userId: ctx.user.id, userName: me?.displayName ?? null, act, people: body?.people, answers: body?.answers, expect: body?.expect,
  });
  // A send refused because something moved carries the fresh list, so the question redraws with the new figures (part 2a).
  if (!out.ok) return NextResponse.json({ error: out.error, ...(out.spotsLeft != null ? { spotsLeft: out.spotsLeft } : {}), ...(out.view ? { list: out.view } : {}) }, { status: out.status });
  return NextResponse.json({ list: out.view });
}, { route: '/api/coaches/[orgSlug]/teams/[teamId]/club-event-lists/[eventId]' });
