'use client';

import { Fragment, useMemo, useState } from 'react';
import LoadingState from '@/components/shared/LoadingState';
import { APP_LOADING } from '@/lib/bar-loading-words';
import Link from 'next/link';
import { useAllFollowedTeams, useAllFollowedTournaments, useAllFollowedOrgs } from '@/lib/follow';
import { useScoresFeed } from '@/lib/hooks/useScoresFeed';
import { useIsPhoneNav } from '@/lib/hooks/useIsPhoneNav';
import { monthWords } from '@/lib/calendar-recipe';
import { placeLine } from '@/lib/venue-label';
import { CoachRowBand } from '@/components/coaches/CoachRowList';
import {
  buildScoresView,
  firstDays,
  FUTURE_WINDOW_DAYS,
  gameRowState,
  PAST_WINDOW_DAYS,
  REASON_LABEL,
  SCORES_HEADINGS as H,
  type ScoresEvent,
  type ScoresOrgTile,
  type ScoresGameRow,
  type ScoresDayGroup,
} from '@/lib/scores-view';
import { SCHEDULE_WORDS } from '@/lib/my-schedule-view';
import { NO_SCORE_YET } from '@/lib/game-status';
import { tileColor, teamInitials } from '@/lib/team-color';
import warm from './warmTheme.module.css';
import DatedRow from './DatedRow';
import FindTeamButton from './FindTeamButton';
import MoreRow from './MoreRow';
import Rows from './Rows';
import TileRow from './TileRow';
import styles from './ScoresClient.module.css';

/** The anon-safe platform live board (SSR'd) — the signed-out / zero-follows fallback. */
export interface ScoresBoardItem {
  id: string;
  href: string;
  logoUrl: string | null;
  tournamentName: string;
  orgName: string;
  sportLabel: string;
}

/**
 * Scores tab (Unified Home, Phase 3). Two lanes over the account's union of memberships +
 * follows, "Your events" and the games under their headings (Live now, Today, Coming up, Earlier), client-fetched from /api/consumer/scores
 * so the SSR shell stays anon-safe (it renders only `liveBoard`). Signed-out visitors' device
 * follows populate the lanes client-side; a fresh live poll keeps the Live section current.
 *
 * TWO FORMS (One app C3-B, rulings 1 and 6): at phone width (≤900px) both lanes are rows you tap in the shared row frame,
 * a game in Schedule's dated row; a computer keeps its tiles and score cards. The feed is read in the browser, so nothing
 * personal is drawn before the width is known, and only one form is ever mounted.
 */
