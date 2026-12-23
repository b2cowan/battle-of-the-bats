/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * STEP DOWN AS OWNER (Club seats Stage 3, plan ask H1 and rulings 5, 6 and 7, owner 2026-12-21; build prompt Session 3C §2-4;
 * the drawing's tab "Stepping down"). Client-safe: the rule and the words the window, the route and the tests share.
 *
 *   - Only an ACTIVE owner of a club (never a coach team's own organization: its owner hands the team over) steps down, and
 *     only while ANOTHER ACTIVE owner exists. A suspended (closing) or invited owner doesn't count. The server checks again
 *     at the moment of the change, and puts the step-down back if another owner stepped down at the same moment, so no door
 *     leaves a club with no owner.
 *   - Two endings: Become an Admin (stays on the board), or Leave the club (this club's membership only: the account
 *     always stays, unlike Remove, which deletes an account that has nothing else).
 *   - ⚖ Ruling 7, warn, never block: the window names who the plan is billed to and offers Open Plan & billing. The billing
 *     email (the Stripe customer's address) moves to the remaining owner ONLY when it is the stepping-down owner's own
 *     address (as closing an account moves it). With two or more remaining owners it moves to the longest-standing one,
 *     and the window names them. The card is never touched; nothing is charged.
 *   - Ruling 6: every other active owner gets an email, and the one stepping down a copy.
 *   - Ruling 5: the code (the app's, or the one we email to an owner with no two-step).
 *   - The owner's own role changes ONLY through this door: the member save refuses it.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export type StepDownThen = 'admin' | 'leave';

/** One other owner, as the window and the server name them. */
export type OtherOwner = { memberId: string; userId: string; name: string };

/** What the step-down window reads before it opens (GET /api/admin/members/step-down). */
export type StepDownFacts = {
  /** The other ACTIVE owners, longest-standing first. Empty = the caller is the only owner. */
  otherOwners: OtherOwner[];
  /** The club's active Admins (for the only-owner window's "Make co-owner…" or "Invite someone"). */
  adminCount: number;
  firstAdminName: string | null;
  /** The plan's billing email (the Stripe customer's), when the club has one; null = no paid plan on file. */
  billedTo: string | null;
  /** True while a subscription is on file (a customer can outlive a cancelled plan), so the card is named only then. */
  charged: boolean;
  /** True when that address is the caller's own, so it moves to `otherOwners[0]` on step-down. */
  billingMoves: boolean;
};

export type StepDownRefusal = 'not_owner' | 'team_workspace' | 'last_owner' | 'bad_choice' | 'changed' | 'not_recorded' | 'failed';

export const STEP_DOWN_STATUS: Record<StepDownRefusal, number> = {
  not_owner: 403,
  team_workspace: 409,
  last_owner: 409,
  bad_choice: 400,
  changed: 409,
  not_recorded: 500,
  failed: 500,
};

/** "Jordan Lee" · "Jordan Lee and Sam Ray" · "Jordan Lee, Sam Ray and Alex Kim". */
export function namesText(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** The longest-standing first: the one whose membership began earliest (a founding owner, with no acceptance, first). */
export function longestStandingFirst<T extends { accepted_at: string | null; invited_at: string | null; id: string }>(rows: T[]): T[] {
  const since = (r: T) => {
    const at = r.accepted_at ?? r.invited_at;
    if (!at) return Number.NEGATIVE_INFINITY;
    const ms = new Date(at).getTime();
    return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
  };
  return [...rows].sort((a, b) => since(a) - since(b) || a.id.localeCompare(b.id));
}

export const STEP_DOWN_WORDS = {
  door: 'Step down as owner…',
  title: 'Step down as owner',
  lead: (club: string, others: string[]) =>
    `You’ll stop being an owner of ${club}. ${namesText(others)} ${others.length === 1 ? 'stays an owner' : 'stay owners'}. Choose what happens next.`,
  admin: 'Become an Admin',
  adminHint: 'You stay on the board with an Admin’s access.',
  leave: 'Leave the club',
  leaveHint: (club: string) => `You lose access to ${club} altogether. Your account stays.`,
  planTitle: 'Before you step down: the club’s plan',
  /** The plan callout. `movesTo` is set when the billing email is the caller's own and moves. */
  plan: (p: { billedTo: string | null; charged: boolean; others: string[]; movesTo: string | null; pickedLongest: boolean }) => {
    const who = namesText(p.others);
    const after = `After you step down you can’t open Plan & billing; ${who} can.`;
    if (!p.billedTo) return after;
    const move = p.movesTo
      ? ` The billing email moves to ${p.movesTo}${p.pickedLongest ? ', the longest-standing owner' : ''}.`
      : '';
    return p.charged
      ? `Plan & billing is billed to ${p.billedTo} and charged to the card on the plan. ${after}${move} If the card is yours, change it first.`
      : `Plan & billing is billed to ${p.billedTo}. ${after}${move}`;
  },
  openBilling: 'Open Plan & billing',
  tellLine: (others: string[]) => `We’ll email ${namesText(others)} that you stepped down, and send you a copy.`,
  confirm: 'Step down',
  stepping: 'Stepping down…',
  // The only owner (the door still shows: it explains, and offers the way out).
  onlyOwner: 'You’re the only owner. Make an Admin a co-owner first, then you can step down.',
  onlyOwnerAdmins: (first: string | null, count: number) =>
    count === 1 && first ? `${first} is an Admin and can be made a co-owner.` : `${count} Admins can be made a co-owner.`,
  makeCoOwner: 'Make co-owner…',
  onlyOwnerNoAdmin: 'You’re the only owner, and the club has no Admin yet. Invite someone as an Admin; once they’ve joined, make them a co-owner, then you can step down.',
  inviteSomeone: 'Invite someone',
  close: 'Close',
  reading: 'Reading the club’s owners…',
  readFailed: 'We couldn’t read the club’s owners. Close this and try again.',
  // After (the drawing's two endings).
  becameAdmin: (club: string, owners: string[]) =>
    `You’re now an Admin of ${club}. ${namesText(owners)} ${owners.length === 1 ? 'is its owner' : 'are its owners'}.`,
  becameAdminHint: (owners: string[]) =>
    `Plan & billing and the Audit log leave your sidebar. ${namesText(owners)} can make you an owner again.`,
  left: (club: string) => `You left ${club}.`,
  leftHint: (owners: string[]) => `Your account stays. ${namesText(owners)} can invite you again.`,
  declined: 'Nothing changed. Stepping down needs your code.',
} as const;

export const STEP_DOWN_REFUSAL: Record<StepDownRefusal, string> = {
  not_owner: 'Only an owner can step down as owner.',
  team_workspace: 'A team’s owner hands the team over instead of stepping down.',
  last_owner: 'You’re the only owner, so you can’t step down. Make an Admin a co-owner first.',
  bad_choice: 'Choose Become an Admin or Leave the club.',
  changed: 'Another owner stepped down at the same moment, so nothing changed. Close this and open it again.',
  not_recorded: 'Nothing changed: we couldn’t write the club’s record. Try again in a moment.',
  failed: 'Nothing changed. Try again in a moment.',
};

/**
 * The after notice survives the page change it needs (the sidebar loses Plan & billing; Leave lands on Today): written to
 * this tab's session storage just before, read ONCE and removed by The board (Become an Admin) or Today (Leave the club).
 * Holds the club's name and the remaining owners' names only, never an address.
 */
export const STEP_DOWN_NOTICE_KEY = 'flhq:step-down-notice';
export type StepDownNotice = { then: StepDownThen; club: string; owners: string[]; /** When it was written (ms). */ at?: number };

/** A notice the next page didn't pick up in this long is dropped, so it never surfaces later somewhere else. */
const STEP_DOWN_NOTICE_FRESH_MS = 60_000;

/** Read and remove the notice (null when there is none, or it isn't for this ending). Client only. */
export function takeStepDownNotice(then: StepDownThen): StepDownNotice | null {
  try {
    const raw = window.sessionStorage.getItem(STEP_DOWN_NOTICE_KEY);
    if (!raw) return null;
    const n = JSON.parse(raw) as StepDownNotice;
    if (typeof n.at !== 'number' || Date.now() - n.at > STEP_DOWN_NOTICE_FRESH_MS) {
      window.sessionStorage.removeItem(STEP_DOWN_NOTICE_KEY);
      return null;
    }
    if (n.then !== then || typeof n.club !== 'string' || !Array.isArray(n.owners)) return null;
    window.sessionStorage.removeItem(STEP_DOWN_NOTICE_KEY);
    return n;
  } catch {
    return null;
  }
}

/** The notice's one line, as the drawing words it. */
export function stepDownNoticeText(n: StepDownNotice): string {
  return n.then === 'admin'
    ? `${STEP_DOWN_WORDS.becameAdmin(n.club, n.owners)} ${STEP_DOWN_WORDS.becameAdminHint(n.owners)}`
    : `${STEP_DOWN_WORDS.left(n.club)} ${STEP_DOWN_WORDS.leftHint(n.owners)}`;
}
