import type { PlainBlock } from '@/lib/rep-practice-plan';
import styles from '../../../coaches.module.css';

/** Blocks not on the plan yet: when each would start, its name and its minutes. The outline's preview and a pasted list's. */
export default function PlainBlockTable({ label, blocks, starts }: { label: string; blocks: readonly PlainBlock[]; starts: readonly string[] }) {
  return (
    <table className={styles.ppPlainTable} aria-label={label}>
      <thead><tr><th scope="col">Starts</th><th scope="col">Block</th><th scope="col">Minutes</th></tr></thead>
      <tbody>
        {blocks.map((block, i) => (
          <tr key={i}><td>{starts[i]}</td><td>{block.title}</td><td>{block.minutes}</td></tr>
        ))}
      </tbody>
    </table>
  );
}
