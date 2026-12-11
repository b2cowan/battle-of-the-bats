'use client';
/**
 * TELL CONNECTED FAMILIES — the one tick (Scheduling simplicity pass §6b, owner 2026-12-11; drawing calls 1, 2 and 8).
 *
 * Hand back's own tick ("Ask the club for … back": `ClubSlot.module.css` `.money`), in a Cancel or Put it back question's
 * body or the pencil's foot. On by default; it does not remember (the window that shows it holds the state, so it is on
 * every time a window opens). Shown only where someone can be told and the save really changes something they are told
 * about (`lib/coach-event-real-change.ts`); the window's sentence beside it says what happens either way.
 */
import own from './ClubSlot.module.css';
import { CLUB_TIME_WORDS } from '@/lib/club-time-coach-words';

export default function TellFamiliesTick({ count, checked, onChange, disabled }: {
  count: number;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={`${own.money} ${own.tell}`} data-on={checked || undefined}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)} />
      <span><b>{CLUB_TIME_WORDS.tellTick(count)}</b></span>
    </label>
  );
}
