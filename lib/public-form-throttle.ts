import { NextResponse } from 'next/server';
import { FixedWindowRateLimiter, clientIpFrom } from '@/lib/rate-limit';
import { trustedClientIp } from '@/lib/trusted-client-ip';

/**
 * One throttle for the PUBLIC family forms — house-league registration, the registration status
 * lookup, and rep-team tryout registration. All three are unauthenticated, all three write or read
 * personal details, and the two registration forms send an email to an address the CALLER chooses
 * (Club Tier Readiness I01 / trust-plan defect 6, 2026-09-25). Until this module none of them had
 * any limit at all.
 *
 * Budgets are sized for a registration-night rush from one shared network (a school, a community
 * centre), not for the signup route's one-workspace-per-person shape, so they are looser than
 * /api/auth/signup's. Best-effort per instance, like every limiter in `lib/rate-limit.ts`; the
 * global bucket is the spoofing-proof backstop behind the per-IP one. The three forms share the
 * buckets on purpose: it is one visitor's budget for the public forms, not three.
 */
const MINUTE = 60_000;
const ipLimiter = new FixedWindowRateLimiter(60 * MINUTE, 30);        // per source IP (spoofable → global backstop)
const globalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 150);    // ceiling across all callers
const recipientLimiter = new FixedWindowRateLimiter(60 * MINUTE, 8);  // per guardian email — caps mail to one inbox

// The invitation accept page's "type the email" check and its new-account submit send no email, so they do not spend the
// per-address mail bucket (a stranger could otherwise burn a parent's registration budget with a made-up link). They are capped
// per INVITATION instead: that is what stops a link holder guessing the invited address behind its masked form (Stage 4a S2 review).
const invitationLimiter = new FixedWindowRateLimiter(60 * MINUTE, 10);

/** The one refusal sentence every public form shows. Exported so a test can pin that no form words it differently. */
export const TOO_MANY = 'Too many attempts. Please wait a few minutes and try again.';

// The early-access lead form has buckets of its own (Stage 7 Part 8 review): it is the one public form anyone can aim at a
// stranger's address, and its traffic must never spend the family registration forms' budget.
const leadIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 30);
const leadGlobalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 150);

// The tournament Register form has buckets of its own too (Signed-in family accounts Stage 2, ask 4): same numbers and words as
// the family forms, but a coach registering a team must never spend a family's budget, nor the other way round.
const registerIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 30);
const registerGlobalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 150);
const registerRecipientLimiter = new FixedWindowRateLimiter(60 * MINUTE, 8);

