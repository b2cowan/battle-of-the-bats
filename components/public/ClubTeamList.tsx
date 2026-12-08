import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import type { PublicLevel } from '@/lib/club-public-team-list';
import { TEAM_STRUCTURE_WORDS } from '@/lib/team-structure-words';
import kit from './ClubKit.module.css';
import styles from './ClubTeamList.module.css';

/**
 * A CLUB'S TEAMS AS ITS PUBLIC PAGES DRAW THEM (Team Structure Stage 4; drawing 2HG1xkvStaEkXU4TTr56vr tabs 2, 4, 5) — the
 * Teams page and Tryouts draw the same list, so they draw it here. What is listed, in what order, what each row is called
 * and which row Born in marks is `publicTeamList`'s (lib/club-public-team-list.ts); each page hands in only its own words:
 * a row's lines, its chip, and (Tryouts) its When cell.
 *
 * Phone: one frame of hairlined rows, the level's band, the age group said once on its own line, the whole row the door.
 * Computer: a table; with `ageCol` (`ageColumn`: the club has checked its age groups and some team has one) the age group
 * is a column of its own, said once beside its teams — a cell, not a door. `TeamFrames` draws the pair.
 */

type TeamListRow<T> = {
  keyOf: (t: T) => string;
  nameOf: (t: T) => string;
  hrefOf: (t: T) => string;
  /** The band's words (Tryouts adds its days); the level's own heading when left out. */
  bandOf?: (level: PublicLevel<T>) => string;
  /** The lines under the row's name (the kit's `rowSub` spans), given whether Born in marks it. */
  linesOf: (t: T, marked: boolean) => ReactNode;
  /** The row's chip, or nothing. */
  chipOf: (t: T) => ReactNode;
};

/** A row's name: its label once checked, with its full name beside it for a screen reader and find-in-page (ruling c). */
function RowName({ title, name, className }: { title: string; name: string; className: string }) {
  if (title === name) return <span className={className}>{name}</span>;
  return <><span className={className} aria-hidden="true">{title}</span><span className={kit.srOnly}>{name}</span></>;
}

/** A row's line under its name, bold when Born in marks the row (its year). */
export function RowLine({ text, marked = false }: { text: string | null | undefined; marked?: boolean }) {
  if (!text) return null;
  return <span className={kit.rowSub}>{marked ? <b className={styles.year}>{text}</b> : text}</span>;
}

/** The phone's list body: bands, age group lines and rows. The page (or `TeamFrames`) wraps it in a `kit.list` frame. Every
 *  piece carries its level's `data-level`, which the Level pill's rule hides (ClubListTools). */
export function PhoneTeamLevels<T>({ levels, keyOf, nameOf, hrefOf, bandOf, linesOf, chipOf }: TeamListRow<T> & { levels: PublicLevel<T>[] }) {
  return levels.map((level, li) => (
    <Fragment key={level.key}>
      {level.heading && (
        <div id={level.anchor ?? undefined} data-level={level.value ?? undefined} className={`${kit.listBand} ${styles.phoneBand} ${styles.anchored}`}>
          {bandOf ? bandOf(level) : level.heading}
        </div>
      )}
      {level.ages.map((age, ai) => (
        <Fragment key={age.key}>
          {age.name && (
            <div id={age.anchor ?? undefined} data-level={level.value ?? undefined} className={`${styles.ageHead} ${ai === 0 && (level.heading || li === 0) ? styles.flush : ''} ${styles.anchored}`}>
              <b>{age.name}</b>{age.born && <span>{age.born}</span>}
            </div>
          )}
          {age.rows.map((r, ri) => (
            <Link
              key={keyOf(r.item)}
              href={hrefOf(r.item)}
              aria-current={r.marked ? 'true' : undefined}
              data-level={level.value ?? undefined}
              className={`${kit.row} ${r.marked ? styles.marked : ''} ${ri === 0 && age.name ? styles.flush : ''}`}
            >
              <span className={kit.rowMain}>
                <RowName title={r.title} name={nameOf(r.item)} className={kit.rowName} />
                {linesOf(r.item, r.marked)}
              </span>
              {chipOf(r.item)}
            </Link>
          ))}
        </Fragment>
      ))}
    </Fragment>
  ));
}

