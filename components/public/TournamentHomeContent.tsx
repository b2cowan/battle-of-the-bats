import { getAnnouncements, getTeams, getDivisions, getVenues } from '@/lib/db';
import { readPublicGames } from '@/lib/public-games';
import type { Organization, Tournament } from '@/lib/types';
import { isPublicPageEnabled } from '@/lib/public-pages';
import { getRegistrationState } from '@/lib/registration-state';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { heroFirstPitchISO } from '@/lib/tournament-hero-copy';
import { deriveTierChampions } from '@/lib/champions';
import { toPublicTeam } from '@/lib/public-tournament-data';
import { publicPosts } from '@/lib/public-tournament-shape';
import { runsInviteOnlyEvents } from '@/lib/invite-only-event';
import { orgLinks } from '@/lib/org-links';
import { tournamentMoment } from '@/lib/tournament-moment';
import { preEventFacts, registerCardView, teamSpotsLine, totalSpots } from '@/lib/public-pre-event';
import { championCards, hostCardView } from '@/lib/public-host-card';
import { loadHostClubOpenNow } from '@/lib/club-home-data';
import { publicFrameHost } from '@/lib/public-frame';
import { resolveOrgHomeHref } from '@/lib/module-entitlements';
import { publicTournamentContactEmail } from '@/lib/public-frame-server';
import { clubColourRoles } from '@/lib/club-colour-roles';
import { directionsHref } from '@/lib/family-schedule-format';
import { tournamentSponsorsFor } from '@/lib/club-sponsorships-server';
import { sponsorsWithoutLinks } from '@/lib/club-sponsorships';
import TournamentOverview from '@/components/public/TournamentOverview';
import TournamentScoresRefresher from '@/components/public/TournamentScoresRefresher';
import { serverScoresSignature } from '@/lib/public-game-detail';
import { isTournamentInProgress } from '@/lib/tournament-phase';

/**
 * The Overview's one loader, shared by the public page and the organizer's admin preview (`isPreview`). All three
 * moments — before the event, game day, after it — are the new body (TournamentOverview), fed by what is loaded here and
 * worded by lib/public-pre-event.ts and lib/public-host-card.ts. Public tournament pages Stage 8 Part 3d deleted the old
 * Overview that rendered here with the preview switch off; the page no longer reads the switch.
 */
