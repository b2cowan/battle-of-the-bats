/**
 * PEOPLE FILE RETENTION — THE RULE, PURE (Board Ready Stage 3, Session 4; /legal B2; walk §675 call 3). When a saved file is
 * due to be deleted, from rows already read, so the unit tests hold the promise the screens make without a database.
 *
 *   · THE CLUB'S FILE CLOCK (Settings › People and documents): `when_stopped` = 30 days after the person's last live role
 *     ended (owner 2026-12-15); `12_months` / `36_months` = that long after; `until_deleted` = never by the clock.
 *   · THE CLOCK STARTS at the end of the person's last role or the day the file was added, whichever is LATER (/legal finding 2):
 *     a file added to someone who stopped helping last year is not deleted the same night.
 *   · A PERSON WITH A LIVE ROLE IS NEVER TOUCHED BY THE CLOCK: a coach who returns before the day keeps their files.
 *   · THE EARLIER COPY OF A RENEWAL goes on its own date (`file_remove_after`, 30 days after the renewal was recorded), whatever
 *     the clock or the person's roles say: the notice on the renewal says so.
 *   · Only the FILE goes. The dated record, the document and the person stay.
 */
import type { FileClock } from './club-people-documents';

/** The wait the "30 days after they stop helping" choice means. */
export const WHEN_STOPPED_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

function addMonthsUtc(from: Date, months: number): Date {
  const d = new Date(from.getTime());
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  // Jan 31 + 1 month is the last day of February, never March 3.
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d;
}

/** The latest end among a person's roles, or null while any role is live (or when they have none). */
export function lastRoleEnd(roles: readonly { endedAt: string | null }[]): string | null {
  if (roles.length === 0 || roles.some(r => !r.endedAt)) return null;
  return roles.map(r => r.endedAt as string).reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}

export interface RetentionPerson {
  /** Any role live now. */
  live: boolean;
  /** The latest end of their roles when none is live (`lastRoleEnd`); null when none has ever been recorded. */
  lastEndedAt: string | null;
}
export interface RetentionFile {
  /** When the file was added (the document row's creation: a file attaches only when a document is first added). */
  addedAt: string;
  /** The earlier copy of a renewal: its own removal day. */
  removeAfter: string | null;
}

/** The moment this file is due to go, or null when nothing will delete it by the clock. */
export function fileRemovalDeadline(clock: FileClock, person: RetentionPerson, file: RetentionFile): Date | null {
  const candidates: number[] = [];
  if (file.removeAfter) candidates.push(Date.parse(file.removeAfter));
  if (clock !== 'until_deleted' && !person.live) {
    const added = Date.parse(file.addedAt);
    const from = new Date(Math.max(added, person.lastEndedAt ? Date.parse(person.lastEndedAt) : added));
    const due = clock === 'when_stopped' ? new Date(from.getTime() + WHEN_STOPPED_DAYS * DAY_MS) : addMonthsUtc(from, clock === '12_months' ? 12 : 36);
    candidates.push(due.getTime());
  }
  const valid = candidates.filter(Number.isFinite);
  return valid.length ? new Date(Math.min(...valid)) : null;
}

export function fileRemovalDue(clock: FileClock, person: RetentionPerson, file: RetentionFile, now: Date): boolean {
  const at = fileRemovalDeadline(clock, person, file);
  return !!at && at.getTime() <= now.getTime();
}
