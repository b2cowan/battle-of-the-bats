'use client';
import { useState } from 'react';
import scheduleStyles from './PublicSchedule.module.css';

const ENDED: ReadonlySet<string> = new Set(['final', 'unofficial']);

/**
 * The status pill, drawn by `GameStatusPill` (the one set every public page uses). It adds exactly one thing: when the SAME
 * pill goes from Live now to Final (or Unofficial) while a visitor is looking, it settles once — the colours ease green to grey
 * (the stylesheet's transition) and the pill steadies over 0.3 s (Club Website Stage 6, S5). A pill that is already Final when
 * the page opens never moves. `settle` forces it for a row that LANDS as a Final (the club home's row changes band, so its
 * pill is a new one that cannot see the change). Under reduced motion nothing animates; the card's steady ring is the marker.
 *
 * No timer and no effect: the change is noticed while drawing and latched. A CSS animation runs once for as long as its
 * attribute stays, so the latch never needs to be dropped.
 */
export default function SettlingStatusPill({ state, word, className, settle = false }: {
  /** The row's state word key (`GameRowState`, PublicGameRow.tsx) — a plain string here so this file imports nothing from the row. */
  state: string; word: string; className?: string; settle?: boolean;
}) {
  const [seen, setSeen] = useState(state);
  const [watchedEnd, setWatchedEnd] = useState(false);
  if (seen !== state) {
    setSeen(state);
    if (seen === 'live' && ENDED.has(state)) setWatchedEnd(true);
  }
  return <span className={className ? `${scheduleStyles.gameStatus} ${className}` : scheduleStyles.gameStatus} data-state={state}
    data-settle={settle || watchedEnd || undefined}>{word}</span>;
}
