import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { readsEventHealth } from '@/lib/club-events-place';
import { readClubEvent } from '@/lib/club-events-server';
import { readSignupHealth } from '@/lib/club-event-signup-server';
import { writeOrgAuditFirst } from '@/lib/org-audit';
import { HEALTH_EXPORT_ACTION } from '@/lib/member-audit';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { STAFF_FORM_WORDS } from '@/lib/club-form-staff-words';

/**
 * AN EVENT SIGN-UP'S HEALTH ANSWERS (Board Ready Stage 5 Part 3 Session 3B; ruling 5, /legal MUST-FIX). ONLY for someone who
 * opens Events AND Registrations: the published Data Terms §12 say a club's health answers are readable only by the people
 * who can open its registrations. Everyone else is refused here, and the screen says "A health answer. People who open
 * Registrations can read it."
 * GET ?signup={id} — one sign-up's, for its window (as house league's single record, not logged).
 * GET               — every sign-up's, for "Excel with contact details and health answers": written to the club's activity log
 *                     FIRST, and nothing leaves when the line can't be written (the shipped rule, owner call 3 2026-11-20).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { ctx } = gate;
  if (!readsEventHealth({ role: ctx.role, capabilities: ctx.capabilities }, ctx.org)) {
    return NextResponse.json({ error: W.whosComing.window.healthHidden, code: 'no_health' }, { status: 403 });
  }
  const { eventId } = await params;
  const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });
  if (!isUuid(eventId)) return notFound();
  const signup = new URL(req.url).searchParams.get('signup');
  if (signup !== null && !isUuid(signup)) return notFound();
  // The export says nothing left; a window's read says only that it didn't load.
  const failed = signup === null ? STAFF_FORM_WORDS.healthExportFailed : W.whosComing.say.healthFailed;
  try {
    const event = await readClubEvent(ctx.org.id, eventId);
    if (!event) return notFound();
    const health = await readSignupHealth(event, signup);
    // The export is logged when its file carries a health answer, BEFORE the answers leave.
    if (signup === null && Object.keys(health).length > 0
      && !(await writeOrgAuditFirst(ctx.org.id, ctx.user.id, null, HEALTH_EXPORT_ACTION, { eventId: event.id }))) {
      return NextResponse.json({ error: failed, code: 'not_logged' }, { status: 503 });
    }
    return NextResponse.json({ health }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return captureAndJson(err, { error: failed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]/signups/health' });
