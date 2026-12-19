import type { Metadata } from 'next';
import Link from 'next/link';
import { getSessionTwoStep } from '@/lib/api-auth';
import { readPlansYouPayFor } from '@/lib/team-payer-server';
import { PLANS_YOU_PAY_FOR_WORDS as W } from '@/lib/team-payer';
import PlansClient from './PlansClient';
import accountStyles from '../account.module.css';
import styles from './plans.module.css';

// The signed-in person's own billing, never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: W.title,
  robots: { index: false, follow: false },
};

/**
 * ACCOUNT › PLANS YOU PAY FOR (Close my account S3-6; drawing tabs 1, 2 and 4; four asks ruled as recommended 2026-12-14).
 * A person whose card pays, or paid, for a coach team plan on a team they no longer own: one card per team, with where the
 * plan stands, who owns the team now, "Invoices and card" (Stripe's page on their own billing record, the payer's narrower
 * setup) and, on a plan that still renews on their card, Stop renewing. No Keep my plan (ask 1). The row and the rail entry
 * show only to such a person (ask 4); a link to this page from anyone else finds the empty line.
 */
export default async function AccountPlansPage() {
  const state = await getSessionTwoStep();

  if (!state?.passed) {
    return (
      <div className={accountStyles.sectionPane}>
        <h2 className={accountStyles.paneHeading} data-bar-named="">{W.title}</h2>
        <div className={accountStyles.ctaStack}>
          <Link href="/auth/login?next=%2Faccount%2Fplans" className={accountStyles.ctaPrimary}>Sign in</Link>
        </div>
      </div>
    );
  }

  let cards: Awaited<ReturnType<typeof readPlansYouPayFor>> | null = null;
  try {
    cards = await readPlansYouPayFor(state.user.id);
  } catch (error) {
    console.error('[plans you pay for] the page could not be read:', error);
  }

  return (
    <div className={accountStyles.sectionPane}>
      <h2 className={accountStyles.paneHeading} data-bar-named="">{W.title}</h2>
      <p className={styles.intro}>{W.intro}</p>
      {cards === null
        ? <p className={styles.intro} role="alert">Your plans couldn’t be read. Refresh the page to try again.</p>
        : cards.length === 0
          ? <p className={styles.intro}>{W.empty}</p>
          : <PlansClient cards={cards} />}
    </div>
  );
}
