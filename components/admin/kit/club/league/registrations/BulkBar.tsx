'use client';
/**
 * THE BULK BAR — the one bar for ticked rows in the club admin (house-league Registrations and Friend requests, camp
 * Sign-ups). It appears when a row is ticked and shows only the actions the screen can use. At a desk a card floating at
 * the foot of the window — "2 selected · Mark received · Move division · Email · Clear" — so ticking never moves the list
 * (owner 2026-12-21). On a phone it DOCKS at the foot in place of the phone bar, "2 selected · Clear", the first action in
 * words and everything else behind a ⋯ (a symbol alone, 44px).
 * Mount it at the END of the screen, after the list: at a desk it also lays down the room the last row scrolls into.
 */
import { MoreHorizontal } from 'lucide-react';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import { BULK_WORDS } from '@/lib/house-league-money-words';
import css from './Registrations.module.css';

export type BulkAction = { key: string; label: string; onAct: () => void; disabled?: boolean };

export default function BulkBar({ count, actions, isPhone, help, label = BULK_WORDS.barAria, onClear }: {
  count: number;
  actions: readonly BulkAction[];
  isPhone: boolean;
  /** A quiet line under the phone's ⋯, saying why something is not there. */
  help?: string;
  /** What the bar acts on, for assistive tech. */
  label?: string;
  onClear: () => void;
}) {
  const button = (a: BulkAction) => (
    <button key={a.key} type="button" className="btn btn-outline" disabled={a.disabled} onClick={a.onAct}>{a.label}</button>
  );
  const clear = <button type="button" className={css.bulkClear} onClick={onClear}>{BULK_WORDS.clear}</button>;
  if (!isPhone) {
    return (
      <>
        <div className={css.bulkRoom} aria-hidden />
        <div className={css.bulkFloat} role="toolbar" aria-label={label} data-bulk-float>
          <b className={css.bulkCount}>{BULK_WORDS.count(count)}</b>
          {actions.map(button)}
          {clear}
        </div>
      </>
    );
  }
  const [lead, ...rest] = actions;
  return (
    <div className={css.bulkDock} role="toolbar" aria-label={label}>
      <span className={css.bulkDockCount}>
        <b>{BULK_WORDS.count(count)}</b>
        {clear}
      </span>
      {lead && button(lead)}
      {rest.length > 0 && (
        <CoachToolbarMenu
          variant="glyph"
          label={BULK_WORDS.moreAria}
          icon={<MoreHorizontal size={18} aria-hidden />}
          drawerOnPhone
          drawerTitle={BULK_WORDS.count(count)}
        >
          {rest.map(a => <CoachToolbarMenuItem key={a.key} label={a.label} onSelect={a.onAct} />)}
          {help && <p className={css.bulkHelp}>{help}</p>}
        </CoachToolbarMenu>
      )}
    </div>
  );
}
