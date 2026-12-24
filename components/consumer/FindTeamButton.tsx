import Link from 'next/link';
import { Search } from 'lucide-react';
import { FIND_TEAM_TO_FOLLOW } from '@/lib/find-team';
import styles from './FindTeamButton.module.css';

/**
 * The one next step when there is nothing yet (One app C3, ruling 7): the ink button, opening Discover. `className`
 * replaces the ink chip where the page already has its one ink button (signed-out Notification settings: Sign in).
 */
export default function FindTeamButton({ className = styles.button }: { className?: string }) {
  return (
    <Link href={FIND_TEAM_TO_FOLLOW.href} className={className} data-find-team="">
      <Search size={16} aria-hidden /> {FIND_TEAM_TO_FOLLOW.label}
    </Link>
  );
}
