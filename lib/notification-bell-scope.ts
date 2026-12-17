/**
 * lib/notification-bell-scope.ts — WHICH BELL a list, a count or a live listener reads
 * (Free coach header parity, owner 2026-10-13, B3).
 *
 *   · `org:<id>`   — one club's bell: the admin strip, the paid coach strip, the phone pages. Every
 *                    row of that club for this person, EXCEPT a free coach's own notices.
 *   · `team-coach` — a free coach's bell (the free portal's strip): ONLY their own notices
 *                    (TEAM_COACH_EVENTS), from every host club.
 *
 * The two never overlap, by construction: both sides read the one list in lib/notification-labels.ts.
 * The server's queries (`bellReadFilter`) and the browser's live count (`rowBelongsToBell`) answer from
 * the same rule, so a badge can never count a row its drawer does not list.
 *
 * A string rather than an object so a hook can depend on it directly — an object literal would be a new
 * value on every render. Client-safe: no server imports.
 */
import { NOTIFICATION_CATEGORY, TEAM_COACH_EVENTS, isTeamCoachEvent } from './notification-labels';
import { COACHES_CLAIMABLE_CONTEXT_ID } from './coaches-portal-routes';

export const TEAM_COACH_BELL = 'team-coach' as const;

/**
 * EVERY BELL AT ONCE — the person's Inbox in the app's own pages (One app R1, Session 1, owner 2026-12-16): one list of
 * every club bell they can open TODAY plus the free coach's bell. Which clubs those are is a fact about the person, not
 * the request, so the server works it out (`inboxReach` in lib/inbox-reach.ts) and turns it into a filter with
 * `allBellOrFilter` below. A club they were removed from adds nothing: its rows are still theirs in the table, but the
 * Inbox does not read them (⚠ a club's own bell does not check membership either; the portal pages it lives in do).
 */
export const ALL_BELL = 'all' as const;

export type BellSource = `org:${string}` | typeof TEAM_COACH_BELL | typeof ALL_BELL;

/** One club's bell, or null without a club (the hooks then read nothing). */
export function orgBell(orgId: string | null | undefined): BellSource | null {
  return orgId ? `org:${orgId}` : null;
}

/** The club a bell reads, or null for the free coach's bell and the Inbox (they read across clubs). */
function bellOrgId(bell: BellSource): string | null {
  return bell === TEAM_COACH_BELL || bell === ALL_BELL ? null : bell.slice('org:'.length);
}

/** The bell as `/api/notifications` query parameters — `orgId=…`, `scope=team-coach` or `scope=all`. */
export function bellQuery(bell: BellSource): string {
  const orgId = bellOrgId(bell);
  return orgId ? `orgId=${encodeURIComponent(orgId)}` : `scope=${bell}`;
}

/** The bell as a POST body's fields (Mark all read). */
export function bellBody(bell: BellSource): { orgId: string } | { scope: typeof TEAM_COACH_BELL | typeof ALL_BELL } {
  const orgId = bellOrgId(bell);
  return orgId ? { orgId } : { scope: bell as typeof TEAM_COACH_BELL | typeof ALL_BELL };
}

/**
 * Does this account have a free coach's bell? (Free coach header parity, phone P4, owner 2026-10-15.) Yes for
 * an account that coaches a free team: any free-coach access context (`lib/user-contexts.ts`) except a
 * claim-only one — a team waiting to be claimed is not theirs yet, and its notices reach no one's bell. The
 * Notification settings page shows the Pause switch (which governs this bell) to every such account, even
 * one that follows nothing and holds no club role: a coach whose team is still pending, the case that
 * landed on "Nothing to manage here yet" (`ad0267e4`). Takes the contexts' plain fields, so it stays pure.
 */
export function hasTeamCoachBell(contexts: readonly { kind: string; id: string }[]): boolean {
  return contexts.some(c => c.kind === 'coaches_basic' && c.id !== COACHES_CLAIMABLE_CONTEXT_ID);
}

