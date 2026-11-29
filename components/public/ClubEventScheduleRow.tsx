import Link from 'next/link';
import scheduleStyles from './PublicSchedule.module.css';
import { GameStatusPill } from './PublicGameRow';
import styles from './ClubEventScheduleRow.module.css';
import { CLUB_EVENT_ROW_WORDS } from '@/lib/club-event-team-row';

/**
 * A club event on a house league season's public schedule (Board Ready Stage 5 Part 3 Session 2; Session 1 ruling 7, E11;
 * drawing tab 9). One row in its week among the games by its time: the time over its day where a game's time is, "Club
 * event" over the name and the place where the teams are, and the row opens the event's page (its › is the one deliberate
 * difference from a game row, which opens nothing). Cancelled reads as a cancelled game does: dimmed, with the games'
 * Cancelled pill (owner 2026-11-29: the same look as a cancelled game). Several days are one row on the first day, its day
 * reading the run.
 */
export default function ClubEventScheduleRow({ time, day, name, place, cancelled, href }: {
  time: string;
  day: string;
  name: string;
  place: string;
  cancelled: boolean;
  /** The event's page; without one the row opens nothing. */
  href: string | null;
}) {
  const body = (
    <>
      <span className={styles.when}>
        <span className={scheduleStyles.gameTime}>{time}</span>
        <span className={styles.day}>{day}</span>
      </span>
      <span className={styles.what}>
        <span className={styles.type}>{CLUB_EVENT_ROW_WORDS.type}</span>
        <span className={styles.name}>{name}</span>
        {place && <span className={styles.place}>{place}</span>}
      </span>
      {cancelled && <span className={styles.state}><GameStatusPill state="cancelled" /></span>}
    </>
  );
  const state = cancelled ? 'cancelled' : undefined;
  return href
    ? <Link href={href} className={`${styles.row} ${styles.door}`} data-state={state}>{body}</Link>
    : <div className={styles.row} data-state={state}>{body}</div>;
}
