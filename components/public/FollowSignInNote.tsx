'use client';
/**
 * The one quiet line after a signed-out visitor follows a tournament (`useTournamentFollowToggle`, once per device): shared
 * by the Overview's follow line and a game's page (One app C4-A).
 */
import { X } from 'lucide-react';
import { usePublicPathname, useSignInHref } from '@/lib/use-public-pathname';
import styles from './PublicParts.module.css';

export default function FollowSignInNote({ onDismiss, className = '' }: { onDismiss: () => void; className?: string }) {
  const pathname = usePublicPathname();
  const signInHref = useSignInHref();
  return (
    <div className={`${styles.followNote} ${className}`} role="status">
      <span>Following on this device. <a href={signInHref(pathname)}>Sign in</a> to keep it on every device.</span>
      <button type="button" className={styles.followDismiss} onClick={onDismiss} aria-label="Dismiss">
        <X size={18} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}
