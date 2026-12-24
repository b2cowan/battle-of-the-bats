'use client';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { ClubGameRow, ClubGamesRead } from '@/lib/club-games-read';
import { isNewerGamesRead } from '@/lib/club-game-live';
import {
  BAND_ROWS, GAMES_HOME_WORDS as W, failLine, gameContext, gameHeadTime, homeGamesView, movedLine,
  type HomeGameItem, type HomeGamesBand,
} from '@/lib/club-games-home';
import { orgHref } from '@/lib/club-base';
import { MARK_WORDS } from '@/lib/place-closures';
import { directionsHref } from '@/lib/family-schedule-format';
import { sideResult } from '@/lib/public-game-row';
import { fetchClubGames, useClubGamesCheck } from '@/lib/hooks/useClubGamesCheck';
import { freshnessView } from '@/lib/public-freshness';
import { tournamentToday } from '@/lib/timezone';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import { usePublicMarks } from '@/lib/hooks/usePublicMarks';
import { ScheduleMatchup, type GameRowState, type MatchupSide } from './PublicGameRow';
import DirectionsLink from './DirectionsLink';
import ClubMoreRow, { useShowMore } from './ClubMoreRow';
import scheduleStyles from './PublicSchedule.module.css';
import PublicSectionHead from './PublicSectionHead';
import { PublicFreshnessLine, PublicFreshnessSay } from './PublicFreshness';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import styles from './ClubGamesPart.module.css';

/**
 * THE CLUB HOME'S GAMES PART (Club Website Stage 1, Pass 2; drawing tabs 2, 3 and 6; Stage 0 A1–A3, G1–G11). It sits
 * right under Open now. The page renders it from the one games read (`lib/club-games-read.ts`); while a game window is
 * open it checks every 15 seconds (`useClubGamesCheck`, lib/public-score-check.ts) and redraws from the newer answer — never from an older one held
 * at the edge (`isNewerGamesRead`). What it says is `homeGamesView`'s (lib/club-games-home.ts); this only draws it.
 *
 *   · Every game row is the shipped stacked row (`ScheduleMatchup`, R6) and every tournament row the shipped link row
 *     (R7) — in the 540 column on a computer too (G8 · A). Under Live now the pill is left off and the green edge stays
 *     (R9); the edge is the status green, never the club's colour.
 *   · Four rows a band, then one row opening the rest in place; "Show fewer" closes it and brings its heading back.
 *   · `initial === null`: the first read failed (G11 · A) — titled "Games", one line and Try again. All or nothing: the
 *     read never hands over a partial day. A failed check keeps what is on screen.
 *   · The freshness line (loose ends ask 7, ruled 2026-12-21): "Updated 3:42 p.m." at the games heading's right end, the
 *     shown read's `asOf`, on a day that checks (`checkWindow`) — kept after the day's checks stop, gone once the club
 *     day turns to a day with none. From the second failed check in a row the time turns amber and one sentence sits
 *     between the heading and the list. Never on the failed-first-read face.
 */
