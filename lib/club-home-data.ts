/**
 * lib/club-home-data.ts — WHAT A CLUB'S HOME SHOWS, read and shaped once for its two readers (server only).
 *
 *   the home itself   app/[orgSlug]/page.tsx (Club Tier Stage 4b-2a / 4b-2b / 4c-1)
 *   the editor's preview   app/[orgSlug]/admin/public-site/preview (Public site builder, A1/A2, ruled 2026-10-21)
 *
 * One function so the preview can never drift from the page families see: it reads and shapes; ClubSiteHome draws. It
 * asks no access question — each reader asks its own first (the home the one public rule, the preview the editor's).
 */
import { getTournamentsByOrg, getLeagueSeasons, getDivisions, getTeams } from '@/lib/db';
import { isPublicLeagueSeason } from '@/lib/league-game-changes-server';
import { hasModuleEntitlement } from '@/lib/module-entitlements';
import { isFollowableOrg } from '@/lib/directory';
import { clubTeamsAddress, isPublicClubSiteOpen, publicClubRefusal } from '@/lib/public-club-access';
import { clubHomeTournaments, tournamentHomeStatus } from '@/lib/club-site-home';
import { liveLeagueSeasons } from '@/lib/house-league-season';
import { withEarlyBird } from '@/lib/league-early-bird';
import { clubOpenNowRows, openNowTryoutSeasonIds, type ClubOpenNowRow, type OpenNowEvent } from '@/lib/club-open-now';
import { readClubNews } from '@/lib/club-news-server';
import { homeNewsCut } from '@/lib/club-news-rules';
import { newsRowCaption } from '@/lib/club-news-words';
import { readOpenNowEvents } from '@/lib/club-event-public-server';
import { isSectionShown } from '@/lib/club-site-sections';
import { siteSectionCarries } from '@/lib/public-site-editor-facts';
import { clubAboutPageOpens } from '@/lib/club-about';
import { hasPublicTrophies } from '@/lib/club-trophies-public';
import { publicSponsorsFor } from '@/lib/club-sponsorships-server';
import { readClubTeams, type ClubTeamsRead } from '@/lib/club-public-teams';
import { homeTeamLines, publicTeamList } from '@/lib/club-public-team-list';
import { placeOr } from '@/lib/team-order';
import { readClubTryouts } from '@/lib/club-tryouts';
import { formatEventDateRange, orgTimeZone, tournamentToday } from '@/lib/timezone';
import { getRegistrationState } from '@/lib/registration-state';
import { getClubSiteContent } from '@/lib/club-page-meta';
import { orgHref } from '@/lib/club-base';
import { readClubGames } from '@/lib/club-games-read';
import { homeGamesView, tournamentsWithGamesToday } from '@/lib/club-games-home';
import type { ClubSiteHomeProps } from '@/components/public/ClubSiteHome';
import { clubPhotosOn } from '@/lib/club-photos-switch';
import { photoShowingOn, photoSrc } from '@/lib/club-photos';
import type { Organization, Tournament } from '@/lib/types';

/** A club whose plan does not carry rep teams lists none. */
const NO_TEAMS: ClubTeamsRead = { count: 0, teams: [], places: new Map(), shaped: false };

/**
 * A tournament's row as the home prints it — and the Tournaments page's Current and upcoming part (Stage 4f), so the two
 * cannot drift: its dates (the year only when it is not this year's) and a status true to its dates (S4-03).
 * Registration is asked only of an event that has not started and whose register page is not hidden.
 */
