import type { Metadata } from 'next';
import { readClosureForUndo } from '@/lib/account-close-server';
import { formatStoredDate } from '@/lib/timezone';
import ReopenClient from './ReopenClient';

// A person's own closure, never static, never indexed.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reopen your account',
  robots: { index: false, follow: false },
};

/**
 * THE UNDO LANDING PAGE (Close my account, Stage 4 by the owner's 2026-12-15 ruling; drawing frame 9, three states). The
 * closed email's button lands here with the token. Opening the page writes nothing; its one lime button does (the reset
 * page's rule, so an email scanner cannot use the link). No sign-in: the account is banned until the press.
 */
export default async function ReopenPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const raw = (await searchParams).token;
  const token = typeof raw === 'string' ? raw : '';
  let view: Awaited<ReturnType<typeof readClosureForUndo>> = { state: 'spent' };
  try {
    view = await readClosureForUndo(token);
  } catch (error) {
    console.error('[reopen] the closure could not be read:', error);
  }
  return (
    <ReopenClient
      token={token}
      ask={view.state === 'ask'
        ? {
          closedOn: formatStoredDate(view.closedAt, { withYear: true }),
          until: formatStoredDate(view.purgeAfter, { withYear: true }),
          plans: view.plans,
        }
        : null}
    />
  );
}
