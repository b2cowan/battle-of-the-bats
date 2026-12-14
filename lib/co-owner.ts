/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A CLUB OWNER MAKES AN ADMIN A CO-OWNER (Close my account, Stage 3 A; CLOSE_MY_ACCOUNT_PLAN.md §2 ruling 1, §6.1).
 *
 * ⚖ Ruling 1 changed a standing rule on purpose: until this, only platform staff could hand out ownership
 * (app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts). Now an OWNER of a club may promote one ACTIVE ADMIN of the
 * same club to owner, confirmed with their two-step code. Nothing else changed: an invitation never creates an owner, an
 * admin never promotes anyone, and the caller is never demoted (two owners is legal; the last-owner guards only refuse
 * removing or demoting the LAST one).
 *
 * The route is app/api/admin/members/[memberId]/co-owner/route.ts; the window is components/admin/kit/club/
 * MakeCoOwnerDialog.tsx (drawing 6c), opened from the Members screen and, in Stage 4, from the close screen. This file is
 * the rule and its words, pure, so tests/unit/co-owner.test.ts holds them (plan §10 test 7).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { possessive } from './utils';

export type CoOwnerTarget = { role: string; status: string; user_id: string | null } | null;

export type CoOwnerRefusal =
  | 'owner_only' | 'not_a_club' | 'not_a_member' | 'self' | 'already_owner' | 'invited' | 'suspended' | 'not_an_admin'
  | 'account_closed' | 'account_unreachable' | 'changed';

/** The words a refusal says (the window shows them inside itself, and nothing has changed in any of them). */
export const CO_OWNER_REFUSAL: Record<CoOwnerRefusal, string> = {
  owner_only: 'Only an owner can make someone a co-owner.',
  not_a_club: 'Only a club can have co-owners.',
  not_a_member: 'That person isn’t a member of this club.',
  self: 'You’re already an owner.',
  already_owner: 'They’re already an owner.',
  invited: 'They haven’t joined yet. Once they accept and are an admin, you can make them a co-owner.',
  suspended: 'Their access is suspended. Reinstate them first.',
  not_an_admin: 'Only an active admin can be made a co-owner. Make them an admin first.',
  account_closed: 'This person closed their account, so they can’t be made an owner.',
  account_unreachable: 'This account can’t sign in right now, so it can’t be made an owner.',
  changed: 'They’re no longer an active admin, so nothing changed. Close this window to see the list as it is now.',
};

/** The status each refusal answers with. A person who is not in this club is "not found", like the member routes. */
export const CO_OWNER_STATUS: Record<CoOwnerRefusal, number> = {
  owner_only: 403, not_a_club: 400, not_a_member: 404, self: 400, already_owner: 409, invited: 409, suspended: 409,
  not_an_admin: 409, account_closed: 409, account_unreachable: 409, changed: 409,
};

/**
 * May this member row be made a co-owner by this caller? The caller's own standing (an ACTIVE owner of THIS club, and the
 * club not a coach team's own organization) is checked first by the route from its auth context; this is the target's
 * half. Only an ACTIVE ADMIN of the same club, never the caller: a coach, an invited row, a suspended row and a row from
 * another club (read as null: the route reads it by id AND organization) are each refused in their own words.
 */
export function coOwnerTargetRefusal(target: CoOwnerTarget, callerUserId: string): CoOwnerRefusal | null {
  if (!target || !target.user_id) return 'not_a_member';
  if (target.user_id === callerUserId) return 'self';
  if (target.role === 'owner') return 'already_owner';
  if (target.status === 'invited') return 'invited';
  if (target.status === 'suspended') return 'suspended';
  if (target.role !== 'admin' || target.status !== 'active') return 'not_an_admin';
  return null;
}

/** The caller's half: an active owner (the auth context reads only an active membership) of an organization that is a club. */
export function coOwnerCallerRefusal(callerRole: string | null | undefined, isCoachTeam: boolean): CoOwnerRefusal | null {
  if (callerRole !== 'owner') return 'owner_only';
  if (isCoachTeam) return 'not_a_club';
  return null;
}

/** The window's words (drawing 6c), and the page's notice after it. */
export const CO_OWNER_WORDS = {
  door: 'Make co-owner…',
  title: 'Make an admin a co-owner',
  lead: (orgName: string) => `Pick one of ${possessive(orgName)} admins. They become an owner with you, and we email them. You stay an owner too.`,
  since: (when: string) => `Admin since ${when}`,
  onlyActive: 'Only active admins are listed.',
  none: 'This club has no active admins. Invite someone as an admin first; once they’ve joined, you can make them a co-owner.',
  confirm: 'Make co-owner',
  confirming: 'Making co-owner…',
  codeDeclined: 'Nothing changed. Making someone an owner needs your code.',
  offline: 'Could not reach the server. Nothing changed. Try again.',
  failed: 'It didn’t go through. Nothing changed. Try again.',
  done: (name: string, emailed: boolean) => emailed
    ? `${name} is now an owner of the club. We’ve emailed them.`
    : `${name} is now an owner of the club. We couldn’t email them, so let them know yourself.`,
} as const;
