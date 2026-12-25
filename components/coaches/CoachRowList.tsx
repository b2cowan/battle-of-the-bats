'use client';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { ReactNode, MouseEventHandler } from 'react';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * THE ROW LIST — one recipe for every stack of records in the coach portal that is not a <table>
 * (standard §3.10; register F-17 → F-26–F-40; owner-ruled "as drawn" 2026-09-16).
 *
 * Measured on 2026-09-16, the portal's row lists were two species with a ground problem: seven
 * gapped card stacks floating on the blueprint grid (the phone's card shape drawn at 1440) and
 * nine hairlined lists, eight already on a card. This component is the one shape both take:
 *
 *   <CoachRowList label="Coming up">            — the frame (the table's own) on the card, or
 *   <CoachRowList inset>                         — no frame, because the card or shelf around it
 *                                                  already paints the ground (never zero, never two)
 *     <CoachRowBand>April 2026</CoachRowBand>    — a label row INSIDE the frame (the feed's day header)
 *
 * ONE FORM AT EVERY WIDTH (owner ruling P1, 2026-09-29, "Phone lists in one frame"): on a phone the
 * frame stays and the rows stay hairlined — only the row's arrangement changes. There used to be a
 * second phone form (gapped row-cards) and a `phoneFrame` prop a list declared to escape it; the
 * owner chose the frame every time the two were side by side, so the cards and the prop are gone.
 *     <CoachRow as="link" href … mark lead title caption trail door />
 *
 * A row is a link, a button (`aria-expanded` for a fold) or a static record; the WHOLE row is the
 * target and it tints on hover — nothing lifts, nothing grows a shadow. The stylesheet block at
 * the foot of `coaches.module.css` carries the recipe; the `data-row-list` / `data-row-list-row`
 * attributes are what the rendered sweep's `list-ground` and `type-ladder` rules key on, whatever
 * the hashed class names are.
 *
 * ⚠ Do not write a second row class beside this. A list that needs a different row composes a
 * different `mark`, `lead` or `trail` — the component is the unit (owner ruling: a shared
 * component beats a shared class).
 */

export function CoachRowList({
  children,
  inset = false,
  label,
  labelledBy,
  className,
}: {
  children: ReactNode;
  /** Inside a card or a shelf that already paints the ground: no frame of its own. */
  inset?: boolean;
  /** What the list is, for the accessibility tree (§1: a list with no heading row must say). */
  label?: string;
  labelledBy?: string;
  className?: string;
}) {
  return (
    <ul
      className={`${inset ? styles.rowListInset : styles.rowList}${className ? ` ${className}` : ''}`}
      data-row-list={inset ? 'inset' : 'frame'}
      aria-label={label}
      aria-labelledby={labelledBy}
    >
      {children}
    </ul>
  );
}

/**
 * The label row inside a frame — a month, a day, "Coming up". A HEADING to assistive tech, not
 * a list item: the <li> is presentational so it does not count as a record, and the words are a
 * level-3 heading a screen reader can jump to — the two hubs used to give each half a named
 * <section>, and this is what replaces that landmark inside the one frame.
 */
export function CoachRowBand({ children, id, level = 3 }: { children: ReactNode; id?: string; level?: 2 | 3 | 4 }) {
  return (
    <li className={styles.rowListBand} data-row-band role="presentation">
      <span role="heading" aria-level={level} id={id}>{children}</span>
    </li>
  );
}

/**
 * THE STACKED DATE (the two Schedule lists, owner 2026-12-19, drawing ONE_APP_R1_SCHEDULE_DRAWING "Dates on the row"): the
 * weekday over the day number in its own column. On a phone the row becomes date · name and detail · the clock with the
 * count and the state under it, and the chevron goes. A second row on the same day keeps the column and hides the date.
 */
export interface CoachRowDated {
  weekday: string;
  day: number;
  today: boolean;
  /** The row above is the same day: the date is read by a screen reader and not drawn twice. */
  sameDay?: boolean;
  /** The clock alone, for the phone's right-hand column (a computer reads `lead`). */
  time: ReactNode;
  /** The date column at every width (the family list). Absent: a phone's only, and a computer row is as it was. */
  everyWidth?: boolean;
  /** On a phone, a row with a `trail` says it where the `count` would be (the family list's state words). */
  trailOverCount?: boolean;
}

export type CoachRowDoor =
  | 'chevron'
  /** The words a ruling gave the action ("Open the plan", "Edit access") — K-19's shape. */
  | { label: string; quiet?: boolean; icon?: ReactNode };

type RowBase = {
  /** ONE lead mark — a type icon, a status dot. Never a colour rail (K-21 keeps those in a calendar cell). */
  mark?: ReactNode;
  /** A Schedule list's stacked date and right-hand clock (see `CoachRowDated`). */
  dated?: CoachRowDated;
  /** A `dated` phone row's `count` is too long for the right-hand column: it takes its own line under the name. */
  countWide?: boolean;
  /** The date column beside the mark — formatted by the caller, in the org's zone. */
  lead?: ReactNode;
  /** `time` — a clock alone, where the day is the row's heading (a chosen day's rows; Club Tier 6c). */
  leadKind?: 'date' | 'date-time' | 'time' | 'text';
  title: ReactNode;
  /** 400 for a record that is read, 600 (the default) when the row names a record and opens. */
  titleWeight?: 'plain';
  /** The name wraps in full, never stopped at two lines (One app C3, owner 2026-12-23). Opt-in: the portals keep the stop. */
  titleWhole?: boolean;
  caption?: ReactNode;
  /** A second caption that carries the row's meaning — a recap, a note; reads a step up, italic. */
  note?: ReactNode;
  /** A short count that belongs to the row (the Schedule's who-is-coming): at the row's end before the trail on a desk,
   *  at the right of the date's line on a phone, where the trail stays beside the name. */
  count?: ReactNode;
  trail?: ReactNode;
  door?: CoachRowDoor | null;
  className?: string;
  'aria-label'?: string;
  /** A placeholder row (the Overview's pending "…" slots) leaves the accessibility tree whole —
   *  the <li>, not just its text — as the grid's placeholder cards do. */
  'aria-hidden'?: boolean;
  tooltip?: string;
  /** A control that sits BESIDE the row (a sibling inside the <li>, never nested in the row's own
   *  link or button — the schedule's Game day pill). */
  beside?: ReactNode;
  /** The club-local day (`YYYY-MM-DD`) the record falls on, written on the <li> — what the
   *  Schedule's open-on-today effect reads to find the first row on or after today (phone
   *  re-evaluation stage 2 · C1). The DAY, never the instant: a game that started an hour ago is
   *  still today's row. Undated rows leave it off. */
  'data-day'?: string;
};

/** Controls UNDER the row, on their own line inside its <li> (a sibling of the row, as `beside` is): a phone list whose
 *  rows each carry a worded action too long to sit beside them (Bank balance check BC7b's Find). A STATIC row's only, and
 *  never with `beside` or a `door`: `beside` makes the <li> a flex row (the actions would land to its right), and a
 *  door's chevron spans the whole <li> on a phone (it would sit over the actions' line) — /design and /review BC7b. */
type RowActions = { actions: ReactNode; beside?: never; door?: never };

export type CoachRowProps =
  | (RowBase & { as: 'link'; href: string; actions?: never })
  | (RowBase & { as: 'button'; onClick: MouseEventHandler<HTMLButtonElement>; 'aria-expanded'?: boolean; 'aria-haspopup'?: 'dialog' | 'menu'; disabled?: boolean; actions?: never })
  | (RowBase & { as?: 'static'; actions?: never })
  | (Omit<RowBase, 'beside' | 'door'> & RowActions & { as?: 'static' });

export function CoachRow(props: CoachRowProps) {
  const { dated, mark, lead, leadKind = 'date', title, titleWeight, titleWhole, caption, note, count, countWide, trail, door, className, beside, actions } = props;
  const datedAt = dated ? (dated.everyWidth ? 'all' : 'phone') : undefined;
  const opens = props.as === 'link' || props.as === 'button';
  const rowClass = `${styles.rowListRow}${opens ? ` ${styles.rowListDoor}` : ''}${className ? ` ${className}` : ''}`;
  const inner = (
    <>
      {dated && (
        <span className={styles.rowListDate} data-today={dated.today || undefined}>
          {/* A second row on the day: out of sight, still read aloud. */}
          <span className={dated.sameDay ? styles.srOnly : undefined}>{dated.weekday}</span>{' '}
          <b className={dated.sameDay ? styles.srOnly : undefined}>{dated.day}</b>
        </span>
      )}
      {mark != null && <span className={styles.rowListMark} aria-hidden>{mark}</span>}
      {lead != null && <span className={styles.rowListLead} data-lead={leadKind}>{lead}</span>}
      <span className={styles.rowListMain}>
        <span className={styles.rowListTitle} data-weight={titleWeight} data-whole={titleWhole || undefined}>{title}</span>
        {caption != null && <span className={styles.rowListCaption}>{caption}</span>}
        {note != null && <span className={styles.rowListCaption} data-meaning>{note}</span>}
      </span>
      {dated && <span className={styles.rowListTime}>{dated.time}</span>}
      {count != null && (
        <span className={styles.rowListCount} data-wide={countWide || undefined} data-yields={(dated?.trailOverCount && trail != null) || undefined}>
          {count}
        </span>
      )}
      {(trail != null || door) && (
        <span className={styles.rowListTrail}>
          {trail}
          {door && door !== 'chevron' && (
            <span className={styles.rowListGo} data-quiet={door.quiet || undefined}>
              {door.label}{door.icon ?? <ChevronRight size={15} aria-hidden />}
            </span>
          )}
          {/* The chevron: the door itself, or — beside a worded door — the corner the phone
              shows once the words hide (K-09), which is what `data-phone` marks. */}
          {door && (
            <span className={styles.rowListChevron} data-phone={door !== 'chevron' || undefined}>
              <ChevronRight size={16} aria-hidden />
            </span>
          )}
        </span>
      )}
    </>
  );
  const ariaLabel = props['aria-label'];
  return (
    <li className={styles.rowListItem} data-row-list-row data-same-day={dated?.sameDay ? datedAt : undefined} data-day={props['data-day']} aria-hidden={props['aria-hidden'] || undefined}>
      {props.as === 'link' ? (
        <Link href={props.href} className={rowClass} data-dated={datedAt} aria-label={ariaLabel} title={props.tooltip}>{inner}</Link>
      ) : props.as === 'button' ? (
        <button
          type="button"
          className={rowClass}
          data-dated={datedAt}
          onClick={props.onClick}
          aria-expanded={props['aria-expanded']}
          aria-haspopup={props['aria-haspopup']}
          aria-label={ariaLabel}
          disabled={props.disabled}
          title={props.tooltip}
        >
          {inner}
        </button>
      ) : (
        // ⚠ No aria-label on the static row: a plain <div> has no role that takes a name, so the
        // attribute would be a silent no-op — the row's words are its name.
        <div className={rowClass} data-dated={datedAt} title={props.tooltip}>{inner}</div>
      )}
      {beside != null && <span className={styles.rowListBeside}>{beside}</span>}
      {actions != null && <span className={styles.rowListActions}>{actions}</span>}
    </li>
  );
}

/** The one line under a framed list — a door in words, never a count (§3.5). */
export function CoachRowListFoot({ children }: { children: ReactNode }) {
  return <p className={styles.rowListFoot}>{children}</p>;
}
