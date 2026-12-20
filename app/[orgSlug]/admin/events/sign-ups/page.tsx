import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { campsOpen } from '@/lib/camps-open';
import CampSignupsScreen from '@/components/admin/kit/club/events/CampSignupsScreen';

/**
 * Events › Sign-ups (Board Ready Stage 7 Session 3, second half; drawing tab 5): every camp's children, per session. The frame and
 * the gate are the layout's. While camps are held the address answers nothing (tests/unit/camps-switch-guard.test.ts names this
 * file).
 */
export default function EventSignupsPage() {
  if (!campsOpen()) notFound();
  return <Suspense fallback={null}><CampSignupsScreen /></Suspense>;
}
