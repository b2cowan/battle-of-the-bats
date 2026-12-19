import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSessionTwoStep } from '@/lib/api-auth';
import { readCloseScreen, type CloseScreenView } from '@/lib/account-close-screen-server';
import { CLOSE_SCREEN_WORDS as W } from '@/lib/account-close-words';
import CloseAccountClient from './CloseAccountClient';
import accountStyles from '../../account.module.css';
import styles from './close.module.css';

// The signed-in person's own facts, never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: W.title,
  robots: { index: false, follow: false },
};

/**
 * ACCOUNT › SIGN-IN & SECURITY › CLOSE ACCOUNT (Close my account, Stage 4; drawing frames 2 to 8, every ask ruled 2026-12-14;
 * the Stage 4 asks of 2026-12-15). The one screen for every kind of person (§4.1: one screen, each thing that ends one line),
 * reached only from the last card on Sign-in & security (D2). What it says is read on the server (lib/account-close-screen-
 * server.ts); the close itself is the route's, which asks the engine again. Inside the store app it shows no price, no plan
 * to buy and no link to the web (test 10): a plan appears only as the fact of when it stops.
 */
export default async function CloseAccountPage() {
  const state = await getSessionTwoStep();

  // Signed out (or the code not typed yet): straight to sign-in, which handles both and comes back here. This is also
  // what a person meets on refreshing right after the close, so no heading over a lone Sign in bar (owner 2026-12-16).
  if (!state?.passed) redirect('/auth/login?next=%2Faccount%2Fsecurity%2Fclose');

  let view: CloseScreenView | null = null;
  try {
    view = await readCloseScreen({ id: state.user.id, email: state.user.email ?? null }, state.hasFactor);
  } catch (error) {
    console.error('[close screen] the screen could not be read:', error);
  }

  return (
    <div className={accountStyles.sectionPane}>
      {/* The heading is drawn by the client screen while it is open, and dropped once the account is closed. */}
      {view
        ? <CloseAccountClient view={view} viewerUserId={state.user.id} />
        : <><h2 className={accountStyles.paneHeading} data-bar-named="">{W.title}</h2><p className={styles.lead} role="alert">{W.readFailed}</p></>}
    </div>
  );
}
