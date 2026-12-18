import { NextResponse } from 'next/server';
import { withObservability, captureAndJson } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { requireEvents } from '@/lib/club-events-auth';
import { changeClubEvent, deleteClubEvent, eventListedOnLines, readClubEvent, readEventFieldTime, readEventPagePaths, readEventVenues } from '@/lib/club-events-server';
import { PAID_WORDS } from '@/lib/club-event-paid-words';
import { eventSideFacts, letGoLine } from '@/lib/club-event-field-time-server';
import { readEventSignupForm } from '@/lib/club-event-signup-server';
import { teamsSignUp, type ClubEventDraft } from '@/lib/club-events';
import { isCampKind } from '@/lib/club-event-camp';
import { readMoveTeams } from '@/lib/club-event-team-list-server';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { paidEventsOpen } from '@/lib/paid-events-open';
import { readEventShut } from '@/lib/club-event-shut-server';
import { readMoveStanding } from '@/lib/club-event-move-server';
import { gstRegisteredOn, readClubGstHst, readClubTaxRate, type ClubTaxRate } from '@/lib/club-money-settings-server';
import { tournamentToday } from '@/lib/timezone';

/** Board Ready Stage 7 (C14): a camp's GST/HST fact, said only to a club registered today (null otherwise, and on every other kind). */
async function readCampTax(orgId: string): Promise<{ rate: ClubTaxRate | null } | null> {
  const today = tournamentToday();
  if (!gstRegisteredOn(await readClubGstHst(orgId), today)) return null;
  return { rate: await readClubTaxRate(orgId, today) };
}

/**
 * ONE EVENT (Board Ready Stage 5, Part 1). Anyone who opens Events.
 * GET    — the event and the Where list's venues (its page, and its window already editing); Part 2: its field time, a line
 *          each with its schedule, and ruling 12's amber line while a closure of its place lasts (null otherwise); Session 3: `listedOn`, the page's Listed on lines.
 *          Part 3: `publicPath`, the event's page inside the club's site (null for a Club staff event that was never Everyone).
 *          Part 3 Session 3: `signupQuestions`, the Sign-up card's question names (label, asked, health), never an answer.
 *          Stage 7: `campTax`, a camp's GST/HST fact (the club's rate), only while the club is registered.
 * PATCH  — the window's change, saved as you go (ask 3): the whole draft, proved whole; a refused field comes back keyed by
 *          field and nothing is written. Part 2 ruling 7: a new day or venue lets go of the field time it no longer fits (mig
 *          562's trigger); `letGo` is the window's one line saying which. A new time keeps it.
 * DELETE — "Delete the event" (ask 4: delete only in Part 1).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ eventId: string }> };
const notFound = () => NextResponse.json({ error: W.say.notFound, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  try {
    const orgId = gate.ctx.org.id;
    const [event, venues] = await Promise.all([readClubEvent(orgId, eventId), readEventVenues(orgId)]);
    if (!event) return notFound();
    const [facts, listedOn, pages, form, standing, shut, campTax] = await Promise.all([
      eventSideFacts(orgId, event), eventListedOnLines(orgId, event), readEventPagePaths(orgId, [event.id]),
      event.shownTo === 'everyone' ? readEventSignupForm(event.id) : Promise.resolve(null),
      // Session 4B Session 2 (ruling 1): who a move would tell — once anyone is paid or held, the window's day, start time and
      // venue read as plain values and Move this event is the door. Only while paid events are open. A CANCELLED event is counted
      // too (Part 4 Session 5): the database still holds its day and venue while a sign-up with money stands, so its window is locked
      // with a notice; the page never offers Move on a cancelled event (EventPage `standing`).
      // Part 4: a team-only event (team lists, no public page) is counted too: its team bills lock the day the same way.
      paidEventsOpen() && (event.shownTo === 'everyone' || teamsSignUp(event.signup)) ? readMoveStanding(event.id) : Promise.resolve(null),
      readEventShut(orgId, event).catch(() => null),
      event.camp ? readCampTax(orgId).catch(() => null) : Promise.resolve(null),
    ]);
    // Part 4 (drawing tab 2): the offered teams that haven't sent a list, named in the Move window.
    if (standing && standing.priced > 0) standing.teamsNotAnswered = await readMoveTeams(orgId, event);
    const signupQuestions = (form?.questions ?? []).map(q => ({ label: q.label, asked: q.asked, health: q.health }));
    return NextResponse.json({ event, venues, ...facts, listedOn, publicPath: pages.get(event.id) ?? null, signupQuestions, standing, shut, campTax });
  } catch (err) {
    return captureAndJson(err, { error: W.list.loadFailed, code: 'load_failed' }, 500);
  }
}, { route: '/api/admin/events/[eventId]' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  const body = await req.json().catch(() => null) as ClubEventDraft | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: W.say.failed }, { status: 400 });
  const orgId = gate.ctx.org.id;
  const was = await readClubEvent(orgId, eventId);
  if (!was) return notFound();
  // Ruling 7's line needs what the event held BEFORE the write (the trigger lets go inside it) — read only for a move.
  const lastDay = body.severalDays === true ? body.endsOn : body.startsOn;
  // A camp or clinic (Board Ready Stage 7 C4): any session change can let time go (its days and times are the fit).
  const camp = !!was.camp || isCampKind(body.kind);
  const moves = camp || body.venueId !== was.venueId || body.startsOn !== was.startsOn || lastDay !== was.endsOn;
  const before = moves ? (await readEventFieldTime(orgId, [eventId])).get(eventId) ?? [] : [];
  const saved = await changeClubEvent(orgId, eventId, body);
  if (!saved.ok) {
    if ('notFound' in saved) return notFound();
    return NextResponse.json({ error: Object.values(saved.errors)[0] ?? W.say.failed, fieldErrors: saved.errors }, { status: 400 });
  }
  // The line is a courtesy: its read never fails the save that already happened.
  const letGo = before.length && (camp || was.venueId !== saved.event.venueId || was.startsOn !== saved.event.startsOn || was.endsOn !== saved.event.endsOn)
    ? await readEventFieldTime(orgId, [eventId])
      .then(after => letGoLine(orgId, before, after.get(eventId) ?? [], was.venueId !== saved.event.venueId ? 'place' : 'day'))
      .catch(() => null)
    : null;
  return NextResponse.json({ event: saved.event, letGo });
}, { route: '/api/admin/events/[eventId]' });

export const DELETE = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireEvents(req);
  if ('failure' in gate) return gate.failure;
  const { eventId } = await params;
  if (!isUuid(eventId)) return notFound();
  const gone = await deleteClubEvent(gate.ctx.org.id, eventId);
  // Part 4 ruling 8 (mig 578 ES021): refused once anyone is held or has paid, even if refunded since.
  if (gone === 'money') return NextResponse.json({ error: PAID_WORDS.refuse.delete, code: 'money_moved' }, { status: 409 });
  return gone ? NextResponse.json({ ok: true }) : notFound();
}, { route: '/api/admin/events/[eventId]' });