export default function ScoresClient({ liveBoard }: { liveBoard: ScoresBoardItem[] }) {
  const { teams: deviceTeams, ready } = useAllFollowedTeams();
  const { tournaments: deviceTournaments, ready: tReady } = useAllFollowedTournaments();
  const { orgs: deviceOrgs, ready: oReady } = useAllFollowedOrgs();
  const deviceInputs = useMemo(
    () => deviceTeams.map(t => ({ teamId: t.id, teamName: t.name, orgSlug: t.orgSlug, tournamentSlug: t.tournamentSlug })),
    [deviceTeams],
  );
  const deviceTournInputs = useMemo(
    () => deviceTournaments.map(t => ({ orgSlug: t.orgSlug, tournamentSlug: t.tournamentSlug })),
    [deviceTournaments],
  );
  const deviceOrgInputs = useMemo(() => deviceOrgs.map(o => ({ orgSlug: o.orgSlug })), [deviceOrgs]);
  const { payload, loading } = useScoresFeed({
    deviceTeams: deviceInputs,
    deviceTournaments: deviceTournInputs,
    deviceOrgs: deviceOrgInputs,
    deviceReady: ready && tReady && oReady,
  });

  const phone = useIsPhoneNav();
  const [filter, setFilter] = useState<'all' | 'live'>('all');
  const [eventsExpanded, setEventsExpanded] = useState(false);
  const [showLater, setShowLater] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);

  const events = payload?.events ?? [];
  const orgTiles = payload?.orgTiles ?? [];
  const liveCount = payload?.liveCount ?? 0;
  const hasPersonal = events.length > 0 || orgTiles.length > 0 || (payload?.games.length ?? 0) > 0;

  const view = useMemo(() => buildScoresView(payload?.games ?? []), [payload]);

  // Still resolving the first payload — the loading line (the SSR shell already painted the board).
  if (!payload && loading) {
    return (
      <div className={`${warm.warmTab} ${styles.page}`} data-app-floor="">
        <Header />
        <LoadingState label={APP_LOADING['/scores']} inline />
      </div>
    );
  }

  // Nothing personal → the platform-wide live board + a gentle nudge (never a dead page).
  if (!hasPersonal) {
    return (
      <div className={`${warm.warmTab} ${styles.page}`} data-app-floor="">
        <Header />
        <PlatformBoard board={liveBoard} signedIn={payload?.signedIn ?? false} phone={phone} />
      </div>
    );
  }

  const liveOnly = filter === 'live';
  // Your events = event tiles + one org rollup tile per followed org (F4), live tiles first.
  const gridItems: GridItem[] = [
    ...(liveOnly ? events.filter(e => e.liveCount > 0) : events).map(e => ({ type: 'event' as const, event: e })),
    ...(liveOnly ? orgTiles.filter(o => o.live) : orgTiles).map(o => ({ type: 'org' as const, org: o })),
  ].sort((a, b) => Number(itemLive(b)) - Number(itemLive(a)));

  // Live now, Today, Coming up, Earlier, at every width; a heading stands only over games. Coming up first reaches 3 days on
  // and Earlier 7 days back; the rest waits behind their "show" line (no infinite scroll).
  const comingUp = showLater ? view.upcoming : firstDays(view.upcoming, FUTURE_WINDOW_DAYS);
  const earlier = showEarlier ? view.past : firstDays(view.past, PAST_WINDOW_DAYS);
  const parts: GamesPart[] = [
    { heading: H.live, rows: view.live },
    ...(liveOnly ? [] : [
      { heading: H.today, rows: view.today },
      {
        heading: H.upcoming, rows: comingUp.flatMap(g => g.rows), days: comingUp,
        more: comingUp.length < view.upcoming.length ? { label: 'Show later', show: () => setShowLater(true) } : undefined,
      },
      {
        heading: H.past, rows: earlier.flatMap(g => g.rows), days: earlier, past: true,
        more: earlier.length < view.past.length ? { label: 'Show earlier results', show: () => setShowEarlier(true) } : undefined,
      },
    ]),
  ];
  const sections = parts.filter(s => s.rows.length > 0);
  // A row names your team only when you have more than one (the list is otherwise your one team's games).
  const dated = { today: payload!.today, showTeam: new Set(payload!.games.map(g => g.teamName)).size > 1 };

  return (
    <div className={`${warm.warmTab} ${styles.page}`} data-app-floor="">
      <Header />

      <div className={styles.filterRow} role="group" aria-label="Show" data-control-row="">
        <button
          type="button"
          className={`${styles.filterPill} ${!liveOnly ? styles.filterPillActive : ''}`}
          onClick={() => setFilter('all')}
          aria-pressed={!liveOnly}
        >
          All
        </button>
        <button
          type="button"
          className={`${styles.filterPill} ${liveOnly ? styles.filterPillActive : ''}`}
          onClick={() => setFilter('live')}
          aria-pressed={liveOnly}
          data-none={liveCount === 0 || undefined}
        >
          <span className={styles.filterLiveDot} aria-hidden /> Live{' '}
          <span className={styles.filterCount}>· {liveCount}</span>
        </button>
      </div>

      {/* ── Your events ── */}
      {gridItems.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.kicker}>Your events</h2>
          {phone
            ? <EventRows items={gridItems} expanded={eventsExpanded} onToggle={() => setEventsExpanded(v => !v)} />
            : <EventsGrid items={gridItems} expanded={eventsExpanded} onToggle={() => setEventsExpanded(v => !v)} />}
        </section>
      )}

      {/* ── Games ── */}
      {sections.length === 0 && (
        <p className={styles.quiet}>
          {liveOnly
            ? <>None of your games are live right now. Switch to All to see today&rsquo;s and upcoming games.</>
            : 'No games yet for the teams and events you follow.'}
        </p>
      )}
      {phone ? sections.length > 0 && (
        <Rows label="Games">
          {sections.map(s => (
            <Fragment key={s.heading}>
              <CoachRowBand level={2}>{s.heading}</CoachRowBand>
              <DatedGames rows={s.rows} {...dated} />
              {s.more && <MoreRow onClick={s.more.show}>{s.more.label}</MoreRow>}
            </Fragment>
          ))}
        </Rows>
      ) : sections.map(s => (
        <section key={s.heading} className={styles.section}>
          <h2 className={styles.kicker}>{s.heading}</h2>
          {s.days ? s.days.map(g => <DayGroup key={g.date} group={g} past={s.past} />) : <GameCards rows={s.rows} />}
          {s.more && <button type="button" className={styles.showMore} onClick={s.more.show}>{s.more.label}</button>}
        </section>
      ))}
    </div>
  );
}

