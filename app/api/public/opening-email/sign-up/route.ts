import { NextResponse } from 'next/server';
import { withObservability } from '@/lib/observability';
import { openingEmailThrottled } from '@/lib/public-form-throttle';
import { holdUntilFloor } from '@/lib/no-tell-floor';
import { isValidEmail } from '@/lib/auth-errors';
import { openingEmailAddress } from '@/lib/opening-email';
import { keepOpeningEmailSignup, seasonOpeningPage, tryoutOpeningPage } from '@/lib/opening-email-server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/public/opening-email/sign-up — "Email me when it opens" (Club Website Stage 9, Session 9A; /legal MUSTs 1–5).
 * Body: `{ kind: 'season' | 'tryout', orgSlug, slug (the season's or the team's), email, website (the trap) }`.
 *
 * ⚖ ONE ANSWER (MUST 5): `{ ok: true }`, at one time (the no-tell floor), whatever happened — kept, already waiting, an
 * address on the club's stop list, the hidden field filled, over the device's budget, a page that no longer offers it, a
 * malformed address (the window checks the shape before it sends) or a failed write. Nothing in the answer can tell a
 * stranger whether an address signed up. The page is resolved by the same readers the public page uses, so the route keeps
 * a sign-up only where the button shows (MUST 1). No IP address is kept (MUST 4): the device's address only feeds the
 * in-memory throttle. Awaited throughout (Amplify drops work started after the answer).
 */
export const POST = withObservability(async (req: Request) => {
  const started = Date.now();
  const same = async () => { await holdUntilFloor(started); return NextResponse.json({ ok: true }); };

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return same(); }
  if (!body || typeof body !== 'object') return same();
  const orgSlug = typeof body.orgSlug === 'string' ? body.orgSlug : '';
  if (!orgSlug || openingEmailThrottled(req, orgSlug)) return same();
  // The trap: a field people never see, which robots fill.
  if (typeof body.website === 'string' && body.website.trim()) return same();

  const email = openingEmailAddress(body.email);
  const slug = typeof body.slug === 'string' ? body.slug : '';
  if (!isValidEmail(email) || email.length > 254 || !slug) return same();

  try {
    const page = body.kind === 'season' ? await seasonOpeningPage(orgSlug, slug)
      : body.kind === 'tryout' ? await tryoutOpeningPage(orgSlug, slug)
      : null;
    if (page) await keepOpeningEmailSignup(page, email);
  } catch (e) {
    console.error('[opening-email] sign-up failed:', e instanceof Error ? e.message : String(e));
  }
  return same();
}, { route: '/api/public/opening-email/sign-up' });
