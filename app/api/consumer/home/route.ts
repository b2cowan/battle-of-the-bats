/**
 * GET /api/consumer/home
 *
 * Unified Home personalization, client-fetched (Phase 1). The /discover SSR shell stays
 * 100% anon-safe — it never branches on user identity — and ALL per-account data (pending
 * invites, workspaces, following, lapsed workspaces) rides this one authed call instead.
 * This is the FP-2 viewer-identity fix pattern: no per-user data is ever SSR'd into
 * cacheable HTML, and the SW's blanket `/api/` no-cache rule covers this route.
 *
 * Signed-out callers get an empty payload; the Home client then renders device-local
 * follows itself (localStorage has no server session to resolve them from).
 *
 * The read itself is lib/consumer-home.ts since One app R1 (2026-12-17): Today shows the same sections by the same rules.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { readConsumerHome, EMPTY_CONSUMER_HOME } from '@/lib/consumer-home';

export const GET = withObservability(async () => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return NextResponse.json(EMPTY_CONSUMER_HOME, { headers: { 'Cache-Control': 'no-store' } });
  const payload = await readConsumerHome(user as typeof user & { email: string });
  // Per-user, never shared: no-store is defense-in-depth beyond the SW's /api/ no-cache rule,
  // and matches every sibling consumer API (alert-prefs, follows, tournament-viewer).
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/consumer/home' });
