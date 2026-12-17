import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthUserCached } from '@/lib/supabase-server';
import InboxClient from '@/components/consumer/InboxClient';

// Per person, never cached, never indexed (public/sw.js keeps /inbox out of its cache too).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Inbox',
  robots: { index: false, follow: false },
};

/** The Inbox (One app R1, Session 1): signed in only. A visitor is sent to sign in and comes back here. */
export default async function InboxPage() {
  const user = await getAuthUserCached();
  if (!user?.email) redirect(`/auth/login?next=${encodeURIComponent('/inbox')}`);
  return <InboxClient />;
}
