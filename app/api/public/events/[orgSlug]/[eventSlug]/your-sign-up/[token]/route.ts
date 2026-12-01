import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttlePublicForm } from '@/lib/public-form-throttle';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { changeEventSignup, endEventSignupByFamily, openEventSignup, type MySignup } from '@/lib/club-event-signup-server';
import { EVENT_SIGNUP_WORDS as SW, signupTakesChanges } from '@/lib/club-event-signup';
import { leaveEventPage } from '@/lib/club-event-card-server';
import { paidEventsOpen } from '@/lib/paid-events-open';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string; token: string }> };

/**
 * A FAMILY'S OWN EVENT SIGN-UP, from its link (Board Ready Stage 5 Part 3 Session 3; ruling 5). No sign-in: the signed link IS
 * the key, and it opens ONE sign-up of this club's this event (`openEventSignup`, the one door), until 30 days after it.
 *   PATCH { coming: [positions], answers, clear, stamp } — Change your answers (a person can come off while another stays;
 *         never the last one: that is Can't come anymore). Only while the sign-up is open.
 *   POST  { action: 'cant_come' } — Can't come anymore: the whole sign-up ends at once and the club sees it. Until the event
 *         starts.
 * A link that no longer opens a sign-up is 410 "This link no longer works." — the family can't tell why, by design.
 */
type Opened = { failure: Response } | { found: NonNullable<Awaited<ReturnType<typeof readClubEventPage>>>; mine: MySignup };

async function opened(req: Request, params: Params['params']): Promise<Opened> {
  const throttled = throttlePublicForm(req);
  if (throttled) return { failure: throttled };
  const { orgSlug, eventSlug, token } = await params;
  const found = await readClubEventPage(orgSlug, eventSlug);
  const mine = found ? await openEventSignup(token, { orgId: found.org.id, event: found.event }) : { ok: false as const };
  if (!found || !mine.ok) return { failure: NextResponse.json({ error: SW.mine.noLonger }, { status: 410 }) };
  return { found, mine: mine.signup };
}

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const at = await opened(req, params);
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
  const at = await opened(req, params);
  if ('failure' in at) return at.failure;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  // Part 4 Session 3: back from Stripe's page unpaid ("?left=1"): the page closes and no sign-up is made (/legal 1d).
  if (body?.action === 'left') {
    if (!paidEventsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json({ ok: true, left: await leaveEventPage(at.found.org.id, at.mine.id) });
  }
  if (body?.action !== 'cant_come') return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  if (at.mine.state !== 'coming') return NextResponse.json({ error: SW.mine.noLonger }, { status: 410 });
  const r = await endEventSignupByFamily(at.found.org, at.mine);
  return r.ok ? NextResponse.json({ ok: true, state: r.state }) : NextResponse.json({ error: r.error }, { status: r.status });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]' });