export async function clubTournamentRows(
  ts: readonly Tournament[],
  today: string,
  href: (path: string) => string,
  /** The club's zone (`orgTimeZone(org)`): the registration rule reads "today" and "finished" in it. Omitted = Toronto. */
  timeZone?: string,
): Promise<ClubSiteHomeProps['tournaments']> {
  const thisYear = today.slice(0, 4);
  return Promise.all(ts.map(async t => {
    const asksRegistration = t.status === 'active' && !!t.startDate && today < t.startDate && !t.publicHiddenPages?.includes('register');
    const registrationOpen = asksRegistration
      ? await Promise.all([getDivisions(t.id, { admin: true }), getTeams(t.id, { admin: true })])
          .then(([divisions, teams]) => getRegistrationState(t, divisions, teams.filter(x => x.status !== 'rejected'), timeZone).state === 'open')
      : false;
    return {
      id: t.id,
      href: href(`/${t.slug}`),
      name: t.name,
      dates: t.startDate ? formatEventDateRange(t.startDate, t.endDate, !t.startDate.startsWith(thisYear)) : null,
      status: tournamentHomeStatus(t, today, registrationOpen),
    };
  }));
}

/**
 * `base` (Stage 4e): `{ ownHost: true }` on a club's own web address, so every link below is spelled for the address the
 * visitor is on (`/league`, not `/lakeshore-lynx/league`). Left out = our host, the old spelling.
 */
