/**
 * DOCUMENT TYPES — THE RULES, PURE (Board Ready Stage 3, Session 2; rulings 4 and 5). A club names the documents it keeps for
 * the people who help; each says how long it lasts and who needs it. Everything here is a function of rows already read, so the
 * unit tests hold the rulings without a database.
 *
 *   · NEEDED BY is a list of KEYS, so a seat or a group needs no table:
 *       group:coaches   every rep staff seat (any seat) and every house-league coach ("Every coach")
 *       seat:head_coach rep team head coaches only ("Head coaches", the narrower choice)
 *       group:board     the board seats (BOARD_ROLES: owner, admin, league admin, registrar, treasurer)
 *       seat:staff      members holding the Staff seat (a VP limited to rep teams: ruling 15)
 *       seat:official   members holding the Volunteer seat (the member role's own label)
 *       name:<id>       a role the club made ("Bench helper")
 *       group:camp_instructors / group:camp_helpers  a camp's Instructors / Helpers (Board Ready Stage 7 C12d, mig 671), offered
 *                       once the club has a camp (`CAMP_GROUPS`), each set apart from the other
 *     A key that matches nobody (a role name the club later removed) is harmless. Leaving it empty is allowed: the type is kept
 *     for anyone who holds one, and nobody is Missing it.
 *   · A LIVE role is what is needed; an ended role needs nothing (a person not helping now is never Missing, /legal §2).
 *   · LASTS is whole months after the date received, or null for never; a new length applies to documents added from then on.
 */

import { BOARD_ROLES } from './board-people';
import type { HelperSource } from './club-people-model';

export const GROUP_COACHES = 'group:coaches';
export const GROUP_BOARD = 'group:board';
export const SEAT_HEAD_COACH = 'seat:head_coach';
export const SEAT_STAFF = 'seat:staff';
export const SEAT_VOLUNTEER = 'seat:official';
export const NAME_PREFIX = 'name:';
export const GROUP_CAMP_INSTRUCTORS = 'group:camp_instructors';
export const GROUP_CAMP_HELPERS = 'group:camp_helpers';

/** The groups and seats offered in Needed by, in the order the drawing ticks them. The club's own roles follow, one tick each. */
export const NEEDED_BY_GROUPS = [GROUP_COACHES, SEAT_HEAD_COACH, GROUP_BOARD, SEAT_STAFF, SEAT_VOLUNTEER] as const;
/** A camp's two groups (C12d), offered after the others once the club has a camp; a stored one always reads. */
export const CAMP_GROUPS = [GROUP_CAMP_INSTRUCTORS, GROUP_CAMP_HELPERS] as const;
const ALL_GROUPS: readonly string[] = [...NEEDED_BY_GROUPS, ...CAMP_GROUPS];

export const nameKey = (roleNameId: string) => `${NAME_PREFIX}${roleNameId}`;

/** The part of a role the rule reads (a `RoleView` fits). */
export interface NeedRole { source: HelperSource; seat: string | null; roleNameId: string | null; live: boolean }
export interface NeedPerson { id: string; live: boolean; roles: readonly NeedRole[] }

const REP_OR_LEAGUE: readonly HelperSource[] = ['rep_seat', 'rep_invite', 'league_coach'];

/** Whether one role is named by one key. */
export function roleMatchesKey(role: NeedRole, key: string): boolean {
  switch (key) {
    case GROUP_COACHES: return REP_OR_LEAGUE.includes(role.source);
    case SEAT_HEAD_COACH: return (role.source === 'rep_seat' || role.source === 'rep_invite') && role.seat === 'head_coach';
    case GROUP_BOARD: return role.source === 'member' && (BOARD_ROLES as readonly string[]).includes(role.seat ?? '');
    case SEAT_STAFF: return role.source === 'member' && role.seat === 'staff';
    case SEAT_VOLUNTEER: return role.source === 'member' && role.seat === 'official';
    case GROUP_CAMP_INSTRUCTORS: return role.source === 'camp' && role.seat === 'camp_instructor';
    case GROUP_CAMP_HELPERS: return role.source === 'camp' && role.seat === 'camp_helper';
    default:
      return key.startsWith(NAME_PREFIX) && role.source === 'club' && role.roleNameId === key.slice(NAME_PREFIX.length);
  }
}

/** Whether a person needs a type: a LIVE role of theirs is named by one of its keys. */
export function personNeeds(person: Pick<NeedPerson, 'live' | 'roles'>, neededBy: readonly string[]): boolean {
  if (!person.live || neededBy.length === 0) return false;
  return person.roles.some(r => r.live && neededBy.some(k => roleMatchesKey(r, k)));
}

/** The people (by id) who need a type. */
export function peopleNeeding(people: readonly NeedPerson[], neededBy: readonly string[]): string[] {
  return people.filter(p => personNeeds(p, neededBy)).map(p => p.id);
}

/**
 * What a change to Needed by did, said at once with Undo (ruling 5): the people who need the type now and did not before, and of
 * those, the ones who hold no current document of it, who are now Missing. `holders` is the people (by id) holding one.
 */
export function neededByChange(people: readonly NeedPerson[], before: readonly string[], after: readonly string[], holders: ReadonlySet<string>) {
  const was = new Set(peopleNeeding(people, before));
  const now = peopleNeeding(people, after);
  const added = now.filter(id => !was.has(id));
  return { nowNeed: now.length, newlyNeed: added.length, newlyMissing: added.filter(id => !holders.has(id)).length };
}

// ── Lasts ─────────────────────────────────────────────────────────────────────────────────────────

export const MAX_LASTS_MONTHS = 600;

/** The one reading of a typed length: a whole number of months from 1 to 600, else null (`ok` false) so the form can say so. */
export function readLasts(raw: unknown): { ok: true; months: number } | { ok: false } {
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' && /^\s*\d{1,3}\s*$/.test(raw) ? Number(raw) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= MAX_LASTS_MONTHS ? { ok: true, months: n } : { ok: false };
}

/** A new document's expiry from its type: `received` (YYYY-MM-DD) plus the months, clamped to the month's last day; null = never. */
export function expiryFrom(received: string, lastsMonths: number | null): string | null {
  if (lastsMonths == null) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(received);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1 + lastsMonths;
  const targetYear = y + Math.floor(mo / 12);
  const targetMonth = ((mo % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const day = Math.min(Number(m[3]), lastDay);
  return `${String(targetYear).padStart(4, '0')}-${String(targetMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** The keys a request may carry: the groups offered (the camp two included), or a club role name's. Anything else is dropped, never stored. */
export function cleanNeededBy(raw: unknown, roleNameIds: ReadonlySet<string>): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const k of raw) {
    if (typeof k !== 'string' || out.includes(k)) continue;
    if (ALL_GROUPS.includes(k) || (k.startsWith(NAME_PREFIX) && roleNameIds.has(k.slice(NAME_PREFIX.length)))) out.push(k);
  }
  return out;
}

/** The order the Needed by column and window list keys in: the groups as offered, then the club's roles by name. */
export function orderKeys(keys: readonly string[], roleNameOf: (id: string) => string | null): string[] {
  const groups = ALL_GROUPS.filter(g => keys.includes(g));
  const names = keys.filter(k => k.startsWith(NAME_PREFIX) && roleNameOf(k.slice(NAME_PREFIX.length)))
    .sort((a, b) => (roleNameOf(a.slice(NAME_PREFIX.length)) ?? '').localeCompare(roleNameOf(b.slice(NAME_PREFIX.length)) ?? ''));
  return [...groups, ...names];
}
