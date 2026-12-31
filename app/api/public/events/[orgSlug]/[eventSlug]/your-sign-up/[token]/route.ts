import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttlePublicForm } from '@/lib/public-form-throttle';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { changeEventSignup, endEventSignupByFamily, openEventSignup, type MySignup } from '@/lib/club-event-signup-server';
import { EVENT_SIGNUP_WORDS as SW, familyCanEnd, signupTakesChanges } from '@/lib/club-event-signup';
import { leaveEventPage } from '@/lib/club-event-card-server';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { askToWithdraw } from '@/lib/club-event-refund-server';
import { WITHDRAW_WORDS as WD } from '@/lib/club-event-refund-words';
import { isCampKind } from '@/lib/club-event-camp';
import { campFamilyAct, openCampSignup } from '@/lib/club-camp-signup-server';
import { leaveCampPage, openCampPage } from '@/lib/club-camp-money-server';
import { askCampWithdraw, dropCampWithdraw } from '@/lib/club-camp-refund-server';
import { saveCampAnswers, saveCampFamilyPhoto } from '@/lib/club-camp-family-edit';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string; token: string }> };

/**
 * A FAMILY'S OWN EVENT SIGN-UP, from its link (Board Ready Stage 5 Part 3 Session 3; ruling 5). No sign-in: the signed link IS
 * the key, and it opens ONE sign-up of this club's this event (`openEventSignup`, the one door), until 30 days after it.
 *   PATCH { coming: [positions], answers, clear, stamp } — Change your answers (a person can come off while another stays;
 *         never the last one: that is Can't come anymore). Only while the sign-up is open.
 *   POST  { action: 'cant_come' } — Can't come anymore: the whole sign-up ends at once and the club sees it. Until the event
 *         starts.
 *   POST  { action: 'withdraw', people: [ids] } — Ask to withdraw (Board Ready Stage 5 Part 4 Session 4B): a paid sign-up asks the
 *         club to take the ticked people off; the club decides. Behind the paid events switch; until the event starts.
 * A link that no longer opens a sign-up is 410 "This link no longer works." — the family can't tell why, by design.
 */
type Found = NonNullable<Awaited<ReturnType<typeof readClubEventPage>>>;

/** The throttle, then the public address's club and event, read once per request (null: the address shows nothing). */
async function arrive(req: Request, params: Params['params']): Promise<{ failure: Response } | { found: Found | null; token: string }> {
  const throttled = throttlePublicForm(req);
  if (throttled) return { failure: throttled };
  const { orgSlug, eventSlug, token } = await params;
  return { found: await readClubEventPage(orgSlug, eventSlug), token };
}

/**
 * A CAMP'S Your sign-up (Board Ready Stage 7 Session 3; C9, C11, C22): POST { action: 'keep' | 'give_up' | 'off' | 'rejoin', row }
 * or { action: 'withdraw', child }, each at once (`campFamilyAct`, which asks the camps hold). Session 4, the money:
 *   { action: 'pay', what: 'deposits' | 'all', rail, cents } — opens the one payment page; answers { pay: its address, back }.
 *   { action: 'left' } — back from it unpaid. · { action: 'ask', rows } — Ask to withdraw a child money was received for.
 *   { action: 'drop' } — takes that request back.
 *   { action: 'photo', child, answer } — the photo answer (owner 2026-12-30), for as long as the link works.
 * PATCH { child, answers, clear } or { phone } — Change your answers, until the camp's last day ends (lib/club-camp-family-edit.ts).
 */
