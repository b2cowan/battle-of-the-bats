/**
 * The words and statuses of handing a coach team over (Close my account, Stage 3 B), apart from the logic in
 * lib/team-handover.ts so the window (components/coaches/HandOverTeamDialog.tsx) never pulls the close engine into the
 * browser. Run past /marketing once with the rest of Close my account's words (plan §15).
 */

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

/** The window's words (drawing 6b's handover row, corrected: the billing owner does NOT move, S3-1) and the page's notice. */
export const HANDOVER_WORDS = {
  door: 'Hand the team over…',
  title: 'Hand the team over',
  lead: (teamName: string) => `Pick a coach on ${teamName} to become its owner. You stay on the staff as you are, and stop being an owner.`,
  plan: 'If you pay for the team’s plan, it won’t renew. It stays paid through its date and the time already paid isn’t refunded. Your card won’t be charged again. To keep the plan after that, the new owner takes it up with their own card.',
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
    ? `${name} owns the team now. We’ve emailed you both.`
    : `${name} owns the team now. We couldn’t email them, so let them know yourself.`,
} as const;
