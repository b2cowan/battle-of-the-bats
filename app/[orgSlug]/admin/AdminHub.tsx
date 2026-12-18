'use client';
/**
 * The admin hub: the club's hub on the kit (`ClubHubKit`, Club Tier Stage 1).
 *
 * A tournament-only workspace has no club hub — `AdminHubClient` sends it to its tournaments (with its
 * setup fallback), and it also holds the moment before the organization has loaded. The switch-off branch
 * that also rendered it went with Admin Design Continuity Part B (area 2, 2026-09-29).
 */
import dynamic from 'next/dynamic';
import { useOrg } from '@/lib/org-context';
import { isTournamentOnlyWorkspace } from '@/lib/module-entitlements';
import AdminHubClient from './AdminHubClient';
import type { HubSeed } from '@/components/admin/kit/club/ClubHubKit';

// Its own chunk, as it always was: a static import would move its sheets in the bundle (Part B area 1's rule).
const ClubHubKit = dynamic(() => import('@/components/admin/kit/club/ClubHubKit'));

/** `seed`: what the hub page read for the hub on the server (Lighter page loads 4a); null where it draws no club hub (a
 *  cancelled club, which `AdminChrome`'s cancellation guard keeps on Plan & billing, never reaches here). */
export default function AdminHub({ seed }: { seed: HubSeed | null }) {
  const { currentOrg } = useOrg();
  if (!currentOrg || isTournamentOnlyWorkspace(currentOrg)) return <AdminHubClient />;
  if (!seed) return null;
  return <ClubHubKit seed={seed} />;
}
