/**
 * THE WARNING WHEN THE CLUB PUTS SOMEONE ON A TEAM — THE RULE, PURE (Board Ready Stage 3, Session 3; ruling 11; drawing tab 7;
 * words record L84–86). One amber line, never a block, shown only to someone who can open People, never in the coach portal.
 *
 *   · The role about to be given decides what is needed: the club's types (not retired) whose Needed by names that role.
 *   · Someone People doesn't know yet is warned about every needed type. Someone already in People is warned only about a
 *     needed type they hold none of (Missing) or whose current copy has expired. Due soon is never a warning.
 *   · It names a document and a status, never a file (the reason the line may show to everyone in People, not only file
 *     openers: ruling 11 departs from /legal's narrower reading on purpose).
 */
import { roleMatchesKey, type NeedRole } from './club-document-types';
import { documentStatus, type HeldDoc, type TypeRule } from './club-people-documents';

/** The role a window is about to give: a house-league coach, a rep seat, or a camp's Instructor or Helper (Board Ready Stage 7 C12d). */
export type TeamRole = 'league_coach' | 'head_coach' | 'assistant_coach' | 'camp_instructor' | 'camp_helper';

export function needRoleOf(role: TeamRole): NeedRole {
  if (role === 'league_coach') return { source: 'league_coach', seat: 'coach', roleNameId: null, live: true };
  if (role === 'camp_instructor' || role === 'camp_helper') return { source: 'camp', seat: role, roleNameId: null, live: true };
  return { source: 'rep_seat', seat: role, roleNameId: null, live: true };
}

export interface Shortfall { missing: string[]; expired: { doc: string; on: string }[] }

/** What a person is short of for a role, from their documents (every row of theirs; renewed ones are skipped here). */
export function shortfallFor(opts: { role: TeamRole; types: readonly TypeRule[]; held: readonly HeldDoc[]; today: string; dueSoonDays: number }): Shortfall {
  const role = needRoleOf(opts.role);
  const out: Shortfall = { missing: [], expired: [] };
  for (const t of opts.types) {
    if (t.retired || !t.neededBy.some(k => roleMatchesKey(role, k))) continue;
    // The current copy: the latest received (then recorded) not renewed (the card's own rule, buildDocLines).
    const current = opts.held.filter(d => d.typeId === t.id && d.supersededBy == null)
      .sort((a, b) => b.receivedOn.localeCompare(a.receivedOn) || b.createdAt.localeCompare(a.createdAt))[0];
    if (!current) out.missing.push(t.name);
    else if (documentStatus(current.expiresOn, opts.today, opts.dueSoonDays) === 'expired') out.expired.push({ doc: t.name, on: current.expiresOn! });
  }
  out.missing.sort((a, b) => a.localeCompare(b));
  return out;
}

export const hasShortfall = (s: Shortfall) => s.missing.length > 0 || s.expired.length > 0;
