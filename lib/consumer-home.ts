/**
 * lib/consumer-home.ts — THE SIGNED-IN PERSON'S OWN SECTIONS: their pending invitations, their workspaces (paused and
 * lapsed ones included), what they follow, and the workspace a start sign-up left waiting for its name.
 *
 * One read, two pages (One app R1, Session 1, 2026-12-17): Home (`/discover`, through /api/consumer/home) and Today
 * (`/today`, through /api/consumer/today) show these by the same rules — the coach-follow and staffed-org dedupes, the
 * paused card's owner line, the waiting card's gates — because both call this, and nothing else decides them. Lifted
 * out of the Home route unchanged.
 *
 * Writes once: it reconciles an invitee's orphaned invitations onto this identity first (idempotent, awaited).
 */
import type { User } from '@supabase/supabase-js';
import { getUserAccessContexts, getLapsedWorkspacesForUser, getHiddenWorkspaces, filterWorkspaceContexts, type UserAccessContext } from '@/lib/user-contexts';
import { orgOwnerDisplayName } from '@/lib/member-names';
import { getFollowedTeamsForUser, getFollowedTournamentsForUser, getFollowedOrgsForUser } from '@/lib/fan-follows';
import { getFollowFeed, type FollowFeedEntry } from '@/lib/follow-feed';
import { rollupFollowFeedByTournament, mergeWholeEventIntoRollup, type ConsumerHomePayload } from '@/lib/home-following';
import { getWholeEventFollowCards, getOrgFollowRollups } from '@/lib/entity-follow-status';
import { getCoachedRegistrationTeamIds } from '@/lib/basic-coach-teams';
import { reconcilePendingInvitesForUser, listPendingInvitesForUser, withInvitationDetails } from '@/lib/invite-reconciliation';
import { listPendingCampInvitesForEmail } from '@/lib/club-camp-instructor-places';
import { listPendingClubCoachInvitesForEmail } from '@/lib/assistant-invites';
import { readStartDoor } from '@/lib/start-door';
import { userBelongsToOtherRealOrg } from '@/lib/org-membership-policy';
import { getPlanGatingMap, isPaidDoorOpen } from '@/lib/plan-gating-server';
import { getActiveOwnedTeamWorkspace } from '@/lib/team-workspace-owned';

export const EMPTY_CONSUMER_HOME: ConsumerHomePayload = {
  signedIn: false,
  pendingInvites: [],
  workspaces: [],
  lapsed: [],
  hiddenWorkspaces: [],
  followCount: 0,
  following: { current: [], past: [] },
  organizations: [],
  waitingWorkspace: null,
};

/** Home's sections. */
export async function readConsumerHome(user: User & { email: string }): Promise<ConsumerHomePayload> {
  return (await readConsumerHomeAndFeed(user)).home;
}

/**
 * Home's sections and the per-team follow feed they were rolled up from — Today orders that feed's live and upcoming games
 * into its "Next" (One app R1), so it reads the same games Home's cards summarize rather than a second follow read.
 * @param contextsIn  The person's access contexts when the caller already holds them (Today does), so they are read once.
 */
