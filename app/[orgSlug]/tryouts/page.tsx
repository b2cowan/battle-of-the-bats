import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { clubTeamsAddress } from '@/lib/public-club-access';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { clubPageMetadata, getClubSiteContent } from '@/lib/club-page-meta';
import { lastClubTryoutDay, readClubTryouts } from '@/lib/club-tryouts';
import { bornFactsOf, bornPickOf, bornPlacesSentence, joinSub } from '@/lib/club-born-public';
import {
  ageColumn, levelPlaces, pickedLevels, pickQuery, publicLevelChoices, publicTeamList, TEAMS_PAGE_WORDS, type PublicLevel,
} from '@/lib/club-public-team-list';
import { placeOr } from '@/lib/team-order';
import { readTeamPlaces } from '@/lib/team-order-server';
import {
  bandHeading,
  isListedTryout,
  offSeasonSentence,
  sharedSeasonYear,
  tryoutsPageDescription,
  tryoutsPageSub,
  tryoutsPageTitle,
  tryoutSeasonMeta,
  tryoutsRowSub,
  tryoutWhen,
} from '@/lib/tryout-season';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { orgLinks } from '@/lib/org-links';
import kit from '@/components/public/ClubKit.module.css';
import styles from '@/components/public/TryoutPage.module.css';
import ClubListTools from '@/components/public/ClubListTools';
import AnchorToVisible from '@/components/public/AnchorToVisible';
import { framedLevels, PhoneTeamLevels, RowLine, TeamFrames } from '@/components/public/ClubTeamList';
import listStyles from '@/components/public/ClubTeamList.module.css';
import ClubContactCard from '@/components/public/ClubContactCard';
import ClubContactLine from '@/components/public/ClubContactLine';
import TryoutChip from '@/components/public/TryoutChip';
import PublicPage from '@/components/public/PublicPage';

export const dynamic = 'force-dynamic';

/** The teams this page lists today: open, not open yet, or finished in the last four weeks (the tab's own rule). */
async function listedTryouts(orgId: string, today: string, timeZone: string) {
  const { teams } = await readClubTryouts(orgId, today, timeZone);
  const listed = teams.filter(t => isListedTryout(t.standing, today));
  return { listed, year: sharedSeasonYear(listed.map(t => ({ seasonYear: t.season.year }))) };
}

/** "2027 tryouts · Lakeshore Lynx", described in the club's words; out of season "Tryouts · …" with its own sentence. */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return clubPageMetadata(orgSlug, async club => {
    if (clubTeamsAddress(club) !== 'teams-page') return null;
    // The club's own card (the page is the whole club's tryouts): `clubPageMetadata`'s default.
    const { listed, year } = await listedTryouts(club.id, tournamentToday(undefined, orgTimeZone(club)), orgTimeZone(club));
    return listed.length > 0
      ? { name: tryoutsPageTitle(year), description: tryoutsPageDescription(year) }
      : { name: tryoutsPageTitle(null) };
  }, { path: '/tryouts' });
}

/**
 * THE CLUB TRYOUTS PAGE (Club Tier Stage 4b-2b; Ask 14A, R-01, R-06; drawn ~L1840; the off-season state ruled 2026-10-20).
 * Every tryout the club runs this season on one page — the link a club posts every September in place of a flyer —
 * grouped the club's way, each team saying by itself whether it is open, not open yet or finished. The facts come from
 * the tryout days each coach already entered, so it all expires by itself: four weeks after a team's last day it leaves
 * the page, and when none is left the Tryouts tab leaves too. The address keeps working all year and then says when the
 * club's last tryouts were. NOT here: players (never).
 *
 * Stage 4c-2: each row leads with the team's birth years ("Born 2017–2018 · Mon, Sep 7 · Lions Park", from
 * `lib/born-years.ts` — nothing here formats it), and one pick-one pill, Born in, narrows the page to a year
 * (`?born=2015`, so a filtered list can be shared). The meta then counts places. Only teams are listed here: a
 * house-league division has no tryout, so the divisions a pick adds live on the Teams page.
 *
 * Team Structure Stage 4 (S4-3, S4-7; drawing tabs 4 and 7): the teams in the club's ONE order. Once the club has checked its
 * age groups, the Teams page's shape — the age group said once, each team by its label, and on a computer a table with a
 * When column (the day over the place); Born in keeps the age group and marks the team for the year, as on Teams (the
 * sign-up never checks the year, so the sister team is a real choice). The season is said once when every team recruits
 * for the same one. Before checking, today's list. The Level pill shows when the teams here span two or more levels.
 */
