/**
 * PEOPLE — THE RULES, PURE (Board Ready Stage 3, Session 1). Everything here is a function of rows already read, so the
 * unit tests hold the rulings without a database:
 *
 *   · ONE PERSON ON A FACT (ruling 1): a seat joins the person with the same account, else the same email (trimmed,
 *     lower-cased) — the rule Communications already counts coaches by (`unionCoaches`, lib/club-group-email-rules.ts).
 *     A close name is never a fact: it is a question on Duplicates (`proposeDuplicates`).
 *   · A SYNC, NOT A LIVE VIEW: seats are copied into club_helper_roles (mig 626) so a role's end outlives its source (a
 *     removed member's row is deleted; a finished season's coach row stays but no longer counts). `planSync` says what to
 *     insert, refresh, end, reopen and drop; the server applies it. Running it twice changes nothing.
 *   · A JOIN IS A POINTER (Duplicates, "Join as one person"): the joined row keeps its roles and points at the row it was
 *     joined into; every read folds it in (`rootOf`). Undo clears the pointer, so it is exact.
 *   · NOT HELPING NOW: a person with no live role. Never deleted by itself. A person the sync made whose only roles were
 *     invitations that closed unaccepted never helped, so they are not listed at all.
 */

import { normalizeGuardianEmail } from './guardian-email';
import { isValidEmail } from './auth-errors';
import { pairKey } from './families-duplicates';

/** Where a role came from. `camp` (mig 671) is an Instructor or Helper line on a camp: written and ended by the camp code, never by the sync. */
export type HelperSource = 'member' | 'rep_seat' | 'rep_invite' | 'league_coach' | 'club' | 'camp';

/** One live seat, read from the product's own tables, before it is matched to a person. */
export interface SourceSeat {
  source: Exclude<HelperSource, 'club' | 'camp'>;
  /** The source row's id (a member seat's key carries its role: a role change is a new role). */
  sourceKey: string;
  seat: string;
  roleLabel: string;
  title: string | null;
  teamLabel: string | null;
  seasonLabel: string | null;
  repTeamId: string | null;
  leagueTeamId: string | null;
  leagueSeasonId: string | null;
  userId: string | null;
  email: string | null;
  first: string;
  last: string;
}

export interface HelperRow {
  id: string;
  userId: string | null;
  /** The person's own address. EMPTY for a person under 18 (mig 670): a teen is never matched, merged or joined by email. */
  email: string | null;
  /** Ticked "Under 18": no email, no account, no join. Nothing is sent to `parentEmail` (owner 2026-12-21). */
  under18?: boolean;
  parentEmail?: string | null;
  first: string;
  last: string;
  joinedInto: string | null;
  joinedAt: string | null;
  createdBy: string | null;
  addedByName: string | null;
  createdAt: string;
  /** "Send {name} reminders" (Session 3, ruling 10); absent reads as on. */
  remindersOn?: boolean;
}

export interface RoleRow {
  id: string;
  helperId: string;
  source: HelperSource;
  sourceKey: string | null;
  seat: string | null;
  roleNameId: string | null;
  roleLabel: string;
  title: string | null;
  teamLabel: string | null;
  seasonLabel: string | null;
  repTeamId: string | null;
  leagueTeamId: string | null;
  leagueSeasonId: string | null;
  endsWithSeason: boolean;
  startedAt: string;
  endedAt: string | null;
  endedBy: string | null;
  /** The sync ended it, so it may bring it back; a role a person ended never comes back by itself. */
  endedBySync: boolean;
  addedByName: string | null;
  createdAt: string;
}

/** The one email rule (Families keys people by it too, lib/guardian-email.ts); null when there is nothing that could be an
 *  address. */
export function normEmail(e: string | null | undefined): string | null {
  const v = normalizeGuardianEmail(e);
  return v && v.includes('@') ? v : null;
}