export async function readConsumerHomeAndFeed(
  user: User & { email: string },
  contextsIn?: UserAccessContext[],
): Promise<{ home: ConsumerHomePayload; feed: FollowFeedEntry[] }> {
  // Reconcile pending invites onto this identity so a self-registered invitee's orphaned
  // invite surfaces on Home (mirrors the retired /home launchpad). Idempotent — safe on load.
  await reconcilePendingInvitesForUser({ id: user.id, email: user.email, emailConfirmedAt: user.email_confirmed_at });

  let invitesMissed = false;
  // Said on Today, so a failed read never looks like no invitation.
  const inviteMiss = (label: string) => (e: unknown) => { console.error(`[consumer-home] ${label}`, e); invitesMissed = true; return []; };
  const [contexts, pendingInvites, coachInvites, campInvites, follows, followedTournaments, followedOrgs, lapsed, hiddenWorkspaces] = await Promise.all([
    contextsIn ?? getUserAccessContexts({ id: user.id, email: user.email }),
    // The card names who is asking and what the role opens (specimen 6).
    listPendingInvitesForUser(user.id).then(withInvitationDetails),
    // A club's COACH invitations wait here too (Club Tier Stage 2, specimen 6 · 2b) — keyed on the
    // CONFIRMED address only; an unconfirmed account answers from the emailed link instead. A failed
    // read hides the list rather than failing Home.
    user.email_confirmed_at
      ? listPendingClubCoachInvitesForEmail(user.email).catch(inviteMiss('coach invites'))
      : Promise.resolve([]),
    // A camp instructor invite waits here too (owner 2026-12-22, after walk §717), by the same confirmed-address rule. Its card
    // opens the accept page (the 18+ tick lives there). Behind the camps switch; a failed read hides the card, never Home.
    user.email_confirmed_at
      ? listPendingCampInvitesForEmail(user.email).catch(inviteMiss('camp invites'))
      : Promise.resolve([]),
    getFollowedTeamsForUser(user.id),
    getFollowedTournamentsForUser(user.id),
    getFollowedOrgsForUser(user.id),
    getLapsedWorkspacesForUser(user.id),
    // The paused workspaces this person hid — a read that fails costs the "Hidden" line, never Home.
    getHiddenWorkspaces(user.id).catch(() => []),
  ]);

  // Dedupe (§3c): a team you COACH must not also render as a fan "Following" card — role wins.
  // Only pay the basic-coach registration scan when the user actually has a Basic-coach context
  // (Premium coaching is a different id namespace and never collides with a team follow).
  let visibleFollows = follows;
  if (contexts.some(c => c.kind === 'coaches_basic')) {
    const coachedTeamIds = await getCoachedRegistrationTeamIds({ userId: user.id, email: user.email });
    if (coachedTeamIds.size > 0) {
      visibleFollows = follows.filter(f => !coachedTeamIds.has(f.teamId));
    }
  }

  const feedEntries = visibleFollows.length > 0
    ? await getFollowFeed(
        visibleFollows.map(f => ({
          teamId: f.teamId,
          teamName: f.teamName,
          orgSlug: f.orgSlug,
          tournamentSlug: f.tournamentSlug,
        })),
      )
    : [];

  const teamRollup = rollupFollowFeedByTournament(feedEntries);

  // F6 dedupe — the ORG-follow rule only: "your own admin org shows as a workspace card, never a
  // follow card", so drop org follows for orgs the user staffs. A WHOLE-EVENT follow is a distinct,
  // deliberate fan action (follow THIS specific event), so it is NOT dropped for staffed orgs —
  // it shows on Home + All following consistently, and Scores absorbs it via reason precedence
  // (a staffed tournament renders as a Staff tile, not a duplicate).
  const staffedOrgSlugs = new Set(contexts.filter(c => c.kind !== 'fan' && c.orgSlug).map(c => c.orgSlug!));

  // Pre-filter whole-event follows against team-follow keys BEFORE resolving their status (F6: a team
  // follow wins the card) so a tournament that's both team- and whole-event-followed isn't fetched twice.
  const teamKeys = new Set([...teamRollup.current, ...teamRollup.past].map(c => c.key));
  const wholeEventInputs = followedTournaments
    .filter(t => !teamKeys.has(`${t.orgSlug}/${t.tournamentSlug}`))
    .map(t => ({ orgSlug: t.orgSlug, tournamentSlug: t.tournamentSlug, tournamentName: t.tournamentName }));
  const orgInputs = followedOrgs
    .filter(o => !staffedOrgSlugs.has(o.orgSlug))
    .map(o => ({ orgSlug: o.orgSlug, orgId: o.orgId, orgName: o.orgName, logoUrl: o.logoUrl }));

  // The two rollups are independent — resolve concurrently.
  const [wholeEventCards, organizations] = await Promise.all([
    getWholeEventFollowCards(wholeEventInputs),
    getOrgFollowRollups(orgInputs),
  ]);
  const following = mergeWholeEventIntoRollup(teamRollup, wholeEventCards);
  // A paused card (the club's plan no longer carries the Coaches Portal) is a plain card, not a door: it names who to ask.
  // The one exception is the club's OWNER, whose portal wall offers "See plans" — so theirs stays a link. The owner's name
  // is one small read per paused card, and only here, never on sign-in or the Workspaces menu.
  const ownedOrgIds = new Set(contexts.filter(c => c.kind === 'organization' && c.role === 'owner' && c.orgId).map(c => c.orgId!));
  const workspaces = await Promise.all(filterWorkspaceContexts(contexts).map(async (c): Promise<UserAccessContext> => {
    if (!c.paused || !c.orgId) return c;
    const viewerIsOwner = ownedOrgIds.has(c.orgId);
    const ownerName = viewerIsOwner ? null : await orgOwnerDisplayName(c.orgId).catch(() => null);
    return { ...c, pausedFor: { ownerName, viewerIsOwner } };
  }));

  // Account-First Sign-up (A4, revised 2026-10-19): an account that came from a start sign-up keeps a workspace waiting
  // for its name until that team, league or organization is made — beside any other workspace (owner: "otherwise they
  // lose that team"), with no Not now. Never one whose step would not open: /start/league shows a waitlist while League
  // Plus is off sale, and the start doors turn away a pending invite and an account already in a real organization (the
  // pages' and /api/org/create's own gates). The finish card's no-workspace rule used to hide those last two.
  const start = readStartDoor(user.user_metadata);
  const makesAnOrganization = start?.door === 'league' || start?.door === 'organization' || start?.door === 'club';
  // /start/league opens only while League Plus is on sale (there is no free League, owner 2026-11-19); /start/club only
  // while a Club band is on sale (On-sale pages S2). A closed door's card would lead to an interest page, so it hides.
  const leagueClosed = start?.door === 'league' && !(await isPaidDoorOpen('league'));
  const clubClosed = start?.door === 'club' && !(await isPaidDoorOpen('club'));
  // Coach Premium (Part 3): /coaches/start shows an interest form while the Premium checkout is closed, and its checkout
  // turns away an account that already owns a live Premium portal — the card would lead to neither.
  // A read that fails hides the card: it is a way in, never the gate (the checkout refuses either case itself).
  const premiumOpens = start?.door !== 'premium' || await Promise.all([getPlanGatingMap(), getActiveOwnedTeamWorkspace(user.id)])
    .then(([gating, portal]) => !gating.team && !portal, () => false);
  const stepOpens = premiumOpens && (!makesAnOrganization || (
    !leagueClosed && !clubClosed && pendingInvites.length === 0 && !(await userBelongsToOtherRealOrg(user.id))
  ));
  const waitingWorkspace = start && stepOpens ? { door: start.door } : null;

  const home: ConsumerHomePayload = {
    signedIn: true,
    pendingInvites: pendingInvites.map(i => ({
      memberId: i.memberId,
      orgSlug: i.orgSlug,
      orgName: i.orgName,
      role: i.role,
      // Specimen 6's lines (who is asking, when, what the role opens). Looked up above since 2026-09-26 but dropped
      // here until 2026-11-18, so Home's card never showed them; the invitations list always passed them through.
      roleLabel: i.roleLabel,
      roleOpens: i.roleOpens,
      inviterName: i.inviterName,
      inviterRole: i.inviterRole,
      invitedAt: i.invitedAt,
      keepsCoaching: i.keepsCoaching,
    })),
    coachInvites,
    campInvites,
    invitesMissed: invitesMissed || undefined,
    workspaces,
    lapsed,
    hiddenWorkspaces,
    // Raw follow count (post coach-dedupe) — carried alongside the enriched cards so the client
    // can tell "follows nothing" apart from "follows teams whose game info dropped out" (a followed
    // team's tournament unpublished/canceled → getFollowFeed legitimately returns no card for it).
    followCount: visibleFollows.length + followedTournaments.length,
    following,
    organizations,
    waitingWorkspace,
  };
  return { home, feed: feedEntries };
}
