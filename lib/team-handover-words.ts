/**
 * The words and statuses of handing a coach team over (Close my account, Stage 3 B), apart from the logic in
 * lib/team-handover.ts so the window (components/coaches/HandOverTeamDialog.tsx) never pulls the close engine into the
 * browser. Run past /marketing once with the rest of Close my account's words (plan §15).
 */

import type { PlanStanding } from './account-close.ts';
import { possessive } from './utils.ts';

export type HandoverRefusal =
  | 'owner_only' | 'not_a_team' | 'not_this_team' | 'self' | 'not_on_team' | 'seat_revoked' | 'not_a_member'
  | 'already_owner' | 'account_closed' | 'account_unreachable' | 'owns_paid_team' | 'free_time_portal' | 'changed';

/** The words a refusal says (the window shows them inside itself; nothing has changed in any of them). */
const CANNOT_TAKE_OVER = 'They can’t take this team over right now. Choose someone else, or ask them about it.';

export const HANDOVER_REFUSAL: Record<HandoverRefusal, string> = {
  owner_only: 'Only the team’s owner can hand it over.',
  not_a_team: 'Only a coach’s own team can be handed over here. A club makes a co-owner on its Members page.',
  not_this_team: 'That team isn’t this portal’s team.',
  self: 'You already own this team.',
  not_on_team: 'That person isn’t on this team’s staff.',
  seat_revoked: 'They’re no longer on this team’s staff, so they can’t take it over.',
  not_a_member: 'Their place on the team isn’t active, so they can’t take it over. Ask them to sign in to the team first.',
  already_owner: 'They’re already an owner of this team.',
  // /legal (2026-12-14): these four are facts about ANOTHER person's account (closed, barred, a team of their own elsewhere), so
  // the owner hears one line that tells nothing about it. The codes stay apart for the record and the tests.
  account_closed: CANNOT_TAKE_OVER,
  account_unreachable: CANNOT_TAKE_OVER,
  owns_paid_team: CANNOT_TAKE_OVER,
  free_time_portal: CANNOT_TAKE_OVER,
  changed: 'Something changed on the team while this was open, so nothing changed. Close this window to see the team as it is now.',
};

/** The status each refusal answers with. Someone not on this team is "not found", like the staff routes. */
export const HANDOVER_STATUS: Record<HandoverRefusal, number> = {
  owner_only: 403, not_a_team: 400, not_this_team: 404, self: 400, not_on_team: 404, seat_revoked: 409, not_a_member: 409,
  already_owner: 409, account_closed: 409, account_unreachable: 409, owns_paid_team: 409, free_time_portal: 409, changed: 409,
};

/** ⚖ On a coaches portal the owner is always a head coach (owner 2026-12-16): what a demote or remove of the owner answers. */
export const OWNER_STAYS_HEAD_COACH = 'They own this team, so they stay a head coach. The team has to be handed over first.';

/** An owner who is still an assistant (data from before the rule): the same fact, without saying they are one already. */
export const OWNER_SHOULD_BE_HEAD_COACH = 'They own this team, and a team’s owner is always a head coach. A head coach can make them one.';

/** The window's words (drawing 6b's handover row, corrected: the billing owner does NOT move, S3-1) and the page's notice. */
export const HANDOVER_WORDS = {
  door: 'Hand the team over…',
  title: 'Hand the team over',
  lead: (teamName: string) => `Pick a coach on ${teamName} to become its owner. A team’s owner is always a head coach, so they become one, with everything on the team: staff, money and family contacts. You stay on the staff as you are, and stop being an owner.`,
  // Shown before the plan is read, so it has to hold for a trial and a retried payment too.
  plan: 'If you pay for the team’s plan, it won’t renew. It runs to its current end date, and anything already paid isn’t refunded. To keep the plan after that, the new owner takes it up with their own card.',
  since: (when: string) => `On the staff since ${when}`,
  onlyActive: 'Only active staff are listed.',
  none: 'This team has no other active staff. Invite someone first; once they’ve joined, you can hand the team over.',
  confirm: 'Hand over',
  confirming: 'Handing over…',
  codeDeclined: 'Nothing changed. Handing the team over needs your code.',
  offline: 'Could not reach the server. Nothing changed. Try again.',
  failed: 'It didn’t go through. Nothing changed. Try again.',
  planRefused: 'We couldn’t stop the plan renewing, so nothing changed. Try again in a moment.',
  done: (name: string, emailed: boolean) => emailed
    ? `${name} owns the team now, as a head coach. We’ve emailed you both.`
    : `${name} owns the team now, as a head coach. We couldn’t email them, so let them know yourself.`,
} as const;