/** Who a person under 18 is: their name AND a parent's address (case and spacing aside). Null with no parent address, because a
 *  name alone is not enough to say two teens are one person. Never an email match: this is the only way two entries meet. */
export function minorKey(first: string, last: string, parentEmail: string | null): string | null {
  const parent = normEmail(parentEmail);
  // The stored name is cut at 80 letters, so the key is too: the same teen is the same key before and after they are saved.
  const f = first.trim().slice(0, 80).trim().toLowerCase().replace(/\s+/g, ' ');
  const l = last.trim().slice(0, 80).trim().toLowerCase().replace(/\s+/g, ' ');
  return parent && f && l ? `${f}\u0000${l}\u0000${parent}` : null;
}

/** The one email shape check (lib/auth-errors.ts), on the trimmed address. */
export const looksLikeEmail = (e: string): boolean => isValidEmail(e.trim());

/** "Dana Q. Whitlock" → ["Dana Q.", "Whitlock"]: the last word is the last name (a display name has no split). */
export function splitName(whole: string | null | undefined): { first: string; last: string } {
  const parts = (whole ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: '' };
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts.slice(0, -1).join(' '), last: parts[parts.length - 1] };
}

/**
 * Where a person's reminders and document emails go: their own address; null for a person under 18. OWNER CALL OPEN (plan A5):
 * every reminder is written to the person ("one of yours needs attention", "you got this because you're on…"), so it cannot go
 * to a parent about their child without new words from /legal. Until those exist the parent's address is kept and nothing is sent to it.
 */
export const reminderAddress = (h: { email?: string | null; under18?: boolean }): string | null => (h.under18 ? null : h.email || null);

export const fullName = (p: { first: string; last: string; email?: string | null }) =>
  [p.first, p.last].map(s => s.trim()).filter(Boolean).join(' ') || p.email || '';

