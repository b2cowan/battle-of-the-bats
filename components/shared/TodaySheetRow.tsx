'use client';
import { Sun } from 'lucide-react';
import IntentPrefetchLink from './IntentPrefetchLink';

/**
 * THE WAY TO TODAY: the sun and the word, opening the app's first screen (Staff on a phone S1-A, 2026-12-24). One home: the staff
 * tools' Account sheet, their header above 900 (S1-B, owner 2026-12-24), and the You of every More sheet (S1-D, `MoreSheetYou`).
 * The host owns the look (`className` is its own row or door class) and, where it is a menu, the role; only a sheet has something
 * to close.
 */
export default function TodaySheetRow({ className, id, role, iconSize = 17, onClose }: {
  className: string; id?: string; role?: 'menuitem'; iconSize?: number; onClose?: () => void;
}) {
  return (
    <IntentPrefetchLink href="/today" className={className} id={id} role={role} onClick={onClose}>
      <Sun size={iconSize} aria-hidden /><span>Today</span>
    </IntentPrefetchLink>
  );
}
