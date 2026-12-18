'use client';
/**
 * The admin hub: the club's hub on the kit (`ClubHubKit`, Club Tier Stage 1).
 *
 * A tournament-only workspace has no club hub — `AdminHubClient` sends it to its tournaments (with its
 * setup fallback), and it also holds the moment before the organization has loaded. The switch-off branch
 * that also rendered it went with Admin Design Continuity Part B (area 2, 2026-09-29).
 */
import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import AdminHubClient from './AdminHubClient';
import LoadingState from '@/components/shared/LoadingState';
import type { HubSeed } from '@/components/admin/kit/club/ClubHubKit';

// Its own chunk, as it always was: a static import would move its sheets in the bundle (Part B area 1's rule).
const ClubHubKit = dynamic(() => import('@/components/admin/kit/club/ClubHubKit'));

/** `seed`: what the hub page read for the hub on the server (Lighter page loads 4a); null where it drew no club hub. */
export default function AdminHub({ seed }: { seed: HubSeed | null }) {
  const { currentOrg } = useOrg();
  const router = useRouter();
  // The org became a club after the page was read (an in-place upgrade from a tournament-only plan, or a reactivation, which
  // refresh the org and nothing else; /review 4a): ask the server for the hub's answers once, rather than draw a blank hub.
  const needsSeed = !!currentOrg && !isTournamentOnlyWorkspace(currentOrg) && !seed;
  useEffect(() => { if (needsSeed) router.refresh(); }, [needsSeed, router]);
  if (!currentOrg || isTournamentOnlyWorkspace(currentOrg)) return <AdminHubClient />;
  if (!seed) return <LoadingState label="Loading the overview…" />;
  return <ClubHubKit seed={seed} />;
}
