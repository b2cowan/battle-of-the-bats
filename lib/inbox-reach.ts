/**
 * lib/inbox-reach.ts — WHICH BELLS A PERSON'S INBOX READS (One app R1, Session 1, owner 2026-12-16).
 *
 * The Inbox is one list of every bell the person can open today: each club they hold a place in (an active membership,
 * a coaching card, a house-league team they coach) and, if they coach a free team, the free coach's bell. "Can open
 * today" is answered by the access contexts — the same list that draws their workspace cards and the Workspaces menu —
 * so a person removed from a club, whose membership is no longer active, loses that club's rows here at once, and a
 * person who never belonged gets nothing.
 *
 * Pure (takes the contexts), so the rule is tested without a database: tests/unit/one-app-inbox.test.ts.
 */
import { hasTeamCoachBell } from './notification-bell-scope';

export interface InboxReach {
  /** The clubs whose bell the person can open today. */
  orgIds: string[];
  /** Whether they have a free coach's bell (their own notices from every host club). */
  teamCoach: boolean;
}

/** A context that gives the person a club's bell. A follow (`fan`) is not a place, and a free coach's card names the
 *  HOST club, whose bell is not theirs — their own notices come through the free coach's bell instead. */
const CLUB_BELL_KINDS: ReadonlySet<string> = new Set([
  'organization',
  'coaches_premium',
  'house_league_coach',
  'tournament_official',
]);

export function inboxReach(contexts: readonly { kind: string; id: string; orgId?: string }[]): InboxReach {
  const orgIds = [...new Set(contexts.filter(c => CLUB_BELL_KINDS.has(c.kind) && c.orgId).map(c => c.orgId as string))];
  return { orgIds, teamCoach: hasTeamCoachBell(contexts) };
}
