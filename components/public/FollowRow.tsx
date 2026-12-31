import { Star } from 'lucide-react';
import styles from './PublicParts.module.css';

/** One follow choice as a row: its name, what following it does, the star its 44 px end. The Overview's "Follow this
 *  tournament" and a game page's Follow sheet draw the same one. */
export default function FollowRow({ name, says, followed, saving = false, onToggle }: {
  name: string; says: string; followed: boolean; saving?: boolean; onToggle: () => void;
}) {
  return (
    <button type="button" className={styles.followLine} aria-pressed={followed} onClick={onToggle} data-saving={saving ? '' : undefined}>
      <span className={styles.followText}><b>{name}</b><span>{says}</span></span>
      <span className={styles.followStar} aria-hidden>
        <Star size={22} strokeWidth={2} fill={followed ? 'currentColor' : 'none'} />
      </span>
    </button>
  );
}
