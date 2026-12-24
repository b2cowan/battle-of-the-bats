import { forwardToOwnAddress } from '@/lib/club-forward';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTournamentsByOrg } from '@/lib/db';
import { listClubArchives } from '@/lib/club-archives';
import { requirePublicClubPage } from '@/lib/public-club-page';
import { clubPageMetadata, getClubSiteContent } from '@/lib/club-page-meta';
import { clubTournamentRows } from '@/lib/club-home-data';
import { clubTournamentParts, TOURNAMENT_STATUS_WORD } from '@/lib/club-site-home';
import { isSectionShown } from '@/lib/club-site-sections';
import { siteSectionCarries } from '@/lib/public-site-editor-facts';
import { orgLinks } from '@/lib/org-links';
import { formatEventDateRange, orgTimeZone, tournamentToday } from '@/lib/timezone';
import { finishedTournamentResults, type FinishedResults } from '@/lib/club-past-tournaments';
import { championCells, type ChampionCells } from '@/lib/past-tournament-champions';
import kit from '@/components/public/ClubKit.module.css';
import PublicPage from '@/components/public/PublicPage';
import styles from './ClubTournaments.module.css';
import PublicSectionHead from '@/components/public/PublicSectionHead';

export const dynamic = 'force-dynamic';

/** "Tournaments · Lakeshore Lynx" — the built "page · club" pattern. */
export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string }> }): Promise<Metadata> {
  const { orgSlug } = await params;
  return clubPageMetadata(orgSlug, club => ({
    name: 'Tournaments',
    description: `Current, upcoming and past tournaments hosted by ${club.name}.`,
  }), { path: '/tournaments' });
}

/**
 * THE CLUB'S TOURNAMENTS PAGE (Club Tier Stage 4f; drawings ruled 2026-10-25, Asks 1, 4 and 6; words
 * CLUB_TIER_STAGE4F_COPY.md). One page for every tournament the club hosts, behind one tab: Current and upcoming (the
 * home's rows, chips and dates), then Past tournaments — finished ones nobody sealed yet, opening their own sites, then
 * the sealed records, opening their archive pages (`clubTournamentParts` decides which tournament is which, once).
 * It took over the Past tournaments page, whose address forwards here (#past).
 *
 * The club's Tournaments switch covers this page with the home's section and the tab; Past tournaments is its
 * sub-option, and off it leaves only Current and upcoming. A part with nothing in it is absent; with no part at all the
 * page is the club's "not found", as its tab is absent. A failed read is the club's error, never an empty page that
 * would say the club hosts nothing.
 */
