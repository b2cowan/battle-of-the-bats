import { CheckCircle2, TriangleAlert } from 'lucide-react';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';

/**
 * The next-practice card's one state — "Plan set" or "No plan yet", and nothing else (Practice plans Stage 1, ask 2 and
 * ruling 17, 2026-12-30). The Practices tab and the home screen draw the same card, so they share the chip: it carried
 * "3 blocks · 60 of 90 min · 1 rotation" as well, and the card's line says how the plan fits now (`practiceCardLine`).
 */
export default function PracticePlanChip({ planned }: { planned: boolean }) {
  return planned ? (
    <span className={styles.lineupFrontChip} data-tone="ok"><CheckCircle2 size={13} aria-hidden /> Plan set</span>
  ) : (
    <span className={styles.lineupFrontChip} data-tone="warn"><TriangleAlert size={13} aria-hidden /> No plan yet</span>
  );
}