export default async function ClubTryoutsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ born?: string | string[]; level?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const asked = await searchParams;
  await forwardToOwnAddress(orgSlug, `/tryouts${pickQuery(asked)}`);
  // A club whose plan does not carry rep teams has no tryouts to list: the club's "not found" (inside its site when the
  // site is open, the neutral refusal when it is not).
  // The one rule (Club Tier Stage 4a) first, then the plan's page.
  const org = await requirePublicClubPage(orgSlug, 'teams');
  if (clubTeamsAddress(org) !== 'teams-page') notFound();

  // The club's clock (Club time zone 2C): its today, its tryout days and the day its last tryouts finished.
  const zone = orgTimeZone(org);
  const today = tournamentToday(undefined, zone);
  // The off-season date is a one-row read: asked beside the list, used only when the list is empty.
  const lastRead = lastClubTryoutDay(org.id, today, zone).catch(() => null);
  const [{ listed, year }, site] = await Promise.all([listedTryouts(org.id, today, zone), getClubSiteContent(org.id)]);
  const email = site?.contactEmail?.trim() || null;

  if (listed.length === 0) {
    // Out of season (ruled 2026-10-20, Ask 1): no tab lit, no chip — the page has no team's state to name — and no
    // "See all teams" button (the tab row is the way on). The card is the finished tryout page's.
    const last = await lastRead;
    return (
      <PublicPage frame="club">
        {/* C3: out of season the Tryouts tab is gone, so nothing else names the page — it keeps its name, at 24 (C4). */}
        <div className={styles.head}><h1 className={kit.pageName}>{tryoutsPageTitle(null)}</h1></div>
        <ClubContactCard sentence={offSeasonSentence(last)} email={email} />
      </PublicPage>
    );
  }

  // Born in: every listed team read under its own sport's cut-off; the menu offers the years they name (no year, no pill).
  // Every team here has a live season: it is the season its tryout recruits for.
  const withBorn = listed.map(t => ({ ...t, born: bornFactsOf(t.bornYears, org.birthdayCutoffs, t.sport), live: true }));
  const { menu, pick } = bornPickOf(withBorn.map(t => t.born), asked.born, Number(today.slice(0, 4)));
  // The one order (Team Structure Stage 4, S4-3): each team's place — its level, and once the club has checked its age
  // groups its age group (the same answer the team's own tryout page reads) and label. Before checking, today's list and
  // filter; once checked, Born in keeps the age group and marks the team for the year (ruling p).
  const placed = await readTeamPlaces(org, withBorn.map(t => ({ id: t.teamId, name: t.name, groupId: t.groupId, labelId: t.labelId })));
  type Row = (typeof withBorn)[number];
  const placeOf = (t: Row) => placeOr(placed.places, t.teamId, t.name);
  const list = publicTeamList(withBorn, placeOf, { shaped: placed.ordered, pick });
  // The Level pill (S4-7), only when the teams on THIS page span two or more levels.
  const levelChoices = publicLevelChoices(withBorn, placeOf);
  const sub = pick == null ? tryoutsPageSub(year, list.levels.map(l => l.heading)) : bornPlacesSentence(list.places, pick);
  const orgHref = await orgLinks(orgSlug);
  const href = (slug: string) => orgHref(`/teams/${slug}/tryouts`);
  const band = (level: PublicLevel<Row>) => bandHeading(level.heading ?? '', level.ages.flatMap(a => a.rows.flatMap(r => r.item.standing.heldDays)));
  // The season is said once, in the page's line, when every team recruits for the same one; with two open at once the
  // line has no year and each row keeps its own (tab 4).
  const seasonOf = (t: Row) => (year == null ? tryoutSeasonMeta(t.season) : null);
  const rows = {
    keyOf: (t: Row) => t.slug,
    nameOf: (t: Row) => t.name,
    hrefOf: (t: Row) => href(t.slug),
    bandOf: band,
    chipOf: (t: Row) => <TryoutChip state={t.standing.state} className={styles.rowChip} />,
  };
  // Once checked, a phone row says its birth years, then the day and place, each on its own line.
  const phoneLines = (t: Row, marked: boolean) => {
    const w = tryoutWhen(t.standing, today, zone);
    return <>
      <RowLine text={joinSub([t.born.line, seasonOf(t)])} marked={marked} />
      <RowLine text={w ? joinSub([w.day, w.place]) : null} />
    </>;
  };
  // The computer's When cell: the day over the place.
  const whenOf = (t: Row) => {
    const w = tryoutWhen(t.standing, today, zone);
    return w ? <><span className={listStyles.whenDay}>{w.day}</span><RowLine text={w.place} /></> : null;
  };
  // The When column only while some team in THAT table has a day to show (an open team with no days says nothing there),
  // and the Age group column only while some team has an age group: never a column of empty cells. Under a pick the
  // matches and the undated teams are two tables, so each asks for itself.
  const hasDay = (levels: PublicLevel<Row>[]) => levels.some(l => l.ages.some(a => a.rows.some(r => tryoutWhen(r.item.standing, today, zone) != null)));
  const hasWhen = hasDay(list.levels);
  const ageCol = ageColumn(list.shaped, list.levels);

  return (
    <PublicPage frame="club">
      {/* C3: the lit Tryouts tab names the page, so no visible title; its season line sits under the Born in pill
          (none when the teams recruit for two seasons, as before). */}
      <h1 className={kit.srOnly}>{tryoutsPageTitle(year)}</h1>
      <AnchorToVisible />
      {(menu.length > 0 || levelChoices.length > 0 || sub) && (
        <ClubListTools
          path={orgHref('/tryouts')}
          years={menu}
          born={pick}
          choices={levelChoices}
          picked={pickedLevels(asked.level, levelChoices)}
          places={levelPlaces(list, pick)}
          line={sub}
          narrowCount={false}
        />
      )}

      {/* Before the club checks its age groups, today's list at every width: each row's line leads with its birth years. */}
      {!list.shaped && list.levels.length > 0 && <div className={kit.list} data-levels={framedLevels(list.levels)}>
        <PhoneTeamLevels levels={list.levels} {...rows} linesOf={t => <RowLine text={tryoutsRowSub(t.standing, t.season, today, t.born.line, zone)} />} />
      </div>}

      {/* Once checked (tab 4): the Teams page's shape — a phone list, and on a computer a table with a When column, so no row
          carries three facts on one line. */}
      {list.shaped && list.levels.length > 0 && (
        <TeamFrames
          levels={list.levels}
          rows={{ ...rows, linesOf: phoneLines }}
          deskRows={{ ...rows, linesOf: (t, marked) => <RowLine text={joinSub([t.born.line, seasonOf(t)])} marked={marked} /> }}
          ageCol={ageCol}
          head
          whenOf={hasWhen ? whenOf : undefined}
        />
      )}

      {/* S4-6, as on the Teams page: under a pick, a team with no birth years shows after the matches, not counted. */}
      {list.undated.length > 0 && <>
        <p className={`${kit.sub} ${listStyles.undatedLine}`} data-levels={framedLevels(list.undated)}>{TEAMS_PAGE_WORDS.undatedLine}</p>
        <TeamFrames
          levels={list.undated}
          rows={{ ...rows, linesOf: phoneLines }}
          deskRows={{ ...rows, linesOf: t => <RowLine text={seasonOf(t)} /> }}
          ageCol={false}
          whenOf={hasDay(list.undated) ? whenOf : undefined}
        />
      </>}

      <ClubContactLine email={email} />
    </PublicPage>
  );
}
