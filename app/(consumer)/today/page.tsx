import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthUserCached } from '@/lib/supabase-server';
import TodayClient from '@/components/consumer/TodayClient';

// Per person, never cached, never indexed (public/sw.js keeps /today out of its cache too).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Today',
  robots: { index: false, follow: false },
};

/** Today (One app R1, Session 1): signed in only. A visitor is sent to sign in and comes back here. */
export default async function TodayPage() {
  const user = await getAuthUserCached();
  if (!user?.email) redirect(`/auth/login?next=${encodeURIComponent('/today')}`);
  return <TodayClient />;
}
