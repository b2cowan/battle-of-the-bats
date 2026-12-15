import type { Metadata } from 'next';
import { getSessionTwoStep } from '@/lib/api-auth';
import { readCloseScreen, type CloseScreenView } from '@/lib/account-close-screen-server';
import { closeLinkState } from '@/lib/account-close-link';
import CloseConfirmClient from './CloseConfirmClient';

// The signed-in person's own facts, never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Close your account?',
  robots: { index: false, follow: false },
};

/**
 * THE EMAILED LINK'S CONFIRM PAGE (Close my account, Stage 5; drawing frames 12a, 12b, 12c; S5-1 ruled 2026-12-15). The tap
 * page's press signed the person in and landed here. Opening it changes nothing; only Close my account acts.
 *
 *   - `spent`: nobody is signed in here: the link expired or was used. A new one comes from the public page.
 *   - `password`: signed in, but not by an emailed link within the hour: close from the account (its own re-check).
 *   - `code` (12b): two-step is on and this session has not typed the code. The shipped sign-in code step asks for it first,
 *     so nothing about the account (its children, clubs or plans) shows to someone who holds only the mailbox.
 *   - `ready`: the close screen's own read (lib/account-close-screen-server.ts), drawn with the in-app screen's parts: 12a
 *     the lists and the 14-day line, with a paid team's plan rows (6b); 12c a club this person alone owns, whose hand-over is
 *     on the account's close screen.
 */
export default async function CloseAccountConfirmPage() {
  const state = await getSessionTwoStep();
  const mode = closeLinkState(state);

  let view: CloseScreenView | null = null;
  let readFailed = false;
  if (mode === 'ready' && state) {
    try {
      view = await readCloseScreen({ id: state.user.id, email: state.user.email ?? null }, state.hasFactor);
    } catch (error) {
      readFailed = true;
      console.error('[close confirm] the screen could not be read:', error);
    }
  }

  return <CloseConfirmClient mode={mode} view={view} readFailed={readFailed} email={state?.user.email ?? null} />;
}
