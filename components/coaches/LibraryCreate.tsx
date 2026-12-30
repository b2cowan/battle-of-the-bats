'use client';
import { History, Plus } from 'lucide-react';
import { CoachToolbarMenu, CoachToolbarMenuItem } from '@/components/coaches/CoachToolbarMenu';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * The one create of a library tab — Templates, Circuits, Drills (Practice plans Stage 1, ruling 11, 2026-12-30). It stands
 * in the empty box while the library has nothing in it, and in the page header from the first item on: never both.
 *
 * ⚠ "Add from a past season" is offered only when a past season HAS something to bring for this library
 * (`usePastSeasonImport().available`): then the button opens the two choices, otherwise it opens the blank form at once.
 * It used to be offered to a team in its first season, where it opened on an apology.
 */
export default function LibraryCreate({ label, blankHint, pastHint, onBlank, onPast, available, busy = false, inHeader = false }: {
  /** "New template" · "New circuit" · "New drill". */
  label: string;
  blankHint: string;
  pastHint: string;
  onBlank: () => void;
  onPast: () => void;
  available: boolean;
  busy?: boolean;
  /** In the page header the words go on a phone and the plus stays (house rule 3); in the empty box they stay. */
  inHeader?: boolean;
}) {
  if (!available) {
    return (
      <button type="button" className={styles.btnPrimary} disabled={busy} onClick={onBlank} aria-label={inHeader ? label : undefined}>
        <Plus size={15} aria-hidden />
        {inHeader ? <span className={styles.headerBtnLabel}>{label}</span> : busy ? 'Starting…' : label}
      </button>
    );
  }
  return (
    <CoachToolbarMenu
      /* ⚠ A STATIC NAME (/review, 2026-08-25 — Low): the busy state belongs to the item doing the
         work, one line down, not to the door that opens onto both routes. */
      label={label}
      icon={<Plus size={15} aria-hidden />}
      variant="primary"
      collapseOnPhone={inHeader}
      align={inHeader ? 'end' : 'start'}
    >
      <CoachToolbarMenuItem
        icon={<Plus size={15} aria-hidden />}
        label={busy ? 'Starting…' : 'Start from blank'}
        hint={blankHint}
        disabled={busy}
        onSelect={onBlank}
      />
      <CoachToolbarMenuItem
        icon={<History size={15} aria-hidden />}
        label="Add from a past season"
        hint={pastHint}
        onSelect={onPast}
      />
    </CoachToolbarMenu>
  );
}