/** The row a person resolves to: follow joined_into to the end (a guard stops a cycle; the join takes itself back rather than make one). */
export function rootOf(id: string, byId: ReadonlyMap<string, Pick<HelperRow, 'id' | 'joinedInto'>>): string {
  let at = id;
  for (let i = 0; i < 20; i++) {
    const next = byId.get(at)?.joinedInto;
    if (!next || !byId.has(next)) return at;
    at = next;
  }
  return at;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// THE SYNC
// ════════════════════════════════════════════════════════════════════════════════════════════════

export interface NewHelper { key: string; userId: string | null; email: string; first: string; last: string }
export interface SyncPlan {
  newHelpers: NewHelper[];
  /** A person found by email who now has the account the seat carries. */
  setUser: { id: string; userId: string }[];
  /** A person with no name yet (an invitation's address) whose seat now names them (the accepted account). */
  setName: { id: string; first: string; last: string }[];
  /** helperRef is an existing helper id, or a NewHelper key ("new:…"). */
  insertRoles: (Omit<SourceSeat, 'userId' | 'email' | 'first' | 'last'> & { helperRef: string })[];
  refreshRoles: { id: string; patch: Partial<Pick<RoleRow, 'roleLabel' | 'title' | 'teamLabel' | 'seasonLabel' | 'repTeamId' | 'leagueTeamId' | 'leagueSeasonId' | 'seat'>> }[];
  /** A role whose source is gone: ended on its own date where the source has one, else now. */
  endRoles: { id: string; endedAt: string }[];
  /** A role whose source came back (a reopened season, an unsuspended member). */
  reopenRoles: string[];
  /** An invitation that closed: it never was a role. */
  dropRoles: string[];
}

export interface SyncInput {
  seats: readonly SourceSeat[];
  helpers: readonly HelperRow[];
  roles: readonly RoleRow[];
  /** A gone source's own end (revoked_at, removed_at, the season's finished_at), by role id; absent = now. */
  goneAt?: ReadonlyMap<string, string>;
  /** Club-added roles that end with a season: that season's finish, by season id, when it has finished. */
  finishedSeasons?: ReadonlyMap<string, string>;
  now: string;
}

/** An end, never before the start (compared as times: the database and this server write the same moment differently). */
const notBefore = (end: string, start: string) => (Date.parse(end) < Date.parse(start) ? start : end);

export function planSync({ seats, helpers, roles, goneAt, finishedSeasons, now }: SyncInput): SyncPlan {
  const plan: SyncPlan = { newHelpers: [], setUser: [], setName: [], insertRoles: [], refreshRoles: [], endRoles: [], reopenRoles: [], dropRoles: [] };
  const nameless = new Set(helpers.filter(h => !h.first.trim() && !h.last.trim()).map(h => h.id));
  const byUser = new Map<string, string>();
  const byEmail = new Map<string, string>();
  const userOf = new Map<string, string | null>();
  for (const h of helpers) {
    if (h.userId) byUser.set(h.userId, h.id);
    if (h.email && !h.under18) byEmail.set(h.email, h.id); // a person under 18 is never found by an address (mig 670, /legal H1)
    userOf.set(h.id, h.userId);
  }
  const roleByKey = new Map<string, RoleRow>();
  for (const r of roles) if (r.sourceKey) roleByKey.set(`${r.source}|${r.sourceKey}`, r);

  const seen = new Set<string>();
  // Deterministic order: a person's first seat in this order names a new row.
  const ordered = [...seats].sort((a, b) => `${a.source}|${a.sourceKey}`.localeCompare(`${b.source}|${b.sourceKey}`));
  for (const s of ordered) {
    const key = `${s.source}|${s.sourceKey}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const email = normEmail(s.email);
    let ref = (s.userId ? byUser.get(s.userId) : undefined) ?? (email ? byEmail.get(email) : undefined);
    if (!ref) {
      if (!email) continue; // no account match and no address: nothing to file it under (cannot happen for a real seat)
      ref = `new:${plan.newHelpers.length}`;
      plan.newHelpers.push({ key: ref, userId: s.userId, email, first: s.first.trim(), last: s.last.trim() });
      userOf.set(ref, s.userId);
    } else if (s.userId && !userOf.get(ref) && !byUser.has(s.userId)) {
      // Found by email; the seat brings the account. One account is one person, so it is written only when free.
      if (ref.startsWith('new:')) {
        const n = plan.newHelpers.find(h => h.key === ref);
        if (n) n.userId = s.userId;
      } else {
        plan.setUser.push({ id: ref, userId: s.userId });
      }
      userOf.set(ref, s.userId);
    }
    const first = s.first.trim(), last = s.last.trim();
    if (first || last) {
      if (nameless.has(ref)) {
        plan.setName.push({ id: ref, first, last });
        nameless.delete(ref);
      } else if (ref.startsWith('new:')) {
        const n = plan.newHelpers.find(h => h.key === ref);
        if (n && !n.first && !n.last) { n.first = first; n.last = last; }
      }
    }
    if (s.userId) byUser.set(s.userId, ref);
    if (email && !byEmail.has(email)) byEmail.set(email, ref);

    const have = roleByKey.get(key);
    if (!have) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the person's own fields stay off the role
      const { userId: _u, email: _e, first: _f, last: _l, ...role } = s;
      plan.insertRoles.push({ ...role, helperRef: ref });
      continue;
    }
    const patch: SyncPlan['refreshRoles'][number]['patch'] = {};
    // Compared as stored (the columns' lengths), so a long name is not "changed" on every read.
    const roleLabel = s.roleLabel.slice(0, 80), title = s.title?.slice(0, 80) ?? null;
    const teamLabel = s.teamLabel?.slice(0, 120) ?? null, seasonLabel = s.seasonLabel?.slice(0, 120) ?? null;
    if (have.roleLabel !== roleLabel) patch.roleLabel = roleLabel;
    if (have.title !== title) patch.title = title;
    if (have.teamLabel !== teamLabel) patch.teamLabel = teamLabel;
    if (have.seasonLabel !== seasonLabel) patch.seasonLabel = seasonLabel;
    if (have.repTeamId !== s.repTeamId) patch.repTeamId = s.repTeamId;
    if (have.leagueTeamId !== s.leagueTeamId) patch.leagueTeamId = s.leagueTeamId;
    if (have.leagueSeasonId !== s.leagueSeasonId) patch.leagueSeasonId = s.leagueSeasonId;
    if (have.seat !== s.seat) patch.seat = s.seat;
    if (Object.keys(patch).length) plan.refreshRoles.push({ id: have.id, patch });
    if (have.endedAt && have.endedBySync) plan.reopenRoles.push(have.id);
  }

  for (const r of roles) {
    // A camp role is the camp's to write and end (lib/club-camp-staff-server.ts): the sync never touches it.
    if (r.source === 'camp') continue;
    if (r.source === 'club') {
      // A club-added role that ends with its season (ruling 16): ended by the season's finish, back if it reopens.
      if (!r.endsWithSeason || !r.leagueSeasonId || (r.endedAt && !r.endedBySync)) continue;
      const finished = finishedSeasons?.get(r.leagueSeasonId);
      if (finished && !r.endedAt) plan.endRoles.push({ id: r.id, endedAt: notBefore(finished, r.startedAt) });
      else if (!finished && r.endedAt) plan.reopenRoles.push(r.id);
      continue;
    }
    if (seen.has(`${r.source}|${r.sourceKey}`)) continue;
    if (r.source === 'rep_invite') { plan.dropRoles.push(r.id); continue; }
    if (!r.endedAt) {
      const at = goneAt?.get(r.id) ?? now;
      plan.endRoles.push({ id: r.id, endedAt: notBefore(at, r.startedAt) });
    }
  }
  return plan;
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// THE LIST AND A PERSON
// ════════════════════════════════════════════════════════════════════════════════════════════════

export type RoleWhere = 'member' | 'rep' | 'league' | 'club';

export interface RoleView {
  id: string;
  source: HelperSource;
  seat: string | null;
  label: string;
  /** A member's title ("VP of rep"), shown first with the seat beside it (ruling 15). */
  title: string | null;
  team: string | null;
  season: string | null;
  where: RoleWhere;
  addedBy: string | null;
  invited: boolean;
  live: boolean;
  startedAt: string;
  endedAt: string | null;
  roleNameId: string | null;
  repTeamId: string | null;
  leagueTeamId: string | null;
  leagueSeasonId: string | null;
  endsWithSeason: boolean;
}

export interface PersonView {
  id: string;
  first: string;
  last: string;
  name: string;
  /** The person's own address; empty for a person under 18. */
  email: string;
  /** Ticked "Under 18": never matched or joined by email, no account. */
  under18: boolean;
  /** A parent's address for a person under 18, kept with their record. Nothing is sent to it (owner 2026-12-21). */
  parentEmail: string | null;
  /** Where reminders go: the person's own address; null for a person under 18 (see `reminderAddress`). */
  reminderTo: string | null;
  userId: string | null;
  live: boolean;
  /** The day the last role ended, for a person not helping now. */
  notHelpingSince: string | null;
  roles: RoleView[];
  /** The rows joined into this one (Duplicates), for Undo. */
  joined: { id: string; name: string; email: string }[];
  /** "Send {name} reminders" (Session 3, ruling 10): this row's own switch. */
  remindersOn: boolean;
}

const WHERE_OF: Record<HelperSource, RoleWhere> = { member: 'member', rep_seat: 'rep', rep_invite: 'rep', league_coach: 'league', club: 'club', camp: 'club' };

function roleView(r: RoleRow): RoleView {
  return {
    id: r.id, source: r.source, seat: r.seat, label: r.roleLabel, title: r.title, team: r.teamLabel, season: r.seasonLabel,
    where: WHERE_OF[r.source], addedBy: r.source === 'club' ? r.addedByName : null, invited: r.source === 'rep_invite',
    live: !r.endedAt, startedAt: r.startedAt, endedAt: r.endedAt, roleNameId: r.roleNameId, repTeamId: r.repTeamId,
    leagueTeamId: r.leagueTeamId, leagueSeasonId: r.leagueSeasonId, endsWithSeason: r.endsWithSeason,
  };
}

/** Live roles first (members, then rep, then house league, then the club's own), then ended ones, newest end first. */
const WHERE_ORDER: Record<RoleWhere, number> = { member: 0, rep: 1, league: 2, club: 3 };
function compareRoles(a: RoleView, b: RoleView): number {
  if (a.live !== b.live) return a.live ? -1 : 1;
  if (!a.live && !b.live) return (b.endedAt ?? '').localeCompare(a.endedAt ?? '');
  return WHERE_ORDER[a.where] - WHERE_ORDER[b.where] || a.startedAt.localeCompare(b.startedAt) || a.id.localeCompare(b.id);
}

/**
 * Every person as the place shows them: joined rows folded into the row they were joined into, roles in order, sorted by
 * last name then first. A person the sync made whose roles were all invitations that closed (no role at all) is left out.
 */
export function buildPeople(helpers: readonly HelperRow[], roles: readonly RoleRow[]): PersonView[] {
  const byId = new Map(helpers.map(h => [h.id, h]));
  const rolesOf = new Map<string, RoleView[]>();
  for (const r of roles) {
    if (!byId.has(r.helperId)) continue;
    const root = rootOf(r.helperId, byId);
    const list = rolesOf.get(root) ?? [];
    list.push(roleView(r));
    rolesOf.set(root, list);
  }
  const joinedOf = new Map<string, PersonView['joined']>();
  for (const h of helpers) {
    if (!h.joinedInto || !byId.has(h.joinedInto)) continue;
    const root = rootOf(h.id, byId);
    const list = joinedOf.get(root) ?? [];
    list.push({ id: h.id, name: fullName(h), email: h.email ?? '' });
    joinedOf.set(root, list);
  }
  const out: PersonView[] = [];
  for (const h of helpers) {
    if (rootOf(h.id, byId) !== h.id) continue;
    const rs = (rolesOf.get(h.id) ?? []).sort(compareRoles);
    if (rs.length === 0 && !h.createdBy && !(joinedOf.get(h.id)?.length)) continue;
    const live = rs.some(r => r.live);
    const ends = rs.map(r => r.endedAt).filter((d): d is string => !!d).sort();
    out.push({
      id: h.id, first: h.first, last: h.last, name: fullName(h), email: h.email ?? '', under18: !!h.under18, parentEmail: h.parentEmail ?? null,
      reminderTo: reminderAddress(h), userId: h.userId, live,
      notHelpingSince: live ? null : ends[ends.length - 1] ?? null, roles: rs, joined: joinedOf.get(h.id) ?? [],
      remindersOn: h.remindersOn !== false,
    });
  }
  return out.sort(comparePeople);
}

export function comparePeople(a: Pick<PersonView, 'first' | 'last' | 'email' | 'id'>, b: Pick<PersonView, 'first' | 'last' | 'email' | 'id'>): number {
  const k = (p: typeof a) => `${(p.last || p.first || p.email).toLowerCase()}\u0000${p.first.toLowerCase()}`;
  return k(a).localeCompare(k(b)) || a.id.localeCompare(b.id);
}

/** A role as one line of the list's Role column: "VP of rep" + seat, "Head coach" + team. */
export function roleLine(r: RoleView): { main: string; quiet: string | null } {
  // A title that repeats its seat ("Treasurer" on a treasurer's seat) is said once (the /ux pass at 390).
  if (r.title) return { main: r.title, quiet: r.title.trim().toLowerCase() === r.label.trim().toLowerCase() ? null : r.label };
  return { main: r.label, quiet: r.team };
}

/** A person with a live role on a rep team: the Role filter's "All team staff" (Club seats Stage 5B, ask 3). */
export const isTeamStaff = (p: Pick<PersonView, 'roles'>): boolean => p.roles.some(r => r.live && r.where === 'rep');
/** The address that opens People on that choice (Rep teams › Teams links to it). */
export const TEAM_STAFF_FILTER = 'team-staff';

/** The role filter's choices: each live role label present, in the list's order of first appearance by name. */
export function roleFilterOptions(people: readonly PersonView[]): string[] {
  const set = new Set<string>();
  for (const p of people) for (const r of p.roles) if (r.live) set.add(r.label);
  return [...set].sort((a, b) => a.localeCompare(b));
}

// ════════════════════════════════════════════════════════════════════════════════════════════════
// DUPLICATES — a close name is a question, never a fact
// ════════════════════════════════════════════════════════════════════════════════════════════════

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

/**
 * Do two first names agree? The same name; one the start of the other ("Ben" and "Benjamin"); or an initial that is the
 * other's first letter ("J." and "Jordan"). Empty agrees with nothing.
 */
export function firstNamesClose(a: string, b: string): boolean {
  const x = fold(a.split(/\s+/)[0] ?? '');
  const y = fold(b.split(/\s+/)[0] ?? '');
  if (!x || !y) return false;
  if (x === y) return true;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  if (short.length === 1) return long.startsWith(short);
  return short.length >= 3 && long.startsWith(short);
}

export { pairKey }; // the one unordered pair key (Families' duplicates)

export interface DuplicatePair { a: PersonView; b: PersonView; key: string }

/**
 * Walk §675 call 4: two people who EACH sign in with their own account are never joined. The test is the two SIDES: each side
 * (a person and every row already joined into them) holds at least one account and the two sets differ. A person already holding
 * two accounts (joined before this rule) is still joinable with someone who signs in nowhere, since that adds no account.
 */
export function joinMixesAccounts(sideA: Iterable<string>, sideB: Iterable<string>): boolean {
  const a = new Set(sideA);
  const b = new Set(sideB);
  if (a.size === 0 || b.size === 0) return false;
  for (const x of a) if (!b.has(x)) return true;
  for (const x of b) if (!a.has(x)) return true;
  return false;
}

/**
 * Two people whose last names are the same and whose first names agree, never already answered "Not the same person".
 * Each is a different row (a different account and a different email, or the sync would have made them one).
 */
export function proposeDuplicates(people: readonly PersonView[], rejected: ReadonlySet<string>): DuplicatePair[] {
  const byLast = new Map<string, PersonView[]>();
  for (const p of people) {
    if (p.under18) continue; // a person under 18 is never joined (mig 670 CHECK); a real double is deleted, not joined
    const l = fold(p.last);
    if (!l) continue;
    const list = byLast.get(l) ?? [];
    list.push(p);
    byLast.set(l, list);
  }
  const out: DuplicatePair[] = [];
  for (const group of byLast.values()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const [a, b] = [group[i], group[j]];
        if (a.userId && b.userId && a.userId === b.userId) continue;
        if (!firstNamesClose(a.first, b.first)) continue;
        const key = pairKey(a.id, b.id);
        if (rejected.has(key)) continue;
        // The row with an account, else the one listed first, is the one kept.
        const keepA = (!!a.userId && !b.userId) || (!!a.userId === !!b.userId && comparePeople(a, b) <= 0);
        out.push(keepA ? { a, b, key } : { a: b, b: a, key });
      }
    }
  }
  return out.sort((x, y) => comparePeople(x.a, y.a) || x.key.localeCompare(y.key));
}