export default async function ClubTournamentsPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  await forwardToOwnAddress(orgSlug, '/tournaments');
  // The one rule (Club Tier Stage 4a): the site open and the plan carrying tournaments.
  const org = await requirePublicClubPage(orgSlug, 'tournaments');

  // The tournaments read starts with the switches' read; the sealed list waits for them (it is skipped while hidden).
  const tournamentsRead = getTournamentsByOrg(org.id, { strict: true });
  tournamentsRead.catch(() => {}); // awaited below; this only keeps a refusal above from leaving it unhandled
  const siteContent = await getClubSiteContent(org.id);
  const prefs = { order: siteContent?.homeSectionOrder, hidden: siteContent?.homeSectionsHidden };
  const carries = siteSectionCarries(org);
  if (!isSectionShown('tournaments', prefs, carries)) notFound();
  const pastShown = isSectionShown('archives', prefs, carries);

  const today = tournamentToday(undefined, orgTimeZone(org));
  const [all, archives] = await Promise.all([
    tournamentsRead,
    pastShown ? listClubArchives(org.id, { strict: true }) : Promise.resolve([]),
  ]);
  const parts = clubTournamentParts(all, archives, today);
  const href = await orgLinks(orgSlug);
  // The finished tournaments' results and the current rows read side by side.
  const [results, current] = await Promise.all([
    pastShown ? finishedTournamentResults(parts.finished) : Promise.resolve(new Map<string, FinishedResults>()),
    clubTournamentRows(parts.current, today, href, orgTimeZone(org)),
  ]);

  // Past tournaments, one shape for both kinds (ruling A1, Stage 8 follow-ups A). A finished one not sealed yet opens its
  // own site; its Division, Champion, Teams and Games fill only when the Champions page itself crowns it (otherwise
  // "—"), and with four or more champions it opens that page, which names them all. Its dates always carry the year,
  // because the past is read across years. A sealed one opens its record, which names every champion it recorded; a
  // record sealed before every champion was kept (mig 618) reads its one champion as it always did.
  const past: PastRow[] = !pastShown ? [] : [
    ...parts.finished.map(t => {
      const r = results.get(t.id);
      const cells = championCells(r?.champions ?? []);
      return {
        key: t.id, href: href(cells.kind === 'counted' ? `/${t.slug}/champions` : `/${t.slug}`), name: t.name,
        season: (t.endDate ?? t.startDate)?.slice(0, 4) ?? String(t.year),
        sub: [formatEventDateRange(t.startDate, t.endDate, true)],
        ...shown(cells, null, r?.teams ?? null, r?.games ?? null),
      };
    }),
    ...parts.archives.map(a => {
      // A record sealed before mig 618 kept one champion and no division beside it: it reads as it always did.
      const cells: ChampionCells | null = a.champions ? championCells(a.champions) : null;
      const named = cells?.kind === 'named' || cells?.kind === 'counted';
      const row = cells ? shown(cells, a.division, a.totalTeams, a.totalGames)
        : shownOld(a.winnerTeamName, a.division, a.totalTeams, a.totalGames);
      return {
        key: a.id, href: href(`/archives/${a.id}`), name: a.tournamentName, season: a.season,
        // The phone's lines under the name: the season, then the divisions when no champion line names them.
        sub: [a.season, named ? null : a.division],
        ...row,
      };
    }),
  ];
  const count = parts.current.length + past.length;
  if (count === 0) notFound();

  // The club page column (club round C2 + C5): on the logo edge, 960 at most, 24 between sections.
  return (
    <PublicPage frame="club">
      {/* C3: the lit Tournaments tab names the page, so no visible title, and the count line is gone — each section's
          count pill says it. */}
      <h1 className={kit.srOnly}>Tournaments</h1>

      {current.length > 0 && (
        <section className={kit.section} aria-labelledby="current">
          <PublicSectionHead id="current" title="Current and upcoming" count={current.length} />
          {/* Phone: the home's rows, chip and all. */}
          <div className={`${kit.list} ${styles.phone}`}>
            {current.map(t => (
              <Link key={t.id} href={t.href} className={`${kit.row} ${kit.rowStack}`}>
                <span className={kit.rowMain}>
                  <span className={kit.rowName}>{t.name}</span>
                  {t.dates && <span className={kit.rowSub}>{t.dates}</span>}
                </span>
                {t.status && <span className={`${kit.chip} ${kit.chipOk}`}>{TOURNAMENT_STATUS_WORD[t.status]}</span>}
              </Link>
            ))}
          </div>
          {/* Desk: Tournament · Dates · Status. The name is the link; the row is the shortcut. */}
          <div className={`${kit.list} ${styles.desk}`}>
            <table className={styles.table}>
              <thead>
                <tr><th scope="col">Tournament</th><th scope="col">Dates</th><th scope="col">Status</th><th aria-hidden="true" /></tr>
              </thead>
              <tbody>
                {current.map(t => (
                  <tr key={t.id} className={styles.tableRow}>
                    <td><Link href={t.href} className={styles.nameLink}>{t.name}</Link></td>
                    <td>{t.dates ?? '—'}</td>
                    <td>{t.status ? <span className={`${kit.chip} ${kit.chipOk}`}>{TOURNAMENT_STATUS_WORD[t.status]}</span> : '—'}</td>
                    <td className={styles.chev} aria-hidden="true" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section className={kit.section} aria-labelledby="past">
          <PublicSectionHead id="past" title="Past tournaments" count={past.length} />
          {/* Phone: one recipe — the name, then its dates (not sealed yet) or its season, then a label and a value per
              line: each champion beside its division (or the count of them), Teams, Games. No dotted separators (ruling
              A1). No chip: the heading says they are finished. */}
          <div className={`${kit.list} ${styles.phone}`}>
            {past.map(r => {
              const facts = r.facts;
              return (
                <Link key={r.key} href={r.href} className={kit.row}>
                  <span className={kit.rowMain}>
                    <span className={kit.rowName}>{r.name}</span>
                    {r.sub.map((line, i) => line && <span key={i} className={kit.rowSub}>{line}</span>)}
                    {facts.length > 0 && (
                      <span className={styles.facts}>
                        {facts.map(([label, value], i) => (
                          <span key={i} className={styles.fact}><span>{label}</span><b>{value}</b></span>
                        ))}
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
          {/* Desk: the built Past tournaments table; a figure not on file is "—". */}
          <div className={`${kit.list} ${styles.desk}`}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Season</th><th scope="col">Tournament</th><th scope="col">Division</th>
                  <th scope="col">Champion</th><th scope="col" className={styles.num}>Teams</th>
                  <th scope="col" className={styles.num}>Games</th><th aria-hidden="true" />
                </tr>
              </thead>
              <tbody>
                {past.map(r => (
                  <tr key={r.key} className={styles.tableRow}>
                    <td>{r.season}</td>
                    <td><Link href={r.href} className={styles.nameLink}>{r.name}</Link></td>
                    <td>{lines(r.division)}</td>
                    <td>{lines(r.champion)}</td>
                    <td className={styles.num}>{r.teams ?? '—'}</td>
                    <td className={styles.num}>{r.games ?? '—'}</td>
                    <td className={styles.chev} aria-hidden="true" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </PublicPage>
  );
}

/** A Past tournaments row, either kind (a finished tournament not sealed yet, or a sealed record). */
interface PastRow extends Shown {
  key: string;
  href: string;
  name: string;
  season: string;
  /** The phone row's lines under the name: the dates, or the season and (when no champion names them) the divisions. */
  sub: Array<string | null>;
}

/** What a row shows, resolved once: the desk's Division and Champion cells (one line each), Teams, Games, and the
 *  phone's label-and-value lines. */
interface Shown {
  division: string[];
  champion: string[];
  teams: number | null;
  games: number | null;
  facts: Array<[string, string]>;
}

const counts = (teams: number | null, games: number | null): Array<[string, string]> => [
  ...(teams != null ? [['Teams', String(teams)] as [string, string]] : []),
  ...(games != null ? [['Games', String(games)] as [string, string]] : []),
];

function shown(cells: ChampionCells, division: string | null, teams: number | null, games: number | null): Shown {
  if (cells.kind === 'named') {
    return { division: cells.lines.map(l => l.label), champion: cells.lines.map(l => l.champion), teams, games,
      facts: [...cells.lines.map(l => [l.label, l.champion] as [string, string]), ...counts(teams, games)] };
  }
  if (cells.kind === 'counted') {
    return { division: [cells.divisions], champion: [cells.champions], teams, games,
      facts: [['Champions', String(cells.count)], ...counts(teams, games)] };
  }
  return { division: [division ?? '—'], champion: ['—'], teams, games, facts: counts(teams, games) };
}

/** A record sealed before mig 618: its one champion, as it always read. */
function shownOld(champion: string | null, division: string | null, teams: number | null, games: number | null): Shown {
  return { division: [division ?? '—'], champion: [champion ?? '—'], teams, games,
    facts: [...(champion ? [['Champion', champion] as [string, string]] : []), ...counts(teams, games)] };
}

/** One line per item in a desk cell; a single item is plain text. */
const lines = (items: readonly string[]) => items.length === 1 ? items[0]
  : items.map((x, i) => <span key={i} className={styles.line}>{x}</span>);
