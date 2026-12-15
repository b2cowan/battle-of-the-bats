'use client';

import type { ReactNode } from 'react';
import CoachScrollX from '@/components/coaches/CoachScrollX';
import styles from './help.module.css';

/**
 * A guide's table: a comparison, so it keeps its columns and scrolls inside its own frame with the first column pinned
 * and a swipe hint (table standard, "the page never scrolls sideways"). A bare <table> in a guide is wider than a phone
 * and drags the whole page with it (owner, 2026-12-14, the exports table in the store app). Put the row's NAME in the
 * first column: it is the one that stays put.
 *
 * `prose` is for cells that hold phrases rather than ticks, which need a readable column before they wrap.
 */
export default function HelpTable({ hint, prose = false, children }: {
  /** What the reader gains by going sideways: name the columns, not the gesture. */
  hint: string;
  prose?: boolean;
  children: ReactNode;
}) {
  return (
    <CoachScrollX sticky hint={hint} className={`${styles.helpTable}${prose ? ` ${styles.helpTableProse}` : ''}`}>
      {children}
    </CoachScrollX>
  );
}
