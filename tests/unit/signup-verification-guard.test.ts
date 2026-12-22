/**
 * VERIFY EVERY SIGN-UP (owner ruling 2026-10-16; hub docs/projects/active/SIGNUP_EMAIL_VERIFICATION_HUB.html, V1–V3 as
 * recommended). Every new account proves its email by link before it is used; a live invitation emailed to the
 * address already proves it and stays instant. Closes the second sweep's third finding: an account made for someone
 * else's email collected the invitations and team claims later sent to it.
 *
 * These scans pin the one rule, the coach sign-up's order (check → verify or prove → create), the resend's safe link,
 * and that every screen handles the "check your email" answer. The route behaviour itself was proven by direct calls
 * with verification on (.probe/sv-route-probe.mjs 10/10, .probe/sv-invite-probe.mjs 3/3) and on dev with it off.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';

const at = (src: string, needle: string) => { const i = src.indexOf(needle); assert.ok(i >= 0, `found: ${needle}`); return i; };

describe('one rule', () => {
  const lib = readCode('lib/signup-verification.ts');
  it('lives in lib/signup-verification.ts: production, or the explicit switch', () => {
    assert.match(lib, /export function shouldRequireEmailVerification\(\): boolean \{\s*const explicit = process\.env\.REQUIRE_SIGNUP_EMAIL_VERIFICATION;\s*if \(explicit !== undefined\) return explicit === 'true';\s*return process\.env\.NODE_ENV === 'production';/);
  });
  it('every sign-up reads it; none keeps a copy', () => {
    for (const f of ['app/api/auth/signup/route.ts', 'app/api/auth/team-signup/route.ts', 'app/api/auth/coach-signup/route.ts', 'app/api/auth/resend-verification/route.ts', 'app/api/register/account-check/route.ts', 'app/api/register/route.ts']) {
      const src = readCode(f);
      assert.doesNotMatch(src, /function shouldRequireEmailVerification\(/, `${f} keeps no copy`);
      assert.match(src, /shouldRequireEmailVerification[,\s}][\s\S]*from '@\/lib\/signup-verification'/, `${f} imports the rule`);
    }
  });
  it('the email escapes what an anonymous form typed, and the link is wrapped against mail scanners', () => {
    // the built-in email escapes the name it greets and never carries a typed team (The first look U6: it names the
    // next step); a customised template escapes its variables itself, so it gets the raw name
    assert.match(lib, /defaultHtml: signupVerificationHtml\(\{\s*verifyUrl,\s*firstName: p\.firstName \? escapeHtml\(p\.firstName\) : undefined,\s*nextStep: verificationNextStep\(\{ door: p\.door, next: p\.next, registration: p\.registration \}\),\s*\}\),/);
    assert.match(lib, /vars: \{ verifyUrl, orgName: continueName \?\? 'your account' \},/);
    assert.match(lib, /return `\$\{origin\}\/auth\/signup-confirm\?link=\$\{encodeURIComponent\(actionLink\)\}`;/);
    assert.match(lib, /const verifyUrl = signupConfirmUrl\(p\.origin, p\.actionLink\);/);
    // a start door's step 2 first (Account-First Sign-up, 2026-10-18), else a same-site path
    assert.match(lib, /return safeNextPath\(next, door \? startDoorLinkPath\(door\) : fallback\);/);
  });
  it('every sign-up sends the verification email through the one helper (simplify 2026-10-17)', () => {
    // The tournament registration makes its account itself since Signed-in family accounts Stage 2, Part 4.
    for (const f of ['app/api/auth/signup/route.ts', 'app/api/auth/team-signup/route.ts', 'app/api/auth/coach-signup/route.ts', 'app/api/auth/resend-verification/route.ts', 'app/api/register/route.ts', 'lib/registration-account.ts']) {
      const src = readCode(f);
      assert.doesNotMatch(src, /signup-confirm\?link=/, `${f} builds no confirm link of its own`);
      assert.doesNotMatch(src, /key: 'signup_verification'/, `${f} sends no verification email of its own`);
      assert.doesNotMatch(src, /\/auth\/callback\?next=/, `${f} builds no callback URL of its own`);
      if (f !== 'lib/registration-account.ts') assert.match(src, /sendSignupVerificationEmail\(/, `${f} uses the helper`);
    }
  });
});

describe('the coach sign-up', () => {
  const route = readCode('app/api/auth/coach-signup/route.ts');
  it('verifies unless off or a live invitation addressed to this email proves the inbox — before any account is made', () => {
    const gate = at(route, 'if (shouldRequireEmailVerification() && !(await inviteProvesEmail(body.inviteToken, email))) {');
    assert.ok(gate < at(route, 'supabaseAdmin.auth.admin.createUser('), 'the instant path comes after the verify branch');
    assert.match(route, /if \(invite\) return invite\.status === 'pending' && !invite\.expired && invite\.invitedEmail\.trim\(\)\.toLowerCase\(\) === email;/);
    // Club Tier 9c: a house-league coach's invite proves the inbox on the same terms (live, unexpired, this address).
    // Board Ready Stage 7 Session 5: a camp instructor's invite proves it the same way.
    assert.match(route, /return \(await leagueCoachInviteProvesEmail\(inviteToken, email\)\) \|\| campInviteProvesEmail\(inviteToken, email\);/);
    assert.match(readCode('lib/club-camp-instructor-server.ts'), /invite\.status === 'pending' && !invite\.expired && invite\.invitedEmail === email\.trim\(\)\.toLowerCase\(\)/);
    assert.match(readCode('lib/house-league-coach-invites.ts'),
      /invite\.status === 'pending' && !invite\.expired && invite\.invitedEmail === email\.trim\(\)\.toLowerCase\(\)/);
  });
  it('answers an existing account as before, never generating a signup link over it', () => {
    assert.ok(at(route, "if (await authAccountExistsForEmail(email)) return json({ error: 'email_exists' }, 409);") < at(route, "type: 'signup',"));
  });
  it('makes the account wait and says so; the link returns to the caller’s screen', () => {
    assert.match(route, /redirectTo: verificationRedirect\(origin, next\)/);
    // A start door's link returns to that door's step 2 (Account-First Sign-up, 2026-10-18); every other caller's own screen.
    assert.match(route, /const next = verificationReturnPath\(body\.next, '\/coaches', startDoor\);/);
    assert.match(route, /return json\(\{ ok: true, requiresEmailVerification: true, email \}\);/);
  });
  it('refuses a staff address and keeps its throttle', () => {
    assert.ok(at(route, 'if (await isPlatformAdminEmail(email))') < at(route, "type: 'signup',"));
    assert.ok(at(route, 'if (!takeCoachSignupBudget(ip, email))') < at(route, "type: 'signup',"));
  });
});

describe('Send the link again', () => {
  const route = readCode('app/api/auth/resend-verification/route.ts');
  it('sends a magic link, never a new signup link (which would overwrite the waiting account’s password)', () => {
    assert.match(route, /type: 'magiclink',/);
    assert.doesNotMatch(route, /type: 'signup'/);
  });
  it('only to an account still waiting, with the same answer either way', () => {
    // A closed (banned) account is sent nothing either, with the same answer (Close my account, test 11).
    assert.match(route, /const user = await findAuthUserByEmail\(email\);\s*(\/\/[^\n]*\n\s*)?if \(!user \|\| user\.email_confirmed_at \|\| !accountIsReachable\(user\)\) return NextResponse\.json\(SENT\);/);
    assert.match(route, /if \(!shouldRequireEmailVerification\(\) \|\| await isPlatformAdminEmail\(email\)\) return NextResponse\.json\(SENT\);/);
    assert.match(route, /if \(!ipLimiter\.take\(ip\) \|\| !emailLimiter\.take\(email\) \|\| !globalLimiter\.take\('global'\)\)/);
  });
});

describe('every sign-up refuses a staff address', () => {
  for (const f of ['app/api/auth/signup/route.ts', 'app/api/auth/team-signup/route.ts']) {
    it(f, () => {
      assert.match(readCode(f), /if \(await isPlatformAdminEmail\(normalizedEmail\)\) \{\s*return NextResponse\.json\(\{ error: 'This email address cannot be used to create an account\.' \}, \{ status: 403 \}\);/);
    });
  }
});

describe('the screens', () => {
  it('every /start form: one account step that names its door, shows the block and keeps entries', () => {
    // Account-first (2026-10-18): the name moved to step 2, so the link carries the door, not the name. The full
    // shape is pinned in account-first-signup.test.ts.
    const step = readCode('app/(consumer)/start/StartDoorForm.tsx');
    assert.match(step, /startDoor: copy\.account,/);
    assert.match(step, /setPassword\(''\);\s*setVerifyEmail\(emailNorm\);/);
    assert.match(step, /<VerifyEmailSent\s+tone="start"/);
    assert.match(step, /onChangeEmail=\{\(\) => \{ setVerifyEmail\(null\); setChangingEmail\(true\); \}\}/);
    for (const [f, door] of [
      ['app/(consumer)/start/team/StartTeamForm.tsx', 'team'],
    ] as const) {
      assert.match(readCode(f), new RegExp(`<StartDoorForm door="${door}"`));
    }
    // the paid doors (On-sale pages S2) are the same one form, through their one create step
    assert.match(readCode('app/(consumer)/start/StartPaidDoorForm.tsx'), /<StartDoorForm door=\{door\}/);
  });
  it('the coach join page: returns to itself and, back from the link with nothing to choose, links the registration', () => {
    const src = readCode('app/coaches/join/page.tsx');
    assert.match(src, /next: verifyReturnPath\(\),/);
    assert.match(src, /<VerifyEmailSent\s+tone="start"/, 'the one check-your-email (The first look, rule 5)');
    assert.match(src, /&verified=1`/);
  });
  it('the join page links only on a team list that LOADED, and sends one request per visit (review 2026-10-16)', () => {
    const src = readCode('app/coaches/join/page.tsx');
    // null = the list could not load — never "no teams", or a coach with teams gets a new profile on a blip.
    assert.match(src, /if \(verifiedParam && teams !== null && !teams\.some\(isChoosableTeam\)\) \{/);
    // a re-run of the effect awaits the request already sent instead of creating a second team profile
    assert.match(src, /autoLinkRef\.current \?\?= fetch\('\/api\/coaches\/basic-teams'/);
    assert.match(src, /const linked = await autoLinkRef\.current;/);
  });
  it('the email’s click-through page follows only a link to our own Supabase project (review 2026-10-16)', () => {
    const src = readCode('app/(consumer)/auth/signup-confirm/page.tsx');
    assert.match(src, /return url\.protocol === project\.protocol && url\.host === project\.host \? url\.href : null;/);
    assert.match(src, /const link = verifyLink\(searchParams\.get\('link'\)\);/);
    assert.doesNotMatch(src, /searchParams\.get\('link'\);/, 'the raw parameter is never followed');
  });
  it('the tournament form never answers a waiting account with "wrong password" (review 2026-10-16)', () => {
    const src = readCode('components/public/RegisterContent.tsx');
    assert.match(src, /if \(signInErr === 'email_not_confirmed'\) \{\s*await registerForWaitingAccount\(emailNorm\);\s*return;/);
    assert.match(src, /if \(waitingEmail === emailNorm\) \{\s*await registerForWaitingAccount\(emailNorm\);/);
    // the three ways to reach a waiting account share one answer: the registration, whose email carries a fresh link
    // (Signed-in family accounts Stage 2, Part 4: the server makes it in the same request, so no second call)
    assert.equal([...src.matchAll(/await registerForWaitingAccount\(emailNorm\);/g)].length, 3);
    const helper = src.slice(at(src, 'const registerForWaitingAccount = async'), at(src, 'if (!signedIn && verifies) {'));
    assert.ok(at(helper, 'setWaitingEmail(emailNorm);') < at(helper, 'await postRegistration(true);'), 'remembered before the registration can fail');
    assert.doesNotMatch(helper, /requestVerificationLink\(/, 'no separate link email');
    // the check-your-email address rides on the confirmation, so it can't outlive the registration it belongs to
    assert.match(src, /email=\{confirmation\.verifyEmail\}/);
    assert.doesNotMatch(src, /setVerifyEmail|setSuccessNote/, 'no separate verify/note state');
  });
  it('the assistant-invite page sends its invitation as the proof', () => {
    assert.match(readCode('app/(consumer)/auth/accept-assistant-invite/page.tsx'), /inviteToken: token,/);
  });
  it('the tournament form: the registration goes FIRST, then the waiting account (V2); the card says check your email', () => {
    const src = readCode('components/public/RegisterContent.tsx');
    assert.match(src, /setVerifies\(data\.verifies === true\);/);
    // Signed-in family accounts Stage 2, Part 4: one post carries the account too, and /api/register makes it AFTER the
    // entry (registration-one-email.test.ts pins the server's order). The form calls the sign-up only where
    // verification is off, and there it signs in before registering.
    const branch = src.slice(at(src, 'if (!signedIn && verifies) {'), at(src, 'if (!signedIn) {'));
    assert.match(branch, /const registered = await postRegistration\(true\);/);
    assert.doesNotMatch(branch, /\/api\/auth\/coach-signup|requestVerificationLink\(/, 'no second call, so no second email');
    assert.match(src, /<VerifyEmailSent\s+tone="register"/);
    assert.equal([...src.matchAll(/new FormData\(\)/g)].length, 1, 'one registration post, shared by both paths');
  });
  it('the org sign-up shows the same block, with resend (V3)', () => {
    // Run a tournament is the shared start form since Account-First Part 2 (2026-10-19) — the block above, tone
    // "start" — and lives at /start/tournament since The first look (Ask 6); /auth/signup forwards there. The
    // account-only sign-up on that address keeps its own block, returning where it was going.
    assert.match(readCode('app/(consumer)/start/tournament/StartTournamentForm.tsx'), /<StartDoorForm door="organization"/);
    assert.match(readCode('next.config.ts'), /source: '\/auth\/signup', missing: \[\{ type: 'query', key: 'account', value: '1' \}\], destination: '\/start\/tournament'/);
    const src = readCode('app/(consumer)/auth/signup/AccountOnlySignup.tsx');
    assert.match(src, /<VerifyEmailSent\s+tone="start"/, 'the one check-your-email (The first look, rule 5)');
    assert.match(src, /resendNext=\{safeNext \?\? '\/discover'\}/);
  });
});

describe('the block', () => {
  // The resend control is its own component since Account-First Sign-up (2026-10-18), shared with sign-in.
  const src = readCode('components/auth/ResendLink.tsx');
  const css = readCode('components/auth/VerifyEmailSent.module.css');
  it('resends through the safe route, and gives way to a sentence after a send (absent beats disabled)', () => {
    assert.match(readCode('components/auth/VerifyEmailSent.tsx'), /<ResendLink\b/);
    assert.match(src, /fetch\('\/api\/auth\/resend-verification'/);
    assert.match(src, /Sent again at \{clock\}\. Check your spam folder too\./);
    assert.match(src, /formatTime\(/, 'the house clock: lowercase, with periods');
  });
  it('its controls meet the 44px tap floor', () => {
    assert.match(css, /\.resend \{[^}]*min-height: 44px;/);
    assert.match(css, /\.sentAgain \{[^}]*min-height: 44px;/);
  });
});
