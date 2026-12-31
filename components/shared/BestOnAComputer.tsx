import { Monitor } from 'lucide-react';
import styles from './BestOnAComputer.module.css';

/**
 * "Best on a computer": the one quiet line a desk job carries on a phone (Staff on a phone, the floor, Session F-B; PHONE_STANDARD.md
 * PH8; owner F1 2026-12-19, its four questions 2026-12-31). Everything on the page still opens and works: this says only that there
 * is a better place to do the work.
 *
 * ⚖ ONLY WHERE IT IS TRUE: a phone cuts the table off, leaves part of the job out, builds a schedule or bracket you need to see
 * whole, or the job starts from a spreadsheet file. A new place is the owner's call: people learn to skip a line that sits on pages
 * which read perfectly well. The places are held by `tests/unit/staff-phone-fb.test.ts` and by the layout check's
 * `best-on-a-computer` rule (`bestOnAComputer: true` on a screen in `scripts/layout-screens.mjs`).
 *
 * PHONES ONLY (640 and under): on a tablet the tables fit. Not a link, not a button, nothing to dismiss, no plan or price words.
 *
 * WHERE: the first thing under the tabs, or in a window's body. A page that opens with a row holding only buttons shares that
 * row instead: its header draws the line (`bestOnAComputer` on `CoachPageHeader`, `AdminPageHeader`), which passes `inRow`.
 * Mount it with the work, never over a loading, failed or "not yours" screen.
 */
export default function BestOnAComputer({ inRow = false }: { inRow?: boolean }) {
  return (
    // A <div>: a window's body gives every <p> its own margin.
    <div className={`${styles.line}${inRow ? ` ${styles.inRow}` : ''}`} data-best-on-a-computer="">
      <Monitor size={13} className={styles.mark} aria-hidden />
      <span>Best on a computer</span>
    </div>
  );
}