/**
 * SUPPORT'S MAKE OWNER ON A COACH TEAM (Close my account S3-8, owner 2026-12-14; drawing tab 6). Staff are told the plain
 * reason a person can't be made owner (the owner's window hears one line about another person's account; support needs the
 * fact to answer the ticket). Words to the single /marketing pass with the rest of Close my account's.
 */
export const SUPPORT_TRANSFER_REFUSAL: Partial<Record<HandoverRefusal, (name: string, team: string) => string>> = {
  not_on_team: (name, team) => `${name} isn’t an active coach on ${possessive(team)} staff. A coach team’s owner must be one of its coaches: add them to the staff first.`,
  seat_revoked: (name, team) => `${name} isn’t an active coach on ${possessive(team)} staff. A coach team’s owner must be one of its coaches: add them to the staff first.`,
  not_a_member: name => `${possessive(name)} place on the team isn’t active yet: they haven’t signed in to it.`,
  account_closed: name => `${possessive(name)} account is closing, so they can’t own a team.`,
  account_unreachable: name => `${possessive(name)} account is barred or has no address we can reach, so they can’t own a team.`,
  owns_paid_team: name => `${name} already owns another paid coach team. A person owns one.`,
  free_time_portal: name => `${name} already owns another team on free time. A person has one.`,
};

/** What support's window says will happen to the coach team's plan (drawing tab 6's table), from the facts it read. */
export type SupportTransferPlan =
  | { kind: 'ends'; payerName: string; paidThrough: string | null; standing?: PlanStanding }
  | { kind: 'already_ending'; paidThrough: string | null; standing?: PlanStanding }
  | { kind: 'payer_stays'; payerName: string }
  | { kind: 'club_pays' }
  | { kind: 'free_time' }
  | { kind: 'none' };

/** A free trial or a retried payment in support's plan line: never "paid through" (/legal 2026-12-16). Null: a paid plan. */
const supportTimeLeft = (date: string | null, standing?: PlanStanding) => standing === 'trial'
  ? `Its free trial runs to ${date ?? 'its end date'} and nothing is charged`
  : standing === 'retrying'
    ? `It ends on ${date ?? 'its renewal date'}, and a payment that hasn’t gone through may still be taken`
    : null;

export const SUPPORT_TRANSFER_WORDS = {
  sentence: (newOwner: string, team: string, outgoing: string[]) => outgoing.length === 0
    ? `${newOwner} becomes the owner of ${team} and a head coach on it.`
    : outgoing.length === 1
      ? `${newOwner} becomes the owner of ${team} and a head coach on it. ${outgoing[0]}, the owner now, stays on the team as a coach.`
      : `${newOwner} becomes the owner of ${team} and a head coach on it. ${outgoing.slice(0, -1).join(', ')} and ${outgoing[outgoing.length - 1]}, the owners now, stay on the team as coaches.`,
  plan: (plan: SupportTransferPlan, newOwner: string): string => {
    switch (plan.kind) {
      case 'ends': return `The plan stops renewing: ${plan.payerName} pays for it. ${supportTimeLeft(plan.paidThrough, plan.standing) ?? `It stays paid through ${plan.paidThrough ?? 'its date'} and isn’t refunded`}; ${newOwner} takes it up then with their own card.`;
      case 'already_ending': return `The plan already won’t renew. ${supportTimeLeft(plan.paidThrough, plan.standing) ?? `It stays paid through ${plan.paidThrough ?? 'its date'}`}; ${newOwner} takes it up then with their own card.`;
      case 'payer_stays': return `The plan doesn’t change: ${plan.payerName} pays for it without being an owner, so it keeps renewing on their card. They can stop it under Account › Plans you pay for.`;
      case 'club_pays': return 'The plan doesn’t change: a club pays for it.';
      case 'free_time': return 'The team has no paid plan; its free time stays with the team.';
      case 'none': return 'The team has no paid plan running.';
    }
  },
  done: (newOwner: string) => `${newOwner} owns the team now. We’ve emailed the new owner and the old one.`,
  planRefused: 'We couldn’t stop the plan renewing, so nothing changed. Try again in a moment.',
  failed: 'The owner could not be changed. Nothing changed.',
} as const;
