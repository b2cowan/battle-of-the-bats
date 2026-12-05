'use client';
/**
 * A LIST OF FIELDS A PERSON ADDS TO AND TAKES FROM — the permit blocks' pattern, lifted here at its third use (Sponsorship
 * deals on several places, build rule from /design 2026-12-04: "shared component over shared class"):
 *   · RowRemove — the plain 15 px ✕ beside a field, 36 px on a computer, 44 px on a touch screen.
 *   · AddDoor   — "+ Add …" under the list (a button; `as="label"` wraps a hidden file input, a permit's document).
 *   · FieldRow  — one field and its ✕ on one line, whatever is said under the field kept under it; the ✕'s column is kept
 *                 when the row has none (the last field of a list that can't be empty), so the field never changes width.
 * Never a row list with a side column. Users: the permit window (blocks, dates off), a sponsorship package's places, a
 * sponsorship deal's places (Offer a deal, Change this deal).
 */
import type { CSSProperties, ReactNode } from 'react';
import { Plus, X, type LucideIcon } from 'lucide-react';
import css from './FieldRows.module.css';

export function RowRemove({ label, onClick, className, style, disabled }: {
  label: string;
  onClick: () => void;
  className?: string;
  style?: CSSProperties;
  disabled?: boolean;
}) {
  return (
    <button type="button" className={`${css.remove}${className ? ` ${className}` : ''}`} style={style} aria-label={label}
      disabled={disabled} onClick={onClick}>
      <X size={15} aria-hidden />
    </button>
  );
}

export function AddDoor({ children, onClick, icon: Icon = Plus, as, style, disabled }: {
  children: ReactNode;
  onClick?: () => void;
  icon?: LucideIcon;
  /** A label wraps a hidden file input (a permit's document); the default is a button. */
  as?: 'label';
  style?: CSSProperties;
  disabled?: boolean;
}) {
  if (as === 'label') {
    return <label className={css.addDoor} style={style}><Icon size={14} aria-hidden />{children}</label>;
  }
  return (
    <button type="button" className={css.addDoor} style={style} disabled={disabled} onClick={onClick}>
      <Icon size={14} aria-hidden />{children}
    </button>
  );
}

/** The door's look, for a door that opens a menu rather than adding at once (a deal's "+ Add a place" asks which kind,
 *  through `SublinedChoice variant="menu"`): the same olive words, the same Plus before them. */
export const ADD_DOOR_CLASS = css.addDoor;

export function FieldRows({ children, label }: { children: ReactNode; label?: string }) {
  return <div className={css.rows} role={label ? 'group' : undefined} aria-label={label}>{children}</div>;
}

export function FieldRow({ children, remove, under }: {
  /** The field itself. */
  children: ReactNode;
  /** Its ✕; none for the last field of a list that can't be empty. */
  remove?: { label: string; onClick: () => void; disabled?: boolean };
  /** A hint or an error under the field. */
  under?: ReactNode;
}) {
  return (
    <div className={css.row}>
      <div className={css.cell}>{children}</div>
      {remove ? <RowRemove label={remove.label} onClick={remove.onClick} disabled={remove.disabled} /> : <span className={css.noRemove} aria-hidden />}
      {under && <div className={css.under}>{under}</div>}
    </div>
  );
}
