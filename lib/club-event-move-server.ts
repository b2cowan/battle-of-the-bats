import 'server-only';
/**
 * MOVE THIS EVENT — the server's door (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B rulings 1 and 2; /legal 4B M1, M2, M3,
 * M5, S6, S7, S8; mig 592). The press goes through `club_event_move()`, the only thing that may change a paid event's day, start
 * time or venue (every other door meets `club_events_move_guard`, ES051); then each sign-up still holding spots gets ONE email in
 * the wording its money takes (paid · bank still clearing · payment taken back · held), naming no one, with the Your sign-up link
 * only. Released, ended and refunded sign-ups get none. A free event never comes here (it edits in its window, silently).
 * Also: the venue library's question (is a paid event held at this venue?) and the daily 7-day reminder (/legal S7).
 */
import { supabaseAdmin } from './supabase-admin';
import { escapeHtml } from './email';
import { warmEmailParagraph } from './email-envelope-warm';
import { notify } from './notify';
import { isUuid } from './utils';
import { formatShortWeekdayDate, orgDayKey, tournamentNow, tournamentToday } from './timezone';
import { dayAndClockWords } from './calendar-recipe';
import { isManualHold } from './club-event-price';
import type { ClubEvent, EventFieldErrors } from './club-events';
import { readClubEvent, readUpcomingEventsAtVenue } from './club-events-server';
import { sendEventNotices } from './club-event-signup-server';
import { contactOf, type MailOrg } from './club-event-card-server';
import { eventMoneyPeople, eventNoticeHref } from './money-notice-people';
import { MOVE_WORDS as MV } from './club-event-move-words';
import { checkMove, moveNotice, moveWhen, type MoveDraft, type MoveKind } from './club-event-move';
import { tellTeamsMoved, type MovedTeam, type TeamsTold } from './club-event-team-notice-server';

// The sign-ups a move would tell are read through the sign-ups' one door (the taken-off readers guard).
export { readMoveStanding, type MoveStanding } from './club-event-signup-server';

export type MoveResult =
  | { ok: true; event: ClubEvent; notice: { tone: 'good' | 'bad'; text: string } }
  | { ok: false; status: number; error: string; fieldErrors?: EventFieldErrors };

/** `cutTo`: a by-hand hold the move shortened, and the moment it now ends (owner 2026-12-03, /legal call 2); null otherwise.
 *  `promised` (mig 648): the payment was promised a full refund at a move (this one ticked, an earlier one, or its old line). */
type Told = { signupId: string; paymentId: string | null; kind: MoveKind; cutTo?: string | null; promised?: boolean };

/** Move it and tell them. `event` is the event as read before the press (the email's "Before"). `refundAll` is the window's
 *  "Refund anyone who asks, in full, until the new day" ("A move is the club's choice", RULED 2026-12-14; unticked by default). */
