'use client';

import type { ReactNode } from 'react';
import { CoachRow } from '@/components/coaches/CoachRowList';
import { stackedDay } from '@/lib/calendar-recipe';
import type { ScheduleRow } from '@/lib/my-schedule-view';
import styles from './DatedRow.module.css';

/**
 * THE APP'S DATED ROW (Schedule, owner 2026-12-19; Scores too since One app C3-B, ruling 6): the weekday over the day
 * number, the title and the place, the time at the right with the state under it, no chevron on a phone. Schedule's row
 * opens a sheet (`onOpen`); a game on Scores opens the game's page (`href`, owner 2026-12-25).
 */
export default function DatedRow({ day, today, sameDay, time, title, caption, count, state, stateNote, kind, struck, ...opens }: {
  day: string;
  today: string;
  /** The row above is the same day: the date is not drawn twice. */
  sameDay: boolean;
  time: string;
  title: ReactNode;
  caption?: string | null;
  count?: string;
  /** The state's words at the row's end ("Win 4–2", "Live 1–0", "No score yet"), and which it is, for its colour. */
  state: string | null;
  /** A quiet word under it: a result not yet made official. */
  stateNote?: string;
  kind: ScheduleRow['state'] | 'result';
  struck?: boolean;
} & ({ href: string } | { onOpen: () => void })) {
  const cut = struck ? styles.struck : undefined;
  // A computer reads the clock after the date; a phone reads it at the row's end (the same words, one of them drawn).
  const clock = <span className={cut}>{time}</span>;
  const row = {
    className: styles.row,
    lead: clock,
    leadKind: 'time' as const,
    dated: { ...stackedDay(day, today), sameDay, time: clock, everyWidth: true, trailOverCount: true },
    title: cut ? <span className={cut}>{title}</span> : title,
    titleWhole: true,
    caption: caption ?? undefined,
    count,
    trail: state ? <><span className={styles.state} data-state={kind}>{state}</span>{stateNote && <span className={styles.stateNote}>{stateNote}</span>}</> : undefined,
    door: 'chevron' as const,
    'data-day': day,
  };
  return 'href' in opens
    ? <CoachRow as="link" href={opens.href} {...row} />
    : <CoachRow as="button" aria-haspopup="dialog" onClick={opens.onOpen} {...row} />;
}
