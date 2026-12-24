'use client';
import { Sun } from 'lucide-react';
import IntentPrefetchLink from './IntentPrefetchLink';

/**
 * A phone sheet's TODAY row: the sun and the word, opening the app's first screen (Staff on a phone S1-A, 2026-12-24). One home,
 * for the staff tools' Account sheet now; the More sheets' three hand-written copies move onto it in S1-D. The sheet owns the look
 * (`className` is its own row class) and, where it is a menu, the role.
 */
export default function TodaySheetRow({ className, id, role, iconSize = 17, onClose }: {
  className: string; id?: string; role?: 'menuitem'; iconSize?: number; onClose: () => void;
}) {
  return (
    <IntentPrefetchLink href="/today" className={className} id={id} role={role} onClick={onClose}>
      <Sun size={iconSize} aria-hidden /><span>Today</span>
    </IntentPrefetchLink>
  );
}