export async function moveClubEvent(org: MailOrg, event: ClubEvent, body: Partial<MoveDraft>, actor: { id: string | null; name: string },
  refundAll = false): Promise<MoveResult> {
  if (event.cancelledAt) return { ok: false, status: 409, error: MV.window.refuse.cancelled };
  const now = tournamentNow();
  const checked = checkMove(event, body, now.date, now.time);
  if (!checked.ok) return { ok: false, status: 400, error: checked.error ?? Object.values(checked.errors)[0] ?? MV.window.refuse.failed, fieldErrors: checked.errors };
  const m = checked.value;
  if (!isUuid(m.venueId)) return { ok: false, status: 400, error: MV.window.refuse.venue_gone, fieldErrors: { venueId: MV.window.refuse.venue_gone } };
  const { data, error } = await supabaseAdmin.rpc('club_event_move', {
    p_org: org.id, p_event: event.id, p_starts_on: m.startsOn, p_ends_on: m.endsOn, p_all_day: m.allDay,
    p_start_time: m.startTime, p_end_time: m.endTime, p_venue: m.venueId, p_actor: actor.id, p_actor_name: actor.name,
    p_refund_all: refundAll,
  });
  if (error) {
    if (error.code === 'ES052') {
      const why = (error.message in MV.window.refuse ? error.message : 'failed') as keyof typeof MV.window.refuse;
      const field = why === 'day_past' ? { startsOn: MV.window.refuse.day_past } : why === 'venue_gone' ? { venueId: MV.window.refuse.venue_gone } : undefined;
      return { ok: false, status: why === 'gone' ? 404 : 409, error: MV.window.refuse[why], fieldErrors: field };
    }
    throw error;
  }
  const told = ((data as { signups: Told[] }).signups ?? []);
  // Part 4 (mig 641, ruling 56): the teams that sent a list come back apart from the families (a team list has no email address).
  const teams = ((data as { teams?: MovedTeam[] }).teams ?? []);
  // The move is committed: a failed read must not tell staff it didn't move (a second press would find "nothing changed" and the
  // families would never be told). Fall back to what was moved.
  const after = (await readClubEvent(org.id, event.id).catch(() => null))
    ?? { ...event, startsOn: m.startsOn, endsOn: m.endsOn, allDay: m.allDay, startTime: m.startTime, endTime: m.endTime, venueId: m.venueId };
  let notices: { sent: number; failed: number } | null = null;
  let sendFailed = false;
  if (told.length) {
    const sent = await tellMoved(org, event, after, told).catch(e => {
      console.error('[club-event-move] the move emails failed', e instanceof Error ? e.message : String(e));
      sendFailed = true;
      return null;
    });
    if (sent) notices = { sent: sent.sent, failed: sent.failed };
  }
  let teamsTold: TeamsTold | null = null;
  if (teams.length) {
    teamsTold = await tellTeamsMoved(org, event, after, teams, actor.id).catch(e => {
      console.error('[club-event-move] the team move notices failed', e instanceof Error ? e.message : String(e));
      return { told: 0, failed: teams.map(t => t.teamName) };
    });
  }
  return { ok: true, event: after, notice: moveNotice(event, after, notices, sendFailed, teamsTold) };
}

/** One email to each sign-up told, in its own wording (/legal M1), through the shared event-notice door (the batch, the club's
 *  face, the Your sign-up button, the reference and the footnote). */
async function tellMoved(org: MailOrg, before: ClubEvent, after: ClubEvent, told: readonly Told[]) {
  const E = MV.email;
  const [contact, rails] = await Promise.all([
    contactOf(org.id),
    railsOf(told.flatMap(t => (t.kind === 'taken_back' && t.paymentId ? [t.paymentId] : []))),
  ]);
  const nowLine = E.now(moveWhen(after), after.location);
  const beforeLine = E.before(moveWhen(before), before.location);
  const bodies = new Map<string, { body: string; extraHtml?: string }>();
  for (const t of told) {
    // /legal M2: each sign-up's own promise picks its words (one event can hold both after an unticked move).
    const own = t.kind === 'paid' ? E.paid(org.name, after.name, !!t.promised)
      : t.kind === 'clearing' ? E.clearing(org.name, after.name, !!t.promised)
        : t.kind === 'taken_back' ? E.takenBack(org.name, rails.get(t.paymentId ?? '') ?? null, contact)
          : E.held;
    // A payment taken back does not stay as it is: the club decides (the wording says so), so it carries no "stays" line. Nor does a
    // hold the move shortened: it says when the spots are now held until, in place of "stays as it is, with the same spots".
    const cut = t.kind === 'held' && t.cutTo && !isManualHold(t.cutTo) ? dayAndClockWords(t.cutTo) : null;   // "Sat, Jun 26, 6:00 p.m."; a hold the club releases by hand is never shortened (mig 644)
    const lines = [`${escapeHtml(nowLine)}<br>${escapeHtml(beforeLine)}`,
      ...(cut ? [escapeHtml(E.heldShorter(cut, after.name))] : t.kind === 'taken_back' ? [] : [escapeHtml(E.stays)]), escapeHtml(own)];
    // A payment taken back already says whom to write to; every other wording ends with the questions line (tab 6).
    if (t.kind !== 'taken_back') lines.push(escapeHtml(E.questions(contact, org.name)));
    bodies.set(t.signupId, { body: E.opening(org.name, after.name), extraHtml: lines.map(warmEmailParagraph).join('\n') });
  }
  return sendEventNotices(org, after, 'moved', tournamentToday(), bodies, { only: new Set(bodies.keys()) });
}

async function railsOf(paymentIds: readonly string[]): Promise<Map<string, 'card' | 'bank_debit' | null>> {
  if (!paymentIds.length) return new Map();
  const { data, error } = await supabaseAdmin.from('club_event_payments').select('id, rail').in('id', [...paymentIds]);
  if (error) throw error;
  return new Map(((data ?? []) as { id: string; rail: 'card' | 'bank_debit' | null }[]).map(r => [r.id, r.rail]));
}

