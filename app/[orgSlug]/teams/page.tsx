import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import Link from 'next/link';
import { clubTeamsAddress, isPublicClubSiteOpen } from '@/lib/public-club-access';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { forwardClubShortcut } from '@/lib/club-shortcut';
import { orgLinks } from '@/lib/org-links';
import { stripClubPrefix } from '@/lib/club-base';
import { clubPageMetadata, getClubBySlug, getClubSiteContent } from '@/lib/club-page-meta';
import { readClubLeagueDivisions, readClubTeams, type ClubListedTeam } from '@/lib/club-public-teams';
import { bornPickOf, bornPlacesSentence, joinSub, keepsBornYear } from '@/lib/club-born-public';
import {
  ageColumn, HOUSE_LEAGUE_LEVEL, levelPlaces, pickedLevels, pickQuery, publicLevelChoices, publicTeamList, TEAMS_PAGE_WORDS,
} from '@/lib/club-public-team-list';
import { placeOr } from '@/lib/team-order';
import { houseLeagueTabShows } from '@/lib/org-section-availability';
import { orgTimeZone, tournamentToday } from '@/lib/timezone';
import { pluralize } from '@/lib/utils';
import AnchorToVisible from '@/components/public/AnchorToVisible';
import ClubListTools from '@/components/public/ClubListTools';
import kit from '@/components/public/ClubKit.module.css';
import PublicPage from '@/components/public/PublicPage';
import { framedLevels, RowLine, TeamFrames } from '@/components/public/ClubTeamList';
import styles from '@/components/public/ClubTeamList.module.css';
import TryoutChip from '@/components/public/TryoutChip';

export const dynamic = 'force-dynamic';

const OPEN_CHIP = <TryoutChip state="open" />;

/** "Teams · Lakeshore Lynx" — the Teams page names itself like every club page (End state 8). An org whose `/teams` is
 *  still the shortcut forwards before anything renders, so its title is never seen. */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return clubPageMetadata(orgSlug, () => 'Teams', { path: '/teams' });
}

/**
 * THE CLUB'S TEAMS PAGE (Club Tier Stage 4b-2a; End state 2, Asks 4A + 9A, ruled 2026-10-19). Until 4b-2a this address
 * was a shortcut into the running tournament's visiting teams — which a club's family read as "the club's teams" (S4-07).
 *
 * Every team the club fields that is not archived, under the club's own groups (the admin's group on each team; a club
 * with no groups gets one list), each saying whether its tryouts are open — from the one public tryout rule, so there is
 * nothing to keep up to date. Phone: one frame of hairlined rows, the whole row the door. Desk: a table, Team ·
 * Tryouts, because the Tryouts column answers the question. NOT on a row: players (never, on any public page), coaches
 * (the team page, when they opt in — 4c), the division where the band already says it. An archived team is not listed,
 * but its page still opens for old links.
 *
 * Stage 4c-2: each team says which birth years it is for ("Born 2012–2013", from `lib/born-years.ts` — nothing here
 * formats it), and one pick-one pill, Born in, narrows the page to a year (`?born=2015`, so a filtered list can be
 * shared): it keeps the teams whose years overlap that year, every team with none, and adds the club's house-league
 * divisions for it under their own band. The meta then counts places — a team or a division.
 *
 * Team Structure Stage 4 (plan §7b; drawing 2HG1xkvStaEkXU4TTr56vr tabs 2 and 5): the teams in the club's ONE order. Once the
 * club has checked its age groups, the level is a band, the age group is said once beside its teams with its birth years,
 * and each row reads its label (ruling c; the full name stays for a screen reader and find-in-page). Born in then KEEPS each
 * age group with a team for the year and MARKS that team (ruling p); a team with no birth years shows after the matches
 * (S4-6). With no year picked, one line points a house league family to their tab (S4-4). Before the club checks, nothing
 * changes (rulings r, ah). Each level band carries an anchor from its id, which the home's level lines open (S4-1).
 */
