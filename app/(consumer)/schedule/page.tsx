import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthUserCached } from '@/lib/supabase-server';
import ScheduleClient from '@/components/consumer/ScheduleClient';

// Per person, never cached, never indexed (public/sw.js keeps /schedule out of its cache too).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Schedule',
  robots: { index: false, follow: false },
};

/** Schedule (One app R1, Session 3): signed in only. A visitor is sent to sign in and comes back here. */
export default async function SchedulePage() {
  const user = await getAuthUserCached();
  if (!user?.email) redirect(`/auth/login?next=${encodeURIComponent('/schedule')}`);
  return <ScheduleClient />;
}
