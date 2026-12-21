import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { throttlePublicForm, throttlePublicFormRecipient } from '@/lib/public-form-throttle';
import { checkNoLoginRateLimit } from '@/lib/no-login-token';
import { holdUntilFloor } from '@/lib/no-tell-floor';
import { isValidEmail } from '@/lib/auth-errors';
import { readClubEventPage } from '@/lib/club-event-public-server';
import { sendEventLinks } from '@/lib/club-event-signup-server';
import { EVENT_LINK_WORDS as LW } from '@/lib/club-event-move-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { campsOpen } from '@/lib/camps-open';
import { isCampKind } from '@/lib/club-event-camp';
import { sendCampLinks } from '@/lib/club-camp-receipt-server';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ orgSlug: string; eventSlug: string }> };

/**
 * POST /api/public/events/[orgSlug]/[eventSlug]/email-my-link — "Email me my link" on a club event (Board Ready Stage 5 Part 4
 * Session 4B, Session 2; 4B ruling 6; /legal 4B M9: house league's route as it is). Every sign-up for this event under the address
 * typed is sent its SAME link, to that address only (`sendEventLinks`); nothing about any sign-up is ever in the response. The
 * answer is the same body, status and (by the floor) time whether or not anything matched; only a malformed address and a throttle
 * differ, and neither depends on who is signed up. Throttled three ways: per device, per inbox, and the durable rail. Built for
 * every sign-up, free ones included, and behind the paid events switch (the 2026-12-10 Privacy version covers it, §5). A camp's
 * (Stage 7 Session 4, C13) sends its sign-ups' links, or its receipts' link once those have stopped, behind the camps hold.
 */
export const POST = withObservability(async (req: Request, { params }: Params) => {
  if (!paidEventsOpen() && !campsOpen()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const started = Date.now();
  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;
  const { orgSlug, eventSlug } = await params;
  const found = await readClubEventPage(orgSlug, eventSlug);
  const camp = !!found && isCampKind(found.event.kind);
  if (!found || !(camp ? campsOpen() : paidEventsOpen())) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  let body: { email?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: LW.errEmail }, { status: 400 }); }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email) || email.length > 254) return NextResponse.json({ error: LW.errEmail }, { status: 400 });

  const perInbox = throttlePublicFormRecipient(email);
  if (perInbox) return perInbox;
  const rail = await checkNoLoginRateLimit('signup_link_email', req);
  if (!rail.allowed) {
    return NextResponse.json({ error: LW.tooMany }, { status: 429, headers: { 'Retry-After': String(rail.retryAfterSeconds || 60) } });
  }

  try {
    await (camp ? sendCampLinks : sendEventLinks)(found.org, found.event, email);
  } catch (e) {
    // A failed send answers the same as a sent one: the screen tells the family to ask the club when nothing arrives.
    console.error('[event-email-my-link] send failed:', e instanceof Error ? e.message : String(e));
  }
  await holdUntilFloor(started);
  return NextResponse.json({ ok: true });
}, { route: '/api/public/events/[orgSlug]/[eventSlug]/email-my-link' });