async function campPost(req: Request, found: Found, token: string, eventSlug: string): Promise<Response> {
  const mine = await openCampSignup(token, { orgId: found.org.id, event: found.event });
  if (!mine.ok) return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  const { id, version } = mine.signup;
  if (body.action === 'photo') {
    const refused = previewWriteRefusal(found.org); if (refused) return refused;
    const r = await saveCampFamilyPhoto({ org: found.org, event: found.event, mine: mine.signup }, body);
    return r.ok ? NextResponse.json({ ok: true, answer: r.answer, on: r.on }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (body.action === 'pay') {
    const r = await openCampPage({ org: found.org, eventSlug, origin: resolveTrustedAppOrigin(req), signup: { id, version }, what: body.what, rail: body.rail, centsShown: body.cents });
    return r.ok ? NextResponse.json({ ok: true, pay: r.url }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (body.action === 'left') return NextResponse.json({ ok: true, left: await leaveCampPage(found.org.id, id) });
  const r = body.action === 'ask' ? await askCampWithdraw(found.org, { id, version }, body.rows)
    : body.action === 'drop' ? await dropCampWithdraw(found.org, id)
      : await campFamilyAct(found.org, found.event, mine.signup, body);
  return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
}

/** A camp family's Change your answers. */
async function campPatch(req: Request, found: Found, token: string): Promise<Response> {
  const mine = await openCampSignup(token, { orgId: found.org.id, event: found.event });
  if (!mine.ok) return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
  const refused = previewWriteRefusal(found.org); if (refused) return refused;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  const r = await saveCampAnswers({ org: found.org, event: found.event, mine: mine.signup }, body);
  return r.ok ? NextResponse.json({ ok: true, state: r.state }) : NextResponse.json({ error: r.error, errors: r.errors }, { status: r.status });
}

type Opened = { failure: Response } | { found: Found; mine: MySignup };

async function opened(found: Found | null, token: string): Promise<Opened> {
  const mine = found ? await openEventSignup(token, { orgId: found.org.id, event: found.event }) : { ok: false as const };
  if (!found || !mine.ok) return { failure: NextResponse.json({ error: SW.mine.noLonger }, { status: 410 }) };
  return { found, mine: mine.signup };
}
export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const door = await arrive(req, params);
  if ('failure' in door) return door.failure;
  if (door.found && isCampKind(door.found.event.kind)) return campPatch(req, door.found, door.token);
  const at = await opened(door.found, door.token);
  if ('failure' in at) return at.failure;
  if (at.mine.state !== 'coming') return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  // Change your answers closes when the sign-up does (drawing tab 6): the club unticking it closes it too, not only the day.
  if (!signupTakesChanges(at.found.event)) return NextResponse.json({ error: SW.form.nowClosed }, { status: 409 });
  const r = await changeEventSignup(at.found.org, at.found.event, at.mine, body);
  return r.ok ? NextResponse.json({ ok: true, state: r.state }) : NextResponse.json({ error: r.error, errors: r.errors, form: r.form }, { status: r.status });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]' });

export const POST = withObservability(async (req: Request, { params }: Params) => {
  const door = await arrive(req, params);
  if ('failure' in door) return door.failure;
  if (door.found && isCampKind(door.found.event.kind)) return campPost(req, door.found, door.token, (await params).eventSlug);
  const at = await opened(door.found, door.token);
  if ('failure' in at) return at.failure;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  // Part 4 Session 3: back from Stripe's page unpaid ("?left=1"): the page closes and no sign-up is made (/legal 1d).
  if (body?.action === 'left') {
    if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, left: await leaveEventPage(at.found.org.id, at.mine.id) });
  }
  if (body?.action === 'withdraw') {
    if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (at.mine.state !== 'coming') return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
    const { org, event } = at.found;
    // Until the event starts (the database asks the same inside its lock); a cancelled event has no door.
    if (!familyCanEnd(event)) return NextResponse.json({ error: event.cancelledAt ? WD.mine.say.refused : WD.mine.say.started }, { status: 409 });
    const r = await askToWithdraw({ id: org.id, name: org.name, slug: org.slug }, { id: event.id, name: event.name },
      { id: at.mine.id, version: at.mine.version }, body.people);
    return r.ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: r.error }, { status: r.status });
  }
  if (body?.action !== 'cant_come') return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  if (at.mine.state !== 'coming') return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
  const r = await endEventSignupByFamily(at.found.org, at.mine);
  return r.ok ? NextResponse.json({ ok: true, state: r.state }) : NextResponse.json({ error: r.error }, { status: r.status });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]' });
