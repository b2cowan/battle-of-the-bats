/**
 * MOVE THIS EVENT — the pure rules (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B ruling 1; /legal 4B M1, M3, M5, S6). The
 * window's fields are the event window's own (Day or Several days, the start and end, All day, the venue), proved by the event's
 * own check so a refusal reads the same words; what the page notice says moved; and how an email writes a day and a time. No
 * server imports: the window, the route and a unit test read these.
 */
import { checkEventDraft, draftOf, eventDayLine, type ClubEvent, type ClubEventDraft, type EventFieldErrors } from './club-events';
import { MOVE_WORDS as MV } from './club-event-move-words';
import { TEAM_BILL_WORDS } from './club-event-team-bill-words';
import { linePromisesMoveRefund } from './club-event-paid-words';
import { formatShortWeekdayDate } from './timezone';
import { formatTime } from './utils';

/** The Move window's fields (tab 1): everything else about the event stays as it is. */
export type MoveDraft = Pick<ClubEventDraft, 'startsOn' | 'endsOn' | 'severalDays' | 'allDay' | 'startTime' | 'endTime' | 'venueId'>;
export const MOVE_FIELDS = ['startsOn', 'endsOn', 'severalDays', 'allDay', 'startTime', 'endTime', 'venueId'] as const;

export function moveDraftOf(e: ClubEvent): MoveDraft {
  const d = draftOf(e);
  return { startsOn: d.startsOn, endsOn: d.endsOn, severalDays: d.severalDays, allDay: d.allDay, startTime: d.startTime, endTime: d.endTime, venueId: d.venueId };
}

export type CheckedMove = { startsOn: string; endsOn: string; allDay: boolean; startTime: string | null; endTime: string | null; venueId: string };

/**
 * Prove a move with the event's own check (the same words under the same fields), then the move's own rules: the day is still to
 * come (/legal S6), and the day, start time or venue changes (the end time alone isn't a move: /legal S9 — it edits in the window).
 */
export function checkMove(e: ClubEvent, body: Partial<MoveDraft>, today: string, nowTime = ''):
  { ok: true; value: CheckedMove } | { ok: false; errors: EventFieldErrors; error?: string } {
  const draft: ClubEventDraft = { ...draftOf(e) };
  for (const k of MOVE_FIELDS) if (k in body) (draft as Record<string, unknown>)[k] = (body as Record<string, unknown>)[k];
  const checked = checkEventDraft(draft, { allowKind: e.kind });
  if (!checked.ok) {
    const errors: EventFieldErrors = {};
    for (const k of ['startsOn', 'endsOn', 'startTime', 'endTime', 'venueId'] as const) if (checked.errors[k]) errors[k] = checked.errors[k];
    // A field the Move window doesn't show can't hold it (the event as stored is whole); one that does is said under it.
    // Sign up by is not a field the Move window shows, but a new first day before it would break the event's own rule (the database
    // refuses it, so the move would fail with no word why): say it under the day.
    if (checked.errors.signupClosesOn && !errors.startsOn) errors.startsOn = checked.errors.signupClosesOn;
    if (Object.keys(errors).length) return { ok: false, errors };
  }
  const v = checked.ok ? checked.value : null;
  const value: CheckedMove = v
    ? { startsOn: v.startsOn, endsOn: v.endsOn, allDay: v.allDay, startTime: v.startTime, endTime: v.endTime, venueId: v.venueId }
    : { startsOn: draft.startsOn, endsOn: draft.severalDays ? draft.endsOn : draft.startsOn, allDay: draft.allDay, startTime: draft.startTime || null, endTime: draft.endTime || null, venueId: draft.venueId };
  if (value.startsOn < today) return { ok: false, errors: { startsOn: MV.window.refuse.day_past } };
  // A start time already gone today: the families would be emailed "you can ask until it starts" about an event that has started.
  if (nowTime && value.startsOn === today && !value.allDay && value.startTime && value.startTime.slice(0, 5) <= nowTime.slice(0, 5)) {
    return { ok: false, errors: { startTime: MV.window.refuse.time_past } };
  }
  if (!movesSomething(e, value)) return { ok: false, errors: {}, error: MV.window.refuse.nothing };
  return { ok: true, value };
}

/** Does it change the day (or its last day), All day, the start time or the venue? The end time alone never does. */
export function movesSomething(e: ClubEvent, m: CheckedMove): boolean {
  return m.startsOn !== e.startsOn || m.endsOn !== e.endsOn || m.allDay !== e.allDay
    || (m.startTime ?? null) !== (e.startTime ?? null) || m.venueId !== (e.venueId ?? '');
}

/** "Sat, Jun 26, 2027, 6:00 p.m." — the move email's and the window's day with its start (tab 6). All day: the day alone. */
export function moveWhen(e: Pick<ClubEvent, 'startsOn' | 'endsOn' | 'allDay' | 'startTime'>): string {
  const day = eventDayLine(e);
  return e.allDay || !e.startTime ? day : `${day}, ${formatTime(e.startTime)}`;
}

