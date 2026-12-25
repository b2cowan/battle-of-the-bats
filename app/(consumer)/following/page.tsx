import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase-server';
import { getFollowedTeamsForUser, getFollowedTournamentsForUser, getFollowedOrgsForUser, getFollowedRepTeamsForUser } from '@/lib/fan-follows';
import { getFollowFeed } from '@/lib/follow-feed';
import { getWholeEventFollowCards, getOrgFollowRollups } from '@/lib/entity-follow-status';
import FollowingList from '@/components/consumer/FollowingList';
import { getSignedInUser } from '@/lib/two-step-session';
import { getFanAlertOverview } from '@/lib/fan-alert-prefs';
import { isNotificationsPaused } from '@/lib/notification-pause';
import type { ScoreAlertsState } from '@/lib/score-alerts-row';

// Auth-dependent (account follows) + device-personal — dynamic, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Following',
  robots: { index: false, follow: false },
};

/** What the Score alerts row says is on. A failed read costs the row its fact, never the page. */
async function readScoreAlerts(userId: string): Promise<ScoreAlertsState | null> {
  try {
    const [overview, paused] = await Promise.all([getFanAlertOverview(userId), isNotificationsPaused(userId)]);
    return overview && { ...overview.prefs, paused, noneSend: overview.noneSend };
  } catch (e) {
    console.error('[following] score alerts read failed:', e instanceof Error ? e.message : e);
    return null;
  }
}

export default async function FollowingPage() {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  const signedIn = !!user?.email;

  const [accountFollows, followedTournaments, followedOrgs, followedRepTeams] = signedIn
    ? await Promise.all([
        getFollowedTeamsForUser(user!.id),
        getFollowedTournamentsForUser(user!.id),
        getFollowedOrgsForUser(user!.id),
        getFollowedRepTeamsForUser(user!.id),
      ])
    : [[], [], [], []];

  const [feedEntries, wholeEvent, organizations, scoreAlerts] = await Promise.all([
    accountFollows.length > 0
      ? getFollowFeed(accountFollows.map(a => ({ teamId: a.teamId, teamName: a.teamName, orgSlug: a.orgSlug, tournamentSlug: a.tournamentSlug })))
      : Promise.resolve([]),
    getWholeEventFollowCards(followedTournaments.map(t => ({ orgSlug: t.orgSlug, tournamentSlug: t.tournamentSlug, tournamentName: t.tournamentName }))),
    getOrgFollowRollups(followedOrgs.map(o => ({ orgSlug: o.orgSlug, orgId: o.orgId, orgName: o.orgName, logoUrl: o.logoUrl }))),
    accountFollows.length > 0 ? readScoreAlerts(user!.id) : Promise.resolve(null),
  ]);

  return (
    <FollowingList
      accountFollows={accountFollows}
      feedEntries={feedEntries}
      accountWholeEvent={wholeEvent}
      accountOrgs={organizations}
      accountRepTeams={followedRepTeams}
      scoreAlerts={scoreAlerts}
      signedIn={signedIn}
    />
  );
}
