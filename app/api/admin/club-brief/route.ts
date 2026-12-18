import { NextResponse } from 'next/server';
import { getAuthContextWithRole, unauthorized } from '@/lib/api-auth';
import { withObservability, captureAndJson } from '@/lib/observability';
import { readClubBrief } from '@/lib/club-brief';

/**
 * GET /api/admin/club-brief — "this morning": the president's brief on the club hub. What it counts, and for whom, is
 * lib/club-brief.ts (lifted there unchanged on 2026-12-17 so Today's "Needs you" reads the same counts, One app R1).
 * `?hub=1`: the hub's own parts too (Lighter page loads 4c) — every other admin page asks without them.
 */
export const GET = withObservability(async (req: Request) => {
  const orgSlug = new URL(req.url).searchParams.get('orgSlug') ?? undefined;
  const ctx = await getAuthContextWithRole({ orgSlug, requireOrgSlug: true });
  if (!ctx) return unauthorized();
  const read = await readClubBrief(ctx, { hubParts: new URL(req.url).searchParams.get('hub') === '1' });
  // A count that failed is not a zero — say so rather than print a calm 0 (the brief is a to-do list).
  if ('error' in read) return captureAndJson(read.error, { error: 'Could not read this morning’s brief.' }, 500);
  return NextResponse.json(read.brief);
}, { route: '/api/admin/club-brief' });
