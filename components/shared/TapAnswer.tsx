'use client';
/**
 * TapAnswer — the two parts that make a bottom-bar tap answer at once (One app C2-A, 2026-12-21). The why, and the store both
 * use, are in `lib/tap-answer.ts`.
 *
 *   - `TapSignal` goes INSIDE a bar's link. The framework says whether that link's own trip is under way (`useLinkStatus`), so a
 *     tap a guard stopped, or one opened in a new tab, never raises a cover.
 *   - `TapCover` goes beside the bar, never inside it: a bar with a blurred ground is its own frame for anything fixed.
 *     It lies between the top bar (marked `data-tap-top`) and the bottom bar, on the portal's own ground, with the one loading line.
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { usePublicPathname } from '@/lib/use-public-pathname';
import { useLinkStatus } from 'next/link';
import LoadingState, { type LoadingWords } from './LoadingState';
import { startTap, useTap } from '@/lib/tap-answer';
import styles from './TapAnswer.module.css';

export function TapSignal({ path, words, title }: { path: string; words: LoadingWords; title?: string }) {
  const { pending } = useLinkStatus();
  const pathname = usePublicPathname();
  // The tab of the screen already showing re-reads it in place; there is nothing to cover.
  const going = pending && path !== pathname;
  useLayoutEffect(() => (going ? startTap({ path, words, title }) : undefined), [going, path, words, title]);
  return null;
}

export function TapCover({ className, topBar }: {
  /** The portal's ground, where the bar stands outside the element that carries it (the app's own bar). */
  className?: string;
  /** For a page whose top belongs to someone else (a tournament's or a club's own header): the cover takes the whole screen
   *  above the bottom bar and draws this bar at its top, the one the tapped screen will wear. */
  topBar?: (path: string) => ReactNode;
}) {
  const tap = useTap();
  const [top, setTop] = useState(0);
  const own = !!topBar;
  const showing = !!tap;
  const cover = useRef<HTMLDivElement>(null);
  // What is covered is out of reach of a keyboard and a screen reader too, until the new screen arrives or the tap is dropped.
  useLayoutEffect(() => {
    if (!showing) return;
    const under = [...document.querySelectorAll('main')].filter(m => !m.inert && !m.contains(cover.current));
    under.forEach(m => { m.inert = true; });
    return () => under.forEach(m => { m.inert = false; });
  }, [showing]);
  useLayoutEffect(() => {
    if (!showing || own) return;
    const bar = [...document.querySelectorAll<HTMLElement>('[data-tap-top]')].find(el => el.offsetHeight > 0);
    const measure = () => setTop(bar ? Math.max(0, Math.round(bar.getBoundingClientRect().bottom)) : 0);
    measure();
    if (!bar) return;
    // The bar re-names itself for the tapped screen and may gain or lose its tab row a beat later.
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [showing, own]);
  if (!tap) return null;
  return (
    <div
      ref={cover}
      className={`${className ? `${className} ` : ''}${styles.cover}`}
      style={{ top }}
      data-tap-cover=""
      data-from-top={top === 0 ? '' : undefined}
    >
      {topBar?.(tap.path)}
      <LoadingState label={tap.words} />
    </div>
  );
}