export async function loadClubHome(org: Organization, orgSlug: string, base?: { ownHost: boolean }): Promise<ClubSiteHomeProps> {
  const href = (path: string) => orgHref({ slug: orgSlug, ownHost: !!base?.ownHost }, path);
  // F1/F3: the Follow button shows only when the org passes the SAME eligibility gate a follow write validates against.
  const showFollow = isFollowableOrg(org);
  const withTeams = clubTeamsAddress(org) === 'teams-page';
  const zone = orgTimeZone(org);
  const today = tournamentToday(undefined, zone);
  // Board Ready Stage 6 (asks 1, 11): the home strip is the club's places from the one sponsor list, showing today, at most
  // 20. A failed read costs the home its strip, never the page.
  const sponsorList = publicSponsorsFor(org.id, org.planId).catch(() => ({ home: [], about: [] }));
  // The trophy case is a reason for the About page by itself (Club Website Stage 8, 8C-1; owner 2026-12-07): its one door is
  // About's row, so a club with trophies keeps the home's way to About. One row read, no count; a failure is no door.
  const hasTrophies = publicClubRefusal(org, 'trophies') ? Promise.resolve(false) : hasPublicTrophies(org.id).catch(() => false);
  // The games part (Club Website Stage 1): the one games read, all or nothing (G11) — a failure is the part's own line
  // ("Games can't be shown right now."), never the page's. It asks its own site and plan questions inside.
  const eventsRead = openNowEvents(org, today);
  const gamesRead = readClubGames(org).catch(error => {
    console.error('[club-home] games read failed', { orgSlug, error });
    return null;
  });
  // The banner (Club Website Stage 3 Pass 2): with the photo switch on, the shelf's banner through THE ONE PHOTO RULE, else
  // none; an old banner uploaded before photos keeps showing until the club chooses one from Photos or removes it (owner
  // 2026-11-30), and both show on phones too (A9 B). With the switch off, exactly as today: the old banner, computers only.
  const photosOn = clubPhotosOn();
  // The News part (Club Website Stage 4): the one checked read. A failure costs the home its part, never the page.
  const newsRead = readClubNews(org, today, href).catch(error => {
    console.error('[club-home] news read failed', { orgSlug, error });
    return null;
  });
  const shelfBannerRead = photosOn ? photoShowingOn(org.id, { place: 'banner' }).catch(() => null) : Promise.resolve(null);
  const [allTournaments, siteContent, leagueSeasons, clubTeams, clubTryouts, shelfBanner] = await Promise.all([
    getTournamentsByOrg(org.id),
    getClubSiteContent(org.id),
    hasModuleEntitlement(org, 'module_house_league') ? getLeagueSeasons(org.id) : Promise.resolve([]),
    // The club's listed teams and its open tryouts — the same read the Teams page makes.
    withTeams ? readClubTeams(org.id, org.birthdayCutoffs, org.ageGroupsCheckedAt, zone) : Promise.resolve(NO_TEAMS),
    // Every listed team's tryout and its days, for Open now's tryouts (Stage 4b-2b) — the Tryouts page's own read.
    // A failed tryout read costs the home its tryouts row, never the page.
    withTeams ? readClubTryouts(org.id, today, zone).catch(() => ({ teams: [], groups: [] })) : Promise.resolve({ teams: [], groups: [] }),
    shelfBannerRead,
  ]);
  // House league: a draft season is not public. EVERY live season is a row (Club Tier Stage 9a, Q14; before it the home
  // named only the newest, F04), labelled by what is happening; with none live, the one row is the door to the league page.
  const publicLeagueSeasons = leagueSeasons.filter(isPublicLeagueSeason);
  const league = publicLeagueSeasons.length === 0 ? null : {
    href: href('/league'),
    title: 'House league',
    sub: 'Past seasons and results',
    seasons: (await withEarlyBird(liveLeagueSeasons(publicLeagueSeasons), today, zone)).map(s => ({
      id: s.id, name: s.name, status: s.status, seasonStartDate: s.seasonStartDate, seasonEndDate: s.seasonEndDate,
      registrationOpenAt: s.registrationOpenAt, registrationCloseAt: s.registrationCloseAt, registrationClosedAt: s.registrationClosedAt,
      earlyBird: s.earlyBird,
      href: href(`/league/${s.slug}`),
    })),
    today,
    timeZone: zone,
  };

  // Open now: every open house-league registration, the events taking sign-ups (Board Ready Stage 5 Part 3 Session 3B,
  // through the events' one public door) and the tryouts, nearest deadline first — the one list the tournament Overview's
  // host card shows too (lib/club-open-now.ts). A failed events read costs Open now its event rows, never the page.
  const openEvents = await eventsRead;
  const openNow = clubOpenNowRows(publicLeagueSeasons, clubTryouts, today, href, openEvents, zone);

  // News (N1, N2, N23, N24): never both with Open now — its open events and the tryout seasons it shows are left out here.
  const newsList = await newsRead;
  const newsRows = newsList ? homeNewsCut({
    posts: newsList.posts, comingUp: newsList.comingUp, today,
    openNowTryoutSeasonIds: openNowTryoutSeasonIds(clubTryouts.teams),
    openNowEventIds: new Set(openEvents.map(e => e.id)),
  }).map(r => r.kind === 'event'
    ? { key: `event-${r.event.id}`, href: r.event.pagePath ? href(r.event.pagePath) : href('/news'), title: r.event.name, sub: r.event.when }
    : { key: r.post.id, href: href(`/news/${r.post.id}`), title: r.post.headline, sub: newsRowCaption(r.post.day, today, r.post.photos.length) })
    : [];

  // The club's order and show/hide from its editor (Stage 4c-1, mig 343); a section the plan does not carry never shows.
  const sectionPrefs = { order: siteContent?.homeSectionOrder, hidden: siteContent?.homeSectionsHidden };
  const carries = siteSectionCarries(org);

  // Tournaments, chosen and ordered by `clubHomeTournaments` (running and coming first; one that just finished after).
  // A club that hid the section is not asked for them at all.
  const shownTournaments = isSectionShown('tournaments', sectionPrefs, carries) ? clubHomeTournaments(allTournaments, today) : [];
  const [games, tournamentRows] = await Promise.all([gamesRead, clubTournamentRows(shownTournaments, today, href, zone)]);
  // G9: while a tournament's games are on the home's Today, its card says "Games today", not "Live now".
  const playingToday = games ? tournamentsWithGamesToday(games) : new Set<string>();
  const slugById = new Map(shownTournaments.map(t => [t.id, t.slug]));
  const tournaments = tournamentRows.map(t => ({ ...t, gamesToday: playingToday.has(`/${slugById.get(t.id)}`) }));
  // The failure line points at the house league schedule: the one live season's, else the league page.
  const liveSeasons = liveLeagueSeasons(publicLeagueSeasons);
  const leagueHref = !league ? null
    : liveSeasons.length === 1 ? href(`/league/${liveSeasons[0].slug}/schedule`) : href('/league');

  return {
    orgSlug,
    orgName: org.name,
    bannerUrl: shelfBanner ? photoSrc(shelfBanner) : org.heroBannerUrl ?? null,
    bannerOnPhones: photosOn,
    openNow,
    teams: clubTeams.teams,
    // S4-1: one line per level (or, with no levels, per age group), each opening the Teams page at its band; null = the
    // club has neither levels nor checked age groups, and keeps its short list of tiles.
    teamLines: homeTeamLines(publicTeamList(clubTeams.teams, t => placeOr(clubTeams.places, t.id, t.name), { shaped: clubTeams.shaped, pick: null }))
      ?.map(l => ({ ...l, href: href(l.anchor ? `/teams#${l.anchor}` : '/teams') })) ?? null,
    allTeamsHref: href('/teams'),
    league,
    tournaments,
    // Absent when the read found nothing to show (G1); a failed read is drawn as its line (G11).
    news: newsRows.length ? { rows: newsRows, allHref: href('/news') } : null,
    games: games === null || homeGamesView(games, Date.parse(games.asOf), zone)
      ? { initial: games, leagueHref, ownHost: !!base?.ownHost }
      : null,
    about: siteContent?.description?.trim() || null,
    aboutPageHref: clubAboutPageOpens(siteContent, await hasTrophies) ? href('/about') : null,
    // Only the sponsors a family may see now: the filter is the loader's (`publicSponsorsFor`), never the place's own read.
    sponsors: (await sponsorList).home,
    showFollow,
    sectionPrefs,
    carries,
  };
}