export default async function ClubTeamsPage({
  params,
  searchParams,
}: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<{ born?: string | string[]; level?: string | string[] }>;
}) {
  const { orgSlug } = await params;
  const asked = await searchParams;
  await forwardToOwnAddress(orgSlug, `/teams${pickQuery(asked)}`);

  // Wherever there is no Teams page to show, the address stays the old shortcut — printed tournament links and QR codes
  // carry `/{org}/teams` — forwarding into the running tournament, else the club's "not found" (Ask 9A): an org whose plan
  // does not carry the page, a club whose site is switched off (tournament pages stay up when it is, BUSINESS_DECISIONS
  // 2026-07-22; with nothing running, the "not found" is the refusal), and a club that lists no team (below).
  // (The layout's own read of the club, cached for the request — no second query to decide.)
  const probe = await getClubBySlug(orgSlug);
  if (!probe || clubTeamsAddress(probe) === 'shortcut' || !isPublicClubSiteOpen(probe)) return forwardClubShortcut(orgSlug, 'teams');

  // The one rule (Club Tier Stage 4a).
  const org = await requirePublicClubPage(orgSlug, 'teams');

  // A failed house-league read costs the divisions a pick would add, never the page; a failed tab question costs the line.
  const [read, league, hlTab] = await Promise.all([
    readClubTeams(org.id, org.birthdayCutoffs, org.ageGroupsCheckedAt, orgTimeZone(org)),
    readClubLeagueDivisions(org, orgSlug).catch(() => null),
    getClubSiteContent(org.id).then(site => houseLeagueTabShows(org, site)).catch(() => false),
  ]);
  const { count } = read;
  // A club that lists no team has no Teams tab and no list to show — never "0 teams".
  if (count === 0) return forwardClubShortcut(orgSlug, 'teams');
  const orgHref = await orgLinks(orgSlug);
  const href = (slug: string) => orgHref(`/teams/${slug}`);
  // The league links are spelled by lib/club-public-teams.ts with the club's name in front; put them in the address the visitor is on.
  const leagueHref = league ? orgHref(stripClubPrefix(league.href, orgSlug)) : null;

  // Born in: the menu offers every year a team or a house-league division names; no year, no pill. A pick adds the
  // divisions for that year, under their own band, last.
  const { menu, pick } = bornPickOf(
    [...read.teams.map(t => t.born), ...(league?.divisions.map(d => d.born) ?? [])],
    asked.born,
    Number(tournamentToday(undefined, orgTimeZone(org)).slice(0, 4)),
  );
  // The list in the one order (Team Structure Stage 4): before the club checks its age groups, today's list and today's
  // filter; once checked, the age group said once, each team by its label, and a pick MARKS its team (ruling p).
  const placeOf = (t: ClubListedTeam) => placeOr(read.places, t.id, t.name);
  const list = publicTeamList(read.teams, placeOf, { shaped: read.shaped, pick });
  // The Level pill (S4-7): the page's levels, once it holds two or more; the ticks the address names (an unknown one dropped).
  const levelChoices = publicLevelChoices(read.teams, placeOf);
  const levelPicked = pickedLevels(asked.level, levelChoices);
  // Each row's line under its name: its own birth years (bold when Born in marks it); before checking, the typed division
  // too, as before.
  const rows = {
    keyOf: (t: ClubListedTeam) => t.slug,
    nameOf: (t: ClubListedTeam) => t.name,
    hrefOf: (t: ClubListedTeam) => href(t.slug),
    linesOf: (t: ClubListedTeam, marked: boolean) => <RowLine text={list.shaped ? t.born.line : joinSub([t.born.line, t.division])} marked={marked} />,
    chipOf: (t: ClubListedTeam) => (t.tryoutsOpen ? OPEN_CHIP : null),
  };
  // The computer's Tryouts cell: before checking, today's dash on a team that is not open; once checked, the chip shows only
  // on an open team (Stage 0, tab 8). A screen reader hears the state either way.
  const deskRows = {
    ...rows,
    chipOf: (t: ClubListedTeam) => (t.tryoutsOpen ? OPEN_CHIP
      : <>{!list.shaped && <span aria-hidden="true" className={styles.none}>—</span>}<span className={kit.srOnly}>Not taking sign-ups</span></>),
  };
  const divisions = pick == null || !league ? [] : league.divisions.filter(d => keepsBornYear(d.born, pick));
  const places = list.places + divisions.length;
  const divisionRows = divisions.map(d => ({
    key: d.id,
    name: `${d.name} house league`,
    sub: joinSub([d.born.line, league?.seasonWords]),
  }));
  const anything = list.levels.length > 0 || divisionRows.length > 0;
  // The computer's Age group column, only while some listed team has an age group.
  const ageCol = ageColumn(list.shaped, list.levels);
  // The house league divisions a pick adds, after the teams, in each frame's own shape.
  const houseLeague = !league || divisionRows.length === 0 ? undefined : {
    level: HOUSE_LEAGUE_LEVEL,
    phone: (
      <>
        <div className={`${kit.listBand} ${styles.phoneBand}`} data-level={HOUSE_LEAGUE_LEVEL}>House league</div>
        {divisionRows.map(r => (
          <Link key={r.key} href={leagueHref ?? league.href} className={kit.row} data-level={HOUSE_LEAGUE_LEVEL}>
            <span className={kit.rowMain}>
              <span className={kit.rowName}>{r.name}</span>
              {r.sub && <span className={kit.rowSub}>{r.sub}</span>}
            </span>
          </Link>
        ))}
      </>
    ),
    desk: (
      <tbody data-level={HOUSE_LEAGUE_LEVEL}>
        <tr className={styles.bandRow}><th scope="colgroup" colSpan={ageCol ? 4 : 3} className={kit.listBand}>House league</th></tr>
        {divisionRows.map(r => (
          <tr key={r.key} className={styles.teamRow}>
            {ageCol && <td className={styles.age} />}
            <td>
              <Link href={leagueHref ?? league.href} className={styles.teamLink}>{r.name}</Link>
              {r.sub && <span className={kit.rowSub}>{r.sub}</span>}
            </td>
            <td className={styles.tryCol}>{!list.shaped && <span aria-hidden="true" className={styles.none}>—</span>}</td>
            <td className={styles.chev} aria-hidden="true" />
          </tr>
        ))}
      </tbody>
    ),
  };

  return (
    <PublicPage frame="club">
      {/* C3: the lit Teams tab names the page, so no visible title; its line sits under the Born in pill. */}
      <h1 className={kit.srOnly}>Teams</h1>
      <AnchorToVisible />
      {/* Born in, the Level pill beside it (S4-7), and the count line. */}
      <ClubListTools
        path={orgHref('/teams')}
        years={menu}
        born={pick}
        choices={levelChoices}
        picked={levelPicked}
        places={levelPlaces(list, pick)}
        line={pick == null ? pluralize(count, 'team') : bornPlacesSentence(places, pick)}
        narrowCount
        // S4-4: a house league family who opens Teams with no year picked is pointed to their tab, which the club shows.
        afterLine={pick == null && hlTab && (
          <p className={kit.sub}><Link href={orgHref('/league')} className={styles.inlineLink}>{TEAMS_PAGE_WORDS.houseLeagueLine}</Link></p>
        )}
      />

      {/* Phone: the table standard's phone form — one frame, the whole row the door, the chevron last. Desk: a table; the
          name is the link, the row the shortcut, one chevron column. Once checked, the age group is a column of its own,
          said once beside its teams (a cell, not a door). */}
      {anything && <TeamFrames levels={list.levels} rows={rows} deskRows={deskRows} ageCol={ageCol} head extra={houseLeague} />}

      {/* S4-6: under a pick, a team with no birth years this season still shows — it might be a place — after the matches,
          saying why it is there, and is not counted. */}
      {list.undated.length > 0 && <>
        <p className={`${kit.sub} ${styles.undatedLine}`} data-levels={framedLevels(list.undated)}>{TEAMS_PAGE_WORDS.undatedLine}</p>
        <TeamFrames levels={list.undated} rows={rows} deskRows={deskRows} ageCol={false} />
      </>}
    </PublicPage>
  );
}

