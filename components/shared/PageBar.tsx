/**
 * PageBar — THE ONE TOP BAR RECIPE AT PHONE WIDTH (One app Track C, owner ruling A1 of 2026-12-19: "one top bar recipe on
 * every screen inside the app: the page name in the bar, a small line under it for where you are, a back arrow one level
 * down"). C1-A drew it for the app's own pages; C1-C made it this shared part so Help inside a workspace, the free coach
 * portal, the volunteer screens and the app's own pages draw ONE bar rather than four copies.
 *
 *   - FIRST LEVEL: `lead` at the left (the app's bare mark, a volunteer screen's inert mark) or nothing, then the name.
 *   - ONE LEVEL DOWN: a 44px back arrow (18px glyph) overhanging the bar 4px top and bottom, the hairline beside it, then the
 *     name. Back is the arrow only, never "Back to…" words (the standing bar rule); the label is its spoken name.
 *   - THE SMALL LINE: where you are (a team, an event, today's date) — the data face at the label step.
 *   - `action`: the page's own button at the right end, the same 44px square overhanging the other side.
 *
 * Measures are the coach portal's team bar, measure for measure (`app/[orgSlug]/coaches/coaches.module.css`, navigation
 * Phase 5), which keeps its own copy because its name slot takes a portaled record title and its line is the team switcher.
 * Colours come from the host through `--page-bar-*` (PageBar.module.css), so each portal paints it in its own tokens and
 * Warm and Dark both follow. The bar never changes shape under scroll. The HOST decides where and at what width it shows
 * (a computer keeps its own bar) — this part only draws the row.
 */

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import styles from './PageBar.module.css';

export type PageBarBack = { href: string; label: string };

type Props = {
  name: ReactNode;
  /** The name is the screen's <h1> unless the page keeps its own heading (a record's name, a sign-in card). */
  nameAs?: 'h1' | 'span';
  line?: ReactNode;
  back?: PageBarBack | null;
  /** First level only: what stands where the arrow would be. */
  lead?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** A marker attribute for the host's tests and rules (e.g. `data-consumer-page-bar`). */
  marker?: string;
  /** A RECORD's name wraps, never cut (the paid bar's rule: a name someone typed is never clipped) — the bar grows a line. */
  nameWraps?: boolean;
  /** The small line holds a 44px button (a team switch) whose box overhangs the row: the line must not clip it. */
  lineOpen?: boolean;
};

export default function PageBar({ name, nameAs = 'h1', line, back, lead, action, className, marker, nameWraps, lineOpen }: Props) {
  const Name = nameAs;
  return (
    <div className={`${styles.bar}${className ? ` ${className}` : ''}`} data-shared-page-bar="" {...(marker ? { [marker]: '' } : {})}>
      {back ? (
        <>
          <Link href={back.href} className={styles.back} aria-label={`Back to ${back.label}`}>
            <ArrowLeft size={18} aria-hidden />
          </Link>
          <span className={styles.backRule} aria-hidden />
        </>
      ) : lead ? (
        <span className={styles.lead}>{lead}</span>
      ) : null}
      <div className={styles.identity}>
        <Name className={`${styles.name}${nameWraps ? ` ${styles.nameWraps}` : ''}`}>{name}</Name>
        {line != null && line !== false && (
          <span className={`${styles.line}${lineOpen ? ` ${styles.lineOpen}` : ''}`} suppressHydrationWarning>{line}</span>
        )}
      </div>
      {action}
    </div>
  );
}

/** The page's own button at the bar's right end — a 44px square, overhanging the bar so it keeps its height. */
export function PageBarAction({ href, label, title, children }: { href: string; label: string; title?: string; children: ReactNode }) {
  return (
    <Link href={href} className={styles.action} aria-label={label} title={title}>
      {children}
    </Link>
  );
}
