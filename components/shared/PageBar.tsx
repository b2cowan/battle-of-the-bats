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
 *   - `action`: what stands at the right end: the page's own button (a 44px square overhanging the other side), or a workspace's
 *     controls, the page's "?" always LAST (`PAGE_BAR_HELP`).
 *
 * ⚖ ONE BUILD FOR EVERY WORKSPACE (Staff on a phone S1-E, finding G-1; owner 2026-12-30: the back arrow is the coach portal's in
 * every workspace). The Premium team bar and the club's and the tournament's bar kept copies of this recipe until then; now all of
 * them, the free coach's, the staff tools' and the app's own pages draw THIS row, and every workspace pads it with one declaration
 * (`--page-bar-pad`, app/globals.css: the iPhone's safe areas), so what every bar needs is changed once. What is a workspace's own stays with it and rides in through the props: the team or event switch
 * (`PageBarDoor` as the line), a record's name slot or a switcher beside the name (`nameAs="own"` around `PageBarName`), the
 * tablet's status, the View site globe, the tab row under the bar.
 *
 * Colours come from the host through `--page-bar-*` (PageBar.module.css): the app's pages by default, `tone="workspace"` for the
 * portals' tokens; Warm and Dark both follow. The bar never changes shape under scroll. The HOST decides where and at what width it
 * shows (a computer keeps its own bar) — this part only draws the row.
 */

import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import styles from './PageBar.module.css';

export type PageBarBack = { href: string; label: string };

type Props = {
  name: ReactNode;
  /** The name is the screen's <h1> unless the page keeps its own heading (a record's name, a sign-in card). `own`: the host draws
   *  the line itself, from `PageBarName` (a record's slot, a switcher beside the name). */
  nameAs?: 'h1' | 'span' | 'own';
  line?: ReactNode;
  back?: PageBarBack | null;
  /** First level only: what stands where the arrow would be. */
  lead?: ReactNode;
  action?: ReactNode;
  className?: string;
  /** For the column of the name and the line: a host's own share of the row (the Premium bar on a tablet). */
  identityClassName?: string;
  /** `workspace`: the coach and admin portals' inks. Left out, the app's own pages'. */
  tone?: 'workspace';
  /** A marker attribute for the host's tests and rules (e.g. `data-consumer-page-bar`). */
  marker?: string;
  /** A RECORD's name wraps, never cut (the paid bar's rule: a name someone typed is never clipped) — the bar grows a line. */
  nameWraps?: boolean;
};

export default function PageBar({ name, nameAs = 'h1', line, back, lead, action, className, identityClassName, tone, marker, nameWraps }: Props) {
  return (
    <div className={[styles.bar, tone === 'workspace' && styles.workspace, className].filter(Boolean).join(' ')} data-shared-page-bar="" {...(marker ? { [marker]: '' } : {})}>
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
      <div className={`${styles.identity}${identityClassName ? ` ${identityClassName}` : ''}`}>
        {nameAs === 'own' ? name : <PageBarName as={nameAs} wraps={nameWraps}>{name}</PageBarName>}
        {line != null && line !== false && (
          <span className={styles.line} suppressHydrationWarning>{line}</span>
        )}
      </div>
      {action}
    </div>
  );
}

/** The name's element, for a host that draws the name's line itself (`nameAs="own"`), or hands a record's title in from the page. */
export function PageBarName({ as: Name = 'span', wraps, className, children }: { as?: 'h1' | 'span'; wraps?: boolean; className?: string; children: ReactNode }) {
  return (
    <Name className={[styles.name, wraps && styles.nameWraps, className].filter(Boolean).join(' ')} data-page-bar-name="">{children}</Name>
  );
}

/**
 * THE SMALL LINE AS A DOOR: the Premium team switch and the tournament's event switch, one 44px target over the name and the line
 * (the tournament phone's R4, owner 2026-11-11), the chevron at the right end of the line's own row. The name stays outside the
 * button. Pass it as `line`; the bar keeps the chevron's lane free and does not clip the box. `chevron="beside"`: right after the
 * words, no lane (the free coach's team switch).
 */
export function PageBarDoor({ children, ref, chevron = 'end', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { ref?: Ref<HTMLButtonElement>; chevron?: 'end' | 'beside' }) {
  return (
    <button ref={ref} type="button" aria-haspopup="menu" {...rest} className={`${styles.door}${chevron === 'beside' ? ` ${styles.doorBeside}` : ''}`}>
      {children}
      <ChevronDown size={14} aria-hidden className={styles.doorChevron} />
    </button>
  );
}

/** The page's "?", the bar's LAST control on a phone (NAV_STANDARD N12): the classes a portal's help door wears here. Its width is
 *  held by the spacer while a page's topic is on its way, so the two lines never re-cut. */
export const PAGE_BAR_HELP = { className: styles.help, spacerClassName: styles.helpSpacer };
/** Another 44px control beside the "?" (the View site globe): overhangs the row like it, with no gap between the two. */
export const PAGE_BAR_CONTROL = styles.control;

/** The page's own button at the bar's right end — a 44px square, overhanging the bar so it keeps its height. */
export function PageBarAction({ href, label, title, children }: { href: string; label: string; title?: string; children: ReactNode }) {
  return (
    <Link href={href} className={styles.action} aria-label={label} title={title}>
      {children}
    </Link>
  );
}
