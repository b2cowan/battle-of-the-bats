/**
 * GET /api/consumer/today — the whole of Today in one request (One app R1, Session 1): "Needs you" across every hat, what is
 * next by time, and the person's places and follows. What it reads, and for whom, is lib/today.ts.
 *
 * Signed in only (the page sends anyone else to sign in); per-user, so never cached.
 */
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { withObservability } from '@/lib/observability';
import { getSignedInUser } from '@/lib/two-step-session';
import { readToday } from '@/lib/today';

export const GET = withObservability(async () => {
  const supabase = await createClient();
  const user = await getSignedInUser(supabase);
  if (!user?.email) return NextResponse.json({ error: 'Sign in to see Today.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const payload = await readToday(user as typeof user & { email: string });
  return NextResponse.json(payload, { headers: { 'Cache-Control': 'no-store' } });
}, { route: '/api/consumer/today' });
