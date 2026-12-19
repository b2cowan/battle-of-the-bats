'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import ConsumerBarParent from '@/components/consumer/ConsumerBarParent';
import styles from '../../family.module.css';
import {
  directionsHref,
  isScheduleEntryCompleted,
  scheduleDayLabel,
  scheduleResultTone,
  scheduleRowTitle,
  scheduleScoreText,
  scheduleTimeLabel,
} from '@/lib/family-schedule-format';
import type { FamilyScheduleEntry } from '@/lib/family-view';
import type { GuardianPayload } from '@/lib/family-guardian-view';
import { FAMILY_HOME_WORDS as W } from '@/lib/family-home-words';
import { possessive } from '@/lib/utils';
import type { FamilyAnswersView } from '@/lib/family-availability';
import { useFamilyAnswers } from './FamilyAnswers';
import answerStyles from './FamilyAnswers.module.css';
import { MARK_WORDS } from '@/lib/place-closures';
import { LIVE_NOW } from '@/lib/club-game-live';
import { parkFieldWords, sectionsOf } from '@/lib/field-parts';
import { CLUB_EVENT_ROW_WORDS } from '@/lib/club-event-team-row';

/**
 * The family team page (S3; Signed-in family accounts Stage 4a, Part 6, drawing tab 3) — one scrolling schedule, opened at
 * what's next. Both kinds: a rep team (Your player as the coach records it, From the coach, the recap door) and a house-league
 * team (Your player by first name and division; NO "From the coach" card — house-league coaches post no updates in the
 * product). The rows under the schedule (Your calendar, Your sign-up, the privacy and connected lines) are the server's,
 * passed as `children`.
 *
 * Owner ruling #2: chronological, NO sections. Games and practices interleave; completed games carry their score, upcoming
 * ones carry time and place. Everything the tier boundary excludes is excluded by the DTO, not by this component — there is
 * no player data in `FamilyScheduleEntry` to accidentally render.
 *
 * The initial scroll is done here rather than with a URL fragment so it happens once, on mount, without putting an anchor in
 * the address bar the family would then share.
 */

/** ⚖ 6-4 ruling 5 (owner 2026-12-13): a place reads one way, here and on Your family — "Harbourview Park · Diamond 3", the
 *  part after the field with a comma ("Diamond 3, side A"). */
function placeLabel(entry: FamilyScheduleEntry): string {
  return parkFieldWords(entry.location, entry.fieldNumber?.trim() ? entry.fieldNumber : null, entry.sectionMask, sectionsOf(entry.fieldSections));
}

/** The warm consumer token set's rendering of a result tone. The public page maps the same tone to the dark public tokens —
 *  the LABELS are shared, the palettes are not. */
const TONE_CLASS: Record<'win' | 'loss' | 'neutral', string> = {
  win: styles.scoreWin,
  loss: styles.scoreLoss,
  neutral: '',
};

function ScoreCell({ entry }: { entry: FamilyScheduleEntry }) {
  const score = scheduleScoreText(entry);
  // Live (Club Website Stage 1 G7): the coach's running score, under the live word, never a result letter.
  if (entry.live) return (
    <span className={styles.live}>
      <span className={styles.liveWord}>{LIVE_NOW}</span>
      {score && <b className={styles.score}>{score}</b>}
    </span>
  );
  if (!score) return null;
  return <b className={`${styles.score} ${TONE_CLASS[scheduleResultTone(entry)]}`}>{score}</b>;
}

/** The recap door (Chunk D 3.2). Two honest states and no third: it is here, or it is written when the coach closes the
 *  season. Never "coming soon", never a disabled button. Rep only. */
export type FamilyRecapDoor =
  | { href: string; comingAfter?: never }
  | { comingAfter: string; href?: never };

/** A house-league child on the team: first name and division, nothing else (drawing 3.2). */
export interface LeaguePlayerLine { firstName: string; division: string | null }

