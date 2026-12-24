import { Fragment, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import FollowOrgButton from './FollowOrgButton';
import LeagueSeasonRows, { type PublicLeagueSeason } from './LeagueSeasonRows';
import { ClubSponsorStrip } from './ClubSponsors';
import { siteEdit } from '@/lib/site-edit-marks';
import { orgLinks } from '@/lib/org-links';
import type { PublicSponsor } from '@/lib/club-sponsorships';
import type { SponsorCountPage } from '@/lib/club-sponsor-counting';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import PublicPage from './PublicPage';
import styles from './ClubSiteHome.module.css';
import {
  teamGridOneColumn,
  TOURNAMENT_STATUS_WORD,
  type TournamentHomeStatus,
} from '@/lib/club-site-home';
import { clubHomeSectionsFor, type ClubHomeSection, type SectionCarries, type SectionPrefs } from '@/lib/club-site-sections';
import PublicSectionHead from './PublicSectionHead';
import { ClubHomeFootRows, ClubHomeNotices } from './ClubFrame';
import ClubOpenNowList from './ClubOpenNowList';
import ClubGamesPart from './ClubGamesPart';
import { GAMES_HOME_WORDS } from '@/lib/club-games-home';
import type { ClubGamesRead } from '@/lib/club-games-read';
import { NewsRows, type NewsRow } from './ClubNewsParts';
import { NEWS_PUBLIC_WORDS } from '@/lib/club-news-words';
import { HOME_TEAMS_WORDS, type HomeTeamLine } from '@/lib/club-public-team-list';

/**
 * A CLUB'S HOME (Club Tier Stage 4b-2a; End state 1, Ask 3A, ruled 2026-10-19) — the home of an org whose plan carries
 * the public site. The bar, footer and colours are the frame's (ClubFrame, 4b-1); this is everything between them:
 *
 *   Open now → Teams → House league → Tournaments → About us
 *
 * by default; since Stage 4c-1 in the club's own order and show/hide from its editor, Open now always first. Each is
 * absent when the club has nothing for it — never a "check back soon". The page (app/[orgSlug]/page.tsx) reads the
 * club's data and hands it in already shaped; this only draws, so the order and the absences are decided once
 * (`clubHomeSectionsFor`, unit-tested).
 *
 * Every section is drawn ONCE, in the club's order — the order a phone reads. At a desk About us stands in the
 * side column beside the others wherever it sits in that order (a grid places it; the DOM order does not change).
 *
 * What left the home with the old hero: the club's name (the bar carries it), its contact and socials (the footer
 * carries them — one place, 4b-1 leftover; inside the app, which draws no footer, they are the home's last rows, One app
 * C1-B), the "Upcoming events" with "Live" on every card (S4-03), the Try out cards
 * (now Open now's rows) and the Past tournaments card (its own tab). The description moved into About us, and the
 * Follow button with it (owner 2026-10-20: the drawings placed it nowhere; the About card keeps it off screen one).
 */

export interface OpenNowRow {
  key: string;
  href: string;
  title: string;
  sub: string | null;
}

export interface HomeTeam {
  name: string;
  slug: string;
  tryoutsOpen: boolean;
}

export interface HomeTournament {
  id: string;
  href: string;
  name: string;
  dates: string | null;
  status: TournamentHomeStatus | null;
  /** Its games are on the home's Today right now (Club Website Stage 1, G9): the card says "Games today". */
  gamesToday?: boolean;
}

export interface ClubSiteHomeProps {
  orgSlug: string;
  orgName: string;
  /** The club's banner photo — a strip under the bar (Ask 7A), never behind the name. With the photo switch on it is the
   *  shelf's banner, served through the photo route (Club Website Stage 3 Pass 2). */
  bannerUrl: string | null;
  /** A9 B (with the photo switch): phones draw it too, a 130 px band under the club bar, the same photo and centre crop. */
  bannerOnPhones?: boolean;
  openNow: OpenNowRow[];
  /** The listed teams in the club's one order (the tiles, and the section's own count). */
  teams: HomeTeam[];
  /** S4-1: the Teams section's lines, one per level (or age group), each a door to the Teams page at its band; null =
   *  the club has neither levels nor checked age groups, and the section keeps its tiles. */
  teamLines: (HomeTeamLine & { href: string })[] | null;
  /** "All teams" in the section's head, opening the Teams page at the top. */
  allTeamsHref: string;
  /** House league: every live season as a row (Stage 9a, Q14); with none live, the one row to the league page. */
  league: { href: string; title: string; sub: string; seasons: PublicLeagueSeason[]; today: string; timeZone: string } | null;
  tournaments: HomeTournament[];
  /** The games part (Club Website Stage 1), right under Open now: the one games read as first rendered (null = it failed,
   *  G11), or null for no part at all (nothing today and no result in two days, G1). */
  games: { initial: ClubGamesRead | null; leagueHref: string | null; ownHost: boolean } | null;
  /** The News part (Club Website Stage 4, N1, N2, N23, N24): up to three rows, the soonest coming event first, then the newest
   *  posts from the last 60 days, never one Open now already shows; no pictures. Null = no part (nothing to say, or the read
   *  failed: a failed News read costs the home its part, never the page). */
  news?: { rows: NewsRow[]; allHref: string } | null;
  about: string | null;
  /** The About page, when it says more than the about text (a contact, a document or a question). */
  aboutPageHref: string | null;
  /** The sponsors a family may see now (Stage 4d): the strip at the foot of the home, absent when there are none. */
  sponsors: PublicSponsor[];
  /** The page the strip counts for (Stage 5, 5B): set by the public home only, never by the editor's preview. */
  count?: SponsorCountPage;
  showFollow: boolean;
  /** The club's order and show/hide (Stage 4c-1) and what its plan carries. */
  sectionPrefs: SectionPrefs;
  carries: SectionCarries;
}

export default async function ClubSiteHome(p: ClubSiteHomeProps) {
  // The team tiles are spelled here (the loader's other links arrive in the props, spelled by the same address rule).
  const href = await orgLinks(p.orgSlug);
  const sections = clubHomeSectionsFor({
    openNow: p.openNow.length,
    games: !!p.games,
    news: !!p.news?.rows.length,
    teams: p.teams.length,
    league: !!p.league,
    tournaments: p.tournaments.length,
    about: !!p.about || p.showFollow || !!p.aboutPageHref,
  }, p.sectionPrefs, p.carries);

  const openNow = sections.includes('openNow') && (
    <section className={kit.section} aria-labelledby="open-now" {...siteEdit('home')}>
      <PublicSectionHead id="open-now" title="Open now" />
      {/* Two rows, then "N more open now" (Stage 0 A1); nearest deadline first (the page orders them). */}
      <ClubOpenNowList rows={p.openNow} />
    </section>
  );

  // The games part: always right under Open now (Stage 0 A1's fixed order), never in the club's own order or editor list.
  const games = sections.includes('games') && p.games && (
    <div {...siteEdit('home')}>
      <ClubGamesPart orgSlug={p.orgSlug} ownHost={p.games.ownHost} initial={p.games.initial} leagueHref={p.games.leagueHref} />
    </div>
  );

  // The News part: third, right under the games part (A1, A2), fixed like it; absent with nothing to say (N1).
  const news = sections.includes('news') && p.news && (
    <section className={kit.section} aria-labelledby="news" {...siteEdit('home')}>
      <PublicSectionHead id="news" title={NEWS_PUBLIC_WORDS.tab} link={{ href: p.news.allHref, label: NEWS_PUBLIC_WORDS.allNews }} />
      <NewsRows rows={p.news.rows} label={NEWS_PUBLIC_WORDS.tab} />
    </section>
  );

  const teams = sections.includes('teams') && (
    <section className={kit.section} aria-labelledby="teams" {...siteEdit('home')}>
      {/* S4-1 (Team Structure Stage 4, ruled 2026-12-08; replaces DC-01's tiles, which predate levels): one line per level
          — its teams and their birth years, a chip when its tryouts are open — each opening the Teams page at that level's
          band, and "All teams" in the head. The page lists every team one tap away. */}
      <PublicSectionHead id="teams" title="Teams" link={p.teamLines ? { href: p.allTeamsHref, label: HOME_TEAMS_WORDS.allTeams } : undefined} />
      {p.teamLines ? (
        <div className={kit.list}>
          {p.teamLines.map(l => (
            <Link key={l.key} href={l.href} className={kit.row}>
              <span className={kit.rowMain}>
                <span className={kit.rowName}>{l.name}</span>
                <span className={kit.rowSub}>{l.sub}</span>
              </span>
              {l.chip && <span className={`${kit.chip} ${kit.chipOk}`}>{l.chip}</span>}
            </Link>
          ))}
        </div>
      ) : (
        // A club with neither levels nor checked age groups keeps the team finder (DC-01): a grid of doors, its own
        // treatment — no tile chevrons, no "All teams" link (its list is short; the Teams tab is one tap away). No level,
        // so no band: one grid.
        <div className={`${kit.list} ${styles.grid}`}>
          <div className={`${styles.tiles} ${teamGridOneColumn(p.teams.map(t => t.name)) ? styles.one : ''}`}>
            {p.teams.map(t => (
              <Link key={t.slug} href={href(`/teams/${t.slug}`)} className={styles.tile}>
                {t.name}
                {t.tryoutsOpen && <span className={`${kit.chip} ${kit.chipOk}`}>Tryouts open</span>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );

  const league = sections.includes('league') && p.league && (
    <section className={kit.section} aria-labelledby="house-league" {...siteEdit('home')}>
      <PublicSectionHead id="house-league" title="House league" />
      {p.league.seasons.length > 0 ? (
        <LeagueSeasonRows seasons={p.league.seasons} today={p.league.today} timeZone={p.league.timeZone} label="House league seasons" />
      ) : (
        <div className={kit.list}>
          <Link href={p.league.href} className={kit.row}>
            <span className={kit.rowMain}>
              <span className={kit.rowName}>{p.league.title}</span>
              <span className={kit.rowSub}>{p.league.sub}</span>
            </span>
          </Link>
        </div>
      )}
    </section>
  );

  const tournaments = sections.includes('tournaments') && (
    <section className={kit.section} aria-labelledby="tournaments" {...siteEdit('home')}>
      <PublicSectionHead id="tournaments" title="Tournaments" />
      <div className={kit.list}>
        {p.tournaments.map(t => (
          <Link key={t.id} href={t.href} className={`${kit.row} ${kit.rowStack}`}>
            <span className={kit.rowMain}>
              <span className={kit.rowName}>{t.name}</span>
              {t.dates && <span className={kit.rowSub}>{t.dates}</span>}
            </span>
            {/* The one green chip is a call to act or a thing happening now; a finished one is a neutral fact. */}
            {/* "Live now" is said once, on the games part's row: while its games are there, the card says "Games today" (G9). */}
            {t.status && (
              <span className={`${kit.chip} ${t.status === 'finished' ? kit.chipNeutral : kit.chipOk}`}>
                {t.status === 'live' && t.gamesToday ? GAMES_HOME_WORDS.gamesToday : TOURNAMENT_STATUS_WORD[t.status]}
              </span>
            )}
          </Link>
        ))}
      </div>
    </section>
  );

  const about = sections.includes('about') && (
    <section className={`${kit.section} ${styles.about}`} aria-labelledby="about" {...siteEdit('about')}>
      <PublicSectionHead id="about" title="About us" />
      <div className={kit.list}>
        {p.about && <p className={kit.cardText}>{p.about}</p>}
        {/* The About page's door (Stage 4c-1): only when the page says more than this paragraph. */}
        {p.aboutPageHref && (
          <Link href={p.aboutPageHref} className={kit.row}>
            <span className={kit.rowMain}><span className={kit.rowName}>About us</span></span>
          </Link>
        )}
        {p.showFollow && (
          <div className={styles.follow}>
            <FollowOrgButton orgSlug={p.orgSlug} orgName={p.orgName} />
          </div>
        )}
      </div>
    </section>
  );

  const drawn: Record<ClubHomeSection, ReactNode> = {
    openNow, games, news, teams, league, tournaments, about,
  };
  const besideAbout = sections.filter(k => k !== 'about').length;
  const twoColumns = !!about && besideAbout > 0; // About alone takes the whole width

  return (
    <div className={styles.home}>
      {/* The page's heading is the club's name, which the bar already shows: a screen reader hears it, the eye sees it
          once (the old hero drew it a second time). */}
      <h1 className={kit.srOnly}>{p.orgName}</h1>
      {/* Ask 7A: a desk-only strip under the bar, never repeating the name; a phone does not draw it, so Open now keeps
          screen one. Decoration — the bar already names the club.
          `data-site-edit` (here and on each section): the editor's preview opens the row that sets the part clicked
          (Public site builder A9, ruled 2026-10-21) — a name, no behaviour, nothing a family's page acts on. */}
      {p.bannerUrl && (
        <div className={`${styles.bannerStrip}${p.bannerOnPhones ? ` ${styles.bannerPhones}` : ''}`}
          style={{ backgroundImage: `url(${p.bannerUrl})` }} aria-hidden="true" {...siteEdit('look')} />
      )}
      {/* The closed places and the club's notice, UNDER the banner (owner 2026-12-01, ask 1): the banner belongs to the bar,
          and the boxes sit directly above the first section, as on every other club page. The frame hands them over. */}
      <ClubHomeNotices />
      {/* The club page column (club round C2 + C5): under the banner, on the club's logo edge, 960 at most. */}
      <PublicPage frame="club">
        {twoColumns ? (
          // --home-rows: how many sections stand beside About at a desk (the grid gives About their full height). The split
          // is the shared one (PublicParts `.cols`, from 1,024 px); this sheet only places About down its side.
          <div className={`${parts.cols} ${styles.withAbout}`} style={{ '--home-rows': besideAbout } as CSSProperties}>
            {sections.map(k => <Fragment key={k}>{drawn[k]}</Fragment>)}
          </div>
        ) : sections.map(k => <Fragment key={k}>{drawn[k]}</Fragment>)}
        {/* The sponsors (Stage 4d): the last thing on the home, above the footer, in the column's width — not a section (no
            order, no hide switch) and not the shared frame's, so no other club page carries it. Absent when there is
            nothing to show. */}
        <ClubSponsorStrip sponsors={p.sponsors} count={p.count} />
        {/* Inside the app, where no website footer is drawn, the footer's doors are the home's last rows (One app C1-B). */}
        <ClubHomeFootRows aboutShown={sections.includes('about') ? p.aboutPageHref : null} />
      </PublicPage>
    </div>
  );
}