/**
 * The tournament Overview's host card (Public tournament pages Stage 2, Ask 4 / Ask B, plan §6): the club's own Open now
 * list, and nothing else of the home. `null` — no card: the club's public site is closed or its plan carries no public
 * site (a tournament-only organizer gets the footer's line instead). `[]` — the card, saying the club runs teams and
 * programs all year. Unlike the home's loader this ASKS THE ACCESS QUESTION ITSELF, so the card cannot show for a
 * closed site whatever page calls it.
 *
 * Read per request, uncached, like the club home it mirrors (both are force-dynamic): one league-season read and the
 * tryouts read, only on the Overview. A deadline turns over at midnight and a tryout opens by date, so a cache would
 * need the club's day in its key to stay true. A failed read costs the card its list, never the page.
 */
export async function loadHostClubOpenNow(org: Organization, href: (path: string) => string): Promise<ClubOpenNowRow[] | null> {
  if (!isPublicClubSiteOpen(org) || !hasModuleEntitlement(org, 'module_public_site')) return null;
  const zone = orgTimeZone(org);
  const today = tournamentToday(undefined, zone);
  const [leagueSeasons, tryouts, events] = await Promise.all([
    hasModuleEntitlement(org, 'module_house_league') ? getLeagueSeasons(org.id).catch(() => []) : Promise.resolve([]),
    clubTeamsAddress(org) === 'teams-page'
      ? readClubTryouts(org.id, today, zone).catch(() => ({ teams: [], groups: [] }))
      : Promise.resolve({ teams: [], groups: [] }),
    openNowEvents(org, today),
  ]);
  return clubOpenNowRows(leagueSeasons.filter(isPublicLeagueSeason), tryouts, today, href, events, zone);
}

/** Open now's event rows through the events' one public door (it asks the club's page rule itself); a failed read costs
 *  only these rows. */
function openNowEvents(org: Organization, today: string): Promise<OpenNowEvent[]> {
  return readOpenNowEvents(org, today).catch(error => {
    console.error('[club-home] open-now events read failed', { orgId: org.id, error });
    return [];
  });
}