function Header() {
  return (
    <div className={styles.header}>
      {/* At phone width the app's top bar names the page (One app C1-A). */}
      <h1 className={styles.title} data-bar-named="">Scores</h1>
      {/* A computer's only: on a phone the bar says Scores and the line said nothing more (One app C3-B). */}
      <p className={styles.subtitle}>Live scores for the teams and events you follow.</p>
    </div>
  );
}

/* ── Your events ─────────────────────────────────────────────────────────────── */

/** One of your events — either a tournament/event tile or a followed-org rollup tile (F4). */
type GridItem = { type: 'event'; event: ScoresEvent } | { type: 'org'; org: ScoresOrgTile };
const itemKey = (i: GridItem) => (i.type === 'event' ? i.event.key : i.org.key);
const itemLive = (i: GridItem) => (i.type === 'event' ? i.event.liveCount > 0 : i.org.live);

/** How many of your events a phone shows before "Show N more". */
const EVENT_ROWS = 4;

function EventRows({ items, expanded, onToggle }: { items: GridItem[]; expanded: boolean; onToggle: () => void }) {
  // One left over is shown, not hidden behind a line as tall as itself.
  const capped = items.length > EVENT_ROWS + 1;
  const shown = capped && !expanded ? items.slice(0, EVENT_ROWS) : items;
  return (
    <Rows label="Your events">
      {shown.map(i => i.type === 'event'
        ? (
          <TileRow
            key={itemKey(i)}
            href={i.event.href}
            name={i.event.name}
            lines={[i.event.caption]}
            logoUrl={i.event.logoUrl}
            // Why it is here, when it is more than a follow: every row in this list is followed or yours.
            trail={i.event.reason === 'following' ? undefined : <span className={styles.rowReason}>{REASON_LABEL[i.event.reason]}</span>}
          />
        )
        : <TileRow key={itemKey(i)} href={i.org.href} name={i.org.orgName} lines={[i.org.caption]} logoUrl={i.org.logoUrl} round />)}
      {capped && <MoreRow onClick={onToggle}>{expanded ? 'Show fewer' : `Show ${items.length - EVENT_ROWS} more`}</MoreRow>}
    </Rows>
  );
}

function EventsGrid({ items, expanded, onToggle }: { items: GridItem[]; expanded: boolean; onToggle: () => void }) {
  const CAP = 4; // 2 columns × 2 rows, from 901 to 1023px only (see below)
  const overflow = items.length > CAP;
  const hiddenCount = items.length - (CAP - 1);

  // WI-8: every tile is always rendered. Whether the 2×2 cap applies is a presentation
  // question — at ≥1024px the widened three-column grid fits everything, so the cap and
  // the "+N more" tile both retire in CSS. Below that, `.eventsGridCapped` hides the tiles
  // past the third so the "+N more" tile fills the fourth cell, exactly as before. Doing
  // it this way keeps ONE render path: no viewport state in JS, no hydration mismatch,
  // and nothing about the phone layout changes.
  return (
    <div className={`${styles.eventsGrid}${overflow && !expanded ? ` ${styles.eventsGridCapped}` : ''}`}>
      {items.map(i => i.type === 'event'
        ? <EventTile key={itemKey(i)} event={i.event} />
        : <OrgTile key={itemKey(i)} org={i.org} />)}
      {overflow && (
        <button type="button" className={styles.moreTile} onClick={onToggle}>
          {expanded ? 'Show fewer' : `+${hiddenCount} more`}
        </button>
      )}
    </div>
  );
}

/** F4: ONE rollup tile per followed org — round monogram + Following chip + one mono fragment;
 *  tap → the org page (which self-routes to its live event when exactly one is on). */