/**
 * The Venue library's question before a rename or a new address (owner call 1, 2026-12-03; /legal 4B S8): the upcoming events held
 * at this venue with anyone paid or held. A change to the venue's words would move them, so the library refuses it and names them.
 */
export async function pricedEventsAtVenue(orgId: string, venueId: string): Promise<string[]> {
  const events = await readUpcomingEventsAtVenue(orgId, venueId, tournamentToday());
  const counts = await Promise.all(events.map(e => supabaseAdmin.rpc('club_event_priced_standing', { p_event: e.id })));
  const out: string[] = [];
  counts.forEach(({ data: n, error }, i) => {
    if (error) throw error;
    if (Number(n) > 0) out.push(events[i].name);
  });
  return out;
}

/**
 * /legal 4B S7 (owner call 2, 2026-12-03): an after-move request still unanswered 7 days after the later of its asking and the move
 * puts ONE reminder in the club's Needs attention (owners and those who open Events — `eventMoneyPeople`, which until Stage 1 N1
 * read owners only although this said both; the contact's name only; never a family email). It opens the sign-up (D5).
 * The database claims each once (`club_event_withdraw_reminders_due`). It rides the daily job. Counts only come back.
 */
export async function remindMovedRequests(now = new Date()): Promise<{ reminded: number }> {
  const { data, error } = await supabaseAdmin.rpc('club_event_withdraw_reminders_due', { p_now: now.toISOString() });
  if (error) throw error;
  const due = (data ?? []) as { request_id: string; org_id: string; event_id: string | null; payment_id: string }[];
  let reminded = 0;
  // The database stamps a request as reminded when it hands it over. A reminder that did not go (the event or club is gone, nobody to
  // tell, the notice threw) gives its stamp back, so the next daily run tries again instead of losing the only reminder.
  const giveBack = (id: string) => supabaseAdmin.from('club_event_withdraw_requests').update({ reminded_at: null }).eq('id', id)
    .then(r => { if (r.error) console.error('[club-event-move] a reminder claim was not released:', r.error.message); });
  for (const d of due) {
    try {
    const [{ data: org }, ev, { data: m }, { data: q }] = await Promise.all([
      supabaseAdmin.from('organizations').select('id, name, slug').eq('id', d.org_id).maybeSingle(),
      d.event_id ? readClubEvent(d.org_id, d.event_id) : Promise.resolve(null),
      supabaseAdmin.from('club_event_payments').select('contact_name, signup_id, move_promised_at').eq('id', d.payment_id).maybeSingle(),
      supabaseAdmin.from('club_event_withdraw_requests').select('asked_at').eq('id', d.request_id).maybeSingle(),
    ]);
    if (!org || !ev) { await giveBack(d.request_id); continue; }
    const userIds = await eventMoneyPeople(d.org_id);
    if (!userIds.length) { await giveBack(d.request_id); continue; }
    const contact = ((m?.contact_name as string | null) ?? '').trim() || 'The contact';
    const asked = q?.asked_at ? formatShortWeekdayDate(orgDayKey(q.asked_at as string)) : '';
    // /legal S2: every request after a move is reminded; "a refund is still owed" only when the move promised one (mig 648).
    const promised = !!m?.move_promised_at;
    // The request's own kind of notice, so answering it clears this one too (Needs attention's resolver reads `requestId`).
    await notify({
      orgId: d.org_id, userIds, eventType: 'event_withdraw_request',
      title: promised ? MV.notice.reminderTitle(ev.name) : MV.notice.reminderTitlePolicy(ev.name),
      body: promised ? MV.notice.reminderBody(contact, asked) : MV.notice.reminderBodyPolicy(contact, asked),
      link: eventNoticeHref(org.slug as string, ev.id, (m?.signup_id as string | null) ?? null), metadata: { requestId: d.request_id, reminder: true },
    }).then(() => { reminded += 1; })
      .catch(async e => {
        console.error('[club-event-move] a reminder did not go:', e instanceof Error ? e.message : String(e));
        await giveBack(d.request_id);
      });
    } catch (e) {
      console.error('[club-event-move] a reminder could not be made:', e instanceof Error ? e.message : String(e));
      await giveBack(d.request_id);
    }
  }
  return { reminded };
}