// Chat ("talk") never sits in a bell (Notification Center Rework P3); derived from the category map so a
// future 'talk' kind is excluded too.
const TALK_EVENTS: readonly string[] = Object.entries(NOTIFICATION_CATEGORY)
  .filter(([, cat]) => cat === 'talk')
  .map(([evt]) => evt);

/**
 * What the server reads for a bell, as plain data the route turns into a query:
 *   · `orgId`   — the club to filter on (null: every club — the free coach's bell);
 *   · `only`    — the kinds to read (null: every kind not excluded);
 *   · `exclude` — the kinds never to read.
 * Pure so the rule is unit-tested without a database (tests/unit/team-coach-notices.test.ts).
 */
export function bellReadFilter(bell: BellSource): { orgId: string | null; only: string[] | null; exclude: string[] } {
  // The Inbox: every kind but chat, in every club. The clubs themselves narrow it at the route (`allBellOrFilter`);
  // this is the part that needs no person — what the Needs-attention pass reads (a settled record is settled whoever
  // looks, so clearing one in a club the reader has left only tells the truth sooner).
  if (bell === ALL_BELL) return { orgId: null, only: null, exclude: [...TALK_EVENTS] };
  const orgId = bellOrgId(bell);
  if (!orgId) return { orgId: null, only: [...TEAM_COACH_EVENTS], exclude: [] };
  return { orgId, only: null, exclude: [...TALK_EVENTS, ...TEAM_COACH_EVENTS] };
}

/**
 * The Inbox's rows for one person, as a PostgREST `or` filter (applied on top of `user_id = me` and the chat exclusion
 * above): the club bells they can open today, `org_id in (…)` minus the free coach's own notices (exactly a club bell's
 * rule, B1), OR — when they have one — the free coach's bell (`event_type in TEAM_COACH_EVENTS`, its rule, B3). Null
 * when they have neither: the Inbox then reads nothing at all. Pure, so the "removed member gets nothing" rule is tested
 * without a database (tests/unit/one-app-inbox.test.ts).
 */
export function allBellOrFilter(reach: { orgIds: readonly string[]; teamCoach: boolean }): string | null {
  const quoted = (xs: readonly string[]) => xs.map(x => `"${x}"`).join(',');
  const parts: string[] = [];
  const clubs = reach.orgIds.filter(id => UUID_LIKE.test(id));
  if (clubs.length > 0) parts.push(`and(org_id.in.(${clubs.join(',')}),event_type.not.in.(${quoted(TEAM_COACH_EVENTS)}))`);
  if (reach.teamCoach) parts.push(`event_type.in.(${quoted(TEAM_COACH_EVENTS)})`);
  return parts.length > 0 ? parts.join(',') : null;
}

// An org id goes into a filter string, so only a uuid's own characters may: anything else is dropped, never quoted in.
const UUID_LIKE = /^[0-9a-f-]{36}$/i;

/** The scope a request names — `?scope=team-coach` / `?scope=all` / `{ scope }` — or an org bell from its `orgId`. */
export function bellFromRequest(scope: unknown, orgId: unknown): BellSource | null {
  if (scope === TEAM_COACH_BELL) return TEAM_COACH_BELL;
  if (scope === ALL_BELL) return ALL_BELL;
  return typeof orgId === 'string' && orgId ? orgBell(orgId) : null;
}

/**
 * Does a freshly inserted row (a live payload) belong to this bell? The browser's half of
 * `bellReadFilter`: the same rule, so the live +1 never counts a row the list leaves out.
 */
export function rowBelongsToBell(
  bell: BellSource,
  row: { org_id?: string | null; event_type?: string | null } | null | undefined,
): boolean {
  if (!row) return false;
  // The browser does not know which clubs the person is still in, so for the Inbox this answers only the chat half;
  // the Inbox's count re-reads the server on an insert rather than adding one (lib/use-notification-unread.ts).
  if (bell === ALL_BELL) return !TALK_EVENTS.includes(row.event_type ?? '');
  const orgId = bellOrgId(bell);
  if (!orgId) return isTeamCoachEvent(row.event_type);
  return row.org_id === orgId && !isTeamCoachEvent(row.event_type) && !TALK_EVENTS.includes(row.event_type ?? '');
}