function OrgTile({ org }: { org: ScoresOrgTile }) {
  return (
    <Link href={org.href} className={styles.eventTile}>
      {org.logoUrl ? (
        // lazy: WI-8 keeps every tile mounted and hides the capped ones in CSS, but
        // `display:none` does NOT stop an image fetch.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={org.logoUrl} alt="" loading="lazy" className={`${styles.eventLogo} ${styles.orgLogoRound}`} />
      ) : (
        <span className={`${styles.eventLogo} ${styles.orgLogoRound}`} style={{ background: tileColor(org.orgName) }} aria-hidden>
          {teamInitials(org.orgName)}
        </span>
      )}
      <span className={styles.eventBody}>
        <span className={styles.eventTop}>
          <span className={styles.eventName}>{org.orgName}</span>
          <span className={styles.eventChip} data-reason="following">{REASON_LABEL.following}</span>
        </span>
        <span className={`${styles.eventFragment} ${org.live ? styles.eventFragmentLive : ''}`}>
          {org.live && <span className={styles.eventLiveDot} aria-hidden />}
          {org.fragment}
        </span>
      </span>
    </Link>
  );
}

function EventTile({ event }: { event: ScoresEvent }) {
  const live = event.group === 'live';
  return (
    <Link
      href={event.href}
      className={`${styles.eventTile} ${event.group === 'completed' ? styles.eventTileCompleted : ''}`}
    >
      {event.logoUrl ? (
        // lazy — see the note in OrgTile: capped tiles stay mounted.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.logoUrl} alt="" loading="lazy" className={styles.eventLogo} />
      ) : (
        <span className={styles.eventLogo} style={{ background: tileColor(event.name) }} aria-hidden>
          {teamInitials(event.name)}
        </span>
      )}
      <span className={styles.eventBody}>
        <span className={styles.eventTop}>
          <span className={styles.eventName}>{event.name}</span>
          <span className={styles.eventChip} data-reason={event.reason}>{REASON_LABEL[event.reason]}</span>
        </span>
        <span className={`${styles.eventFragment} ${live ? styles.eventFragmentLive : ''}`}>
          {live && <span className={styles.eventLiveDot} aria-hidden />}
          {event.fragment}
        </span>
      </span>
    </Link>
  );
}

/* ── Games ──────────────────────────────────────────────────────────────── */

/** One heading's games. `days` where a computer groups them under their dates; a phone's row carries its own date. */
interface GamesPart {
  heading: string;
  rows: ScoresGameRow[];
  days?: ScoresDayGroup[];
  past?: boolean;
  more?: { label: string; show: () => void };
}

/** A phone's games, each in Schedule's dated row (One app C3-B, ruling 6). The row says the day, not the month, so games in a
 *  month other than this one stand under its name, as Schedule's do. */
function DatedGames({ rows, today, showTeam }: { rows: ScoresGameRow[]; today: string; showTeam: boolean }) {
  return rows.map((row, i) => {
    const state = gameRowState(row);
    const month = row.date.slice(0, 7);
    return (
      <Fragment key={row.key}>
        {month !== (rows[i - 1]?.date ?? today).slice(0, 7) && <CoachRowBand>{monthWords(month)}</CoachRowBand>}
        <DatedRow
          href={row.href}
          day={row.date}
          today={today}
          sameDay={i > 0 && rows[i - 1].date === row.date}
          time={row.timeLabel ?? SCHEDULE_WORDS.toBeSet}
          title={showTeam ? `${row.teamName} ${row.matchup}` : row.matchup}
          caption={placeLine(row.location)}
          state={state.words}
          stateNote={state.note}
          kind={state.kind}
        />
      </Fragment>
    );
  });
}

function GameCards({ rows, past }: { rows: ScoresGameRow[]; past?: boolean }) {
  return <div className={styles.gameList}>{rows.map(row => <GameRow key={row.key} row={row} past={past} />)}</div>;
}

function DayGroup({ group, past }: { group: ScoresDayGroup; past?: boolean }) {
  return (
    <div className={styles.dayGroup}>
      <p className={styles.dayLabel}>{group.label}</p>
      <GameCards rows={group.rows} past={past} />
    </div>
  );
}

