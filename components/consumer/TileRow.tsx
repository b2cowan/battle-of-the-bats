import type { ReactNode } from 'react';
import { CoachRow } from '@/components/coaches/CoachRowList';
import { tileColor, teamInitials } from '@/lib/team-color';
import styles from './TileRow.module.css';

/**
 * A TOURNAMENT, CLUB OR TEAM AS A ROW YOU TAP (One app C3-B, owner rulings 1 and 6, 2026-12-23): its picture, its whole
 * name, a line or two of facts, a state at the end and a chevron. The whole row opens it. It is the product's one row
 * (`CoachRow`) inside a `CoachRowList`, with the words in the title's slot: the row's phone form drops its caption under the
 * picture, and here every line belongs beside it. Discover, its search results, Scores' "Your events" and the live board.
 */
export default function TileRow({ href, name, lines, logoUrl, round, trail }: {
  href: string;
  name: string;
  /** Quiet lines under the name, each its own fact. */
  lines?: readonly (string | null | undefined)[];
  logoUrl?: string | null;
  /** A club's picture is round, an event's and a team's a rounded square. */
  round?: boolean;
  trail?: ReactNode;
}) {
  const shape = `${styles.tile}${round ? ` ${styles.round}` : ''}`;
  return (
    <CoachRow
      as="link"
      href={href}
      mark={logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={logoUrl} alt="" loading="lazy" className={shape} />
        : <span className={shape} style={{ background: tileColor(name) }}>{teamInitials(name)}</span>}
      title={(
        <span className={styles.words}>
          <span className={styles.name}>{name}</span>
          {lines?.filter(Boolean).map((line, i) => <span key={i} className={styles.line}>{line}</span>)}
        </span>
      )}
      titleWhole
      trail={trail}
      door="chevron"
    />
  );
}
