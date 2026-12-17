import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { openingEmailThrottled } from '@/lib/public-form-throttle';
import { holdUntilFloor } from '@/lib/no-tell-floor';
import { isValidEmail } from '@/lib/auth-errors';
import { openingEmailAddress } from '@/lib/opening-email';
import { resolvePublicClub } from '@/lib/public-club-page';
import { stopOpeningEmailAddress } from '@/lib/opening-email-server';
import { openingEmailOn } from '@/lib/opening-email-switch';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/public/opening-email/take-off — a parent's own "Take my address off" (Club Website Stage 9, q10 = A; /legal
 * MUST 10). Body: `{ kind: 'season' | 'tryout', orgSlug, email, website (the trap) }`.
 *
 * The address goes on the club's stop list and every waiting sign-up for it at this club is removed: the club's list never
 * emails it again. ⚖ ONE ANSWER, as the sign-up (MUST 5): `{ ok: true }` at one time, whether or not it was waiting, so it
 * never confirms who signed up. It needs only the club's public gate (a page of its kind the club shows), not a page that
 * still offers "Email me": a parent can take an address off after the button has gone.
 */
export const POST = withObservability(async (req: Request) => {
  const started = Date.now();
  const same = async () => { await holdUntilFloor(started); return NextResponse.json({ ok: true }); };

  // /legal 9A SHOULD 1: nothing is written before the policy that names this list is in force (MUST 13).
  if (!openingEmailOn()) return same();
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return same(); }
  if (!body || typeof body !== 'object') return same();
  const orgSlug = typeof body.orgSlug === 'string' ? body.orgSlug : '';
  if (!orgSlug || openingEmailThrottled(req, orgSlug)) return same();
  if (typeof body.website === 'string' && body.website.trim()) return same();

  const email = openingEmailAddress(body.email);
  if (!isValidEmail(email) || email.length > 254) return same();
  if (body.kind !== 'season' && body.kind !== 'tryout') return same();

  try {
    const org = await resolvePublicClub(orgSlug, body.kind === 'season' ? 'league' : 'teams');
    if (org) await stopOpeningEmailAddress(org.id, email, 'visitor');
  } catch (e) {
    console.error('[opening-email] take-off failed:', e instanceof Error ? e.message : String(e));
  }
  return same();
}, { route: '/api/public/opening-email/take-off' });