export default async function TournamentHomeContent({
  orgSlug,
  tournamentSlug,
  org,
  tournament,
  isPreview = false,
}: {
  orgSlug: string;
  tournamentSlug: string;
  org: Organization;
  tournament: Tournament;
  isPreview?: boolean;
}) {
  const readOptions = { admin: true };
  // The independent reads in one round trip; the games read needs the divisions.
  const [allAnnouncements, divisions, allTeams, venues, href, sponsorsNow] = await Promise.all([
    getAnnouncements(tournament.id, readOptions),
    getDivisions(tournament.id, readOptions),
    getTeams(tournament.id, readOptions),
    getVenues(tournament.id, { ...readOptions, includeFacilities: true }),
    // The public pages are spelled for the address the visitor is on (a club's own web address has no club name in it);
    // the admin preview is always on our host.
    orgLinks(orgSlug),
    // The sponsors strip (§7a): this tournament's places showing today, every moment. A failed read costs the strip, never
    // the page.
    tournamentSponsorsFor(org.id, tournament.id, org.planId).catch(error => {
      console.error('[tournament overview] sponsors read failed', error);
      return [];
    }),
  ]);
  const sponsors = isPreview ? sponsorsWithoutLinks(sponsorsNow) : sponsorsNow;
  // Only published divisions' games — an unpublished schedule never reaches this page (D1).
  const { games: allGames, withheld: scheduleWithheld } = await readPublicGames(tournament.id, divisions);
  const zone = orgTimeZone(org);
  const now = tournamentToday(undefined, zone);

  // Sanitized (J6-001 / toPublicTeam); allTeams stays raw for the server-only registration maths.
  const teams = allTeams.filter(team => team.status === 'accepted').map(team => toPublicTeam(team, tournament.coachNamesShowOnPublic === true));
  const activeRegistrations = allTeams.filter(team => team.status !== 'rejected');

  const registration = getRegistrationState(tournament, divisions, activeRegistrations, zone);
  // An invite-only event (the free plan, a Premium coach's event) takes no registrations and has no spots (the free
  // tournament tier, R6): no registration words, no Register button, and Teams is a count. A hidden Registration page
  // on any plan hides the same blocks — the switch the nav and the other pages already honoured.
  const inviteOnly = runsInviteOnlyEvents(org.planId);
  const registerOn = !inviteOnly && isPublicPageEnabled(tournament, 'register');
  const publicBase = href(`/${tournamentSlug}`);
  const showNewsPage = isPublicPageEnabled(tournament, 'news');
  const showSchedulePage = isPublicPageEnabled(tournament, 'schedule');
  const showStandingsPage = isPublicPageEnabled(tournament, 'standings');
  const showTeamsPage = isPublicPageEnabled(tournament, 'teams');
  const showRulesPage = isPublicPageEnabled(tournament, 'rules');

  const moment = tournamentMoment({
    tournament, today: now, games: allGames, divisions, scheduleWithheld,
    registrationOpen: registerOn && !!registration.cta,
  });
  const base = isPreview ? `/${orgSlug}/admin/tournaments/preview/${tournamentSlug}` : publicBase;
  const scheduleHref = `${base}/schedule`;
  const sortedDivisions = [...divisions].sort((a, b) => a.order - b.order);
  const divisionNames = sortedDivisions.map(d => d.name);

  // Before the event: the Register card and the facts list.
  const startDay = tournament.startDate ?? null;
  const firstGame = allGames
    .filter(g => g.status === 'scheduled' && (!startDay || g.date >= startDay))
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''))[0];
  const register = moment.moment === 'before'
    ? registerCardView({
        startDate: startDay,
        firstPitchISO: heroFirstPitchISO(firstGame?.time ? firstGame.date : startDay, firstGame?.time),
        firstGameDate: firstGame?.time ? firstGame.date : null,
        spotsLine: teamSpotsLine({
          inviteOnly, showTeamsPage, accepted: teams.length, taken: activeRegistrations.length,
          capacity: totalSpots(divisions, inviteOnly), divisionNames,
        }),
        registration, registerOn, registerHref: `${base}/register`, isPreview,
      })
    : null;
  const facts = moment.moment === 'before'
    ? preEventFacts({
        divisionNames,
        teams: inviteOnly && showTeamsPage ? { count: teams.length, href: `${base}/teams` } : null,
        venue: venues[0] ? { name: venues[0].name, href: directionsHref(venues[0].address ?? null), others: venues.length - 1 } : null,
        showSchedulePage, hasVisibleGames: allGames.length > 0, scheduleHref,
        showRulesPage, rulesHref: `${base}/rules`,
      })
    : [];

  // After the event: the champions of the games families can see, then the doors.
  const champions = moment.moment === 'after'
    ? championCards(deriveTierChampions(allGames, teams, sortedDivisions), divisions.length > 1)
    : [];
  const afterDoors = moment.moment === 'after'
    ? [
        ...(showStandingsPage ? [{ href: `${base}/standings`, label: 'Final standings' }] : []),
        // No champion to lead with (a round robin): the results are the way in, rather than a page that ends.
        ...(champions.length === 0 && showSchedulePage ? [{ href: scheduleHref, label: 'Game results' }] : []),
      ]
    : [];

  // The host card (Ask 4 / Ask B): the club's own Open now list, asked only when the club's public site is open and its
  // plan has one; the door is the layout's own answer (lib/public-frame.ts publicFrameHost), so the card, the band and the
  // footer cannot disagree. A failed read costs the card, never the page.
  // The address is the footer's (the one Rules and News show); the preview never shows the app's rows, so it reads none.
  const [openNow, orgHomeHref, contactEmail] = await Promise.all([
    loadHostClubOpenNow(org, href).catch(() => null),
    resolveOrgHomeHref(org).catch(() => null),
    isPreview ? Promise.resolve(null) : publicTournamentContactEmail(tournament.id, org.contactEmail ?? null).catch(() => null),
  ]);
  const frameHost = publicFrameHost(org.name, tournament.name, orgHomeHref);
  const host = openNow === null ? null : hostCardView({
    host: frameHost, openNow, logoUrl: org.logoUrl ?? null, isPreview, clubHref: href(),
  });
  // INSIDE THE APP THE OVERVIEW ENDS WITH THE FOOTER'S DOORS (One app C1-B, owner 2026-12-19, asks 1 and 2): the app draws
  // no website footer, so the address and the host ("Hosted by" opens the club, addressed as the footer's door was) are the
  // page's last rows there. Never in the preview, which never sends the organizer out to the live site.
  const inAppFoot = isPreview ? null : {
    contactEmail, host: frameHost?.kind === 'hosted' ? { ...frameHost, href: href() } : frameHost,
  };
  const clubRoles = clubColourRoles(org.themePreset, org.themePrimary, org.themeAccent);
  // The event's own finalization rule first, as the public answer resolves it (lib/public-tournament-data.ts).
  const requireFinalization = tournament.requireScoreFinalization ?? org.requireScoreFinalization ?? true;

  return (
    <>
    {/* S10 (Stage 6C): Live now / Latest results stay current while the event is on (not while the Schedule page is off:
        the check then carries no games to watch); draws nothing. */}
    {!isPreview && showSchedulePage && isTournamentInProgress(tournament, zone) && <TournamentScoresRefresher orgSlug={orgSlug}
      tournamentSlug={tournamentSlug} requireFinalization={requireFinalization}
      initialSignature={serverScoresSignature({ games: allGames, acceptedTeams: teams, divisions, scheduleShown: true },
        requireFinalization, 'all', zone)} />}
    <TournamentOverview
      orgSlug={orgSlug}
      tournamentSlug={tournamentSlug}
      tournament={tournament}
      isPreview={isPreview}
      moment={moment.moment}
      today={now}
      games={allGames}
      teamName={id => teams.find(t => t.id === id)?.name ?? 'TBD'}
      divisions={divisions}
      venues={venues}
      // The three newest the public may see: a post aimed at a held-back division is filtered out BEFORE the cut.
      announcements={publicPosts(allAnnouncements, divisions).slice(0, 3)}
      scheduleWithheld={scheduleWithheld}
      showSchedulePage={showSchedulePage}
      showNewsPage={showNewsPage}
      playoffPictureHref={moment.bracketSet && showStandingsPage && !isPreview ? `${publicBase}/playoffs` : null}
      scheduleHref={scheduleHref}
      newsHref={`${base}/news`}
      gameHref={id => (isPreview ? scheduleHref : `${scheduleHref}/${id}`)}
      register={register}
      facts={facts}
      champions={champions}
      afterDoors={afterDoors}
      host={host}
      inAppFoot={inAppFoot}
      sponsors={sponsors}
      hostColours={{ fill: clubRoles.fill, onFill: clubRoles.onFill, edge: clubRoles.edge }}
      timeZone={zone}
    />
    </>
  );
}
