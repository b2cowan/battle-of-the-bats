/**
 * GET /api/consumer/invites/count
 *
 * Cheap, read-only count of pending invitations for the signed-in account — feeds the red badge
 * on the signed-in front page's tab (Today since One app R1; Home before). Signed-out callers get
 * { count: 0 }. Per-user, never shared: no-store (defense-in-depth beyond the SW's blanket /api/
 * no-cache), matching every sibling consumer API.
 *
 * Counts BOTH lists the front page shows (One app R1, 2026-12-17): a club or team's staff invitation,
 * and a club's COACH invitation (confirmed email only, as the list reads it). Before, the badge
 * counted only the first, so a coach invitation sat on the page with no red number on its tab. A camp instructor invite
 * counts too (owner 2026-12-22: the card on Home and Today), by the same confirmed-address rule.
 *
 * Deliberately does NOT reconcile orphaned invites — that idempotent write rides the front page's
 * own load, so this endpoint stays a pure read that can run on every route focus.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { listPendingInvitesForUser } from '@/lib/invite-reconciliation';
import { listPendingClubCoachInvitesForEmail } from '@/lib/assistant-invites';
import { listPendingCampInvitesForEmail } from '@/lib/club-camp-instructor-places';
import { getSignedInUser } from '@/lib/two-step-session';

export const dynamic = 'force-dynamic';

export const GET = withObservability(async () => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.id || !user.email) {
    return NextResponse.json({ count: 0 }, { headers: { 'Cache-Control': 'no-store' } });
  }
  const [invites, coachInvites, campInvites] = await Promise.all([
    listPendingInvitesForUser(user.id).catch(() => []),
    user.email_confirmed_at ? listPendingClubCoachInvitesForEmail(user.email).catch(() => []) : Promise.resolve([]),
    user.email_confirmed_at ? listPendingCampInvitesForEmail(user.email).catch(() => []) : Promise.resolve([]),
  ]);
  return NextResponse.json({ count: invites.length + coachInvites.length + campInvites.length }, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/consumer/invites/count' });
