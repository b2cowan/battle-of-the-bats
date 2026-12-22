/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CAMP'S INSTRUCTORS AND HELPERS — THE RULES, PURE (Board Ready Stage 7, Session 5; ruling 15; drawing tab 8, asks C12a to
 * C12d, C19, C20, C23, C24 ruled A 2026-12-17; C23 changed 2026-12-21: Remove ends camp access only, nobody is signed out).
 *
 *   · An INSTRUCTOR is a People person, 18 or older (the club ticks it, then the person on accepting), invited by one email as
 *     the house-league coach is, never a club member. A HELPER is a name on a session: any age, no invite, no sign-in.
 *   · An instructor sees a session's ACCEPTED children only, and only from the day before its first day to the day after its
 *     last (the window). Outside it: a line, and nothing else.
 *   · On the roster: the name (a tap: the guardian's phone, and any answer marked for instructors that is not a health one,
 *     unrecorded), "10 this year", a Health button only when a marked health answer is filled and is not a "no", and a Here box.
 *   · Nothing here reads a database; the server (`club-camp-instructor-server.ts`, `club-camp-staff-server.ts`) hands it rows.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export type CampStaffKind = 'instructor' | 'helper';
export const CAMP_STAFF_KINDS: readonly CampStaffKind[] = ['instructor', 'helper'];

/** People's seat for a camp role (mig 671: club_helper_roles.source 'camp'). */
export const campRoleSeat = (kind: CampStaffKind): 'camp_instructor' | 'camp_helper' => (kind === 'instructor' ? 'camp_instructor' : 'camp_helper');

/** An instructor's invite lasts seven days, as the house-league coach's. */
export const CAMP_INVITE_DAYS = 7;

/** A day moved by whole days (YYYY-MM-DD, calendar arithmetic in UTC so no zone shifts it). */
export function shiftDay(day: string, by: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + by);
  return d.toISOString().slice(0, 10);
}

/** The window an instructor sees a session in: the day before its first day to the day after its last, both inclusive. */
export function staffWindow(days: readonly string[]): { opens: string; closes: string } | null {
  if (days.length === 0) return null;
  const sorted = [...days].sort();
  return { opens: shiftDay(sorted[0], -1), closes: shiftDay(sorted[sorted.length - 1], 1) };
}

export type WindowState = 'before' | 'open' | 'after';

export function windowState(days: readonly string[], today: string): WindowState {
  const w = staffWindow(days);
  if (!w || today > w.closes) return 'after';
  return today < w.opens ? 'before' : 'open';
}

/** The last day a staff line's camp role is live: the day after its last session's last day (null with no session). */
export function staffRoleLastDay(sessionDays: readonly (readonly string[])[]): string | null {
  const all = sessionDays.flat().sort();
  return all.length ? shiftDay(all[all.length - 1], 1) : null;
}

/** A session's day number, "day 1 of 5", for today (null when today is not one of its days). */
export function dayOf(days: readonly string[], today: string): { n: number; of: number } | null {
  const sorted = [...days].sort();
  const i = sorted.indexOf(today);
  return i < 0 ? null : { n: i + 1, of: sorted.length };
}

/**
 * Does a marked health answer earn the Health button? Only when it is filled and is not a "no" (/legal S1, L24): a yes-or-no
 * answered No, or words that only say no ("No", "None", "N/A", "Nothing"), show nothing; anything else does, so a "None known"
 * still shows (the safe side).
 */
export function healthAnswerShows(answer: { bool?: boolean | null; text?: string | null }): boolean {
  if (answer.bool === false) return false;
  if (answer.bool === true) return true;
  const t = (answer.text ?? '').trim().toLowerCase().replace(/[.!]+$/, '');
  if (!t) return false;
  return !['no', 'none', 'n/a', 'na', 'nothing', 'nil'].includes(t);
}

/** The sessions pill's order: open windows first (the earliest-starting first), then the ones ahead, then the ended. */
export function orderStaffSessions<T extends { days: readonly string[]; sessionName: string; state?: WindowState | 'cancelled' }>(sessions: readonly T[], today: string): T[] {
  const rank: Record<WindowState | 'cancelled', number> = { open: 0, before: 1, after: 2, cancelled: 3 };
  const stateOf = (s: T) => s.state ?? windowState(s.days, today);
  const first = (s: T) => [...s.days].sort()[0] ?? '';
  return [...sessions].sort((a, b) => rank[stateOf(a)] - rank[stateOf(b)]
    || first(a).localeCompare(first(b)) || a.sessionName.localeCompare(b.sessionName));
}

/** May an instructor tick Here for this day? A day of the session, not after today, inside the window. */
export function hereDayAllowed(days: readonly string[], day: string, today: string): boolean {
  return days.includes(day) && day <= today && windowState(days, today) === 'open';
}

/** What C19 counts: a child holding a spot with a filled health answer to a health question that no instructor may see. */
export function hiddenHealthCount(children: readonly { healthUnseen: boolean }[]): number {
  return children.filter(c => c.healthUnseen).length;
}

/** The state an invited instructor's line reads as, for the club. */
export type StaffLineState = 'helper' | 'invited' | 'invite_failed' | 'expired' | 'accepted';

export function staffLineState(row: { kind: CampStaffKind; acceptedAt: string | null; inviteFailedAt: string | null; expiresAt: string | null }, now: Date): StaffLineState {
  if (row.kind === 'helper') return 'helper';
  if (row.acceptedAt) return 'accepted';
  if (row.inviteFailedAt) return 'invite_failed';
  if (!row.expiresAt || new Date(row.expiresAt).getTime() <= now.getTime()) return 'expired';
  return 'invited';
}

// ─── The instructor's card on Today (owner 2026-12-22, after walk §717 E; read in club-camp-instructor-places.ts) ─────────────

export type PlaceLine = { id: string; org_id: string; club_events: { name: string; cancelled_at: string | null } | null };
export type PlaceSession = { staff_id: string; club_event_sessions: { days: string[]; cancelled_at: string | null } | null };

/** The card's rule: each club's camp names, from the person's accepted live lines and their sessions, on `today`. */
export function instructorCampsByOrg(lines: readonly PlaceLine[], sessions: readonly PlaceSession[], today: string): Map<string, string[]> {
  const liveLines = new Set(sessions
    .filter(r => r.club_event_sessions && !r.club_event_sessions.cancelled_at && windowState(r.club_event_sessions.days, today) !== 'after')
    .map(r => r.staff_id));
  const byOrg = new Map<string, Set<string>>();
  for (const l of lines) {
    if (l.club_events?.cancelled_at || !liveLines.has(l.id)) continue;
    const camps = byOrg.get(l.org_id) ?? new Set<string>();
    if (l.club_events?.name) camps.add(l.club_events.name);
    byOrg.set(l.org_id, camps);
  }
  return new Map([...byOrg].map(([org, camps]) => [org, [...camps].sort((x, y) => x.localeCompare(y))]));
}
