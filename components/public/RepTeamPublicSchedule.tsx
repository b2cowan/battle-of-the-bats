import Link from 'next/link';
import { Navigation } from 'lucide-react';
import styles from './RepTeamPublicSchedule.module.css';
import kit from './ClubKit.module.css';
import {
  directionsHref,
  scheduleDayLabel,
  scheduleResultTone,
  scheduleRowTitle,
  scheduleScoreText,
  scheduleTimeLabel,
} from '@/lib/family-schedule-format';
import type { FamilyScheduleEntry, FamilyTeamView } from '@/lib/family-view';
import TeamSubscribeButton from './TeamSubscribeButton';
import { splitPublicSchedule, teamScheduleShows } from '@/lib/club-team-page';
import PublicSectionHead from './PublicSectionHead';
import { LIVE_NOW } from '@/lib/club-game-live';
import { MARK_WORDS } from '@/lib/place-closures';

/**
 * The standing public team schedule (Chunk D 1.9).
 *
 * Rendered on the org's public team page ONLY when the coach has set schedule visibility
 * to "Public link" — the caller does that check by asking `getFamilyTeamView` for
 * `public_link`, so this component can never be the thing that decides. It receives a
 * view or it isn't rendered.
 *
 * Team-level forever: the DTO it consumes has no player field, so there is nothing here
 * that could name a child even by mistake.
 */

/** The club frame's rendering of a result tone (green = the club's one status green). The warm consumer view maps the
 *  same tone to its own tokens — the LABELS are shared, the palettes deliberately are not. */
const TONE_CLASS: Record<'win' | 'loss' | 'neutral', string> = {
  win: styles.scoreWin,
  loss: styles.scoreLoss,
  neutral: '',
};

/**
 * One event (Club Tier Stage 4b-2a, the one calendar recipe C5/C8): the date and time lead as plain text, then what and
 * where. Up next is marked by the club's edge and its words (C7) and carries Directions as its own 44 px button; a
 * cancelled event stays, struck through, with its Cancelled chip (C9); a played game shows its score.
 *
 * A game in the club's own tournament opens the team's tournament page (club round C6, 2026-11-05): the whole row is the
 * link — its title stretched over the row, so Up next's Directions stays its own button beside it (a link cannot hold a
 * link). The calendar row keeps its look (the registered exception); only the cursor and the hover say it opens.
 */
function Row({ entry, link, timeZone }: { entry: FamilyScheduleEntry; link?: string; timeZone: string }) {
  const cancelled = entry.status === 'cancelled';
  const score = scheduleScoreText(entry);
  // A marked game (Club Website Stage 2, K9): the club closed its place; it waits for its coach to give it a new date. Its
  // status is still scheduled (A5: marked, not moved), so the mark is its own line and pill, and no Directions to a closed
  // place. It clears when the coach moves or cancels the game, or on Reopen (`repMarkWords` reads only standing marks, so
  // never a cancelled game's). The entry carries it (`getFamilyTeamView`), read beside the rule that made this view public.
  const mark = entry.mark;
  const directions = entry.isNextUp && !cancelled && !mark ? directionsHref(entry.locationAddress) : null;

  return (
    <div className={`${styles.row} ${entry.isNextUp ? styles.next : ''} ${cancelled ? styles.cancelled : ''} ${mark ? styles.marked : ''}`}>
      <div className={styles.when}>
        {scheduleDayLabel(entry.startsAt, timeZone)}<br />{scheduleTimeLabel(entry.startsAt, timeZone)}
      </div>
      <div className={styles.what}>
        {entry.isNextUp && <span className={styles.nextLabel}>Up next</span>}
        {link
          ? <Link href={link} className={`${styles.title} ${styles.rowLink}`}>{scheduleRowTitle(entry)}</Link>
          : <div className={styles.title}>{scheduleRowTitle(entry)}</div>}
        {entry.location && <div className={styles.where}>{entry.location}</div>}
      </div>
      {cancelled ? <span className={styles.cancelChip}>Cancelled</span>
        : mark ? <span className={`${kit.chip} ${kit.chipWarn}`}>{MARK_WORDS.pill}</span>
        : entry.live ? (
          // Live (Stage 1 G7): the club's status green, never the club colour; the coach's running score, no letter.
          <span className={styles.live}>
            <span className={styles.liveWord}>{LIVE_NOW}</span>
            {score && <b className={styles.score}>{score}</b>}
          </span>
        )
        : score ? <b className={`${styles.score} ${TONE_CLASS[scheduleResultTone(entry)]}`}>{score}</b>
        : directions ? (
          <a className={`${kit.btn} ${kit.btnSecondary} ${kit.btnSm} ${styles.directions}`} href={directions}
            target="_blank" rel="noopener noreferrer" aria-label="Directions">
            <Navigation size={18} aria-hidden />
            <span className={styles.directionsLabel}>Directions</span>
          </a>
        ) : null}
      {mark && <div className={styles.markLine}>{MARK_WORDS.line(mark)}</div>}
    </div>
  );
}

export default function RepTeamPublicSchedule({ view, subscribe, tournamentLinks, timeZone }: {
  view: FamilyTeamView;
  /** The club's zone (Club time zone 2C): each row's day and time on the club's own clock. */
  timeZone: string;
  /** Entry id → the team's tournament page, for the club's own tournament's games (club round C6, lib/team-two-pages.ts). */
  tournamentLinks: Record<string, string>;
  /** Club Tier 6d (B3): the Subscribe button on the heading line — passed by the page exactly when it renders the
   *  schedule, because both come from one question (getPublicTeamSchedule), which the public feed asks too. */
  subscribe?: { feedPath: string; calendarName: string };
}) {
  if (!teamScheduleShows(view)) return null;

  // What already happened folds above Up next (C3); the next few show; the rest of the season is on demand. A season
  // that is all played lists its games plainly — a fold over everything would hide the whole section.
  const { earlier, upcoming, later } = splitPublicSchedule(view.entries);
  const row = (e: FamilyScheduleEntry) => <Row key={e.id} entry={e} link={tournamentLinks[e.id]} timeZone={timeZone} />;

  return (
    <section className={kit.section} aria-labelledby="schedule">
      {/* R4: the heading row; Subscribe keeps its right-hand slot (6d B3). */}
      <PublicSectionHead id="schedule" title="Schedule"
        action={subscribe && <TeamSubscribeButton feedPath={subscribe.feedPath} calendarName={subscribe.calendarName} />} />
      <div className={kit.list}>
        {upcoming.length === 0 ? earlier.map(row) : earlier.length > 0 && (
          <details className={styles.fold}>
            <summary className={styles.foldTop}>Earlier this season ({earlier.length})</summary>
            {earlier.map(row)}
          </details>
        )}
        {upcoming.map(row)}
        {later.length > 0 && (
          <details className={styles.fold}>
            <summary className={styles.foldBottom}>Show the rest of the season ({later.length} more)</summary>
            {later.map(row)}
          </details>
        )}
      </div>
    </section>
  );
}