export default function ClubGamesPart({ orgSlug, ownHost, initial, leagueHref }: {
  orgSlug: string;
  ownHost: boolean;
  initial: ClubGamesRead | null;
  /** The house league schedule the failure line points to, or null when the club shows no house league. */
  leagueHref: string | null;
}) {
  const zone = useOrgTimeZone();
  const [read, setRead] = useState<ClubGamesRead | null>(initial);
  const [trying, setTrying] = useState(false);
  const onRead = useCallback((incoming: ClubGamesRead) => {
    setRead(shown => (!shown || isNewerGamesRead(incoming, shown) ? incoming : shown));
  }, []);
  // `today`: a tab left open past midnight reads the new day (Club Website loose ends, 2026-12-21).
  const { failures } = useClubGamesCheck({ orgSlug, window: read?.checkWindow ?? null,
    since: initial?.asOf ?? new Date(0).toISOString(), today: read?.today, onRead });
  const view = useMemo(() => (read ? homeGamesView(read, Date.parse(read.asOf), zone) : null), [read, zone]);
  const href = (path: string) => orgHref({ slug: orgSlug, ownHost }, path);
  // Quiet motion (Club Website Stage 6, S5): a row whose score or state changed since the last answer rings where it stands; a row
  // that moved from Live now to Final lands in its new band with the ring and a settled pill. Nothing slides, and an answer that
  // changed nothing marks nothing. A row new to the page is never marked (nothing was watched).
  const { marked: ringing, mark: markRinging } = usePublicMarks();
  const { marked: landed, mark: markLanded } = usePublicMarks();
  const shown = useRef<Map<string, { state: string; score: string }> | null>(null);
  useEffect(() => {
    if (!read) return;
    const now = new Map(read.rows.map(r => [r.key, { state: r.state, score: r.score ? `${r.score.home}:${r.score.away}` : '' }]));
    const before = shown.current;
    shown.current = now;
    if (!before) return;
    const changed: string[] = [];
    const arrived: string[] = [];
    for (const [key, row] of now) {
      const old = before.get(key);
      if (!old || (old.state === row.state && old.score === row.score)) continue;
      changed.push(key);
      if (old.state === 'live' && row.state === 'final') arrived.push(key);
    }
    markRinging(changed);
    markLanded(arrived);
  }, [read, markRinging, markLanded]);

  if (!read) {
    const tryAgain = async () => {
      setTrying(true);
      const again = await fetchClubGames(orgSlug);
      setTrying(false);
      if (again) onRead(again);
    };
    return (
      <section className={kit.section} aria-labelledby="games">
        <PublicSectionHead id="games" title={W.failTitle} />
        <div className={`${kit.list} ${styles.fail}`}>
          <p className={styles.failLine}>
            {leagueHref
              ? <>{W.failLead} <Link href={leagueHref}>{W.failLink}</Link> {W.failTail}</>
              : failLine()}
          </p>
          <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnSm}`} onClick={tryAgain} disabled={trying}>
            {W.tryAgain}
          </button>
        </div>
      </section>
    );
  }

  if (!view) return null;
  // Today is the club's own, not the read's: a read from before midnight says its day once the day has turned.
  const fresh = read.checkWindow ? freshnessView({ lastGoodAt: read.asOf, today: tournamentToday(undefined, zone), failures, timeZone: zone }) : null;
  return (
    <section className={kit.section} aria-labelledby="games">
      <PublicSectionHead id="games" title={view.title} note={view.date ?? undefined}
        action={fresh ? <PublicFreshnessLine view={fresh} /> : undefined} />
      {fresh && <PublicFreshnessSay view={fresh} />}
      <div className={kit.list}>
        {view.bands.map(band => <Band key={band.key} band={band} today={view.today} href={href} ringing={ringing} landed={landed} />)}
        {view.doors.length > 0 && (
          <ul className={`${parts.gameList} ${styles.rows}`}>
            {view.doors.map(d => (
              <li key={d.key}>
                <Link href={href(d.path)} className={`${kit.row} ${styles.flat}`}>
                  <span className={kit.rowMain}>
                    <span className={kit.rowName}>{d.title}</span>
                    <span className={kit.rowSub}>{d.sub}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Band({ band, today, href, ringing, landed }: {
  band: HomeGamesBand; today: string; href: (path: string) => string; ringing: ReadonlySet<string>; landed: ReadonlySet<string>;
}) {
  // Closing brings the band's heading back into view, so the page does not jump past it (tab 2).
  const { open, ref, toggle } = useShowMore<HTMLHeadingElement>();
  const shown = band.more && !open ? band.items.slice(0, BAND_ROWS) : band.items;
  return (
    <>
      {band.title && <h3 ref={ref} className={`${kit.listBand} ${styles.bandHead}`}>{band.title}</h3>}
      <ul className={`${parts.gameList} ${styles.rows}`}>
        {shown.map(item => <li key={item.key} className={scheduleStyles.ringRow} data-flipped={ringing.has(item.key) || undefined}>
          <Item item={item} band={band.key} today={today} href={href} settle={landed.has(item.key)} /></li>)}
        {band.more && (
          <li><ClubMoreRow open={open} onToggle={toggle} title={band.more.title} sub={band.more.sub} className={styles.flat} /></li>
        )}
      </ul>
    </>
  );
}

function Item({ item, band, today, href, settle }: {
  item: HomeGameItem; band: HomeGamesBand['key']; today: string; href: (path: string) => string; settle: boolean;
}): ReactNode {
  if (item.kind !== 'game') {
    const title = item.kind === 'tournament' ? item.name : item.title;
    // A running tournament under Live now wears the live edge (R9); its row opens its Overview (A3).
    return (
      <Link href={href(item.path)} className={`${kit.row} ${styles.flat}${item.kind === 'tournament' && band === 'live' ? ` ${scheduleStyles.edge}` : ''}`}>
        <span className={kit.rowMain}>
          <span className={kit.rowName}>{title}</span>
          <span className={kit.rowSub}>{item.sub}</span>
        </span>
      </Link>
    );
  }
  return <GameRow row={item.row} today={today} href={href} settle={settle} />;
}

/** One game, as tab 3 draws each kind. */
function GameRow({ row, today, href, settle }: { row: ClubGameRow; today: string; href: (path: string) => string; settle: boolean }) {
  const zone = useOrgTimeZone();
  const live = row.state === 'live';
  const final = row.state === 'final';
  const rep = row.program === 'rep';
  const score = row.score;
  // Home first as stored; the shipped house league schedule reads away, then home.
  const away: MatchupSide = { name: row.away, score: null, result: null };
  const home: MatchupSide = { name: row.home, score: null, result: null, own: rep || undefined };
  if (score && (final || (live && rep))) {
    home.score = score.home;
    away.score = score.away;
    // Winner bold only on a result someone saved: a rep game never ended reads as its score alone (G7).
    if (final && row.decided) {
      home.result = sideResult(score.home, score.away);
      away.result = sideResult(score.away, score.home);
    }
  }
  // A rep row puts the club's team first (as on a team's page); a house league result puts the winner first.
  const sides = rep || (final && home.result === 'win') ? [home, away] : [away, home];
  // A game still to play, or past its window with no score, has no pill; every other state is the shipped pill's own.
  const state: GameRowState | undefined = row.state === 'coming' || row.state === 'noScore' || (final && !row.decided)
    ? undefined : row.state;
  const noScore = live && !rep ? W.scoreAfter
    : (live && !score) || row.state === 'noScore' ? W.noScoreYet
      : row.state === 'moved' ? movedLine(row, zone) ?? undefined
        : row.closedPlace ? MARK_WORDS.line({ place: row.closedPlace })
        : undefined;
  // The field on a game still to play or on now; Directions only on Live now and only to a real address (tab 3).
  const showPlace = row.place && (live || row.state === 'coming' || row.state === 'postponed' || row.state === 'cancelled');
  const directions = live ? directionsHref(row.address) : null;
  return (
    <ScheduleMatchup form="stacked" pill={!live} state={state} settle={settle} time={gameHeadTime(row, today, zone)} division={gameContext(row)}
      href={href(row.path)} sides={sides} noScore={noScore}
      place={showPlace ? { text: row.place!, action: directions ? <DirectionsLink href={directions} name={`Directions to ${row.place}`} /> : undefined } : undefined} />
  );
}