/** Call first thing in the handler. Returns a 429 to send back, or null to carry on. */
export function throttlePublicForm(req: Request): NextResponse | null {
  if (!ipLimiter.take(clientIpFrom(req)) || !globalLimiter.take('global')) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/** Call first thing in the early-access lead form's handler: the same shape as `throttlePublicForm`, its own buckets. */
export function throttleLeadForm(req: Request): NextResponse | null {
  if (!leadIpLimiter.take(clientIpFrom(req)) || !leadGlobalLimiter.take('global')) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/** Call first thing in the tournament Register handler: the same shape as `throttlePublicForm`, its own buckets. */
export function throttleRegisterForm(req: Request): NextResponse | null {
  if (!registerIpLimiter.take(clientIpFrom(req)) || !registerGlobalLimiter.take('global')) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/** Call once the registrant's email is known, before anything is written or sent: at most 8 registrations an hour per address. */
export function throttleRegisterRecipient(email: string): NextResponse | null {
  if (!registerRecipientLimiter.take(email.trim().toLowerCase())) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/**
 * Call once the guardian email is validated, before anything is written or sent. A family
 * registering several children stays well inside the budget; a script mailing one stranger's
 * inbox from rotating addresses does not.
 */
export function throttlePublicFormRecipient(email: string): NextResponse | null {
  if (!recipientLimiter.take(email.trim().toLowerCase())) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/** The accept page's address check and new-account submit: at most 10 tries an hour against one invitation link. */
export function throttleInvitationAttempt(token: string): NextResponse | null {
  if (!invitationLimiter.take(token)) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

// "Email me when it opens" and "Take my address off" (Club Website Stage 9, /legal MUST 5): their own buckets, and NOT a
// 429 — a refused try answers the same `{ ok: true }` as every other, so the window never tells a stranger anything.
// Because a refusal is SILENT, the budget is the family forms' (30 an hour): a registration-night crowd on one school or
// community-centre network must not be dropped while being told it worked.
const openingEmailIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 30);
// The backstop is PER CLUB (/review 9A): a flood aimed at one club's page can't drop real sign-ups at every other club. The
// device is read from the address our own edge wrote (`trustedClientIp`), not the one a caller can declare.
const openingEmailClubLimiter = new FixedWindowRateLimiter(5 * MINUTE, 150);

/** In the two "Email me" routes, once the club is read: true when this try is over budget (the route keeps nothing, same answer). */
export function openingEmailThrottled(req: Request, orgSlug: string): boolean {
  return !openingEmailIpLimiter.take(trustedClientIp(req)) || !openingEmailClubLimiter.take(`club:${orgSlug.slice(0, 64)}`);
}

// Board Ready Stage 4 Part 2 (ruling 9): a family's file goes up the moment it is chosen, one per request, on a public
// page with no sign-in. Its own budget, so a family attaching files never spends the sign-up's (or the other way round):
// 40 files an hour from one address (three children, three file questions, a few tries each), and a ceiling across all.
const formFileIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 40);
const formFileGlobalLimiter = new FixedWindowRateLimiter(5 * MINUTE, 300);

/** The sign-up page's file upload and a document's hand-over: call first thing. Returns a 429 to send back, or null to carry on. */
export function throttleSignupFiles(req: Request): NextResponse | null {
  if (!formFileIpLimiter.take(clientIpFrom(req)) || !formFileGlobalLimiter.take('global')) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

// A sponsor's card page (Board Ready Stage 6 Part 3b, after the walk): its own buckets, so a registration-night rush on the
// family forms never refuses a sponsor who is paying, and a sponsor's polling never spends a family's budget. Each also has a
// bucket keyed on the LINK, which a caller cannot spoof the way a client-supplied forwarded address can.
const sponsorPayIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 20);
const sponsorPayLinkLimiter = new FixedWindowRateLimiter(10 * MINUTE, 30);
// "Confirming your payment" asks every two seconds for as long as the webhook is slow: roomy per minute, capped per link.
const sponsorPollIpLimiter = new FixedWindowRateLimiter(MINUTE, 40);
const sponsorPollLinkLimiter = new FixedWindowRateLimiter(10 * MINUTE, 200);

/** First thing in the sponsor link's "pay an invoice by card" POST. */
export function throttleSponsorPay(req: Request, token: string): NextResponse | null {
  // The token is a stranger's text until the link is read: bounded, so a flood of made-up ones cannot fill the limiter's keys.
  // No global bucket here (review 2026-11-24): a caller rotating forwarded addresses could drain it and refuse every real
  // sponsor. The per-link bucket is the one a caller cannot spoof; the per-address one is the courtesy.
  if (!sponsorPayIpLimiter.take(clientIpFrom(req)) || !sponsorPayLinkLimiter.take(token.slice(0, 64))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

// A family's receipt PDF (Board Ready Stage 5 Part 4 Session 4B review): a file is drawn on every request, so it has its own
// budget — per address as a courtesy, per LINK as the bucket a forwarded address cannot spoil. No global bucket (review 2026-12-02):
// a caller rotating forwarded addresses on made-up links could drain it and refuse the sign-up page's real file uploads.
const receiptIpLimiter = new FixedWindowRateLimiter(60 * MINUTE, 30);
const receiptLinkLimiter = new FixedWindowRateLimiter(10 * MINUTE, 20);

/** First thing in the family's receipt PDF download. The token is a stranger's text until read: bounded to 64 characters. */
export function throttleReceiptFile(req: Request, token: string): NextResponse | null {
  if (!receiptIpLimiter.take(clientIpFrom(req)) || !receiptLinkLimiter.take(token.slice(0, 64))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  return null;
}

/** First thing in the sponsor link's "Confirming your payment" poll. */
export function throttleSponsorPoll(req: Request, token: string): NextResponse | null {
  if (!sponsorPollIpLimiter.take(clientIpFrom(req)) || !sponsorPollLinkLimiter.take(token.slice(0, 64))) {
    return NextResponse.json({ state: 'confirming' }, { status: 429 });
  }
  return null;
}
