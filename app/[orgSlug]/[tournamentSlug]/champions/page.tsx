import { forwardToOwnAddress } from '@/lib/club-forward';
import { notFound } from 'next/navigation';
import {
  getOrganizationBySlug,
  getPublicTournamentBySlug,
  getGames,
  getTeams,
  getDivisions,
} from '@/lib/db';
import { toPublicTeam } from '@/lib/public-tournament-data';
import { onlyPublishedGames } from '@/lib/public-games';
import { deriveTierChampions, isTournamentPlayoffsComplete } from '@/lib/champions';
import { championCards } from '@/lib/public-host-card';
import { isPublicPageEnabled, isPublicBracketVisible } from '@/lib/public-pages';
import PublicChampionsPage from '@/components/public/PublicChampionsPage';
import TournamentScoresRefresher from '@/components/public/TournamentScoresRefresher';
import { serverScoresSignature } from '@/lib/public-game-detail';
import { isTournamentInProgress } from '@/lib/tournament-phase';
import { orgLinks } from '@/lib/org-links';
import { tournamentFinished } from '@/lib/club-site-home';
import { orgTimeZone } from '@/lib/timezone';

export const dynamic = 'force-dynamic';

export default async function ChampionsPage({
  params,
}: {
  params: Promise<{ orgSlug: string; tournamentSlug: string }>;
}) {
  const { orgSlug, tournamentSlug } = await params;
  await forwardToOwnAddress(orgSlug, `/${tournamentSlug}/champions`);
  const org = await getOrganizationBySlug(orgSlug);
  if (!org || org.subscriptionStatus === 'canceled') notFound();
  const tournament = await getPublicTournamentBySlug(org.id, tournamentSlug);
  if (!tournament) notFound();

  const orgHref = await orgLinks(orgSlug);
  const publicBase = orgHref(`/${tournamentSlug}`);

  // The Champions recap shows final results, so it inherits the Standings page's visibility — an organizer who hid
  // Standings must not have the final results leaked through this URL (same rule as the Playoff Picture).
  if (!isPublicPageEnabled(tournament, 'standings')) {
    return <PublicChampionsPage standingsHidden cards={[]} homeHref={publicBase} />;
  }

  const readOptions = { admin: true } as const;
  const [rawGames, allTeams, divisions] = await Promise.all([
    getGames(tournament.id, readOptions),
    getTeams(tournament.id, readOptions),
    getDivisions(tournament.id, readOptions),
  ]);
  // Only published divisions' games — no champion is crowned from an unpublished schedule (D1).
  const allGames = onlyPublishedGames(rawGames, divisions);
  const teams = allTeams
    .filter(t => t.status === 'accepted')
    .map(t => toPublicTeam(t, tournament.coachNamesShowOnPublic === true));
  const sortedDivisions = [...divisions].sort((a, b) => a.order - b.order);

  const tierChampions = deriveTierChampions(allGames, teams, sortedDivisions);

  // Only crown once the WHOLE tournament's playoffs are complete — same gate as the home hero and the one-time
  // announcement. This stops the recap from surfacing a winner from a final that's been score-entered but not yet
  // finalized ('submitted'). And never while a division's schedule is still held back (D1): the reveal is
  // all-or-nothing, so one held-back division withholds every champion.
  const playoffsComplete = allGames.length === rawGames.length && isTournamentPlayoffsComplete(allGames, sortedDivisions);
  const resultsWithheld = divisions.some(division => division.scheduleVisibility !== 'published');
  const showPlayoffs = isPublicBracketVisible(tournament);
  // S10 (Stage 6C): while the event is on, the recap crowns the champions the moment the last final lands, without a
  // reload — it re-renders on a playoff game's change only; draws nothing. Not while the Schedule page is off: the check
  // then carries no games to watch. The event's own finalization rule first, as the public answer resolves it.
  const requireFinalization = tournament.requireScoreFinalization ?? org.requireScoreFinalization ?? true;
  const crowned = playoffsComplete && tierChampions.length > 0 && !resultsWithheld;
  return <>
    {isTournamentInProgress(tournament, orgTimeZone(org)) && isPublicPageEnabled(tournament, 'schedule') && <TournamentScoresRefresher
      orgSlug={orgSlug} tournamentSlug={tournamentSlug} requireFinalization={requireFinalization} scope="playoffs"
      initialSignature={serverScoresSignature({ games: allGames, acceptedTeams: teams, divisions, scheduleShown: true },
        requireFinalization, 'playoffs', orgTimeZone(org))} />}
    <PublicChampionsPage standingsHidden={false} cards={crowned ? championCards(tierChampions, sortedDivisions.length > 1) : []}
      homeHref={publicBase} showPlayoffs={showPlayoffs} finished={tournamentFinished(tournament, undefined, orgTimeZone(org))} />
  </>;
}
