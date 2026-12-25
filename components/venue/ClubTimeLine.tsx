'use client';
import type { ReactNode } from 'react';
import { WhereLine } from '@/components/venue/WhereField';
import { CLUB_TIME_WORDS, type ClubTimeLine as Line } from '@/lib/club-time-words';
import styles from '@/components/venue/WhereField.module.css';

/**
 * THE SECOND LINE UNDER A PLACE — whose time it is (Scheduling simplicity pass, Session A; hub 7XsduQX9bKUCbAGyWA2DgT tab 4),
 * the same in every booking form. Grey with a clock for a date off, amber when told, red when refused (the form
 * puts a refusal FIRST and greys its save). Its doors, after the sentence:
 *   · `onUse` — the refusal's offer, "Use 9:30–11:00 a.m.": sets the form to the team's own time that day (A3).
 *   · `permitHref` — "See the permit", only for someone who can open Permits (ask 3); nobody else is handed it.
 *   · `doors` — a form's own (house league's "See U10's open times there", "Ask the club for this time"; a team's "Ask for this time").
 */
export function ClubTimeLine({ line, permitHref, onUse, doors }: {
  line: Line | null;
  /** The Permits page's address, when this reader may open it; the door opens the one permit the line is about. */
  permitHref?: string | null;
  onUse?: (o: { startMs: number; endMs: number }) => void;
  doors?: ReactNode;
}) {
  if (!line) return null;
  const permit = permitHref && line.permitId
    ? <a className={styles.lineDoor} href={`${permitHref}?permit=${line.permitId}`}>{CLUB_TIME_WORDS.seePermit}</a>
    : null;
  const use = line.offer && onUse
    ? <button type="button" className={styles.lineDoor} onClick={() => onUse(line.offer!)}>{line.offer.label}</button>
    : null;
  const door = use || permit || doors ? <>{use}{use && permit ? ' ' : null}{permit}{doors ? <span className={styles.lineDoors}>{doors}</span> : null}</> : undefined;
  return <WhereLine tone={line.tone} mark={line.tone === 'quiet' ? 'clock' : undefined} rest={line.text} door={door} />;
}
