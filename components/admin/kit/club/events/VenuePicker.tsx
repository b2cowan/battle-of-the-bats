'use client';
/**
 * THE EVENT WINDOW'S WHERE (Board Ready Stage 5, Part 1; drawing tab 3, ask 10). The club's active venues from the Venue
 * library, each its name over its address (archived ones are hidden), and at the list's foot "＋ Add a venue", which the window
 * answers by opening the Venue library's own Add venue window over itself. The shipped picker's look and overlay behaviour
 * (PayeeCombobox's styles, `useDismissable` / `useFieldMenu`: the list hangs over the window, Escape closes it), as the offer
 * window's business field. A stored event whose venue was archived since keeps it, shown as chosen.
 * A permit's block of time uses it too (Scheduling end to end S1·2, owner 2026-11-27): Add permit passes `onAddVenue`; the
 * permit's own edit form passes none, and the list then ends with its last venue.
 */
import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import styles from '@/components/accounting/PayeeCombobox.module.css';
import { useDismissable, useFieldMenu } from '@/lib/overlay-hooks';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import type { EventVenue } from './api';
import css from './Events.module.css';

export default function VenuePicker({ id, venues, value, current, onChange, onAddVenue, invalid, describedBy }: {
  id: string;
  venues: readonly EventVenue[];
  value: string;
  /** The stored event's venue words, when its venue is no longer offered (archived since). */
  current?: { id: string; name: string; address: string | null } | null;
  onChange: (venueId: string) => void;
  /** "＋ Add a venue" at the list's foot; without it the foot is absent. */
  onAddVenue?: () => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useDismissable(open, rootRef, () => setOpen(false));
  useFieldMenu(open, rootRef, menuRef, () => setOpen(false));
  const picked = venues.find(v => v.id === value) ?? (current && current.id === value ? current : null);

  return (
    <div className={styles.root} ref={rootRef} data-kit-field>
      <button id={id} type="button" className={`${styles.input} ${css.pickerButton}`} aria-haspopup="listbox" aria-expanded={open}
        aria-invalid={invalid || undefined} aria-describedby={describedBy} onClick={() => setOpen(o => !o)}
        onKeyDown={e => { if (e.key === 'ArrowDown') setOpen(true); }}>
        <span className={picked ? css.pickerValue : css.pickerPlaceholder}>{picked ? picked.name : W.window.wherePlaceholder}</span>
        <ChevronDown size={14} className={styles.chevron} aria-hidden />
      </button>
      {open && (venues.length > 0 || onAddVenue) && (
        <div className={styles.dropdown} ref={menuRef}>
          {venues.length > 0 && (
            <div className={styles.section}>
              {venues.map(v => (
                <button key={v.id} type="button" className={`${styles.option} ${css.pickerOption}`} aria-pressed={v.id === value}
                  onClick={() => { onChange(v.id); setOpen(false); document.getElementById(id)?.focus(); }}>
                  {v.name}
                  {v.address && <span className={css.pickerSub}>{v.address}</span>}
                </button>
              ))}
            </div>
          )}
          {onAddVenue && (
            <div className={styles.section}>
              <button type="button" className={`${styles.option} ${styles.optionAction} ${css.pickerOption}`} onClick={() => { setOpen(false); onAddVenue(); }}>
                {W.window.addVenue}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
