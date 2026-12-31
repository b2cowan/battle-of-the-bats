'use client';

/**
 * FocusedPageBar — THE TITLE BAR OF A FOCUSED PAGE INSIDE A WORKSPACE, AT PHONE WIDTH (One app Track C, Session C1-C; owner
 * ruling P5 of 2026-12-19, "Help, Setup and first-run pages inside a workspace wear the frame they were opened from", and the
 * session's ask 1, ruled the same day: the club's setup checklist takes it too).
 *
 * Help in the coach portal (paid and free) and in an admin area, and the club's setup checklist, were bare pages on a phone:
 * no bar, no way back but the phone's own Back. This is their bar: the page's name, one level down, with the back arrow — the
 * shared recipe (`PageBar`) in the operator portals' header ground (the coach team bar's and the admin bar's: `--pitch-black`
 * under `--card-bg`, the hairline under it, `--text-*` ink). The workspace's bottom bar is mounted by the shell beside it.
 *
 * The arrow goes back to where the page was opened when that is known — the recorded `?back=`, honoured only inside the
 * workspace (`within`) — and to the workspace's first page otherwise (lib/help-door.ts). Above 900px it draws nothing: a
 * computer keeps these pages exactly as they were.
 */

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePublicPathname } from '@/lib/use-public-pathname';
import PageBar from './PageBar';
import { helpBarBack, type HelpBack } from '@/lib/help-door';
import styles from './FocusedPageBar.module.css';

type Props = {
  name: string;
  /** Where the arrow goes when the page was not opened from a known place: the workspace's first page. */
  fallback: HelpBack;
  /** The path prefixes a recorded `?back=` may point into (the workspace's own pages); by default the fallback's own subtree.
   *  Empty: the arrow is always `fallback`. */
  within?: readonly string[];
};

function Bar({ name, fallback, within = [fallback.href], rawBack }: Props & { rawBack: string | null }) {
  const pathname = usePublicPathname();
  const back = helpBarBack(rawBack, pathname, within, fallback);
  return (
    <header className={styles.host} data-focused-page-bar="" data-tap-top="">
      {/* The page keeps its own heading (the guide's title, the checklist's), so the bar's name is plain text: one <h1>. */}
      <PageBar tone="workspace" name={name} nameAs="span" back={back} />
    </header>
  );
}

function WithBack(props: Props) {
  return <Bar {...props} rawBack={useSearchParams().get('back')} />;
}

export default function FocusedPageBar(props: Props) {
  // The recorded `?back=` is read under a boundary; were it to suspend, the arrow goes to the workspace's first page.
  return (
    <Suspense fallback={<Bar {...props} rawBack={null} />}>
      <WithBack {...props} />
    </Suspense>
  );
}