/** The page notice's first sentence (tab 1's caption): the new day when the day moved, else the new start, else the new venue. */
export function movedTo(before: ClubEvent, after: ClubEvent): string {
  if (after.startsOn !== before.startsOn || after.endsOn !== before.endsOn) return MV.done.to(formatShortWeekdayDate(after.startsOn));
  if (after.allDay !== before.allDay || after.startTime !== before.startTime) {
    return MV.done.to(after.allDay || !after.startTime ? eventDayLine(after) : formatTime(after.startTime));
  }
  return MV.done.to(after.location);
}

/** The notice whole: what moved, then what was sent ("Sent to 31. 2 couldn't be sent." when some didn't go). */
export function moveNotice(before: ClubEvent, after: ClubEvent, notices: { sent: number; failed: number } | null, sendFailed: boolean,
  teams: { told: number; failed: readonly string[] } | null = null): { tone: 'good' | 'bad'; text: string } {
  // Part 4 (drawing tab 2): the teams in their own line, after the families'.
  const teamLine = !teams || teams.told + teams.failed.length === 0 ? ''
    : teams.failed.length ? ` ${TEAM_BILL_WORDS.moved.doneSome(teams.told, teams.failed)}` : ` ${TEAM_BILL_WORDS.moved.doneAll(teams.told)}`;
  const teamBad = !!teams && teams.failed.length > 0;
  const head = movedTo(before, after);
  if (sendFailed) return { tone: 'bad', text: `${head} ${MV.done.sendFailed}${teamLine}` };
  if (!notices || notices.sent + notices.failed === 0) return { tone: teamBad ? 'bad' : 'good', text: `${head}${teamLine}` };
  if (notices.failed > 0) return { tone: 'bad', text: `${head} ${MV.done.someFailed(notices.sent, notices.failed)}${teamLine}` };
  return { tone: teamBad ? 'bad' : 'good', text: `${head} ${MV.done.allEmailed(notices.sent)}${teamLine}` };
}

/** The four wordings a sign-up's move email takes (/legal M1), and $0.00 sign-ups (nothing to refund) read as held. */
export type MoveKind = 'paid' | 'clearing' | 'taken_back' | 'held' | 'free';

// ── A move is the club's choice (RULED 2026-12-14; mig 648) ─────────────────────────────────────────────────────────────────

/** Where an event was, or went, at one press of Move this event (club_event_moves' from_* / to_*). */
export type MovePlace = { day: string; allDay: boolean; startTime: string | null; venue: string | null };
/** One press of Move this event: when, its full-refund tick, and the event before and after. */
export type EventMove = { at: string; refundAll: boolean; from: MovePlace; to: MovePlace };

/** The moves after a team sent its list, oldest first (club_event_team_after_move's rule: a team that sent after a move knew it). */
export function movesAfterSend(moves: readonly EventMove[], sentAt: string | null): EventMove[] {
  return sentAt ? moves.filter(m => Date.parse(m.at) > Date.parse(sentAt)) : [];
}

/**
 * The team was promised a full refund at a move (mig 648's club_event_team_move_promised, word for word): a move after its list was
 * sent that was ticked, or any such move when its bill keeps the old "cancels or moves" line. A free list (no bill) never is.
 */
export function teamMovePromised(moves: readonly EventMove[], sentAt: string | null, bill: { line: string | null } | null): boolean {
  const after = movesAfterSend(moves, sentAt);
  return after.length > 0 && (after.some(m => m.refundAll) || (!!bill && linePromisesMoveRefund(bill.line)));
}

/**
 * The two ends of what moved, for a team's room (§673 call 4): the day when the day moved; else the start ("6:00 p.m.", or "All
 * day"), so a start-time-only move never reads the same day twice; else the venue (a venue-only move has a box too). `from` is
 * where the event stood before the first of the moves, `to` where it stands after the last.
 */
export function movedEnds(moves: readonly EventMove[], day: (d: string) => string): { from: string; to: string } | null {
  if (!moves.length) return null;
  const a = moves[0].from, b = moves[moves.length - 1].to;
  if (a.day !== b.day) return { from: day(a.day), to: day(b.day) };
  const time = (p: MovePlace) => (p.allDay || !p.startTime ? TEAM_BILL_WORDS.moved.allDay : formatTime(p.startTime));
  if (a.allDay !== b.allDay || (a.startTime ?? '').slice(0, 5) !== (b.startTime ?? '').slice(0, 5)) {
    return { from: `${day(a.day)}, ${time(a)}`, to: `${day(b.day)}, ${time(b)}` };
  }
  if ((a.venue ?? '') !== (b.venue ?? '')) return { from: a.venue ?? '', to: b.venue ?? '' };
  return null; // moved and moved back: nothing to say
}
