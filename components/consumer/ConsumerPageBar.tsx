'use client';

/**
 * ConsumerPageBar — THE APP'S OWN TOP BAR AT PHONE WIDTH (One app Track C, Session C1-A; owner rulings A1, P1, P2 of
 * 2026-12-19 and the session's two asks, ruled the same day). Drawn inside the consumer top bar; above 900px it draws
 * nothing and a computer keeps its bar exactly as it was (CSS, never a width read in script).
 *
 *   - FIRST LEVEL (P1): the bare olive mark at the left, then the page's name. A signed-out visitor in a phone browser keeps
 *     the name beside the mark (`bare="in-app"`, ask 1); inside the store app everyone sees the bare mark.
 *   - ONE LEVEL DOWN (P2): a 44px back arrow (18px glyph) and the rule beside it, then the page's name — the coach portal's
 *     bar, measure for measure (`app/[orgSlug]/coaches/coaches.module.css` `.teamBarBack`, `.teamBarBackRule`,
 *     `.teamBarName`, `.teamBarLine`, the 53px floor).
 *   - THE SMALL LINE: Today's date only (a real fact; any other page gets one only on the owner's word).
 *   - THE PAGE'S OWN BUTTON at the right end: Today's search, Inbox's alert settings — moved up out of their heading rows.
 *   - The page's own heading, its "← Home" and the account pages' "Back to your …" carry `data-bar-named` and fold away at
 *     phone width (globals.css), so no screen names itself twice. A record's name (a child, a team) stays the page's heading,
 *     where it wraps, and the bar names the kind of page instead (`heading: 'page'` in the map).
 *   - The bar never changes shape under scroll (the standing bar rule).
 *
 * Everything is decided from the address and the server-known sign-in, in `lib/consumer-page-bar.ts`.
 */

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Search, Settings } from 'lucide-react';
import BrandLockup from '@/components/shared/BrandLockup';
import { useBarParent } from './ConsumerBarParent';
import { BAR_ACTIONS, consumerBarBack, todayDateLabel, type BarAction, type ConsumerBar } from '@/lib/consumer-page-bar';
import styles from './ConsumerPageBar.module.css';

const ACTION_ICON: Record<BarAction, typeof Search> = { find: Search, alerts: Settings };

type Props = { bar: ConsumerBar; pathname: string; signedIn: boolean };

function BarBody({ bar, pathname, signedIn, rawBack }: Props & { rawBack: string | null }) {
  // A page that knows its own way back better than its address (ConsumerBarParent) moves the arrow; a recorded ?back= still wins.
  const pageParent = useBarParent(pathname);
  const back = consumerBarBack(pageParent ? { ...bar, parent: pageParent } : bar, rawBack, pathname, signedIn);
  // The page's name is the screen's <h1> wherever the page's own heading folded away; where the page keeps its heading (a
  // record's name, a sign-in card) the bar's name is plain text, so a phone never reads two headings.
  const Name = bar.heading === 'page' ? 'span' : 'h1';
  const action = bar.action ? BAR_ACTIONS[bar.action] : null;
  const ActionIcon = bar.action ? ACTION_ICON[bar.action] : null;
  return (
    <div className={styles.bar} data-consumer-page-bar="">
      {back ? (
        <>
          <Link href={back.href} className={styles.back} aria-label={`Back to ${back.label}`}>
            <ArrowLeft size={18} aria-hidden />
          </Link>
          <span className={styles.backRule} aria-hidden />
        </>
      ) : (
        <span className={styles.mark}>
          {signedIn ? <BrandLockup bare /> : <BrandLockup bare="in-app" size={17} />}
        </span>
      )}
      <div className={styles.identity}>
        <Name className={styles.name}>{bar.name}</Name>
        {/* The date Today's page used to carry under its name, from the same helper its computer heading reads. */}
        {bar.line === 'date' && <span className={styles.line} suppressHydrationWarning>{todayDateLabel()}</span>}
      </div>
      {action && ActionIcon && (
        <Link href={action.href} className={styles.action} aria-label={action.label} title={action.title}>
          <ActionIcon size={20} aria-hidden />
        </Link>
      )}
    </div>
  );
}

function WithBack(props: Props) {
  return <BarBody {...props} rawBack={useSearchParams().get('back')} />;
}

/** Drawn by ConsumerNav only for an address the map knows (`consumerBarAt`); an unknown one keeps the old bar. */
export default function ConsumerPageBar(props: Props) {
  // The recorded `?back=` is read under a boundary (the consumer layout is dynamic, so it does not suspend on a request);
  // were it to suspend, the arrow follows the address alone.
  return (
    <Suspense fallback={<BarBody {...props} rawBack={null} />}>
      <WithBack {...props} />
    </Suspense>
  );
}