function GameRow({ row, past }: { row: ScoresGameRow; past?: boolean }) {
  const hasScores = row.myScore != null && row.oppScore != null;
  const myLead = hasScores && row.myScore! > row.oppScore!;
  const oppLead = hasScores && row.oppScore! > row.myScore!;

  // Finals collapse to a W/L/T chip; live rows carry the score motion; upcoming show the time, as does a game with no score.
  const outcome = (row.state === 'final' || row.state === 'unofficial') && hasScores
    ? (row.myScore! > row.oppScore! ? 'W' : row.myScore! < row.oppScore! ? 'L' : 'T')
    : null;

  const meta =
    row.state === 'live' ? { text: 'Live', live: true } :
    // dot-join-ok: a quiet caption of two, when it was and what is missing; a game that is over no longer needs its place
    row.state === 'noScore' ? { text: [row.timeLabel, NO_SCORE_YET].filter(Boolean).join(' · '), live: false } :
    row.state === 'upcoming' ? { text: [row.timeLabel, row.location].filter(Boolean).join(' · ') || 'Scheduled', live: false } :
    { text: row.state === 'unofficial' ? 'Unofficial' : 'Final', live: false };

  return (
    <Link href={row.href} className={`${styles.gameRow} ${row.live ? styles.gameRowLive : ''} ${past ? styles.gameRowPast : ''}`}>
      <span className={styles.gameMono} style={{ background: tileColor(row.teamName) }} aria-hidden>
        {teamInitials(row.teamName)}
      </span>
      <span className={styles.gameBody}>
        <span className={styles.teamLine}>
          <span className={`${styles.teamName} ${styles.teamNameMine}`}>{row.teamName}</span>
          {hasScores && <span className={`${styles.teamScore} ${myLead ? styles.teamScoreLead : ''}`}>{row.myScore}</span>}
        </span>
        <span className={styles.teamLine}>
          <span className={styles.teamName}>{row.opponentName ?? 'TBD'}</span>
          {hasScores && <span className={`${styles.teamScore} ${oppLead ? styles.teamScoreLead : ''}`}>{row.oppScore}</span>}
        </span>
        <span className={`${styles.gameMeta} ${meta.live ? styles.gameMetaLive : ''}`}>
          {meta.live && <span className={styles.gameLiveDot} aria-hidden />}
          {meta.text}
        </span>
      </span>
      <span className={styles.gameTrail}>
        {outcome && (
          <span className={`${styles.wlChip} ${outcome === 'W' ? styles.wlWin : outcome === 'L' ? styles.wlLoss : styles.wlTie}`}>
            {outcome}
          </span>
        )}
      </span>
    </Link>
  );
}

/* ── Platform board (signed-out / zero-follows) ────────────────────────────── */

function PlatformBoard({ board, signedIn, phone }: { board: ScoresBoardItem[]; signedIn: boolean; phone: boolean }) {
  const live = <span className={styles.boardLive}><span className={styles.boardLiveDot} aria-hidden />Live</span>;
  return (
    <>
      {board.length > 0 ? (
        <section className={styles.section}>
          <h2 className={styles.kicker}>Live around FieldLogicHQ</h2>
          {phone ? (
            <Rows label="Live around FieldLogicHQ">
              {board.map(item => (
                <TileRow key={item.id} href={item.href} name={item.tournamentName} lines={[item.orgName, item.sportLabel]} logoUrl={item.logoUrl} trail={live} />
              ))}
            </Rows>
          ) : <div className={styles.gameList}>
            {board.map(item => (
              <Link key={item.id} href={item.href} className={styles.boardCard}>
                {item.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.logoUrl} alt="" className={styles.boardLogo} />
                ) : (
                  <span className={styles.boardLogo} style={{ background: tileColor(item.tournamentName) }} aria-hidden>
                    {teamInitials(item.tournamentName)}
                  </span>
                )}
                <span className={styles.boardBody}>
                  <span className={styles.boardName}>{item.tournamentName}</span>
                  <span className={styles.boardMeta}>{item.orgName} · {item.sportLabel}</span>
                </span>
                {live}
              </Link>
            ))}
          </div>}
        </section>
      ) : (
        <p className={styles.emptyTitle}>No games are live right now</p>
      )}

      <div className={styles.nudge}>
        <p className={styles.nudgeText}>
          {signedIn
            ? 'Follow a team or tournament and its scores show up here — live, today, and your recent results.'
            : 'Follow a team to build your own scoreboard — your live games, today, and recent results in one place.'}
        </p>
        {/* One door (One app C3, ruling 7): the bottom bar already carries Sign in. */}
        <FindTeamButton />
      </div>
    </>
  );
}
