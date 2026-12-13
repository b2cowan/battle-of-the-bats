'use client';
import { useState } from 'react';
import type { BillHistoryRow } from '@/lib/club-event-team-bill-history';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import styles from '../../../../coaches.module.css';
import ebStyles from './eventBill.module.css';

const H = TEAM_BILL_WORDS.room.history;
/** The latest three show; the rest are one tap away, so the window is as tall for a bill changed six times as for a new one. */
const SHOWN = 3;

/**
 * WHAT HAPPENED on a team's bill for event tickets (owner, 2026-12-13, drawing "Club bill window drawings", asks 1 and 2 as
 * recommended): a table of dated rows, newest first. A date, what happened in a sentence, and what it did to what the team
 * owes — the portal's list table, one frame, a row that wraps takes the comfortable height (standard §3.1).
 * The caller keys it by the bill, so Previous / Next in the room starts every bill at its latest three rows.
 */
export default function EventBillHistory({ rows }: { rows: BillHistoryRow[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOWN);
  const hidden = rows.length - shown.length;
  return (
    <div>
      <div className={styles.tableWrap}>
        <table className={`${styles.table} ${ebStyles.histTable}`}>
          <thead>
            <tr>
              <th scope="col" className={styles.th}>{H.date}</th>
              <th scope="col" className={styles.th}>{H.what}</th>
              <th scope="col" className={`${styles.th} ${styles.thNum}`}>{H.change}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(r => (
              <tr key={r.key} className={styles.tr}>
                <td className={`${styles.td} ${ebStyles.histDay}`}>{r.day}</td>
                <td className={styles.td}><span className={`${styles.rowCaption} ${ebStyles.histText}`}>{r.text}</span></td>
                <td className={`${styles.td} ${styles.tdNum} ${ebStyles.histChange}`} data-kind={r.kind}>{r.change}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > SHOWN && (
        <button type="button" className={`${styles.linkBtn} ${ebStyles.more}`} aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? H.fewer : H.earlier(hidden)}
        </button>
      )}
    </div>
  );
}
