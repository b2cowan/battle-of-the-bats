/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CAN THIS ACCOUNT BE SENT ANYTHING? — the one check every sender that reaches a person BY ACCOUNT makes (Close my account,
 * Stage 2, test 11; CLOSE_MY_ACCOUNT_PLAN.md §4 "every sender … must skip a closed one", §17).
 *
 * A closed account is banned at close (and for good at the wipe), and a wiped one carries the placeholder address. Most
 * senders already skip a closed person because they reach people through a row the close switches off (an active
 * membership, an active staff seat, a verified family link). The ones that reach a person straight by account id — a stored
 * user id, a list handed to `notify()`, an owner column, an address looked up in the sign-in service — read the account
 * first anyway, so the check is free: it reads the account they already have. tests/unit/account-close-senders.test.ts fails
 * the build on a new sender of that kind that does not ask it.
 *
 * ⚖ A ban is a ban for every sender: an account support banned is not mailed either (the policy notices' audience already
 * left banned accounts out, mig 558). Undo lifts the ban, and the person is reachable again.
 *
 * PURE: takes the sign-in service's user object.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { isClosedPlaceholderEmail } from './kept-names';

export type ReachableUser = { email?: string | null; banned_until?: string | null } | null | undefined;

export function accountIsReachable(user: ReachableUser, now: Date = new Date()): boolean {
  if (!user || !user.email) return false;
  if (isClosedPlaceholderEmail(user.email)) return false;
  if (user.banned_until) {
    const until = new Date(user.banned_until).getTime();
    if (Number.isFinite(until) && until > now.getTime()) return false;
  }
  return true;
}

/** The address to send to, or null when the account must not be sent anything. */
export function reachableEmail(user: ReachableUser, now: Date = new Date()): string | null {
  return accountIsReachable(user, now) ? user!.email! : null;
}
