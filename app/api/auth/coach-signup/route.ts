import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { isPlatformAdminEmail } from '@/lib/platform-auth';
import { withObservability, captureError, captureAndJson } from '@/lib/observability';
import { clientIpFrom } from '@/lib/rate-limit';
import { authAccountExistsForEmail } from '@/lib/auth-account-lookup';
import { getAssistantInviteByToken } from '@/lib/assistant-invites';
import { leagueCoachInviteProvesEmail } from '@/lib/house-league-coach-invites';
import { campInviteProvesEmail } from '@/lib/club-camp-instructor-server';
import { campsOpen } from '@/lib/camps-open';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';
import {
  sendSignupVerificationEmail, shouldRequireEmailVerification, takeCoachSignupBudget, verificationRedirect, verificationReturnPath,
} from '@/lib/signup-verification';
import { paidDoorPick, parseStartDoor, parseStartPricing } from '@/lib/start-door';
import { accountDoorRefusal, recordDoorAcceptance } from '@/lib/legal-acceptance';
import { termsDoorFrom, type AcceptanceDoor } from '@/lib/legal-acceptance-rules';

/** The census doors this route serves (step 6.3 B1); a form names its own, anything else is the coach sign-up. */
const COACH_SIGNUP_DOORS: readonly AcceptanceDoor[] = ['coach_signup', 'registration', 'assistant_invite', 'league_coach_invite', 'camp_instructor_invite'];

function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

/**
 * The coach sign-up — start a team, start a league, the coach join page, tournament registration and the
 * assistant-invite page all create their account here.
 *
 * VERIFY EVERY SIGN-UP (owner 2026-10-16; lib/signup-verification.ts). Until then it confirmed any address at once,
 * so an account made for someone else's email collected the invitations and team claims later sent to it. Now, when
 * verification is on, the account is created unconfirmed and the person confirms by the emailed link, which signs
 * them in and returns them to `next` (the caller's own screen, to finish). The one exception is a request that
 * already proves the inbox: a live assistant invitation whose invited email is this one (`inviteToken`) — that link
 * was emailed to the address, so the account is ready at once, as before.
 *
 * Throttled (interim from 2026-10-16, kept): `takeCoachSignupBudget` (lib/signup-verification.ts), the budget this route
 * shares with the tournament registration's account step.
 */

/** Does this request already prove the inbox? A live assistant (or house-league coach) invitation addressed to this email. */
async function inviteProvesEmail(inviteToken: unknown, email: string): Promise<boolean> {
  if (typeof inviteToken !== 'string' || !inviteToken) return false;
  const invite = await getAssistantInviteByToken(inviteToken);
  if (invite) return invite.status === 'pending' && !invite.expired && invite.invitedEmail.trim().toLowerCase() === email;
  // A house-league coach's invite (Club Tier 9c), or a camp instructor's (Board Ready Stage 7 C12b), proves the inbox the same
  // way: it was emailed to this address.
  return (await leagueCoachInviteProvesEmail(inviteToken, email)) || campInviteProvesEmail(inviteToken, email);
}

