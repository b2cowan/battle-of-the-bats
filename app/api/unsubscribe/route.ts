/**
 * POST /api/unsubscribe   (form fields: org | user | org + guardian, and token)
 *
 * The button on /unsubscribe (CASL-compliant marketing email opt-out; sweep 3, finding 7). The ONLY place an unsubscribe
 * is written, and only by a POST: the link in the email opens the confirm page, and a GET writes nothing, because mail
 * scanners prefetch links and a person (or a whole club) must never be opted out by a robot.
 *
 * No authentication: the signed token IS the authorization, verified BEFORE any database call. The fields also read from the
 * query string when the body has none, so the same address answers a mail client's one-click POST: every unsubscribe footer's
 * mail carries `List-Unsubscribe` / `List-Unsubscribe-Post` pointing here (`oneClickUnsubscribeHeaders`).
 *
 *   address             → that ADDRESS gets no more promotional email from FieldLogicHQ (the preview email, Track P P4)
 *   user                → that PERSON opts out (coach campaigns); never the org the email was attributed to
 *   org + guardian      → that family address opts out of that club's emails; never the whole organization
 *   org + opening       → that address leaves that club's "Email me when it opens" list for good (Stage 9 9B)
 *   org                 → the organization's marketing opt-out
 * The branch order is the old route's: user, then guardian (a guardian link carries `org` too), then org. The three
 * token families are non-interchangeable (distinct HMAC).
 *
 * Answers 303 to /unsubscribe/confirmed: done, `?error=invalid` (a link we cannot use) or `?error=db` (our failure).
 */

import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifyUnsubscribeToken, verifyUserUnsubscribeToken, verifyGuardianUnsubscribeToken, verifySponsorUnsubscribeToken, verifyAddressUnsubscribeToken, verifyOpeningUnsubscribeToken } from '@/lib/unsubscribe-token';
import { stopOpeningEmailAddress } from '@/lib/opening-email-server';
import { withObservability } from '@/lib/observability/with-observability';

export const runtime = 'nodejs';

/**
 * GET /api/unsubscribe?…  — NEVER WRITES. It is the address in the mail header (`List-Unsubscribe`), and a client that does not
 * speak one-click just opens it: that visit lands on the confirm page with the same query. Only the POST below writes.
 */
export const GET = withObservability(async (request: NextRequest) => {
  const target = new URL('/unsubscribe', request.url);
  target.search = new URL(request.url).search;
  return NextResponse.redirect(target, 303);
}, { route: '/api/unsubscribe' });

export const POST = withObservability(async (request: NextRequest) => {
  const go = (query = '') => NextResponse.redirect(new URL(`/unsubscribe/confirmed${query}`, request.url), 303);

  let form: FormData | null = null;
  try {
    form = await request.formData();
  } catch {
    form = null; // a one-click POST may carry only the query string
  }
  const query = new URL(request.url).searchParams;
  const field = (name: string) => String(form?.get(name) ?? query.get(name) ?? '');

  const orgId = field('org');
  const userId = field('user');
  const guardianEmail = field('guardian').trim().toLowerCase();
  const sponsorEmail = field('sponsor').trim().toLowerCase();
  const openingEmail = field('opening').trim().toLowerCase();
  const address = field('address').trim().toLowerCase();
  const token = field('token');

  // ── An ADDRESS: no more promotional email from FieldLogicHQ (Track P Session P4, mig 547) ────────────────────────
  // First: an address link carries no org, so it can never fall through to the org branch. Keyed to the address alone so it
  // outlives the deleted preview; a repeat press finds it already written.
  if (address) {
    if (!token || !verifyAddressUnsubscribeToken(address, token)) return go('?error=invalid');
    const { error } = await supabaseAdmin
      .from('email_address_stops')
      .upsert({ email: address, source: 'preview_link' }, { onConflict: 'email', ignoreDuplicates: true });
    if (error) {
      console.error('[unsubscribe] address stop error:', error.code, error.message);
      return go('?error=db');
    }
    return go();
  }

  // ── Per-USER opt-out (coach campaigns) — record the person's own choice ────────
  if (userId) {
    if (!token || !verifyUserUnsubscribeToken(userId, token)) return go('?error=invalid');
    const { error } = await supabaseAdmin
      .from('user_marketing_opt_outs')
      .upsert({ user_id: userId, opted_out_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) {
      console.error('[unsubscribe] user opt-out update error:', error.code, error.message);
      return go('?error=db');
    }
    return go();
  }

  // ── One club's SPONSORSHIP OFFERS to one address (Board Ready Stage 6, mig 526) ──────────────
  // Before the guardian and org branches: a sponsor link carries `org` too. It stops that club's sponsorship offers only
  // (never family email), and the stop is insert-only — a repeat click finds it already written.
  if (sponsorEmail) {
    if (!orgId || !token || !verifySponsorUnsubscribeToken(orgId, sponsorEmail, token)) return go('?error=invalid');
    const { error } = await supabaseAdmin
      .from('club_sponsor_offer_stops')
      .upsert({ org_id: orgId, email: sponsorEmail, source: 'unsubscribe' }, { onConflict: 'org_id,email', ignoreDuplicates: true });
    if (error) {
      console.error('[unsubscribe] sponsor offer stop error:', error.code, error.message);
      return go('?error=db');
    }
    return go();
  }

  // ── One club's "EMAIL ME WHEN IT OPENS" list, for one address (Club Website Stage 9 9B, mig 656) ──────────────
  // Before the guardian and org branches: an opening link carries `org` too. It stops that club's opening emails only (never
  // family email), deletes anything still waiting for the address, and the stop is insert-only (a repeat finds it written).
  if (openingEmail) {
    if (!orgId || !token || !verifyOpeningUnsubscribeToken(orgId, openingEmail, token)) return go('?error=invalid');
    try {
      await stopOpeningEmailAddress(orgId, openingEmail, 'unsubscribe');
    } catch (e) {
      console.error('[unsubscribe] opening email stop error:', e instanceof Error ? e.message : String(e));
      return go('?error=db');
    }
    return go();
  }

  // ── Per-GUARDIAN opt-out ("Email families") ────────────────────────────────────
  // Tested before the org branch: a guardian link carries `org` too, and falling through would opt an entire organization
  // out of its own marketing because one parent unsubscribed from a team email. The distinct HMAC means the org branch
  // could not verify this token anyway; the ordering makes that structural rather than incidental.
  if (guardianEmail) {
    if (!orgId || !token || !verifyGuardianUnsubscribeToken(orgId, guardianEmail, token)) return go('?error=invalid');
    const { error } = await supabaseAdmin
      .from('family_email_optouts')
      .upsert(
        { org_id: orgId, email: guardianEmail, opted_out_at: new Date().toISOString(), source: 'announcement_footer' },
        { onConflict: 'org_id,email' },
      );
    if (error) {
      console.error('[unsubscribe] guardian opt-out update error:', error.code, error.message);
      return go('?error=db');
    }
    return go();
  }

  // ── Per-ORG opt-out ────────────────────────────────────────────────────────────
  if (!orgId || !token || !verifyUnsubscribeToken(orgId, token)) return go('?error=invalid');
  const { error } = await supabaseAdmin
    .from('organizations')
    .update({ email_marketing_opt_out: true, email_opt_out_at: new Date().toISOString() })
    .eq('id', orgId);
  if (error) {
    console.error('[unsubscribe] DB update error:', error.code, error.message);
    return go('?error=db');
  }
  return go();
}, { route: '/api/unsubscribe' });