/** The computer table's head: Age group (`ageCol`) · Team · [When] · Tryouts · the chevron column. */
function DeskTeamHead({ ageCol, when }: { ageCol: boolean; when: boolean }) {
  return (
    <thead>
      <tr>
        {ageCol && <th scope="col" className={styles.age}>{TEAM_STRUCTURE_WORDS.thAgeGroup}</th>}
        <th scope="col">Team</th>
        {when && <th scope="col" className={styles.whenCol}>When</th>}
        <th scope="col" className={styles.tryCol}>Tryouts</th>
        <th aria-hidden="true" />
      </tr>
    </thead>
  );
}

/** The computer table's bodies, one per level. `whenOf`: Tryouts' When cell (the column is drawn when it is given). */
function DeskTeamLevels<T>({
  levels, ageCol, keyOf, nameOf, hrefOf, bandOf, linesOf, chipOf, whenOf,
}: TeamListRow<T> & { levels: PublicLevel<T>[]; ageCol: boolean; whenOf?: (t: T) => ReactNode }) {
  const span = 3 + (ageCol ? 1 : 0) + (whenOf ? 1 : 0);
  return levels.map(level => (
    <tbody key={level.key} data-level={level.value ?? undefined}>
      {level.heading && (
        <tr className={styles.bandRow}>
          <th scope="colgroup" colSpan={span} data-anchor={level.anchor ?? undefined} className={`${kit.listBand} ${styles.anchored}`}>
            {bandOf ? bandOf(level) : level.heading}
          </th>
        </tr>
      )}
      {level.ages.flatMap(age => age.rows.map((r, ri) => (
        <tr key={keyOf(r.item)} aria-current={r.marked ? 'true' : undefined} className={`${styles.teamRow} ${r.marked ? styles.marked : ''}`}>
          {ageCol && ri === 0 && (
            <td rowSpan={age.rows.length} data-anchor={age.anchor ?? undefined} className={`${styles.age} ${styles.anchored}`}>
              {age.name && <><b>{age.name}</b>{age.born && <span>{age.born}</span>}</>}
            </td>
          )}
          <td>
            <Link href={hrefOf(r.item)} className={styles.teamLink}><RowName title={r.title} name={nameOf(r.item)} className={styles.teamName} /></Link>
            {linesOf(r.item, r.marked)}
          </td>
          {whenOf && <td className={styles.whenCol}>{whenOf(r.item)}</td>}
          <td className={styles.tryCol}>{chipOf(r.item)}</td>
          <td className={styles.chev} aria-hidden="true" />
        </tr>
      )))}
    </tbody>
  ));
}

/** A frame's `data-levels`: the levels it holds, so the Level pill's rule hides a frame left empty (ClubListTools).
 *  Without the pill there is no rule, so the attribute says nothing. */
export function framedLevels(levels: readonly { value: string | null }[], more?: string): string | undefined {
  return [...levels.map(l => l.value), more].filter(Boolean).join(' ') || undefined;
}

/** The list as its two frames, the phone's and the computer's (CSS shows one). */
export function TeamFrames<T>({
  levels, rows, deskRows = rows, ageCol, head = false, whenOf, extra,
}: {
  levels: PublicLevel<T>[];
  rows: TeamListRow<T>;
  /** The computer's own words for a row, where they differ from the phone's. */
  deskRows?: TeamListRow<T>;
  ageCol: boolean;
  /** The table's column heads (the main list; the undated teams' table has none). */
  head?: boolean;
  whenOf?: (t: T) => ReactNode;
  /** Rows after the levels that are not teams (the Teams page's house league divisions), drawn by the page for each frame.
   *  `level`: the `data-level` they carry. */
  extra?: { level: string; phone: ReactNode; desk: ReactNode };
}) {
  const held = framedLevels(levels, extra?.level);
  return (
    <>
      <div className={`${kit.list} ${styles.phone}`} data-levels={held}>
        <PhoneTeamLevels levels={levels} {...rows} />
        {extra?.phone}
      </div>
      <div className={`${kit.list} ${styles.desk}`} data-levels={held}>
        <table className={styles.table}>
          {head && <DeskTeamHead ageCol={ageCol} when={!!whenOf} />}
          <DeskTeamLevels levels={levels} {...deskRows} ageCol={ageCol} whenOf={whenOf} />
          {extra?.desk}
        </table>
      </div>
    </>
  );
}