export const POST = withObservability(async (req: NextRequest) => {
  const body = await req.json().catch(() => ({})) as {
    email?: unknown;
    password?: unknown;
    firstName?: unknown;
    lastName?: unknown;
    next?: unknown;
    continueName?: unknown;
    inviteToken?: unknown;
    startDoor?: unknown;
    plan?: unknown;
    billing?: unknown;
    acceptTerms?: unknown;
    termsVersion?: unknown;
    termsDoor?: unknown;
  };

  const email     = typeof body.email     === 'string' ? body.email.trim().toLowerCase() : '';
  const password  = typeof body.password  === 'string' ? body.password : '';
  const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  const lastName  = typeof body.lastName  === 'string' ? body.lastName.trim()  : '';
  const continueName = typeof body.continueName === 'string' ? body.continueName.trim().slice(0, 120) : '';
  // Account-first (owner A3, 2026-10-18): Start a team / Start a league send only the account and name their door. The
  // account remembers it (lib/start-door.ts — screens only, never an entitlement), and the link lands on its step 2.
  const startDoor = parseStartDoor(body.startDoor, ['team', 'league'] as const);
  // The league door while League Plus is on sale (On-sale pages S2): a League Plus pick from the pricing page rides on
  // the account like Run a tournament's, so the plan step opens on that billing. Any other pick reads as none.
  const leaguePick = startDoor === 'league' ? paidDoorPick('league', parseStartPricing(body.plan, body.billing)) : null;

  if (!email || !password) {
    return json({ error: 'Email and password are required.' }, 400);
  }
  if (!firstName || !lastName) {
    return json({ error: 'Enter your first and last name.' }, 400);
  }
  if (password.length < 8) {
    return json({ error: 'Password must be at least 8 characters.' }, 400);
  }
  // Basic email format check
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Please enter a valid email address.' }, 400);
  }
  // The Terms box (GST/HST Stage 6 step 6.3, §20 (1)): refused BEFORE anything is created. Null while the legal pages are off.
  const termsRefusal = accountDoorRefusal(body);
  if (termsRefusal) return termsRefusal;
  // The camp instructor's door only while camps are switched on (Camps Session 5 second half, from the first half's /review):
  // with the hold shut no invite page exists, so the tick is kept under the ordinary door.
  const termsDoor = termsDoorFrom(body.termsDoor, campsOpen() ? COACH_SIGNUP_DOORS : COACH_SIGNUP_DOORS.filter(d => d !== 'camp_instructor_invite'), 'coach_signup');
  // Only a well-formed request spends budget.
  const ip = clientIpFrom(req);
  if (!takeCoachSignupBudget(ip, email)) {
    console.warn(`[auth/coach-signup] rate-limited sign-up attempt ip=${ip}`);
    return json({ error: 'Too many sign-up attempts. Please wait a few minutes and try again.' }, 429);
  }
  // FieldLogicHQ staff are NOT coaches — block before createUser so a public form can't
  // create an orphaned coach account on a staff email (also guards /coaches/join + /start/team).
  if (await isPlatformAdminEmail(email)) {
    return json({ error: 'This email address cannot be used to register a team.' }, 403);
  }

  // Name parity with org signup: store the same four fields on the auth user so
  // platform-admin support views (which read display_name / full_name) and the
  // email greetings (which greet by first_name) have the coach's real name. Without
  // this a coach account had blank user_metadata while an org owner did not.
  const fullName = `${firstName} ${lastName}`.trim();
  const userMetadata = {
    first_name: firstName, last_name: lastName, full_name: fullName, display_name: fullName,
    ...(startDoor ? { start: { door: startDoor, ...(leaguePick ?? {}) } } : {}),
  };

  // ── Verify by link (production): the account waits, unconfirmed, until the person opens the email ──
  if (shouldRequireEmailVerification() && !(await inviteProvesEmail(body.inviteToken, email))) {
    if (!process.env.RESEND_API_KEY) {
      return captureAndJson(new Error('Coach sign-up verification required but RESEND_API_KEY is not configured'),
        { error: 'Email verification is not configured.' }, 500);
    }
    // An existing account answers as it always has (the callers send the person to sign in). Checked FIRST: a signup
    // link generated for an existing address would overwrite that account's password and rotate its token.
    if (await authAccountExistsForEmail(email)) return json({ error: 'email_exists' }, 409);

    const origin = resolveTrustedAppOrigin(req);
    const next = verificationReturnPath(body.next, '/coaches', startDoor);
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'signup',
      email,
      password,
      options: { data: userMetadata, redirectTo: verificationRedirect(origin, next) },
    });
    if (linkError || !linkData?.properties?.action_link) {
      if (linkError?.status === 422) return json({ error: 'email_exists' }, 409);
      await captureError(linkError ?? new Error('generateLink returned no action link'), {
        statusCode: 500,
        user: { email },
        requestContext: { operation: 'supabaseAdmin.auth.admin.generateLink(signup)', supabaseStatus: linkError?.status ?? null },
      });
      return json({ error: 'Account could not be created. Please try again.' }, 500);
    }
    if (linkData.user) await recordDoorAcceptance({ id: linkData.user.id, email }, termsDoor, body);
    await sendSignupVerificationEmail({
      // Only the tournament registration form sends a team name (`continueName`): that is a registration.
      to: email, origin, actionLink: linkData.properties.action_link, next, door: startDoor, registration: !!continueName,
      firstName, continueName: continueName || null,
    });
    return json({ ok: true, requiresEmailVerification: true, email });
  }

  // ── Instant: verification off (dev), or a live invitation already proved the inbox ──
  const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: userMetadata,
  });

  if (error) {
    // Supabase returns "User already registered" for duplicate emails
    if (
      error.message?.toLowerCase().includes('already registered') ||
      error.message?.toLowerCase().includes('already exists') ||
      error.status === 422
    ) {
      return json({ error: 'email_exists' }, 409);
    }
    // Pipe the REAL failure into the existing observability pipeline (same path org signup /
    // org create already use) so the platform-admin issue AND the production alert email carry
    // the actual cause — e.g. an auth signing-key error — instead of a generic "HTTP 500". Signup
    // is on the critical-route allowlist, so this escalates to a critical alert on first occurrence.
    // captureError never throws and, by marking the request captured, replaces withObservability's
    // generic returned-5xx fallback with this rich attribution (no double-count).
    await captureError(error, {
      statusCode: 500,
      user: { email },
      requestContext: {
        operation: 'supabaseAdmin.auth.admin.createUser',
        supabaseStatus: error.status ?? null,
        supabaseCode: (error as { code?: string }).code ?? null,
      },
    });
    return json({ error: 'Account could not be created. Please try again.' }, 500);
  }

  if (created.user) await recordDoorAcceptance({ id: created.user.id, email }, termsDoor, body);
  return json({ ok: true, requiresEmailVerification: false });
}, { route: '/api/auth/coach-signup' });