function RecapDoor({ firstName, recap }: { firstName: string; recap: FamilyRecapDoor }) {
  return (
    <div className={styles.recapDoor}>
      {recap.href ? (
        <>
          <span className={styles.recapDoorText}>
            {possessive(firstName)} season recap is ready — attendance, what the coach worked on, awards, and a keepsake card.
          </span>
          <Link className={styles.recapDoorLink} href={recap.href}>Read it →</Link>
        </>
      ) : (
        <span className={styles.recapDoorText}>
          {possessive(firstName)} season recap is written when the coach closes the {recap.comingAfter} season. It stays here to keep.
        </span>
      )}
    </div>
  );
}

export default function FamilyTeamClient({
  teamId, teamName, metaLine, backHref, joined, guardian, leaguePlayers, recap, entries, answers = null, focusEventId = null, children,
}: {
  teamId: string;
  teamName: string;
  /** "12–6–2", "2027", "House League 2027". */
  metaLine: string | null;
  /** "← Your family", for a parent with more than one team. */
  backHref: string | null;
  /** The one-time "You've joined" note (`?joined=1`): the account's children on this team. */
  joined: string[] | null;
  /** Rep: present only for a verified guardian tied to a player (the tier boundary is in the DATA). */
  guardian?: GuardianPayload | null;
  /** House league: the account's own children on the team. */
  leaguePlayers?: LeaguePlayerLine[] | null;
  /** Rep only, resolved server-side through the shared recap gate. */
  recap?: FamilyRecapDoor | null;
  entries: FamilyScheduleEntry[] | null;
  /** Stage 4b: the account's own children's In / Out / Maybe on this rep team (null = nothing about answers on this page). */
  answers?: FamilyAnswersView | null;
  /** Arriving from a reminder (`?event=`): the page opens at that event, its row marked. */
  focusEventId?: string | null;
  children?: React.ReactNode;
}) {
  const nextUpRef = useRef<HTMLDivElement | null>(null);
  const familyAnswers = useFamilyAnswers({ view: answers, teamId, teamName, focusEventId });
  // The row the page opens at: the reminder's event while it carries an answer row, else Up next.
  const anchorId = familyAnswers.focusable ? focusEventId : entries?.find(e => e.isNextUp)?.id ?? null;

  useEffect(() => {
    // 'auto' rather than 'smooth': the list should already BE at the right place when the family looks at it, not animate
    // there while they read the wrong rows.
    nextUpRef.current?.scrollIntoView({ block: 'center', behavior: 'auto' });
  }, []);

  const players = leaguePlayers ?? [];

  return (
    <>
      {backHref && <Link href={backHref} className={styles.backLink} data-bar-named="">{W.team.backToFamily}</Link>}
      {/* At phone width the bar's arrow is the way back: to the family list only when there is one to go to (One app C1-A). */}
      {backHref && <ConsumerBarParent href={backHref} label={W.family.title} />}
      <div className={styles.teamHead}>
        <h1 className={styles.teamName}>{teamName}</h1>
        {metaLine && <span className={styles.teamMeta}>{metaLine}</span>}
      </div>

      {joined && joined.length > 0 && (
        <div className={styles.joinedNote} role="status">
          <h2>{W.team.joinedTitle(joined)}</h2>
          <p>{W.team.joinedBody(joined)}</p>
        </div>
      )}

      {/* Their own child first — it is why a parent opened the page. */}
      {guardian?.player && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{W.team.yourPlayer}</h2>
          <div className={styles.playerBand}>
            <span className={styles.playerMark} aria-hidden>{guardian.player.playerFirstName.charAt(0).toUpperCase()}</span>
            <div className={styles.rowMain}>
              <div className={styles.playerName}>
                {guardian.player.playerFirstName}
                {guardian.player.playerNumber ? ` · #${guardian.player.playerNumber}` : ''}
              </div>
              <div className={styles.rowSub}>
                {[guardian.player.primaryPosition, guardian.player.relationship].filter(Boolean).join(' · ')}
              </div>
            </div>
          </div>
          {recap && <RecapDoor firstName={guardian.player.playerFirstName} recap={recap} />}
        </div>
      )}

      {players.length > 0 && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>{players.length > 1 ? W.team.yourPlayers : W.team.yourPlayer}</h2>
          {players.map((p, i) => (
            <div key={`${p.firstName}-${i}`}>
              {i > 0 && <div className={styles.divider} />}
              <div className={styles.playerBand}>
                <span className={styles.playerMark} aria-hidden>{p.firstName.charAt(0).toUpperCase()}</span>
                <div className={styles.rowMain}>
                  <div className={styles.playerName}>{p.firstName}</div>
                  {p.division && <div className={styles.rowSub}>{p.division}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {guardian && guardian.announcements.length > 0 && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>From the coach</h2>
          {guardian.announcements.map(a => (
            <div key={a.id} className={styles.announcement}>
              <div className={styles.announcementSubject}>{a.subject}</div>
              <div className={styles.rowSub}>{scheduleDayLabel(a.sentAt)}</div>
              <div className={styles.announcementBody}>{a.body}</div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>{W.team.schedule}</h2>
        {entries === null ? (
          <p className={styles.empty}>{W.team.hiddenBody}</p>
        ) : entries.length === 0 ? (
          <p className={styles.empty}>{W.team.emptySchedule}</p>
        ) : (
          entries.map((entry, index) => {
            const completed = isScheduleEntryCompleted(entry);
            const cancelled = entry.status === 'cancelled';
            // A rained-out game keeps its day (not its time, which no longer holds) and says it will move.
            const postponed = entry.status === 'postponed';
            // The club closed this game's place (K9): marked, not moved; it waits for the coach to give it a new date.
            const mark = entry.mark;
            const markChip = mark && <span className={styles.rowChipDue}>{MARK_WORDS.pill}</span>;
            const body = (
              <div className={styles.rowMain}>
                <div className={`${styles.rowTitle} ${cancelled ? styles.rowCancelled : ''}`}>
                  {scheduleRowTitle(entry, teamName)}
                </div>
                <div className={styles.rowSub}>
                  {[scheduleDayLabel(entry.startsAt), completed || postponed ? null : entry.allDay ? CLUB_EVENT_ROW_WORDS.allDay : scheduleTimeLabel(entry.startsAt), postponed ? null : placeLabel(entry)]
                    .filter(Boolean)
                    .join(' · ')}
                  {cancelled && ` · ${W.team.cancelled}`}
                  {postponed && ` · ${W.team.postponed}`}
                </div>
                {mark && <div className={styles.rowMark}>{MARK_WORDS.line(mark)}</div>}
              </div>
            );

            const a = familyAnswers.forEntry(entry);
            const anchor = entry.id === anchorId ? nextUpRef : undefined;

            if (entry.isNextUp) {
              // No Directions to a closed place: the mark's pill takes the row's right instead.
              const directions = mark ? null : directionsHref(entry.locationAddress);
              const directionsLink = directions && (
                <a className={`${styles.rowLink} ${a?.pill ? answerStyles.directions : ''}`} href={directions} target="_blank" rel="noopener noreferrer">
                  {W.team.directions}
                </a>
              );
              return (
                <div key={entry.id} ref={anchor} className={`${styles.upNext} ${a?.marked ? answerStyles.marked : ''}`}>
                  <div className={styles.upNextLabel}>{W.family.upNext}</div>
                  <div className={styles.row}>
                    {body}
                    {/* With an answer pill the row's right is the pill's; Directions moves under the row (drawing tab 7). */}
                    {a?.pill ?? markChip ?? directionsLink}
                  </div>
                  {a?.pill && directionsLink}
                  {a?.below}
                </div>
              );
            }

            return (
              <div key={entry.id} ref={anchor} className={a?.marked ? answerStyles.marked : undefined}>
                {index > 0 && <div className={styles.divider} />}
                <div className={`${styles.row} ${completed ? styles.rowDone : ''}`}>
                  {body}
                  <ScoreCell entry={entry} />
                  {a?.pill ?? markChip}
                </div>
                {a?.below}
              </div>
            );
          })
        )}
      </div>

      {familyAnswers.sheet}
      {children}
    </>
  );
}
