import styles from './MoreRow.module.css';

/** The line inside a row frame that shows more of it: Schedule's Show earlier and Show later, and Scores' own. */
export default function MoreRow({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: string }) {
  return (
    <li className={styles.item}>
      <button type="button" className={styles.more} onClick={onClick} disabled={disabled}>{children}</button>
    </li>
  );
}
