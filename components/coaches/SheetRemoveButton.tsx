'use client';
import { Trash2 } from 'lucide-react';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * Remove, at a sheet's footer LEFT (re-evaluation stage 3, 2026-09-15 — "delete is never a row
 * action; it lives in the record's editor", the table standard §3.6). The goal, the observation and
 * the bench-side result sheets all carry one in edit mode; the host confirms and deletes. Rendered
 * in the window's `footerStart` (One Window Stage 2b), at the foot's left, apart from Cancel and Save.
 *
 * ⚖ IT WEARS THE PORTAL'S DELETE LOOK (owner 2026-12-08): `GuardedDelete`'s door — a trash icon and
 * red words, no button box — not a grey ghost button. A window whose foot removes or deletes its
 * record uses this part.
 */
export default function SheetRemoveButton({ label, busy, onRemove }: { label: string; busy: boolean; onRemove: () => void }) {
  return (
    <button type="button" className={styles.deleteRecordBtn} disabled={busy} onClick={onRemove}>
      <Trash2 size={13} aria-hidden /> {label}
    </button>
  );
}
