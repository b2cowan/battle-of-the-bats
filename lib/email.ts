import { COACHES_TOURNAMENTS_PATH } from '@/lib/coaches-portal-routes';
import type { PlanStanding } from './account-close';
import { STAFF_WORDS } from './club-camp-staff-words';
import { joinWithAnd, possessive, registrationReference } from '@/lib/utils';
import { REFUND_BLOCK_WORDS } from './online-payment-words';
import { nameList, ordinal, signupHeadline, signupToPay, type PlacedChild } from './league-signup';
import { dollarsLine } from './house-league-season';
import { methodInBrackets } from './house-league-money-words';
import { LEAGUE_PAY_WORDS, SIGNUP_LINK_WORDS } from './league-pay-words';
import { FRIEND_WORDS } from './league-friends';
import { SECOND_PARENT_WORDS } from './league-second-parent';
import { TC_MAIL } from './house-league-team-changes-words';
import { INVITE_PANEL_SLOT, INVITE_WHO_SLOT, moneyBlock } from './family-invitation-panel';
import { formatStoredDate } from './timezone';
import { STAFF_KIND_COPY, staffKindCopyFor, type StaffKind } from '@/lib/coach-capabilities';
import { INVITATION_EMAIL_WORDS as INVITE } from '@/lib/invite-only-words';
import {
  WARM_EMAIL, WARM_EMAIL_STYLE, warmPanelStyle,
  warmEmailButton, warmEmailButtonSecondary, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall,
} from '@/lib/email-envelope-warm';
import { VERIFICATION_NEXT_STEP, type VerificationNextStep } from '@/lib/verification-next-step';
import { registrationPortalPanelHtml } from './registration-email-plan';
import { htmlToText } from '@/lib/email-plain-text';
import { fromHeaderFor, type ClubEmailFacts, type FamilyMailFace } from '@/lib/email-club-identity';
import { accountNoticeFootnoteHtml } from '@/lib/family-mail-footer';
import { isLoggedKind, type EmailKind, type LoggedEmailKind, type UnloggedEmailKind } from '@/lib/email-kinds';
import { FIELDLOGICHQ_CONTACT_EMAIL } from '@/lib/fieldlogichq-contact';
import { isUndeliverableAddress } from '@/lib/email-undeliverable';
import { CLOSED_EMAIL_WORDS, CLOSED_FINAL_EMAIL_WORDS, CLOSE_REQUEST_EMAIL_WORDS } from '@/lib/account-close-words';

const RESEND_API = 'https://api.resend.com/emails';
const FROM = process.env.RESEND_FROM ?? 'FieldLogicHQ <onboarding@resend.dev>';

/**
 * The From header for one send. The verified address never changes; a family email puts the club's name in front of it
 * (lib/email-club-identity.ts familySenderName, already cleaned, so it is safe inside the quotes). The address is the part
 * of RESEND_FROM inside <>, or the whole value when it has none.
 */
const FROM_ADDRESS = (FROM.match(/<([^>]+)>/)?.[1] ?? FROM).trim();
function fromHeader(fromName?: string | null): string {
  return fromHeaderFor(FROM, fromName);
}
/**
 * The owner's own inbox, for alerts TO us (server errors, billing drift, staff changes, registrations with no contact).
 * Never shown to a customer (owner 2026-11-18): every address a person reads or replies to is
 * FIELDLOGICHQ_CONTACT_EMAIL. `tests/unit/no-owner-gmail-shown.test.ts` holds the line.
 */
const ADMIN_EMAIL = 'fieldlogichq@gmail.com';
const SITE_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

/** Escape user/organizer-authored text before interpolating into an HTML email body. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

/**
 * `id` is the mail service's number for the email; `logId` the account-email log's row (null when the kind is not
 * logged or the row could not be written). `no_answer` only when the caller set `timeoutMs` and the mail service did
 * not answer in time: the email may or may not have gone. `refused` (with `provider_error`) says the mail service's
 * answer was a definite no — a 4xx about the request itself — so nothing went; otherwise (5xx, 429, a 409 on a
 * once-only key already in flight) it may yet have gone.
 */
export type SendEmailResult = {
  status: 'sent' | 'skipped' | 'provider_error' | 'no_answer';
  id?: string;
  logId?: string | null;
  refused?: boolean;
  /** With `provider_error`: the mail service was too busy to take it (429), so nothing went. */
  throttled?: boolean;
  /** With `skipped`: the club is a preview, so nothing went (Track P, T1). (Could not tell: `provider_error`, see below.) */
  preview?: boolean;
  /** With `provider_error` from a batch: the mail service was never asked (the preview check could not be read), so nothing went. */
  notTried?: boolean;
};

/**
 * The answer a preview club's mail gets (Track P, T1), or null to send. FAIL CLOSED, but honestly: a PREVIEW is `skipped`
 * (nothing went, on purpose; callers read it as they read a demo's), and a club the sender could not check is a
 * `provider_error` (nothing went, and every caller already treats that as failed and retryable), never `skipped`, which
 * several callers count as delivered (/review 2026-11-25: a passing read failure would have dropped a real family's mail
 * and recorded it as reached). Refused before any log row. `null` is FieldLogicHQ's own mail and is never refused here, so
 * the error alerts to us keep going out (a preview is watched like any club).
 */
async function refusedForPreview(orgId: string | null): Promise<SendEmailResult | null> {
  if (!orgId) return null;
  try {
    const { isPreviewOrgId } = await import('./preview-org-server');
    return (await isPreviewOrgId(orgId)) ? { status: 'skipped', preview: true } : null;
  } catch (err) {
    console.error('[email] preview check failed, refusing the send:', err instanceof Error ? err.message : err);
    return { status: 'provider_error' };
  }
}

/** The mail service's answers that mean the request itself was refused, so nothing was sent. */
const DEFINITE_REFUSALS = new Set([400, 401, 403, 404, 422]);

export type SendEmailOptions = {
  /**
   * What kind of email this is (Support console Stage 5, owner Q8: required on every send, build-enforced by
   * tests/unit/support-console-stage5-guard.test.ts, section 2). An account or registration kind writes a row in the
   * sent-email log BEFORE the email leaves (lib/email-kinds.ts says which); every other kind writes nothing.
   */
  kind: EmailKind;
  /**
   * Where a reply goes (Club Tier Stage 3a: an allocation reminder's reply reaches the person who sent it, question 3
   * ruled 2026-09-30 — the club has no payment-instructions setting, so the coach replies to arrange payment).
   * Omitted, replies go to the From address as before.
   */
  replyTo?: string | null;
  fromName?: string | null;
  /**
   * The club this email is for, or `null` for FieldLogicHQ's own mail (an alert to us, an account email that belongs to
   * no club). REQUIRED on every send (Track P, T1): the sender refuses a preview club's mail, and refuses when it cannot
   * tell, so a send that did not say which club it is for would be the one way round that. Also the log row's club.
   */
  orgId: string | null;
  /** The person whose action sent it, and the feedback item it belongs to (logged kinds only). */
  askedBy?: string | null;
  feedbackId?: string | null;
  /** The mail service's once-only key (it remembers one for 24 hours): the same key sends at most once. */
  idempotencyKey?: string;
  /** Give up waiting for the mail service after this long and answer `no_answer`. Omitted, the send waits. */
  timeoutMs?: number;
  /** A plain-text email: pass `html` as '' and the words here. */
  text?: string;
  /** Extra mail headers: the one-click unsubscribe pair (`oneClickUnsubscribeHeaders`) on a mail that carries an unsubscribe footer. */
  headers?: Record<string, string>;
  /**
   * Repeat an earlier send's log row instead of writing a new one: a retry under the same once-only key is the same
   * email, and the mail service's callbacks name the first row's tag.
   */
  logId?: string | null;
};

export async function sendEmail(
  to: string,
  subject: string,
  html: string,
  opts: SendEmailOptions,
): Promise<SendEmailResult> {
  // A preview club sends nothing, and nothing is logged for it (Track P, T1). Before the log row, so no body is kept.
  const previewRefusal = await refusedForPreview(opts.orgId);
  if (previewRefusal) return previewRefusal;
  const log = isLoggedKind(opts.kind) ? await import('./email-log') : null;
  const logId = log
    ? opts.logId ?? await log.openSentEmailRow({ kind: opts.kind as LoggedEmailKind, to, orgId: opts.orgId, askedBy: opts.askedBy, feedbackId: opts.feedbackId })
    : null;

  // A reserved test or demo address is never handed to the mail service (lib/email-undeliverable.ts). The caller is
  // answered `sent`; the account-email log says Not sent, and the console reads the address to say it was a test one.
  if (isUndeliverableAddress(to)) {
    if (log && logId) await log.settleSentEmailRow(logId, { state: 'not_sent' });
    return { status: 'sent', logId };
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('[email] RESEND_API_KEY not set - skipping send');
    if (log && logId) await log.settleSentEmailRow(logId, { state: 'not_sent' });
    return { status: 'skipped', logId };
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
  const body = {
    from: fromHeader(opts.fromName), to, subject,
    ...(html ? { html, text: opts.text ?? htmlToText(html) } : { text: opts.text ?? '' }),
    ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    ...(opts.headers && Object.keys(opts.headers).length > 0 ? { headers: opts.headers } : {}),
    ...(log && logId ? { tags: [{ name: log.ROW_TAG, value: logId }, { name: log.DB_TAG, value: log.logDatabaseRef() }] } : {}),
  };

  let res: Response;
  try {
    res = await fetch(RESEND_API, {
      method: 'POST', headers, body: JSON.stringify(body),
      ...(opts.timeoutMs ? { signal: AbortSignal.timeout(opts.timeoutMs) } : {}),
    });
  } catch (err) {
    if (log && logId) await log.settleSentEmailRow(logId, { state: 'unconfirmed' });
    if (opts.timeoutMs) return { status: 'no_answer', logId };
    throw err;
  }
  if (!res.ok) {
    const err = await res.text();
    console.error('[email] Resend error:', err);
    const refused = DEFINITE_REFUSALS.has(res.status);
    if (log && logId) {
      if (refused) await log.settleSentEmailRow(logId, { state: 'failed' });
      else await log.settleSentEmailRow(logId, { state: 'unconfirmed' });
    }
    return { status: 'provider_error', logId, refused, ...(res.status === 429 ? { throttled: true } : {}) };
  }
  const id = await res.json().then((j: { id?: unknown }) => (typeof j?.id === 'string' ? j.id : undefined), () => undefined);
  if (log && logId && id) await log.settleSentEmailRow(logId, { resendId: id });
  return { status: 'sent', id, logId };
}

/** The provider's batch limit: one request carries up to this many separate emails (Resend's `/emails/batch`). */
export const EMAIL_BATCH_SIZE = 100;

/**
 * Up to `EMAIL_BATCH_SIZE` separate emails in ONE provider request (Club Tier Stage 7c, Put to the owner 3: a club's
 * Email families reaches hundreds of families inside the request — one email per request would meet the provider's
 * per-second limit partway through, and work after the response is not kept alive on this host). Each email is its own
 * recipient, words and Reply-To; the provider accepts or refuses the request as a whole, so the result is the batch's.
 * More than the limit is a caller's bug and throws before anything is sent.
 */
export async function sendEmailBatch(
  emails: readonly { kind: UnloggedEmailKind; to: string; subject: string; html: string; replyTo?: string | null; fromName?: string | null; headers?: Record<string, string> }[],
  /** The one club the whole batch is for (required, as on `sendEmail`): a preview's batch is refused. */
  orgId: string | null,
): Promise<SendEmailResult> {
  if (emails.length === 0) return { status: 'sent' };
  if (emails.length > EMAIL_BATCH_SIZE) throw new Error(`sendEmailBatch: ${emails.length} emails exceeds the batch limit of ${EMAIL_BATCH_SIZE}`);
  const previewRefusal = await refusedForPreview(orgId);
  // A preview check that could not be read asked nothing of the mail service: said, so a caller holding work can put it back.
  if (previewRefusal) return previewRefusal.status === 'provider_error' ? { ...previewRefusal, notTried: true } : previewRefusal;
  // Reserved addresses never reach the mail service (lib/email-undeliverable.ts); a batch of only those is "sent" without a request.
  const going = emails.filter(e => !isUndeliverableAddress(e.to));
  if (going.length === 0) return { status: 'sent' };
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn('[email] RESEND_API_KEY not set - skipping batch send');
    return { status: 'skipped' };
  }
  const request = {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(going.map(e => ({
      from: fromHeader(e.fromName), to: e.to, subject: e.subject, html: e.html, text: htmlToText(e.html),
      ...(e.replyTo ? { reply_to: e.replyTo } : {}),
      ...(e.headers && Object.keys(e.headers).length > 0 ? { headers: e.headers } : {}),
    }))),
  };
  let res = await fetch(`${RESEND_API}/batch`, request);
  if (res.status === 429) {
    // The provider's per-second limit, met by back-to-back batches: wait out what it asks (at most three seconds), once.
    const asked = Number(res.headers.get('retry-after'));
    await new Promise(r => setTimeout(r, Math.min(Number.isFinite(asked) && asked > 0 ? asked * 1000 : 1000, 3000)));
    res = await fetch(`${RESEND_API}/batch`, request);
  }
  if (!res.ok) {
    const err = await res.text();
    console.error('[email] Resend batch error:', err);
    // The same reading as `sendEmail`: a definite refusal (a 4xx about the request) or a still-too-busy 429 means nothing
    // went; anything else may yet have gone. Callers that never read these keep their behaviour.
    return { status: 'provider_error', refused: DEFINITE_REFUSALS.has(res.status), ...(res.status === 429 ? { throttled: true } : {}) };
  }
  return { status: 'sent' };
}

/** The verified sending address (the part of RESEND_FROM inside <>): the reply window shows it as the From. */
export const SENDING_ADDRESS = FROM_ADDRESS;

export { ADMIN_EMAIL, SITE_URL };

// ── Automatic coach-email preferences ───────────────────────────────────────────
// The coach-email rule (the per-type switches, the master pause, the recipient) lives in a module
// a client confirm can import too; re-exported here so every sending route keeps its import.
export { coachEmailsPaused, coachEmailEnabled, coachEmailBlock, resolveCoachRecipient, type CoachEmailType } from './coach-email-rules';

// ── Email templates ────────────────────────────────────────────────────────────

// The shared envelope: the warm one (lib/email-envelope-warm.ts), for every email. The verification and password-reset
// emails call it directly; The public face's S3a moved the rest onto it, so this is its name for the builders below.
// With a `club` (a tournament's band, Public tournament pages Ask 12: `tournamentMailFace(...).club`) the card wears it;
// with none it is byte for byte the plain card it always was.
export const wrap = (content: string, club?: ClubEmailFacts | null) => warmEmailDocument(content, club);

// A reference number or an ID is set as data (P1: the typewriter face is for the wordmark, a plan chip and real data).
// One place carries the marker, because an email template string cannot hold a comment.
// type-ok: data
const DATA_FACE = 'font-family:monospace;';

/**
 * Build the coach-portal link for an email. Carries the registrationId, which is what joins a coach to their entry: a coach
 * WITH access lands on their team; a coach WITHOUT is asked for the email they registered with and then signs in or creates
 * an account, and the registration links automatically. NEVER the coach's address (Signed-in family accounts Stage 2,
 * Part 3): a forwarded email, a screenshot or a browser history would show it, and the registrationId alone opens nothing.
 */
export function coachPortalUrl(p: { registrationId?: string; registered?: boolean }): string {
  const params = new URLSearchParams();
  if (p.registrationId) params.set('registrationId', p.registrationId);
  // A4.1: `/coaches/join` greets a just-registered coach differently (`fromReg`), so the
  // confirmation email must keep this flag when it adopts the helper — dropping it would
  // silently downgrade the welcome for the one coach who most needs it.
  if (p.registered) params.set('registered', '1');
  // A3.3: the shared constant, not string literals — a route change can't silently strand
  // the 8+ coach email templates that funnel through here.
  params.set('next', p.registrationId ? `${COACHES_TOURNAMENTS_PATH}/${p.registrationId}` : COACHES_TOURNAMENTS_PATH);
  return `${SITE_URL}/coaches/join?${params.toString()}`;
}

/**
 * A consistent, quiet footer CTA appended INSIDE coach-facing template content — NEVER in the
 * shared wrap() shell (which org/billing/auth/league/rep emails also use, so a footer
 * there would leak the coach CTA everywhere). Gives every coach email one tap back to the portal.
 */
export function coachPortalFooter(p: { registrationId?: string }): string {
  return `
    <div style="${WARM_EMAIL_STYLE.footRule}">
      <a href="${coachPortalUrl(p)}" style="${WARM_EMAIL_STYLE.textLink}font-family:${WARM_EMAIL.font};font-size:14px;line-height:1.55;">See your team's schedule, status and updates in your Coaches Portal</a>
    </div>`;
}

/**
 * Who a coach email greets: the name, or "Coach" when none is on file. An entry's coach may be empty
 * (an organizer's import with no coach column; a Premium head coach with no name — Register Your
 * Existing Team, Stage 1b), and "Hi ," or "Hi null" is worse than the role. Every builder below that
 * greets a coach goes through here, escaped: the name was typed by a member of the public.
 */
export function greetingName(name: string | null | undefined): string {
  return escapeEmailHtml(name?.trim() || 'Coach');
}

/** A details block's "Coach: …" line, left out when the entry has no coach. */
function coachLineHtml(coachName: string | null | undefined): string {
  return coachName?.trim() ? `Coach: <strong>${escapeEmailHtml(coachName.trim())}</strong><br>` : '';
}

/** What the registration confirmation and the waitlist confirmation are both built from (`/api/register`). */
type RegistrationEmailParams = {
  teamName: string;
  /** The entry's coach — the "Coach" line, left out when there is none. */
  coachName: string | null;
  /** Who the email greets and goes to: the person who registered (Stage 1b), null when they have no name. */
  registrantName: string | null;
  /** The head coach is not the person who registered: the email says where the organizer's emails go. */
  headCoachElsewhere?: boolean;
  divisionName: string; tournamentName: string;
  contactEmail?: string;
  registrationId?: string;
  /** The confirm button's address for a new coach whose account waits for its email (Stage 2, Part 4): the panel asks
   *  them to confirm instead of opening the portal (registrationPortalPanelHtml). */
  confirmUrl?: string;
};

/**
 * The confirmations' "Organizer emails … go to …" sentence (Stage 1b, C1; the words Review and the
 * portal's head-coach editor use for the same setting): said only when the person who registered is
 * not the team's head coach, since the organizer's later emails go to the head coach.
 */
function updatesGoToHtml(p: RegistrationEmailParams): string {
  if (!p.headCoachElsewhere) return '';
  const who = p.coachName?.trim()
    ? `<strong>${escapeEmailHtml(p.coachName.trim())}</strong>, your team’s head coach`
    : 'your team’s head coach';
  return `<p>Organizer emails about this registration go to ${who}. You can change that on the tournament’s page in your Coaches Portal.</p>`;
}

/** The registration emails' portal panel (lib/registration-email-plan.ts). Its "Open your Coaches Portal" carries the
 *  registrationId, so the link joins the coach to this entry on /coaches/join (coachPortalUrl). */
function registrationPanelHtml(p: RegistrationEmailParams): string {
  return registrationPortalPanelHtml({
    confirmUrl: p.confirmUrl,
    joinUrl: coachPortalUrl({ registrationId: p.registrationId, registered: true }),
  });
}

export function registrationConfirmationHtml(p: RegistrationEmailParams & {
  /** False for "Not tracked here" (lib/tournament-payments-tracked): the email says nothing about payment. */
  paymentsTracked?: boolean;
  /** True while the event takes card payments (lib/tournament-online-payments): the email promises the pay link, not "no online payments". */
  online?: boolean;
}, club?: ClubEmailFacts | null) {
  const teamName = escapeEmailHtml(p.teamName);
  const divisionName = escapeEmailHtml(p.divisionName);
  const tournamentName = escapeEmailHtml(p.tournamentName);
  const paymentSentence = p.paymentsTracked === false ? ''
    : p.online
      ? ' Once the organizer accepts your team, we’ll email you a link to pay online. You can also pay the organizer directly.'
      : ' If payment is required, the organizer will share payment instructions directly. FieldLogicHQ does not process online payments.';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">We’ve got your registration</h2>
    <p>Hi <strong>${greetingName(p.registrantName)}</strong>,</p>
    <p>Thanks for registering <strong>${teamName}</strong> for <strong>${tournamentName}</strong>! 🎉 We've got your entry for the <strong>${divisionName}</strong> division.</p>
    ${updatesGoToHtml(p)}
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Registration Details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Team: <strong>${teamName}</strong><br>
        ${coachLineHtml(p.coachName)}
        Division: <strong>${divisionName}</strong><br>
        Tournament: <strong>${tournamentName}</strong>
      </p>
    </div>
    <p>Your registration is currently <strong>pending review</strong>.${paymentSentence}</p>
    ${registrationPanelHtml(p)}
  `, club);
}

export function manualTeamRegistrationHtml(p: {
  teamName: string; coachName: string; divisionName: string; tournamentName: string;
  paymentStatus: 'pending' | 'paid';
  /** False for "Not tracked here" (lib/tournament-payments-tracked): the email says nothing about payment. */
  paymentsTracked?: boolean;
  /** True while the event takes card payments (lib/tournament-online-payments). */
  online?: boolean;
  contactEmail?: string;
  registrationId?: string;
  coachEmail?: string;
}, club?: ClubEmailFacts | null) {
  const paymentLine = p.paymentsTracked === false ? null
    : p.paymentStatus === 'paid'
      ? 'The organizer has marked your tournament fee as paid.'
      : p.online
        ? 'If payment is required, we’ll email you a link to pay online. You can also pay the organizer directly.'
        : 'If payment is required, the organizer will follow up with payment instructions.';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Team Registered</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p><strong>${escapeEmailHtml(p.teamName)}</strong> has been registered in the <strong>${escapeEmailHtml(p.divisionName)}</strong> division for <strong>${escapeEmailHtml(p.tournamentName)}</strong>.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Registration Details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Team: <strong>${escapeEmailHtml(p.teamName)}</strong><br>
        Coach: <strong>${escapeEmailHtml(p.coachName || 'Not provided')}</strong><br>
        Division: <strong>${escapeEmailHtml(p.divisionName)}</strong><br>
        Tournament: <strong>${escapeEmailHtml(p.tournamentName)}</strong>
      </p>
    </div>
    ${paymentLine ? `<p>${paymentLine}</p>` : ''}
    ${coachPortalFooter({ registrationId: p.registrationId })}
  `, club);
}

/**
 * THE INVITATION (the free tournament tier, B3 — owner 2026-10-16; /marketing's words). On an invite-only event the host
 * adds every team, and this email is how its coach learns of it and claims the team into a Coaches Portal: today's
 * "team added" email in invitation words — no "has been registered", no payment line, one button to the claim. A paid
 * event keeps `manualTeamRegistrationHtml`. Add team sends it; the record's "Resend the invitation" sends it again.
 * The subject is `INVITATION_EMAIL_WORDS.subject`. Every name is escaped: the host typed them.
 */
export function teamInvitationHtml(p: {
  teamName: string; coachName: string; divisionName: string; tournamentName: string;
  registrationId: string; coachEmail: string;
}, club?: ClubEmailFacts | null) {
  const teamName = escapeEmailHtml(p.teamName);
  const divisionName = escapeEmailHtml(p.divisionName);
  const tournamentName = escapeEmailHtml(p.tournamentName);
  const claimUrl = coachPortalUrl({ registrationId: p.registrationId });
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${INVITE.heading}</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>${INVITE.body(`<strong>${tournamentName}</strong>`, `<strong>${teamName}</strong>`, `<strong>${divisionName}</strong>`)}</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">${INVITE.detailsHeading}</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Team: <strong>${teamName}</strong><br>
        ${coachLineHtml(p.coachName)}
        Division: <strong>${divisionName}</strong><br>
        Tournament: <strong>${tournamentName}</strong>
      </p>
    </div>
    <div style="${warmPanelStyle('olive')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">${INVITE.claimHeading}</p>
      <p style="margin:0 0 1rem;color:${WARM_EMAIL.ink};line-height:1.6;">${INVITE.claimBody}</p>
      ${warmEmailButton(INVITE.button, claimUrl)}
    </div>
  `, club);
}

export function adminNotificationHtml(p: {
  teamName: string;
  /** The entry's coach — left out when there is none. */
  coachName: string | null;
  /** "Contact": where the organizer's emails to this team go (the head coach's, else the registration email). */
  contactEmail: string;
  /** Set when someone other than the coach registered (Stage 1b): who pressed Submit. */
  registeredBy?: { name: string | null; email: string } | null;
  divisionName: string; tournamentName: string;
  /** The tournament's own club and id — the button opens THAT club's registrations, never a guessed one. */
  orgSlug: string; tournamentId: string;
}) {
  const adminUrl = `${SITE_URL}/${p.orgSlug}/admin/tournaments/registrations?tournamentId=${encodeURIComponent(p.tournamentId)}`;
  const email = escapeEmailHtml(p.contactEmail);
  const by = p.registeredBy;
  const byEmail = by ? escapeEmailHtml(by.email) : '';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">📋 New Team Registration</h2>
    <p>A new team has registered for <strong>${escapeEmailHtml(p.tournamentName)}</strong>:</p>
    <div style="${warmPanelStyle('secondary', { margin: '1rem 0' })}">
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Team: <strong>${escapeEmailHtml(p.teamName)}</strong><br>
        ${coachLineHtml(p.coachName)}
        Division: <strong>${escapeEmailHtml(p.divisionName)}</strong><br>
        Contact: <a href="mailto:${email}" style="color:${WARM_EMAIL.olive};">${email}</a>
        ${by ? `<br>Registered by: ${by.name?.trim() ? `<strong>${escapeEmailHtml(by.name.trim())}</strong>, ` : ''}<a href="mailto:${byEmail}" style="color:${WARM_EMAIL.olive};">${byEmail}</a>` : ''}
      </p>
    </div>
    ${warmEmailButton('Review in Admin Panel', adminUrl)}
  `);
}

/** PostgREST numerics arrive as strings — coerce to a finite number (0 fallback). */
function feeNum(v: number | string | null | undefined): number {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function feeMoney(amount: number): string {
  return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 2 }).format(amount);
}

function feeDueLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = dateOnly ? new Date(value + 'T00:00:00') : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
}

type AcceptanceFeeSchedule = {
  depositAmount: number | string | null;
  depositDueDate: string | null;
  totalFeeAmount: number | string | null;
  totalFeeDueDate: string | null;
};

/**
 * Build the "Amount due" line for the acceptance email — what a freshly-accepted (unpaid) team owes:
 * the deposit first (if there is one), else the full fee, with its due date. Division fee overrides
 * apply in division fee-mode. Returns undefined when there's no fee schedule (free event). Pure (no
 * payment state) — callers skip it for an already-paid team.
 */
export function acceptanceFeeLine(input: {
  feeMode: string | null;
  tournament: AcceptanceFeeSchedule | null;
  division: AcceptanceFeeSchedule | null;
}): string | undefined {
  const useDivision = input.feeMode === 'division' && feeNum(input.division?.totalFeeAmount) > 0;
  const src = useDivision ? input.division : input.tournament;
  if (!src) return undefined;
  const deposit = feeNum(src.depositAmount);
  const total = feeNum(src.totalFeeAmount);
  if (total <= 0 && deposit <= 0) return undefined;
  // Deposit phase: a partial deposit is owed first, with the full fee shown for context.
  if (deposit > 0 && deposit < total) {
    const due = feeDueLabel(src.depositDueDate);
    return `${feeMoney(deposit)} deposit${due ? ` due by ${due}` : ''} (${feeMoney(total)} total)`;
  }
  const owe = total > 0 ? total : deposit;
  const due = feeDueLabel(src.totalFeeDueDate ?? src.depositDueDate);
  return `${feeMoney(owe)}${due ? ` due by ${due}` : ''}`;
}

export function acceptanceHtml(p: {
  teamName: string; coachName: string; divisionName: string; tournamentName: string; teamId: string;
  contactEmail?: string;
  dashboardUrl?: string;
  coachEmail?: string;
  /** Organizer-authored "how to pay" text (from tournament settings). Shown verbatim when set. */
  paymentInstructions?: string;
  /** Pre-formatted "amount due" line (build with acceptanceFeeLine). Shown above the instructions. */
  feeLine?: string;
  /** False for "Not tracked here" (lib/tournament-payments-tracked): no Payment panel — no amount, no how-to-pay,
   *  no "if payment is required" — only the organizer contact, on its own line. */
  paymentsTracked?: boolean;
  /** Club Tier Stage 12a: the team's pay link while the club takes payments online. Absent → today's email exactly. */
  payUrl?: string | null;
}, club?: ClubEmailFacts | null) {
  // Claim-aware portal link: carries the registration (teamId) so the coach lands on this team
  // (or creates an account and it links). dashboardUrl override kept for back-compat.
  const dashboardUrl = p.dashboardUrl ?? coachPortalUrl({ registrationId: p.teamId });
  // No contact (the organizer shows none to coaches and has no public contact) → no "Questions?" line: never our own
  // support address, which would have coaches write to us about someone else's tournament (owner, Part 3, 2026-11-29).
  const questions = p.contactEmail?.trim()
    ? `Questions? Contact <a href="mailto:${escapeEmailHtml(p.contactEmail.trim())}" style="color:${WARM_EMAIL.olive};">${escapeEmailHtml(p.contactEmail.trim())}</a>.`
    : '';
  const instructions = p.paymentInstructions?.trim();
  const paymentBody = instructions
    ? escapeHtml(instructions)
    : 'If payment is required, the tournament organizer will follow up with instructions for paying outside FieldLogicHQ.';
  // Online (copy §11): a line under the amount, the organizer's text under "Other ways to pay", and Pay now as the
  // primary button. Today's fallback sentence goes: it would be false beside a Pay button.
  const online = p.payUrl ? `
      <p style="margin:0 0 0.75rem;color:${WARM_EMAIL.ink};">${instructions ? 'Pay online, or pay another way below.' : 'Pay online.'}</p>
      ${instructions ? `<p style="${WARM_EMAIL_STYLE.panelLabel}">Other ways to pay</p><p style="margin:0 0 0.75rem;color:${WARM_EMAIL.ink};">${escapeHtml(instructions)}</p>` : ''}` : '';
  // One lime per email (Public tournament pages, Ask 12, ask 11): with Pay now the dashboard is the quiet second button.
  const payNow = p.paymentsTracked !== false ? p.payUrl : null;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">🎉 Team Accepted!</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>Great news! <strong>${escapeEmailHtml(p.teamName)}</strong> has been accepted into the <strong>${escapeEmailHtml(p.divisionName)}</strong> division for <strong>${escapeEmailHtml(p.tournamentName)}</strong>.</p>
    ${p.paymentsTracked === false ? (questions ? `
    <p style="margin:1.5rem 0;color:${WARM_EMAIL.secondary};font-size:0.85rem;">${questions}</p>` : '') : `
    <div style="${warmPanelStyle('secondary', { padding: '1.5rem' })}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Payment</p>
      ${p.feeLine ? `<p style="margin:0 0 0.75rem;color:${WARM_EMAIL.ink};font-size:0.98rem;"><strong>Amount due:</strong> ${p.feeLine}</p>` : ''}
      ${p.payUrl ? online : `<p style="margin:0 0 0.75rem;color:${WARM_EMAIL.ink};">${paymentBody}</p>`}
      ${questions ? `<p style="margin:1rem 0 0;color:${WARM_EMAIL.secondary};font-size:0.85rem;">${questions}</p>` : ''}
    </div>`}
    ${payNow ? warmEmailButton('Pay now', payNow) : ''}
    ${(payNow ? warmEmailButtonSecondary : warmEmailButton)('View Your Registration Dashboard', dashboardUrl)}
  `, club);
}

export function waitlistConfirmationHtml(p: RegistrationEmailParams, club?: ClubEmailFacts | null) {
  const teamName = escapeEmailHtml(p.teamName);
  const divisionName = escapeEmailHtml(p.divisionName);
  const tournamentName = escapeEmailHtml(p.tournamentName);
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You're on the Waitlist</h2>
    <p>Hi <strong>${greetingName(p.registrantName)}</strong>,</p>
    <p>Thanks for registering <strong>${teamName}</strong> for the <strong>${divisionName}</strong> division of <strong>${tournamentName}</strong>.</p>
    ${updatesGoToHtml(p)}
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Waitlist Status</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Team: <strong>${teamName}</strong><br>
        ${coachLineHtml(p.coachName)}
        Division: <strong>${divisionName}</strong><br>
        Tournament: <strong>${tournamentName}</strong>
      </p>
    </div>
    <p>The <strong>${divisionName}</strong> division is currently full. Your team has been added to the waitlist and you will be notified by email if a spot becomes available.</p>
    ${p.confirmUrl ? registrationPanelHtml(p) : coachPortalFooter({ registrationId: p.registrationId })}
  `, club);
}

export function rejectionHtml(p: {
  teamName: string; coachName: string; divisionName: string; tournamentName: string;
  contactEmail?: string;
}, club?: ClubEmailFacts | null) {
  // No contact → no "Contact the organizer" button (never our own support address; owner, Part 3, 2026-11-29).
  const contact = p.contactEmail?.trim() ? escapeEmailHtml(p.contactEmail.trim()) : null;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Registration Update</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>Thank you for your interest in <strong>${escapeEmailHtml(p.tournamentName)}</strong>. Unfortunately, we are unable to accommodate <strong>${escapeEmailHtml(p.teamName)}</strong> in the <strong>${escapeEmailHtml(p.divisionName)}</strong> division at this time.</p>
    <p>${contact
    ? "This may be due to division capacity or eligibility requirements. If you'd like to be considered for another division or a future event, reach out — many organizers run more than one tournament a season."
    // Nobody to reach out to (/marketing 2026-11-29): the request goes, the hope stays.
    : 'This may be due to division capacity or eligibility requirements. Many organizers run more than one tournament a season, so another division or a future event may still be an option.'}</p>
    ${contact ? warmEmailButton('Contact the organizer', `mailto:${contact}`) : ''}
  `, club);
}

export function paymentConfirmationHtml(p: {
  teamName: string; coachName: string; divisionName: string; tournamentName: string;
  contactEmail?: string;
  teamId?: string;
  coachEmail?: string;
}, club?: ClubEmailFacts | null) {
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Payment Recorded</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>The tournament organizer has recorded payment for <strong>${escapeEmailHtml(p.teamName)}</strong>. Your registration for the <strong>${escapeEmailHtml(p.divisionName)}</strong> division of <strong>${escapeEmailHtml(p.tournamentName)}</strong> is now marked <strong>paid</strong>.</p>
    <p>Stay tuned for schedule announcements — good luck this season!</p>
    ${coachPortalFooter({ registrationId: p.teamId })}
  `, club);
}

/** "a scorekeeper" / "an admin" — the invite mails said "as a admin". */
function withArticle(noun: string): string {
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}

function escapeEmailHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Every string field of a builder's params, HTML-escaped; numbers pass through. For the builders
 * whose every field is family- or organizer-typed text — the house-league and tryout emails, which
 * a PUBLIC form triggers with names the submitter chose and sends to an address the submitter chose
 * (trust-plan defect 6 / Club Tier Readiness I01, 2026-09-25). Escape once at the top so no single
 * interpolation can be missed; `tests/unit/league-season-scope-guard.test.ts` pins every such
 * builder to it.
 */
function escapeEmailFields<T extends object>(p: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) out[k] = typeof v === 'string' ? escapeEmailHtml(v) : v;
  return out as T;
}

/**
 * Organizer announcement broadcast (Communications → email channel). Wraps the organizer's
 * plain-text title + body in the FieldLogicHQ shell with a contact line and a portal link, so a
 * coach gets a branded, actionable email instead of a raw, unstyled, link-less blob. The body is
 * ESCAPED (organizer-authored free text) then split into paragraphs — never injected as raw HTML.
 */
export function announcementHtml(p: {
  title: string;
  body: string;
  tournamentName: string;
  contactEmail?: string;
  /** Recipient address — pre-fills the portal claim link (generic tournaments list, no per-team id). */
  coachEmail?: string;
}, club?: ClubEmailFacts | null) {
  const bodyHtml = escapeEmailHtml(p.body)
    .split('\n')
    .map(line => (line.trim() ? `<p style="margin:0 0 0.75rem;line-height:1.7;color:${WARM_EMAIL.ink};">${line}</p>` : ''))
    .join('');
  return wrap(`
    <p style="${WARM_EMAIL_STYLE.eyebrow}">Announcement &middot; ${escapeEmailHtml(p.tournamentName)}</p>
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.35rem;margin:0 0 1.25rem;">${escapeEmailHtml(p.title)}</h2>
    ${bodyHtml}
    ${p.contactEmail ? `<p style="color:${WARM_EMAIL.secondary};font-size:0.85rem;margin-top:1.5rem;">Questions? Contact <a href="mailto:${escapeEmailHtml(p.contactEmail)}" style="color:${WARM_EMAIL.olive};">${escapeEmailHtml(p.contactEmail)}</a></p>` : ''}
    ${coachPortalFooter({})}
  `, club);
}

export function paymentReminderHtml(p: {
  teamName: string;
  coachName: string;
  divisionName: string;
  tournamentName: string;
  amountDue: string;
  dueDate?: string | null;
  paymentInstructions: string;
  contactEmail?: string;
  registrationId?: string;
  coachEmail?: string;
  /** Club Tier Stage 12a: the team's pay link while the club takes payments online. Absent → today's email exactly. */
  payUrl?: string | null;
  /** Something is already paid: the button says "Pay the balance", else "Pay now". */
  paidSome?: boolean;
  /** Board Ready leftover 6: the club takes cards but has this team's link stopped. No button, and the foot never says
   *  "does not process tournament payments online" (untrue here): it keeps the online foot's sentence. */
  payStopped?: boolean;
}, club?: ClubEmailFacts | null) {
  const instructions = escapeEmailHtml(p.paymentInstructions)
    .split('\n')
    .map(line => line.trim() ? `<p style="margin:0 0 0.75rem;line-height:1.6;">${line}</p>` : '<br>')
    .join('');

  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Tournament Payment Reminder</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>This is a friendly reminder that payment is still outstanding for <strong>${escapeEmailHtml(p.teamName)}</strong> in the <strong>${escapeEmailHtml(p.divisionName)}</strong> division of <strong>${escapeEmailHtml(p.tournamentName)}</strong>.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Payment Details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Amount due: <strong>${escapeEmailHtml(p.amountDue)}</strong><br>
        ${p.dueDate ? `Due date: <strong>${escapeEmailHtml(p.dueDate)}</strong><br>` : ''}
        Team: <strong>${escapeEmailHtml(p.teamName)}</strong><br>
        Division: <strong>${escapeEmailHtml(p.divisionName)}</strong>
      </p>
    </div>
    ${p.payUrl ? warmEmailButton(p.paidSome ? 'Pay the balance' : 'Pay now', p.payUrl) : ''}
    <div style="color:${WARM_EMAIL.ink};">${instructions}</div>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.86rem;">${p.payUrl || p.payStopped
      ? 'Paid by another way already? Tell the organizer and they’ll update your record.'
      : 'FieldLogicHQ records payment status for the organizer but does not process tournament payments online.'}</p>
    ${coachPortalFooter({ registrationId: p.registrationId })}
  `, club);
}

export function basicCoachTeamWelcomeHtml(p: {
  teamName: string;
  coachName?: string | null;
  teamUrl: string;
}) {
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your team home is ready</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p><strong>${escapeEmailHtml(p.teamName)}</strong> now has a free FieldLogicHQ team home.</p>
    <div style="${warmPanelStyle('olive')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Start with the basics</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Build your roster<br>
        Add practices and games<br>
        Track manual team fees<br>
        Send announcements to roster contacts
      </p>
    </div>
    ${warmEmailButton('Open Team Home', escapeEmailHtml(p.teamUrl))}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.86rem;margin-top:1.5rem;">Advanced tools like lineups, attendance, documents, budget, and dues automation can be requested from your team home.</p>
  `);
}

/**
 * Welcome email sent once when a coach's Premium Coaches Portal workspace is first provisioned.
 * Confirms the upgrade, names what's now unlocked, and links into the portal. Naming canon: the
 * product is the "Coaches Portal"; the paid tier is "Premium Coaches Portal".
 */
export function teamWorkspaceWelcomeHtml(p: {
  teamName: string;
  coachName?: string | null;
  portalUrl: string;
}) {
  const closingLine = `<p style="color:${WARM_EMAIL.secondary};font-size:0.86rem;margin-top:1.5rem;">You can manage or cancel your subscription anytime from your portal billing settings.</p>`;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Welcome to the Premium Coaches Portal 🎉</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>Your <strong>Premium Coaches Portal</strong> is ready for <strong>${escapeEmailHtml(p.teamName)}</strong>, with the full season toolkit.</p>
    <div style="${warmPanelStyle('olive')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">What's included now</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Player positions, attendance &amp; game-day lineups<br>
        Recurring events &amp; calendar sync<br>
        Dues schedules, reminders &amp; a season budget<br>
        Documents for waivers and team forms
      </p>
    </div>
    ${warmEmailButton('Open your Coaches Portal', escapeEmailHtml(p.portalUrl))}
    ${closingLine}
  `);
}

export function coachAccessReminderHtml(p: {
  teamName: string;
  coachName: string;
  tournamentName: string;
  joinUrl: string;
  loginUrl: string;
  /**
   * Set when the nudge comes from the dashboard's chat-adoption panel — the organizer is chasing
   * this coach specifically so they can reach the group chat, so the email says a room is waiting.
   * Off by default: the single-team resend-access flow uses the same template on events that may
   * have no chat at all, and must not promise one.
   */
  mentionsChat?: boolean;
}, club?: ClubEmailFacts | null) {
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your Registration Dashboard</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>Here's your access link for <strong>${escapeEmailHtml(p.teamName)}</strong> in <strong>${escapeEmailHtml(p.tournamentName)}</strong>. Your dashboard shows your registration status, game schedule, and any announcements from the organizer.</p>
    ${p.mentionsChat ? `<p>The organizer has also opened a group chat for this event's coaches — you'll join it automatically once you're signed in.</p>` : ''}
    ${warmEmailButton('Create Account &amp; View Dashboard', escapeEmailHtml(p.joinUrl))}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.85rem;">Already have an account? <a href="${escapeEmailHtml(p.loginUrl)}" style="color:${WARM_EMAIL.olive};">Sign in instead →</a></p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you did not register for this tournament, you can ignore this email.</p>
  `, club);
}

export function tournamentResultsFinalizedHtml(p: {
  tournamentName: string;
  coachName: string;
  resultsUrl: string;
  scheduleUrl: string;
  teamsUrl: string;
  contactEmail?: string;
  /** Coach-portal claim footer (Phase 5m) — carries the registration + claim-key email. */
  registrationId?: string;
  coachEmail?: string;
}, club?: ClubEmailFacts | null) {
  // ⚠ NO FIELDLOGICHQ PROMOTION IN HERE (owner 2026-11-28, Ask 12's ask 9; /legal CASL_TOURNAMENT_EMAIL_LOOK.md finding 2).
  // This goes to the organizer's team contacts, whose addresses we hold only as the organizer's service provider. It
  // carried "Keep this team going… Explore the Coaches Portal" and "Running your own tournament? See how FieldLogicHQ
  // helps organizers…": a promotional email with no unsubscribe, against the Data Terms ("never use it to advertise")
  // and the Privacy Policy. The results links and the coach portal footer (the coach's own team) are service links.
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">That's a wrap — final results are in 🎉</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>The organizer has finalized results for <strong>${escapeEmailHtml(p.tournamentName)}</strong>. See where your team landed, then relive the weekend from the public tournament site.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">See how it finished</p>
      <p style="margin:0;line-height:1.9;">
        <a href="${escapeEmailHtml(p.resultsUrl)}" style="color:${WARM_EMAIL.olive};font-weight:700;">View final standings</a><br>
        <a href="${escapeEmailHtml(p.scheduleUrl)}" style="color:${WARM_EMAIL.olive};">View scores &amp; schedule</a><br>
        <a href="${escapeEmailHtml(p.teamsUrl)}" style="color:${WARM_EMAIL.olive};">View teams</a>
      </p>
    </div>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.88rem;">Thanks for being part of the tournament.</p>
    ${coachPortalFooter({ registrationId: p.registrationId })}
  `, club);
}

/**
 * Game-day reminder (free-tier Coaches Phase 5m). TRANSACTIONAL — sent via
 * `sendMarketingEmail({ skipOptOutCheck: true })` so the organizer's marketing opt-out can't
 * suppress a coach knowing when/where to show up. Scheduled at schedule-publish time via Resend
 * `scheduled_at` for the evening before the team's first game; cancelled if the team is withdrawn
 * or rejected. The opponent is honesty-gated by the caller (only passed when matchups are public).
 */
export function gameDayReminderHtml(p: {
  teamName: string;
  coachName: string;
  tournamentName: string;
  firstGameLabel: string;
  location?: string | null;
  opponentName?: string | null;
  portalUrl: string;
  contactEmail?: string;
  /** False for "Not tracked here" (lib/tournament-payments-tracked): the gate confirms the roster only. */
  paymentsTracked?: boolean;
}, club?: ClubEmailFacts | null) {
  const detailRows = [
    `When: <strong>${escapeEmailHtml(p.firstGameLabel)}</strong>`,
    p.opponentName ? `Opponent: <strong>${escapeEmailHtml(p.opponentName)}</strong>` : null,
    p.location ? `Where: <strong>${escapeEmailHtml(p.location)}</strong>` : null,
  ].filter(Boolean).join('<br>');
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${escapeEmailHtml(p.teamName)} plays soon</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>Your first game at <strong>${escapeEmailHtml(p.tournamentName)}</strong> is coming up. Here's what to know.</p>
    <div style="${warmPanelStyle('olive')}">
      <p style="margin:0;line-height:1.9;color:${WARM_EMAIL.ink};">${detailRows}</p>
    </div>
    <p style="color:${WARM_EMAIL.ink};font-size:0.9rem;line-height:1.6;">Plan to check in with the organizer when you arrive — they'll confirm your roster${p.paymentsTracked === false ? '' : ' and payment'} at the gate.</p>
    ${warmEmailButton('Open your team in the Coaches Portal', escapeEmailHtml(p.portalUrl))}
    ${p.contactEmail ? `<p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">Questions? <a href="mailto:${escapeEmailHtml(p.contactEmail)}" style="color:${WARM_EMAIL.olive};">${escapeEmailHtml(p.contactEmail)}</a></p>` : ''}
  `, club);
}

// ── House League registration emails ──────────────────────────────────────────

/**
 * A family notice (a registration email, the tryout receipt) wearing the club (The public face, warm: S3b): the band, a
 * footnote that says why it was sent and where a reply goes, the platform line. With no `face` it is exactly the plain
 * `wrap()` document the builder always produced. `reason` completes "Sent by {club} because …" and is raw text.
 */
function familyNotice(content: string, face: FamilyMailFace | null | undefined, reason: string): string {
  if (!face) return wrap(content);
  return warmEmailDocument(
    `${content}
${accountNoticeFootnoteHtml({ clubName: face.club.name, reason, replyLine: face.replyLine })}`,
    face.club,
  );
}

/** One child in the sign-up email (Club Tier 9b-1, Part 6): what happened to them and what they pay. */
export type SignupMailChild = PlacedChild;


/** A house-league family can pay this email's amount by card (Club Tier Stage 12b): whether the family pays the
 *  processing fee (then the email says it is shown before paying). Absent = the club is not taking card payments, and
 *  the money panel is today's, word for word (A6). The link itself is the email's one "Your sign-up" button. */
export interface LeagueMailPay { familyPaysFee: boolean }

/** The how-to-pay block (copy §10): the total, the club's own words (escaped), "payable separately". While the club
 *  takes card payments (12b copy §3): "Pay online by card", the fee line, and the club's words as the OTHER way to pay —
 *  "payable separately" goes, since beside the button it would read as "not here". The button is `signupButton`. */
function payBlock(toPay: number, howToPay: string | null, clubName: string, online?: LeagueMailPay | null): string {
  if (toPay <= 0) return '';
  if (online) {
    const M = LEAGUE_PAY_WORDS.mail;
    return `<div style="${warmPanelStyle('olive')}">
      <p style="margin:0;color:${WARM_EMAIL.ink};"><strong>To pay: ${dollarsLine(toPay)}.</strong></p>
      <p style="margin:0.4rem 0 0;color:${WARM_EMAIL.ink};">${howToPay ? M.payLine : M.payLineOnly}</p>
      ${online.familyPaysFee ? `<p style="margin:0.4rem 0 0;color:${WARM_EMAIL.secondary};font-size:0.9rem;">${M.feeShown}</p>` : ''}
      ${howToPay ? `<p style="margin:0.75rem 0 0;color:${WARM_EMAIL.ink};"><strong>${M.otherWaysLabel}</strong></p>
      <p style="margin:0.25rem 0 0;color:${WARM_EMAIL.ink};">${escapeEmailHtml(howToPay)}</p>` : ''}
    </div>`;
  }
  const how = howToPay
    ? `<p style="margin:0.4rem 0 0;color:${WARM_EMAIL.ink};">${escapeEmailHtml(howToPay)}</p>`
    : `<p style="margin:0.4rem 0 0;color:${WARM_EMAIL.ink};">${escapeEmailHtml(clubName)} will tell you how to pay.</p>`;
  return `<div style="${warmPanelStyle('olive')}">
      <p style="margin:0;color:${WARM_EMAIL.ink};"><strong>To pay: ${dollarsLine(toPay)}.</strong></p>
      ${how}
      <p style="margin:0.4rem 0 0;color:${WARM_EMAIL.secondary};font-size:0.9rem;">Payable separately to ${escapeEmailHtml(clubName)}.</p>
    </div>`;
}

/**
 * A house-league family email's ONE link (Signed-in family accounts Stage 1, asks 2 and 3; drawing tab 5): the "Your
 * sign-up" button, carrying the signed link. The sender decides whether this email carries it (the sign-up confirmation
 * always; every later email only while money is owed; the club's own "Email families" while the sign-up has something to do
 * on the season's form, lib/club-form-email-links.ts); no link, no button.
 */
export function signupButton(url: string | null | undefined): string {
  return url ? warmEmailButton(SIGNUP_LINK_WORDS.mail.button, escapeEmailHtml(url)) : '';
}

/**
 * The money link in the placement and moved emails, which can also carry the app invitation's big button. Built in both
 * shapes; the slot fill keeps the button (no invitation button) or the line under the panel (see MONEY_OPEN). It sits AFTER
 * the panel slot: the team is the news, the app is the next step, the money is the reminder.
 */
function signupBlock(url: string | null | undefined): string {
  if (!url) return '';
  const M = SIGNUP_LINK_WORDS.mail;
  const line = `<p style="margin:0 0 1rem;color:${WARM_EMAIL.ink};">${M.owedLine} <a href="${escapeEmailHtml(url)}" style="${WARM_EMAIL_STYLE.textLink}">${M.owedLink}</a></p>`;
  return moneyBlock(signupButton(url), line);
}

/** The reference, to quote to the club (drawing tab 5). It opens nothing: the email's one link is `signupButton`. */
function refBlock(reference: string): string {
  return `<p style="margin:0.75rem 0 0;color:${WARM_EMAIL.secondary};font-size:0.9rem;">${SIGNUP_LINK_WORDS.mail.reference(`<strong style="${DATA_FACE}">${escapeEmailHtml(reference)}</strong>`)}</p>`;
}

/**
 * ONE EMAIL PER SIGN-UP (Club Tier 9b-1, Part 6; owner Q5, 9b·12; copy §10.1–§10.4): every child with their outcome and price,
 * the total for the accepted ones, the club's how-to-pay words once a child is accepted, the reference and the way back.
 * "Accepted", never "Approved". A received child's price says "once accepted"; a waitlisted child pays nothing unless a spot
 * opens. All family-typed fields are escaped.
 */
export function leagueSignupHtml(input: {
  guardianFirstName: string;
  seasonName: string;
  clubName: string;
  reference: string;
  /** The club's own how-to-pay words (shown only once a child is accepted). */
  howToPay: string | null;
  /** The family's "Your sign-up" link: the confirmation ALWAYS carries it (ask 3), owed or not. Null when no link can be
   *  signed here. */
  signupUrl: string | null;
  children: SignupMailChild[];
  face?: FamilyMailFace | null;
  /** 12b: card payment's words, while the club takes card payments. */
  online?: LeagueMailPay | null;
  /** Signed-in family accounts Stage 3: the second parent's copy. Greets "Hi," (no name is asked) and opens with this
   *  "who added you" line (lib/league-second-parent.ts, escaped here). Absent = the first parent's email, unchanged. */
  secondParentLine?: string | null;
}) {
  const p = escapeEmailFields(input);
  const kids = input.children;
  const greeting = p.secondParentLine
    ? `<p>${escapeEmailHtml(SECOND_PARENT_WORDS.greeting)}</p>\n    <p>${p.secondParentLine}</p>`
    : `<p>Hi <strong>${p.guardianFirstName}</strong>,</p>`;
  const first = (c: SignupMailChild) => escapeEmailHtml(c.firstName);
  const full = (c: SignupMailChild) => escapeEmailHtml(`${c.firstName} ${c.lastName}`);
  const accepted = kids.filter(c => c.status === 'active');
  const received = kids.filter(c => c.status === 'pending_review');
  const waiting = kids.filter(c => c.status === 'waitlisted');
  const toPay = signupToPay(kids);
  const free = kids.every(c => (c.fee ?? 0) === 0);

  let lead: string;
  if (waiting.length === kids.length) {
    lead = kids.length === 1
      ? `<strong>${full(kids[0])}</strong> is on the waitlist for <strong>${escapeEmailHtml(kids[0].divisionName)}</strong>, ${ordinal(kids[0].waitlistPosition ?? 1)} in line. The division is full right now.`
      : `${escapeEmailHtml(nameList(kids.map(c => c.firstName)))} are on the waitlist for <strong>${p.seasonName}</strong>.`;
  } else if (received.length === kids.length) {
    lead = 'The club will review it and email you as each child is accepted. Nothing is due until then.';
  } else if (accepted.length === kids.length) {
    lead = kids.length === 1
      ? `<strong>${possessive(full(kids[0]))}</strong> registration for <strong>${p.seasonName}</strong> is accepted.`
      : `Your sign-up for <strong>${p.seasonName}</strong> is accepted for ${escapeEmailHtml(nameList(kids.map(c => c.firstName)))}.`;
  } else {
    const done = accepted.length
      ? `${escapeEmailHtml(nameList(accepted.map(c => c.firstName)))} ${accepted.length === 1 ? 'is' : 'are'} accepted.`
      : `${escapeEmailHtml(nameList(received.map(c => c.firstName)))} ${received.length === 1 ? 'is' : 'are'} received and waiting for the club’s review.`;
    const wait = waiting.map(c => `${first(c)} is on the waitlist for ${escapeEmailHtml(c.divisionName)}, ${ordinal(c.waitlistPosition ?? 1)} in line.`).join(' ');
    lead = `${done} ${wait}`;
  }

  const rows = kids.map(c => {
    const price = c.fee == null ? '' : ` · ${dollarsLine(c.fee)}`;
    const tail = c.status === 'waitlisted' ? ` · ${ordinal(c.waitlistPosition ?? 1)} on the waitlist`
      : c.status === 'pending_review' ? `${price}${c.fee ? ' once accepted' : ''}`
      : price;
    return `<strong>${full(c)}</strong> · ${escapeEmailHtml(c.divisionName)}${tail}`;
  }).join('<br>');
  const panelLabel = waiting.length === kids.length ? 'Waitlist' : 'Registration details';

  const waitNote = waiting.length && waiting.length < kids.length
    ? `<p>${escapeEmailHtml(nameList(waiting.map(c => c.firstName)))} ${waiting.length === 1 ? 'pays' : 'pay'} nothing unless a spot opens. We’ll email you if one does.</p>` : '';
  const allWaitNote = waiting.length === kids.length ? '<p>You pay nothing unless a spot opens. We’ll email you if one does.</p>' : '';
  const freeNote = accepted.length && free ? '<p>There is nothing to pay: this season is free.</p>' : '';
  // Board Ready Stage 1 (A10): each child's friend code, as text in the neutral sentence. Never a link, no referral push.
  const codes = kids.filter(c => c.friendCode).map(c =>
    `<p style="margin:0.5rem 0 0;color:${WARM_EMAIL.ink};">${escapeEmailHtml(FRIEND_WORDS.emailLead(c.firstName))} <strong style="${DATA_FACE}">${escapeEmailHtml(c.friendCode!)}</strong><br>${escapeEmailHtml(FRIEND_WORDS.codeShare(c.firstName))}</p>`).join('');

  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${escapeEmailHtml(signupHeadline(kids))}</h2>
    ${greeting}
    <p>${lead}</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">${panelLabel}</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">${rows}</p>
    </div>
    ${codes}
    ${accepted.length && !free ? payBlock(toPay, input.howToPay, input.clubName, input.online) : ''}
    ${freeNote}${waitNote}${allWaitNote}
    ${signupButton(input.signupUrl)}
    ${refBlock(input.reference)}
    ${accepted.length ? `<p>We look forward to seeing ${escapeEmailHtml(nameList(accepted.map(c => c.firstName)))} on the field.</p>` : ''}
  `, input.face, kids.length === 1 ? `${input.children[0].firstName} was signed up for ${input.seasonName}` : `your children were signed up for ${input.seasonName}`);
}

// ── House League admin-triggered status-change emails ─────────────────────────

/** The price block on a single-child acceptance (staff Approve, a promotion): "To pay" + the club's words, or "free". */
function acceptedPay(fee: number | null, howToPay: string | null, clubName: string, online?: LeagueMailPay | null): string {
  if (fee == null) return '';
  if (fee === 0) return '<p>There is nothing to pay: this season is free.</p>';
  return payBlock(fee, howToPay, clubName, online);
}

export function leagueAdminApprovedHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  registrationId: string;
  /** The sign-up's reference, when the registration has one (else its own id's first eight characters). */
  reference?: string | null;
  /** The price this registration recorded at sign-up (9b-1: the acceptance email now states it). */
  fee?: number | null;
  howToPay?: string | null;
  clubName?: string;
  /** The family's "Your sign-up" link: passed only while money is owed (ask 3). */
  signupUrl?: string | null;
  contactEmail?: string;
  /** The club this notice wears (The public face, warm: S3b): its band, a footnote and the reply line. Omitted, the plain card. */
  face?: FamilyMailFace | null;
  /** 12b: card payment's words, while the club takes card payments. */
  online?: LeagueMailPay | null;
}) {
  const p = escapeEmailFields(input);
  const ref = input.reference ?? registrationReference(input.registrationId);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${p.playerFirstName} is accepted</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p><strong>${possessive(`${p.playerFirstName} ${p.playerLastName}`)}</strong> registration for <strong>${p.seasonName}</strong> — <strong>${p.divisionName}</strong> is accepted.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Registration details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Player: <strong>${p.playerFirstName} ${p.playerLastName}</strong><br>
        Season: <strong>${p.seasonName}</strong><br>
        Division: <strong>${p.divisionName}</strong>${input.fee != null ? `<br>
        Price: <strong>${dollarsLine(input.fee)}</strong>` : ''}
      </p>
    </div>
    ${acceptedPay(input.fee ?? null, input.howToPay ?? null, input.clubName ?? (input.face?.club.name ?? 'the club'), input.online)}
    ${signupButton(input.signupUrl)}
    ${refBlock(ref)}
    <p>We look forward to seeing ${p.playerFirstName} on the field.</p>
  `, input.face, `${input.playerFirstName} was signed up for ${input.seasonName}`);
}

export function leagueAdminWaitlistedHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  registrationId: string;
  reference?: string | null;
  waitlistPosition: number;
  contactEmail?: string;
  /** The club this notice wears (The public face, warm: S3b): its band, a footnote and the reply line. Omitted, the plain card. */
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  const ref = input.reference ?? registrationReference(input.registrationId);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Added to the waitlist</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p><strong>${p.playerFirstName} ${p.playerLastName}</strong> is on the waitlist for <strong>${p.divisionName}</strong>, ${ordinal(input.waitlistPosition)} in line.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Waitlist</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        <strong>${p.playerFirstName} ${p.playerLastName}</strong> · ${p.divisionName} · ${ordinal(input.waitlistPosition)} on the waitlist
      </p>
    </div>
    <p>You pay nothing unless a spot opens. We’ll email you if one does.</p>
    ${refBlock(ref)}
  `, input.face, `${input.playerFirstName} was signed up for ${input.seasonName}`);
}

export function leagueWaitlistPromotedHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  registrationId: string;
  /** The sign-up's reference, when the registration has one (else its own id's first eight characters). */
  reference?: string | null;
  /** The price this registration recorded at sign-up (Q4: the promotion email carries the pay block). */
  fee?: number | null;
  howToPay?: string | null;
  clubName?: string;
  /** The family's "Your sign-up" link: passed only while money is owed (ask 3). */
  signupUrl?: string | null;
  contactEmail?: string;
  /** The club this notice wears (The public face, warm: S3b): its band, a footnote and the reply line. Omitted, the plain card. */
  face?: FamilyMailFace | null;
  /** 12b: card payment's words, while the club takes card payments. */
  online?: LeagueMailPay | null;
}) {
  const p = escapeEmailFields(input);
  const ref = input.reference ?? registrationReference(input.registrationId);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">A spot opened for ${p.playerFirstName}</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p><strong>${p.playerFirstName} ${p.playerLastName}</strong> has moved off the waitlist and is accepted into <strong>${p.divisionName}</strong>. Welcome.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Registration details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Player: <strong>${p.playerFirstName} ${p.playerLastName}</strong><br>
        Season: <strong>${p.seasonName}</strong><br>
        Division: <strong>${p.divisionName}</strong>${input.fee != null ? `<br>
        Price: <strong>${dollarsLine(input.fee)}</strong>` : ''}
      </p>
    </div>
    ${acceptedPay(input.fee ?? null, input.howToPay ?? null, input.clubName ?? (input.face?.club.name ?? 'the club'), input.online)}
    ${signupButton(input.signupUrl)}
    ${refBlock(ref)}
    <p>We look forward to seeing ${p.playerFirstName} on the field.</p>
  `, input.face, `${input.playerFirstName} was signed up for ${input.seasonName}`);
}

export function leagueRegistrationDeclinedHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  registrationId: string;
  contactEmail?: string;
  /** The club this notice wears (The public face, warm: S3b): its band, a footnote and the reply line. Omitted, the plain card. */
  face?: FamilyMailFace | null;
  /** The registrar's note to the family (9b-2 copy `mail.declined.note`), verbatim in its own paragraph. */
  note?: string | null;
  /** What happened to money the family paid (9b-2 copy §15.1): a refund, or the club keeping it with its reason. */
  money?: EndedMoneyLine | null;
}) {
  const p = escapeEmailFields(input);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Registration update</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p>We’re sorry: <strong>${possessive(`${p.playerFirstName} ${p.playerLastName}`)}</strong> registration for <strong>${p.seasonName}</strong> — <strong>${p.divisionName}</strong> was not accepted.</p>
    ${noteAndMoney(input.note ?? null, input.money ?? null)}
    <p>${pleaseContactLine(input.face, p.contactEmail)}</p>
  `, input.face, `${input.playerFirstName} was registered for ${input.seasonName}`);
}

/** What happened to money on an ended house-league registration, for the family's email (9b-2 copy §15). */
export type EndedMoneyLine =
  | { answer: 'refunded'; amount: number; day: string; method: string | null }
  | { answer: 'kept'; amount: number; reason: string }
  /** 12c words §4: a refund to the card rides as the one refund block — the lead, the club's reason, the block and what the
   *  club keeps of the rest, built by the caller (lib/online-refund-email.ts) and already escaped. */
  | { answer: 'card'; html: string }
  /** 12c Part 6 (words §3.3 `endMail.clearBack` / `clearKept`): ended while a bank debit cleared — what happens if it clears. */
  | { answer: 'clearBack'; total: number; back: number }
  | { answer: 'clearKept'; base: number; reason: string; club: string };

/** Who a house-league family email sends the family to: the club's own address when it has a public contact (or the caller
 *  passed one), otherwise the club by name — never the platform's inbox (S3b, copy item 9); with no club at all the old
 *  line stands. `contactEmail` arrives escaped. */
function familyContact(face: FamilyMailFace | null | undefined, contactEmail: string | undefined) {
  const club = face ? escapeEmailHtml(face.club.name) : null;
  const contact = contactEmail ?? (face?.contact ? escapeEmailHtml(face.contact) : club ? null : FIELDLOGICHQ_CONTACT_EMAIL);
  return { club, contact };
}

/** The declined and withdrawn emails' last line. */
function pleaseContactLine(face: FamilyMailFace | null | undefined, contactEmail: string | undefined): string {
  const { club, contact } = familyContact(face, contactEmail);
  return contact
    ? `Please contact ${club ? `${club} at ` : ''}<a href="mailto:${contact}" style="color:${WARM_EMAIL.olive};">${contact}</a> for more information.`
    : `Please contact ${club} for more information.`;
}

/** The released email's last line (copy `mail.released.contact`). */
function releasedContactLine(face: FamilyMailFace | null | undefined, contactEmail: string | undefined): string {
  const { club, contact } = familyContact(face, contactEmail);
  return contact
    ? `If you think this is a mistake, contact ${club ? `${club} at ` : ''}<a href="mailto:${contact}" style="color:${WARM_EMAIL.olive};">${contact}</a>.`
    : `If you think this is a mistake, contact ${club}.`;
}

/** The registrar's note, then the money sentence — each only when it applies, both escaped (copy §15.1). */
function noteAndMoney(note: string | null, money: EndedMoneyLine | null): string {
  const out: string[] = [];
  if (note && note.trim()) out.push(`<p>${escapeEmailHtml(note.trim()).replace(/\n/g, '<br>')}</p>`);
  if (money?.answer === 'refunded') {
    // 12c (F3): the day is the refund's, so the sentence says only that — "We refunded $150.00 on Oct 26 (Cheque)." — never
    // "the $X you paid on {refund day}", which dated the payment wrong and is false for a part refund.
    out.push(`<p>We refunded ${dollarsLine(money.amount)} on ${formatStoredDate(money.day)}${escapeEmailHtml(methodInBrackets(money.method))}.</p>`);
  } else if (money?.answer === 'card') {
    out.push(money.html);
  } else if (money?.answer === 'kept') {
    out.push(`<p>The club is keeping the ${dollarsLine(money.amount)} you paid. The reason: ${escapeEmailHtml(money.reason)}.</p>`);
  } else if (money?.answer === 'clearBack') {
    // A bank account's refund time is the one the refund block prints (Stripe's, plan §0k), never typed here.
    out.push(`<p>Your ${dollarsLine(money.total)} bank debit is still clearing. If it clears, we’ll send ${dollarsLine(money.back)} back to the same account. ${escapeEmailHtml(REFUND_BLOCK_WORDS.arrives(true))}</p>`);
  } else if (money?.answer === 'clearKept') {
    out.push(`<p>Your bank debit is still clearing. If it clears, ${escapeEmailHtml(money.club)} is keeping the ${dollarsLine(money.base)}. The reason: ${escapeEmailHtml(money.reason)}.</p>`);
  }
  return out.join('\n    ');
}

/** A withdrawal that moved money (Club Tier 9b-2, owner 2026-10-25, copy §18.2): sent only when a refund was recorded
 *  or the club kept the fee — a withdrawal with no money stays silent, as before. */
export function leagueRegistrationWithdrawnHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  money: EndedMoneyLine;
  contactEmail?: string;
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Registration update</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p><strong>${possessive(`${p.playerFirstName} ${p.playerLastName}`)}</strong> registration for <strong>${p.seasonName}</strong> — <strong>${p.divisionName}</strong> has been withdrawn.</p>
    ${noteAndMoney(null, input.money)}
    <p>${pleaseContactLine(input.face, p.contactEmail)}</p>
  `, input.face, `${input.playerFirstName} was registered for ${input.seasonName}`);
}

/** The club released an unpaid (or part-paid) spot (Club Tier 9b-2, copy §15.2). */
export function leagueSpotReleasedHtml(input: {
  playerFirstName: string;
  playerLastName: string;
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  /** The price fixed on the registration; with nothing received, the email says it was not received. */
  fee: number | null;
  note?: string | null;
  money?: EndedMoneyLine | null;
  contactEmail?: string;
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  const unpaid = !input.money && (input.fee ?? 0) > 0 ? `<p>The ${dollarsLine(input.fee!)} fee was not received.</p>` : '';
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Spot released</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p>The club has released <strong>${possessive(`${p.playerFirstName} ${p.playerLastName}`)}</strong> spot in <strong>${p.divisionName}</strong> for <strong>${p.seasonName}</strong>. ${p.playerFirstName} is no longer registered.</p>
    ${unpaid}
    ${noteAndMoney(input.note ?? null, input.money ?? null)}
    <p>${releasedContactLine(input.face, p.contactEmail)}</p>
  `, input.face, `${input.playerFirstName} was signed up for ${input.seasonName}`);
}

// ── House League teams (Club Tier 9c, copy §9) ────────────────────────────────

/** One child's team in a placement email: "Nora Test: Cardinals, coach Pat Volunteer" (copy §9.1 mail.placed.line). */
export interface PlacedTeamLine { child: string; team: string; coaches: string[] }

/** "Questions? Contact {club} at {email}." (copy §9: the 9b-1 contact line), or nothing when the club has no public contact. */
function teamsContactLine(clubName: string, contactEmail: string | null | undefined): string {
  if (!contactEmail) return '';
  const contact = escapeEmailHtml(contactEmail);
  return `<p style="color:${WARM_EMAIL.secondary};font-size:0.9rem;margin-top:1.25rem;">Questions? Contact ${escapeEmailHtml(clubName)} at <a href="mailto:${contact}" style="color:${WARM_EMAIL.olive};">${contact}</a>.</p>`;
}

/** One changed child in a team-change email: new (movedFrom null) or moved from the team the family was last told. */
export interface TeamChangeLine {
  child: string; team: string; coaches: string[]; movedFrom: string | null;
  /** The new team's practice dates, when its families have been told them (9d-3). */
  practices?: { heading: string; lines: readonly string[]; zone: string } | null;
}

/**
 * THE TEAM-CHANGE EMAIL (House League team-change emails, TC·1 to TC·5; drawing tab 5): one per family after the convenor
 * presses Send, one boxed block per CHANGED child only. A SERVICE notice, as the placement email (`sendFamilyServiceBatch`).
 * The "Your sign-up" button shows only while money is owed, as the Publish email does.
 */
export function leagueTeamChangesHtml(input: {
  guardianFirstName: string;
  divisionName: string;
  clubName: string;
  lines: readonly TeamChangeLine[];
  signupUrl: string | null;
  seasonName: string;
  contactEmail?: string | null;
  face?: FamilyMailFace | null;
  invitationSlots?: boolean;
}) {
  const p = escapeEmailFields(input);
  const slot = (marker: string) => (input.invitationSlots ? marker : '');
  const blocks = input.lines.map(l => {
    const detail = `${l.movedFrom === null ? TC_MAIL.newTeam : TC_MAIL.movedFrom(l.movedFrom)} · ${TC_MAIL.coach(l.coaches)}`;
    const practices = l.practices && l.practices.lines.length ? `
      <p style="margin:0.5rem 0 0.25rem;font-size:0.9rem;">${escapeEmailHtml(l.practices.heading)}</p>
      <ul style="margin:0 0 0.25rem;padding-left:1.2rem;color:${WARM_EMAIL.ink};font-size:0.9rem;">${l.practices.lines.map(x => `<li style="margin:0 0 0.2rem;">${escapeEmailHtml(x)}</li>`).join('')}</ul>
      <p style="color:${WARM_EMAIL.secondary};font-size:0.8rem;margin:0;">${escapeEmailHtml(l.practices.zone)}</p>` : '';
    return `<div style="border:1px solid ${WARM_EMAIL.cardEdge};border-radius:8px;padding:0.7rem 0.9rem;margin:0 0 0.6rem;">
      <div style="font-weight:700;color:${WARM_EMAIL.ink};">${escapeEmailHtml(TC_MAIL.childTitle(l.child, l.team))}</div>
      <div style="color:${WARM_EMAIL.secondary};font-size:0.85rem;margin-top:0.15rem;">${escapeEmailHtml(detail)}</div>${practices}
    </div>`;
  }).join('');
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${TC_MAIL.heading}</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>${slot(INVITE_WHO_SLOT)}
    <p>${escapeEmailHtml(TC_MAIL.lead(input.divisionName))}</p>
    ${blocks}
    <p>${TC_MAIL.close}</p>
    ${slot(INVITE_PANEL_SLOT)}${input.invitationSlots ? signupBlock(input.signupUrl) : signupButton(input.signupUrl)}
    ${teamsContactLine(input.clubName, input.contactEmail)}
  `, input.face, `your family is registered for ${input.seasonName}`);
}

/**
 * THE PLACEMENT EMAIL (Club Tier 9c, copy §9.1): one per family per division published, every child of theirs in it with
 * their team and coach. A SERVICE notice (ruling 9c·4): sent through `sendFamilyServiceBatch`, so it reaches a family who
 * unsubscribed from club news and carries no unsubscribe link. A late placement is the same email with one line.
 */
export function leagueTeamsPlacedHtml(input: {
  guardianFirstName: string;
  seasonName: string;
  divisionName: string;
  clubName: string;
  lines: readonly PlacedTeamLine[];
  /** The family's "Your sign-up" link: passed only while money is owed (ask 3; drawing tab 5 "NO BUTTON"). */
  signupUrl: string | null;
  contactEmail?: string | null;
  face?: FamilyMailFace | null;
  /** Draw the invitation's slots (Stage 4a; see INVITE_WHO_SLOT). Absent = today's email. */
  invitationSlots?: boolean;
}) {
  const p = escapeEmailFields(input);
  const slot = (marker: string) => (input.invitationSlots ? marker : '');
  const coachClause = (names: readonly string[]) => names.length === 0
    ? 'coach to be announced'
    : `${names.length === 1 ? 'coach' : 'coaches'} ${escapeEmailHtml(joinWithAnd(names))}`;
  const rows = input.lines.map(l =>
    `<li style="margin:0 0 0.35rem;"><strong>${escapeEmailHtml(l.child)}</strong>: ${escapeEmailHtml(l.team)}, ${coachClause(l.coaches)}</li>`).join('');
  const withCoach = input.lines.filter(l => l.coaches.length > 0);
  const teams = new Set(withCoach.map(l => l.team));
  const next = withCoach.length === 0 ? ''
    : `<p>${teams.size > 1 ? 'Each coach will be in touch about getting started.' : 'The coach will be in touch about getting started.'}</p>`;
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">The teams are set</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>${slot(INVITE_WHO_SLOT)}
    <p>The ${p.divisionName} teams for ${p.seasonName} are set.</p>
    <ul style="margin:0.5rem 0 1rem;padding-left:1.2rem;color:${WARM_EMAIL.ink};">${rows}</ul>
    ${next}
    ${slot(INVITE_PANEL_SLOT)}${input.invitationSlots ? signupBlock(input.signupUrl) : signupButton(input.signupUrl)}
    ${teamsContactLine(input.clubName, input.contactEmail)}
  `, input.face, `your family is registered for ${input.seasonName}`);
}

/** Moved after publishing (Club Tier 9c, copy §9.2): the held move's one email. A service notice, as the placement email. */
export function leagueTeamMovedHtml(input: {
  guardianFirstName: string;
  childName: string;
  seasonName: string;
  divisionName: string;
  clubName: string;
  fromTeam: string;
  toTeam: string;
  coaches: readonly string[];
  /** The family's "Your sign-up" link: passed only while money is owed (ask 3). */
  signupUrl: string | null;
  contactEmail?: string | null;
  face?: FamilyMailFace | null;
  /** House League 9d-3 Part 4: the new team's practice dates, when its families have been told them ("{First}'s
   *  practices with {team}:", a line a date, then the zone line). No second button or link. */
  practices?: { heading: string; lines: readonly string[]; zone: string } | null;
  /** Draw the invitation's slots (Stage 4a; see INVITE_WHO_SLOT). Absent = today's email. */
  invitationSlots?: boolean;
}) {
  const p = escapeEmailFields(input);
  const slot = (marker: string) => (input.invitationSlots ? marker : '');
  const first = input.childName.split(' ')[0] ?? input.childName;
  const practices = input.practices && input.practices.lines.length ? `
    <p style="margin:0 0 0.35rem;">${escapeEmailHtml(input.practices.heading)}</p>
    <ul style="margin:0 0 0.5rem;padding-left:1.2rem;color:${WARM_EMAIL.ink};">${input.practices.lines.map(l => `<li style="margin:0 0 0.25rem;">${escapeEmailHtml(l)}</li>`).join('')}</ul>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(input.practices.zone)}</p>` : '';
  const coach = input.coaches.length === 0
    ? 'Coach to be announced.'
    : `${input.coaches.length === 1 ? 'Coach' : 'Coaches'}: ${escapeEmailHtml(joinWithAnd(input.coaches))}`;
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">A new team for ${escapeEmailHtml(first)}</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>${slot(INVITE_WHO_SLOT)}
    <p>${p.childName} has moved from ${p.fromTeam} to ${p.toTeam} in ${p.divisionName}.</p>
    <p>${coach}</p>
    ${practices}
    ${slot(INVITE_PANEL_SLOT)}${input.invitationSlots ? signupBlock(input.signupUrl) : signupButton(input.signupUrl)}
    ${teamsContactLine(input.clubName, input.contactEmail)}
  `, input.face, `${first} is registered for ${input.seasonName}`);
}

/**
 * THE FAMILIES' PRACTICE-CHANGE EMAIL (Club Tier Stage 11b Part 5, ruling 9d2·2): one per household per Send the changes,
 * one part per child, each Now / Was. A SERVICE notice, as the placement email (`sendFamilyServiceBatch`). No button, by
 * ruling: families have no page that shows practices. The words are built in lib/club-schedule-league-words.ts
 * (`familyEmailWords`); `reason` is the season sentence (`seasonEmailReason`).
 */
export function leaguePracticesChangedHtml(input: {
  greeting: string;
  /** House League 9d-3: the first practice email's one paragraph before the parts ("Here are the practice times for…"). */
  intro?: string | null;
  parts: readonly { title: string | null; items: readonly string[] }[];
  outro: string | null;
  foot: string | null;
  reason: string;
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  // The parts are a list, so each line is escaped here (escapeEmailFields escapes the top-level strings).
  const parts = input.parts.map(part => `${part.title ? `<p style="margin:0 0 0.35rem;">${escapeEmailHtml(part.title)}</p>` : ''}
    <ul style="margin:0 0 1rem;padding-left:1.2rem;color:${WARM_EMAIL.ink};">${part.items.map(i => `<li style="margin:0 0 0.25rem;">${escapeEmailHtml(i)}</li>`).join('')}</ul>`).join('');
  return familyNotice(`
    <p>${p.greeting}</p>
    ${input.intro ? `<p>${escapeEmailHtml(input.intro)}</p>` : ''}
    ${parts}
    ${p.outro ? `<p>${p.outro}</p>` : ''}
    ${p.foot ? `<p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${p.foot}</p>` : ''}
  `, input.face, input.reason);
}

/**
 * THE FAMILIES' GAME EMAILS (House League 9d-2b Part 4, frame f3): Schedule published and Games changed, one per family
 * per send, one part per child. A SERVICE notice, as the practice-change email (`sendFamilyServiceBatch`). The words are
 * the house mail's `EmailWords`, built in lib/league-schedule-email.ts (the "See the email" previews draw the same ones);
 * an item's "\n" is a line of its own (a moved game's Now and Was). `reason` is the season sentence.
 */
export function leagueScheduleNoticeHtml(input: {
  greeting: string;
  /** A rainout's line (9e·14), the club's own words, a paragraph each above the first part. */
  paragraphs?: readonly string[];
  lists: readonly { title: string | null; items: readonly string[] }[];
  link: { label: string; path: string } | null;
  outro: string | null;
  foot?: string | null;
  reason: string;
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  // The lists and the link are not top-level strings, so each is escaped where it is drawn.
  const lines = (t: string) => t.split('\n').map(escapeEmailHtml).join('<br>');
  const parts = input.lists.map(part => `${part.title ? `<p style="margin:0 0 0.35rem;">${escapeEmailHtml(part.title)}</p>` : ''}
    <ul style="margin:0 0 1rem;padding-left:1.2rem;color:${WARM_EMAIL.ink};">${part.items.map(i => `<li style="margin:0 0 0.35rem;">${lines(i)}</li>`).join('')}</ul>`).join('');
  const link = input.link
    ? `<p style="margin:1rem 0;"><a href="${escapeEmailHtml(`${SITE_URL}${input.link.path}`)}" style="color:${WARM_EMAIL.olive};font-weight:700;">${escapeEmailHtml(input.link.label)}</a></p>`
    : '';
  const paragraphs = (input.paragraphs ?? []).map(t => `<p>${escapeEmailHtml(t)}</p>`).join('');
  return familyNotice(`
    <p>${p.greeting}</p>
    ${paragraphs}
    ${parts}
    ${link}
    ${p.outro ? `<p>${p.outro}</p>` : ''}
    ${p.foot ? `<p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${p.foot}</p>` : ''}
  `, input.face, input.reason);
}

/**
 * The house-league coach invite (Club Tier 9c, copy §9.3): the club's rep coach invite's pattern (`clubCoachInviteHtml`) —
 * the button, the 7-day foot, "you can safely ignore this email" — for a team page, never the Coaches Portal.
 */
export function leagueCoachInviteHtml(input: {
  clubName: string;
  teamName: string;
  seasonName: string;
  divisionName: string;
  playerCount: number;
  invitedEmail: string;
  inviteUrl: string;
}) {
  const p = escapeEmailFields(input);
  const club = p.clubName;
  const team = p.teamName;
  const count = `${input.playerCount} ${input.playerCount === 1 ? 'player' : 'players'}`;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${club} added you as a coach of ${team}</h2>
    <p>Your team page lists your ${count} in ${p.divisionName} and how to reach their families. The season’s schedule is on ${escapeEmailHtml(possessive(input.clubName))} site.</p>
    ${warmEmailButton('Accept and open your team', input.inviteUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">This link works for 7 days and signs in with ${p.invitedEmail}. If you don’t have a FieldLogicHQ account, you’ll set one up first. If you weren’t expecting this, you can safely ignore this email.</p>
  `);
}

/** The coach invite's subject (copy §9.3 mail.coach.subject). */
export function leagueCoachInviteSubject(p: { teamName: string; seasonName: string }): string {
  return `You’re coaching ${p.teamName} — ${p.seasonName}`;
}

/**
 * A camp instructor's invite (Board Ready Stage 7 C12b, Session 5): the house-league coach invite's pattern — the button, the
 * 7-day foot, "you can safely ignore this email" — for the instructor's sessions. Words: STAFF_WORDS.mail (written in Session 5,
 * owner 2026-12-21). Mail to the instructor's own address, never a family's; it names no child.
 */
export function campInstructorInviteHtml(input: { clubName: string; campName: string; sessions: string; invitedEmail: string; inviteUrl: string }) {
  const M = STAFF_WORDS.mail;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${escapeEmailHtml(M.title(input.clubName, input.campName))}</h2>
    <p>${escapeEmailHtml(M.body(input.clubName, input.sessions))}</p>
    ${warmEmailButton(M.button, input.inviteUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(M.foot(input.invitedEmail))}</p>
  `);
}

/* `leagueBroadcastHtml` lived here until 2026-08-18. The season broadcast now goes through
   `lib/family-email.ts` like every other bulk family announcement, so it renders in the shared
   family envelope — which is what gives it the sender identification and the unsubscribe link
   it never had. Deleted rather than kept "in case": a second family-email template with no
   compliance footer is precisely the thing that made this gap possible. */

// ── Rep Teams tryout registration email ──────────────────────────────────────

export function tryoutRegistrationConfirmationHtml(input: {
  guardianFirstName: string;
  playerFirstName: string;
  playerLastName: string;
  teamName: string;
  yearName: string;
  registrationId: string;
  contactEmail?: string;
  /** The club this notice wears (The public face, warm: S3b): its band, a footnote and the reply line. Omitted, the plain card. */
  face?: FamilyMailFace | null;
}) {
  const p = escapeEmailFields(input);
  const ref = registrationReference(p.registrationId);
  return familyNotice(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Tryout Application Received</h2>
    <p>Hi <strong>${p.guardianFirstName}</strong>,</p>
    <p>We've received <strong>${possessive(`${p.playerFirstName} ${p.playerLastName}`)}</strong> tryout application for the <strong>${p.teamName}</strong> <strong>${p.yearName}</strong> program.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Application Details</p>
      <p style="margin:0;line-height:1.8;color:${WARM_EMAIL.ink};">
        Player: <strong>${p.playerFirstName} ${p.playerLastName}</strong><br>
        Program: <strong>${p.teamName} — ${p.yearName}</strong><br>
        Reference: <strong style="${DATA_FACE}">#${ref}</strong>
      </p>
    </div>
    <p>Our coaching staff will review all applications and be in touch. No further action is required at this time.</p>
  `, input.face, `${input.playerFirstName} applied for a tryout with ${input.teamName} ${input.yearName}`);
}


// Every account holder gets this one (the forgot-password page and support's reset from the platform admin
// both send it), so it never words the reader as staff and has no greeting: it goes to an address, not a person.
// The warm envelope and words ruled 2026-10-20 (The first look, U5). ⚠ "1 hour" is Supabase's email-link expiry
// (3600 s on dev and production, checked 2026-10-20): if that setting changes, change this sentence with it.
export function platformPasswordResetHtml(resetLink: string) {
  return warmEmailDocument([
    warmEmailHeading('Reset your password'),
    warmEmailParagraph('We got a request to reset the password for your FieldLogicHQ account.'),
    warmEmailParagraph('Use the button to choose a new one. The link works for 1 hour.'),
    warmEmailButton('Reset my password', resetLink),
    warmEmailSmall('If you didn’t ask for this, ignore this email. Your password won’t change.'),
  ].join('\n'));
}

// The confirmation email (The first look, Ask 8 2026-10-19, U6 2026-10-20). `firstName` arrives escaped. It names the
// next step (lib/verification-next-step.ts), never a typed team or organization. ⚠ "1 hour" is the same Supabase
// email-link expiry as the reset email's (owner call 2, 2026-10-20).
export function signupVerificationHtml(p: {
  verifyUrl: string;
  firstName?: string;
  nextStep: VerificationNextStep;
}) {
  return warmEmailDocument([
    warmEmailHeading('Confirm your email'),
    warmEmailParagraph(p.firstName ? `Hi ${p.firstName}, welcome to FieldLogicHQ.` : 'Welcome to FieldLogicHQ.'),
    warmEmailParagraph(`Confirm your email to finish your account. ${VERIFICATION_NEXT_STEP[p.nextStep]}`),
    warmEmailButton('Confirm my email', p.verifyUrl),
    warmEmailSmall('The link works for 1 hour.'),
    warmEmailSmall('If you didn’t create this account, you can ignore this email.'),
  ].join('\n'));
}

export function schedulePublishedHtml(p: {
  tournamentName: string;
  coachName: string;
  divisions: string[];
  scheduleUrl: string;
  contactEmail?: string;
  registrationId?: string;
  coachEmail?: string;
}, club?: ClubEmailFacts | null) {
  const divisionList = p.divisions.map(d => `<li style="margin-bottom:0.25rem;">${escapeEmailHtml(d)}</li>`).join('');
  // Published schedules always show real team names (mig 129).
  const nameNote = 'Your team name appears on the public schedule.';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your Schedule is Live!</h2>
    <p>Hi <strong>${greetingName(p.coachName)}</strong>,</p>
    <p>The schedule for <strong>${escapeEmailHtml(p.tournamentName)}</strong> has been published. You can now view game times, dates, and locations on the public tournament page.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Published Divisions</p>
      <ul style="margin:0;padding-left:1.25rem;line-height:1.8;color:${WARM_EMAIL.ink};">${divisionList}</ul>
    </div>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.88rem;">${nameNote}</p>
    ${warmEmailButton('View Schedule', p.scheduleUrl)}
    ${coachPortalFooter({ registrationId: p.registrationId })}
  `, club);
}

export function billingRetentionWarningHtml(p: {
  orgName: string;
  records: { displayName: string; recordType: string; retentionUntil: string }[];
  retentionUrl: string;
  daysUntilExpiry: number;
  isPendingPurge?: boolean;
}) {
  const rows = p.records.map(r => `
    <li style="margin-bottom:0.5rem;">
      <strong>${r.displayName}</strong>
      <span style="color:${WARM_EMAIL.secondary};">(${r.recordType}, retained until ${r.retentionUntil})</span>
    </li>
  `).join('');

  const title = p.isPendingPurge ? 'Retention window expired' : 'Retention window ending soon';
  const body = p.isPendingPurge
    ? `The retained data below has reached the end of its retention window and is now pending purge. Contact FieldLogicHQ support if you need more time or want to restore access.`
    : `The retained data below is scheduled to leave the restore window in about ${p.daysUntilExpiry} day${p.daysUntilExpiry === 1 ? '' : 's'}.`;

  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${title}</h2>
    <p>Hi,</p>
    <p>${body}</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">${p.orgName}</p>
      <ul style="margin:0;padding-left:1.25rem;color:${WARM_EMAIL.ink};">${rows}</ul>
    </div>
    ${warmEmailButton('Review Subscription', p.retentionUrl)}
  `);
}

export function trialEndingHtml(p: {
  orgName: string;
  planLabel: string;
  trialEndDate: string;
  billingUrl: string;
}) {
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">Your trial ends soon</h2>
    <p style="margin:0 0 1rem;">Your FieldLogicHQ <strong>${p.planLabel}</strong> trial for <strong>${p.orgName}</strong> ends on <strong>${p.trialEndDate}</strong>.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">What happens next</p>
      <p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">
        Your payment method on file will be charged automatically when the trial expires.<br>
        No action is needed if you'd like to continue.
      </p>
    </div>
    <p style="color:${WARM_EMAIL.ink};margin:0 0 1.5rem;">To update your payment method or review your plan before the trial ends, visit your billing settings.</p>
    ${warmEmailButton('Manage Billing', p.billingUrl)}
  `);
}

export function teamWorkspaceCancelledHtml(p: {
  workspaceName: string;
  resubscribeUrl: string;
  /** Display date the team is kept until — "September 24, 2027". */
  retentionUntil: string;
}) {
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">Premium has ended</h2>
    <p style="margin:0 0 1rem;">Premium for your <strong>${escapeHtml(p.workspaceName)}</strong> Coaches Portal has ended, and Premium tools are off now.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Your data</p>
      <p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">Your team is kept until <strong>${p.retentionUntil}</strong>. You can restore it from your Coaches Portal before then. Basic tournament records stay available in Coaches Portal.</p>
    </div>
    ${warmEmailButton('Reactivate Premium', p.resubscribeUrl)}
  `);
}

export function welcomeBackHtml(p: {
  orgName: string;
  planLabel: string;
  restoredTournaments: number;
  dashboardUrl: string;
}) {
  const restoredNote = p.restoredTournaments > 0
    ? `<p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">We've restored <strong>${p.restoredTournaments} tournament${p.restoredTournaments === 1 ? '' : 's'}</strong> to your account — everything is exactly as you left it.</p>`
    : `<p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">Your account is active and ready to go.</p>`;

  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">Welcome back!</h2>
    <p style="margin:0 0 1rem;">Your <strong>${p.planLabel}</strong> subscription for <strong>${p.orgName}</strong> is active again.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Your account</p>
      ${restoredNote}
    </div>
    ${warmEmailButton('Go to Dashboard', p.dashboardUrl)}
  `);
}

export function orgClosedHtml(p: {
  orgName: string;
  planLabel: string;
  contactEmail?: string;
}) {
  const contact = p.contactEmail ?? FIELDLOGICHQ_CONTACT_EMAIL;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">Account closed</h2>
    <p style="margin:0 0 1rem;">Your FieldLogicHQ account for <strong>${p.orgName}</strong> (${p.planLabel}) has been permanently closed.</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">The tournaments, registrations, and other data tied to this organization have been removed. This can't be undone.</p>
    </div>
    <p style="color:${WARM_EMAIL.ink};margin:0;">If you have questions or this was unexpected, contact us at <a href="mailto:${contact}" style="color:${WARM_EMAIL.olive};">${contact}</a>.</p>
  `);
}

/**
 * The invite email's two lines (Club Tier Stage 13b B2). The role's line is the accept page's own sentence
 * (`memberOpensSentence`, passed by the caller) so the email and the page the reader lands on never disagree; a volunteer's
 * job note stands in for it. ⚖ Not a commercial message (/legal, docs/agents/legal/CASL_MEMBER_INVITE_EMAILS.md): no plan,
 * price, offer or pricing/sign-up link may join these emails. (The "You've been added" email that shared them is retired:
 * since trust close-out 13 P2b, 2026-11-18, nobody is added to a club without accepting.)
 */
export const ORG_INVITE_EMAIL_WORDS = {
  // "for things like" (/legal): the line is a claim about EVERY sender, and not every org runs all three.
  about: (orgHtml: string) => `FieldLogicHQ is the online system ${orgHtml} uses for things like registration, schedules and results.`,
} as const;

function orgInviteWhatHtml(p: { note?: string | null; opens?: string | null; orgEscaped: string }): string {
  // Both sentences are fixed product words, never user text; escaped anyway, as the club's name is.
  const what = p.note ?? p.opens;
  return `${what ? `<p>${escapeEmailHtml(what)}</p>` : ''}
    <p>${ORG_INVITE_EMAIL_WORDS.about(p.orgEscaped)}</p>`;
}

export function orgInviteHtml(p: {
  orgName: string;
  roleLabel: string;
  inviteUrl: string;
  ctaLabel: string;
  /** A volunteer's job, said to them (`VOLUNTEER_EMAIL_NOTE`, Stage 6) — a fixed sentence, never user text. */
  note?: string | null;
  /** What the role opens — `memberOpensSentence`, the accept page's sentence (Stage 13b B2). */
  opens?: string | null;
  /** Who sent it (J10-010, Club Tier Stage 1) — named when known, so the invitee knows who is asking. */
  inviterName?: string | null;
  /**
   * The reader already has a FieldLogicHQ account (Board Ready trust close-out 13, owner 2026-11-18): an existing account is
   * INVITED, never added on the spot. Nothing to set up; they sign in and accept (or decline) on their Home page. The link is
   * a plain sign-in, so it never expires.
   */
  existingAccount?: boolean;
  /**
   * The reader already COACHES in this club (trust close-out 13 P2b, owner 2026-11-18): they are offered a board role beside
   * their coaching, which the invitation never touches. Only with `existingAccount`.
   */
  keepsCoaching?: boolean;
}) {
  // org.name and the sender's name are editable by other people → escape before interpolating.
  const org = escapeEmailHtml(p.orgName);
  const who = p.inviterName ? `<strong>${escapeEmailHtml(p.inviterName)}</strong> invited you` : "You've been invited";
  const coaching = p.existingAccount && p.keepsCoaching;
  const next = p.existingAccount
    ? `<p>You already have a FieldLogicHQ account, so there’s nothing to set up. Sign in, then accept or decline the invitation on your Home page. Nothing changes until you accept.${coaching ? ' Your coaching stays as it is either way.' : ''}</p>`
    : '<p>Click below to accept your invitation and set up your account.</p>';
  const foot = p.existingAccount
    ? "If you weren't expecting this invitation, you can ignore this email, or decline it when you sign in."
    : "This link expires in 24 hours. If you weren't expecting this invitation, you can safely ignore this email.";
  // A coach is already part of the club, so they are asked to take the role on, never to "join".
  const ask = coaching
    ? `${who} to be ${withArticle(p.roleLabel)} at <strong>${org}</strong> on <strong>FieldLogicHQ</strong>.`
    : `${who} to join <strong>${org}</strong> on <strong>FieldLogicHQ</strong> as ${withArticle(p.roleLabel)}.`;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You're invited</h2>
    <p>${ask}</p>
    ${orgInviteWhatHtml({ note: p.note, opens: p.opens, orgEscaped: org })}
    ${next}
    ${warmEmailButton(p.ctaLabel, p.inviteUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${foot}</p>
  `);
}

export function assistantCoachInviteHtml(p: {
  teamName: string;
  invitedByName: string | null;
  inviteUrl: string;
  /**
   * Which of the four kinds the invite offers (pass 2 of the staff access plan, 2026-09-11). The
   * heading, the line and the promise all come from `STAFF_KIND_COPY`, so the email says what
   * that kind's preset actually grants — the helper's used to be the only one that did, and it
   * existed because telling a parent volunteer they were getting "the team's chat, attendance and
   * lineups" would have been false on all three counts.
   */
  staffKind: StaffKind;
  /** A standalone Premium workspace — where the manager's promise includes the team's tournaments. */
  isTeamWorkspace?: boolean;
}) {
  // The inviter's name and the team's name are typed by people → escaped before interpolating
  // (found in Club Tier Stage 2: this template was the one invite email that did not).
  const by = p.invitedByName ? `<strong>${escapeEmailHtml(p.invitedByName)}</strong>` : 'The head coach';
  const copy = staffKindCopyFor(p.staffKind, { isTeamWorkspace: p.isTeamWorkspace ?? false });
  const heading = copy.emailHeading;
  const line = `${by} invited you ${copy.inviteVerb} <strong>${escapeEmailHtml(p.teamName)}</strong> as <strong>${copy.asA}</strong> on <strong>FieldLogicHQ</strong>.`;
  const what = copy.emailWhat;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${heading}</h2>
    <p>${line}</p>
    <p>${what}</p>
    ${warmEmailButton('Accept invite', p.inviteUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">This link expires in 7 days. If you weren't expecting this, you can safely ignore this email.</p>
  `);
}

/**
 * THE CLUB'S "INVITE A COACH" EMAIL (Club Tier Stage 2, D10 + S2-02; specimen 6, frame 1).
 *
 * The portal's staff invite knows four helper kinds and, with no inviter name, says "The head
 * coach invited you". Neither fits a club naming a team's coach: the words must say WHO (the club,
 * and the person who pressed Send, with their role) and WHAT SEAT. So the club's door has its own
 * template, and it NEVER falls back to "The head coach" — without an inviter name it names the club
 * alone.
 *
 * ⚠ COPY IS /marketing's (drafted 2026-09-28 to the drawing, marked for review in the plan's call
 * list). The subject lines live in `clubCoachInviteSubject` beside this so the two cannot drift.
 */
export function clubCoachInviteSubject(p: { clubName: string; teamName: string; coachRole: 'head_coach' | 'assistant_coach' }): string {
  return p.coachRole === 'head_coach'
    ? `You’re the head coach of ${p.teamName} at ${p.clubName}`
    : `You’re invited to help coach ${p.teamName} at ${p.clubName}`;
}

export function clubCoachInviteHtml(p: {
  clubName: string;
  teamName: string;
  coachRole: 'head_coach' | 'assistant_coach';
  invitedByName: string | null;
  /** The inviter's club role, in words ("the club’s owner", "a club admin"); null to leave it out. */
  invitedByRoleWords: string | null;
  inviteUrl: string;
}) {
  const club = escapeEmailHtml(p.clubName);
  const team = escapeEmailHtml(p.teamName);
  const isHead = p.coachRole === 'head_coach';
  const heading = isHead
    ? `${club} named you head coach of ${team}`
    : `${club} invited you to help coach ${team}`;
  const inviter = p.invitedByName
    ? `<strong>${escapeEmailHtml(p.invitedByName)}</strong>${p.invitedByRoleWords ? `, ${escapeEmailHtml(p.invitedByRoleWords)},` : ''} invited you`
    : `<strong>${club}</strong> invited you`;
  const line = isHead
    ? `${inviter} on <strong>FieldLogicHQ</strong>. You’ll run the team in its Coaches Portal: roster, schedule, practices, tryouts, money and your own staff. The club manages the team’s seasons.`
    : `${inviter} on <strong>FieldLogicHQ</strong> as <strong>an assistant coach</strong>. ${STAFF_KIND_COPY.assistant.emailWhat}`;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${heading}</h2>
    <p>${line}</p>
    ${warmEmailButton('Accept and set up your account', p.inviteUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">This link works for 7 days. If you weren't expecting this, you can safely ignore this email.</p>
  `);
}

/**
 * member_suspended — sent when an org owner suspends a member (J10-019). Transactional
 * account-state notice (not marketing): tells the person their access was suspended, by which org,
 * and what to do. Pairs with the /auth/suspended page they hit on next sign-in.
 */
export function memberSuspendedHtml(p: {
  orgName: string;
}) {
  // org.name is admin-editable → escape before interpolating into the (different) recipient's HTML
  // body, as memberRemovedHtml below already did.
  const org = escapeEmailHtml(p.orgName);
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your access to ${org} was suspended</h2>
    <p>An administrator at <strong>${org}</strong> has suspended your access on <strong>FieldLogicHQ</strong>.</p>
    <p>You won't be able to sign in to this workspace until your access is restored. If you think this was a mistake, please contact an administrator at ${org} directly.</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">This message is about your access to ${org} only; any other organizations or workspaces on your account are unaffected.</p>
  `);
}

/**
 * member_access_changed — sent when an owner or admin changes a member's role or the programs they
 * can open (J10-020, Club Tier Stage 1). `changes` are the sentences `describeAccessChange` builds
 * (lib/member-access.ts), already worded for the member; each is escaped here.
 */
export function memberAccessChangedHtml(p: {
  orgName: string;
  changes: string[];
  signInUrl: string;
}) {
  const org = escapeEmailHtml(p.orgName);
  const items = p.changes
    .map(line => `<li style="margin:0 0 0.4rem;">${escapeEmailHtml(line)}</li>`)
    .join('');
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your access to ${org} changed</h2>
    <p>An administrator at <strong>${org}</strong> changed what you can do on <strong>FieldLogicHQ</strong>:</p>
    <ul style="margin:0.75rem 0 1rem;padding-left:1.25rem;">${items}</ul>
    ${warmEmailButton('Sign In', p.signInUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you think this was a mistake, please contact an administrator at ${org} directly. This message is about your access to ${org} only.</p>
  `);
}

/**
 * org_co_owner_made — email 13c (Close my account, Stage 3 A): an owner made this admin a co-owner. Names who did it and
 * what it means. ⚠ The drawing's "we will ask you to set up two-step within 14 days" is NOT said: admin and owner sit under
 * the same board switch, so the promotion starts no new 14 days. The two-step line is said only when the club asks its
 * board for a code, and then as what already applies. "Didn’t expect this" is a security report, so it goes to support (/legal
 * 2026-12-14), not the privacy address the drawing named.
 */
export function coOwnerMadeHtml(p: {
  orgName: string;
  /** The promoting owner's name in this club; null when the club holds none. */
  byName: string | null;
  twoStepAsked: boolean;
  openUrl: string;
}) {
  const org = escapeEmailHtml(p.orgName);
  const by = p.byName ? `${escapeEmailHtml(p.byName)}, an owner of the club,` : 'An owner of the club';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You are now an owner of ${org}</h2>
    <p>${by} made you a co-owner. You can now do everything an owner can.</p>
    ${p.twoStepAsked ? `<p>${org} asks its owners and admins to sign in with a two-step code, as before.</p>` : ''}
    ${warmEmailButton(`Open ${org}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t expect this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * The plan line of a handover's emails (Close my account Stage 3, S3-1; /accounting must-fix 2): said plainly that it won't
 * renew, that it stays paid through its date, and that the time already paid isn't refunded. Never a plan name, price or
 * offer (CASL service message, /legal). `ends`: a coach-paid plan set not to renew; `ended`: one that had nothing left to
 * wait for and ended at once; `none`: nothing to end (club-paid, free time from us, or someone else pays for it).
 */
/** `standing`: a free trial or a payment being retried, so nothing says the time was paid for (/legal 2026-12-16). */
export type HandoverPlanLine = { kind: 'ends'; paidThrough: string | null; standing?: PlanStanding } | { kind: 'ended' } | { kind: 'none' };

/**
 * team_handed_over_to_you — Close my account Stage 3 B: the owner of a coach team handed it to this coach. Who did it, the
 * paid-through date, and that keeping the paid plan after it means taking it up with their own card.
 */
export function teamHandedOverToYouHtml(p: { teamName: string; byName: string | null; plan: HandoverPlanLine; openUrl: string; bySupport?: boolean }) {
  const team = escapeEmailHtml(p.teamName);
  const by = p.byName ? escapeEmailHtml(p.byName) : 'The team’s owner';
  const until = p.plan.kind === 'ends' && p.plan.paidThrough ? `<strong>${escapeEmailHtml(p.plan.paidThrough)}</strong>` : null;
  const left = p.plan.kind !== 'ends' ? ''
    : p.plan.standing === 'trial' ? `Its free trial runs to ${until ?? 'its end date'}, and the card on it won’t be charged.`
      : p.plan.standing === 'retrying' ? `It ends on ${until ?? 'its renewal date'}. A payment that hasn’t gone through may still be taken from the card that paid for it.`
        : `It’s paid through ${until ?? 'its renewal date'}, and nothing more is charged to the card that paid for it.`;
  const planLine = p.plan.kind === 'ends'
    ? `<p>The team’s plan won’t renew. ${left} To keep the paid plan after that date, take it up with your own card on Plan &amp; billing.</p>`
    : p.plan.kind === 'ended'
      ? '<p>The team’s plan has ended, so the team is on the free plan. To have the paid plan again, take it up with your own card on Plan &amp; billing.</p>'
      : '';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You now own ${team}</h2>
    <p>${p.bySupport ? `Our support team made you the owner of ${team}.` : `${by} handed ${team} over to you.`} You’re its owner now, with Plan &amp; billing, and a head coach on it.</p>
    ${planLine}
    ${warmEmailButton(`Open ${team}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t expect this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * team_handed_over_by_you — Close my account Stage 3 B: to the owner who handed the team over. That it is done, that their
 * card is not charged again, and that the time already paid stays with the team and isn't refunded (/accounting must-fix 2).
 */
export function teamHandedOverByYouHtml(p: { teamName: string; toName: string | null; plan: HandoverPlanLine; bySupport?: boolean }) {
  const team = escapeEmailHtml(p.teamName);
  const to = p.toName ? escapeEmailHtml(p.toName) : p.bySupport ? 'a coach on the team' : 'the coach you chose';
  const until = p.plan.kind === 'ends' && p.plan.paidThrough ? `<strong>${escapeEmailHtml(p.plan.paidThrough)}</strong>` : null;
  const left = p.plan.kind !== 'ends' ? ''
    : p.plan.standing === 'trial' ? ` Its free trial runs to ${until ?? 'its end date'}, and your card won’t be charged.`
      : p.plan.standing === 'retrying' ? ` It ends on ${until ?? 'its renewal date'}. A payment that hasn’t gone through may still be taken from your card.`
        : ` Your card won’t be charged again. The time already paid stays with the team${until ? ` until ${until}` : ''} and isn’t refunded.`;
  const planLine = p.plan.kind === 'ends'
    ? `<p>The team’s plan won’t renew.${left} Your invoices stay in your account, under Account › Plans you pay for.</p>`
    : p.plan.kind === 'ended'
      ? '<p>The team’s plan has ended and your card won’t be charged again. Your invoices stay in your account, under Account › Plans you pay for.</p>'
      : '';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${p.bySupport ? `${team} has a new owner` : `You handed ${team} over`}</h2>
    <p>${p.bySupport ? `Our support team made ${to} the owner of ${team} and a head coach on it. You stay on its staff as a coach, and you’re no longer an owner.` : `${to} owns ${team} now, and is a head coach on it. You stay on its staff as you were, and you’re no longer an owner.`}</p>
    ${planLine}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${p.bySupport ? 'If you didn’t ask for this' : 'If you didn’t do this'}, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * team_plan_stopped_by_payer — Close my account S3-6 (drawing tab 4): the person whose card pays for a coach team's plan, who
 * no longer owns the team, stopped it renewing on their card. To the team's owners: the paid-through date, and that keeping
 * the paid plan after it means taking it up with their own card. Never a plan name, price or offer (CASL service message).
 */
export function teamPlanStoppedByPayerHtml(p: { teamName: string; payerName: string | null; paidThrough: string | null; unpaid?: boolean; openUrl: string }) {
  const team = escapeEmailHtml(p.teamName);
  const payer = p.payerName ? escapeEmailHtml(p.payerName) : 'The person who pays for it';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${escapeEmailHtml(possessive(p.teamName))} plan won’t renew</h2>
    <p>${payer} stopped the team’s plan renewing on their card. It ${p.unpaid ? 'ends on' : 'stays paid through'} ${p.paidThrough ? `<strong>${escapeEmailHtml(p.paidThrough)}</strong>` : 'its renewal date'}, and the team keeps everything until then.</p>
    <p>To keep the paid plan after that date, take it up with your own card on Plan &amp; billing.</p>
    ${warmEmailButton(`Open ${team}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you have a question about this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * team_plan_renews_again — Close my account Stage 4 (owner 2026-12-15, /legal + /accounting): the payer's close had stopped a
 * coach team's plan renewing on their card (`team_plan_stopped_by_payer` told the owners), and their undo kept it renewing.
 * To the same owners: it renews again on the same card, nothing to do. No reason given (/legal: never says the payer closed or
 * reopened an account). Never a plan name, price or offer (CASL service message).
 */
export function teamPlanRenewsAgainHtml(p: { teamName: string; payerName: string | null; renewsOn: string | null; openUrl: string }) {
  const team = escapeEmailHtml(p.teamName);
  const card = p.payerName ? `${escapeEmailHtml(possessive(p.payerName))} card` : 'the same card';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${escapeEmailHtml(possessive(p.teamName))} plan renews again</h2>
    <p>The team’s plan renews again on ${card}${p.renewsOn ? `, next on <strong>${escapeEmailHtml(p.renewsOn)}</strong>` : ''}, as it did before. You don’t need to do anything, and there is nothing to take up.</p>
    ${warmEmailButton(`Open ${team}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you have a question about this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * account_closed — email 13a (Close my account, Stage 4): the person closed their account. The only email with the undo
 * link, and its only copy of the token: the close is rolled back if it does not go. A CASL service message (§9.5, §11): no
 * promotion, no "come back" pitch. The plan lines only for a plan the close set not to renew. Words lib/account-close-words.ts.
 */
export function accountClosedHtml(p: { undoUrl: string; until: string; planLines: string[]; contact: string }) {
  const W = CLOSED_EMAIL_WORDS;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${W.heading}</h2>
    <p>${W.lead}</p>
    ${p.planLines.map(line => `<p>${escapeEmailHtml(line)}</p>`).join('')}
    <p>${W.changed}</p>
    ${warmEmailButton(W.button, p.undoUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(W.fine(p.until))}</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(W.notYou(p.contact))}</p>
  `);
}

/**
 * account_closed_final — email 13b (Close my account, Stage 6, S6-1): the 14 days are over and the nightly wipe deletes the
 * sign-in and contact details right after this goes. Same envelope as 13a with NO button: nothing is left to undo. A CASL
 * service message: no promotion, no offer, no price. Words lib/account-close-words.ts.
 */
export function accountClosedFinalHtml(p: { contact: string }) {
  const W = CLOSED_FINAL_EMAIL_WORDS;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${W.heading}</h2>
    <p>${W.lead}</p>
    <p>${W.stays}</p>
    <p>${W.invoices}</p>
    <p>${W.again}</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${W.last}</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(W.contact(p.contact))}</p>
  `);
}

/**
 * account_close_request — Close my account, Stage 5 (S5-2, ruled 2026-12-15): the public page's emailed link. Its button opens
 * our own page (/auth/close-account/open), which follows the sign-in service's one-time link only on a press, so a mail
 * scanner that opens links changes nothing. A CASL service message: no promotion, no marketing footer.
 */
export function accountCloseRequestHtml(p: { openUrl: string; contact: string }) {
  const W = CLOSE_REQUEST_EMAIL_WORDS;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${W.heading}</h2>
    <p>${W.lead}</p>
    ${warmEmailButton(W.button, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${W.fine}</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">${escapeEmailHtml(W.notYou(p.contact))}</p>
  `);
}

/**
 * team_owner_stepped_in — Close my account Stage 3 C: the team's owner closed their account without handing it over, and
 * this head coach (the longest-serving, S3-3) is its owner now. Sent best effort after the close's own email; never rolls a
 * close back.
 */
export function teamOwnerSteppedInHtml(p: { teamName: string; closerName: string | null; plan: HandoverPlanLine; openUrl: string }) {
  const team = escapeEmailHtml(p.teamName);
  const closer = p.closerName ? escapeEmailHtml(p.closerName) : 'The team’s owner';
  const planLine = p.plan.kind === 'ends'
    ? `<p>The team’s plan won’t renew. It${p.plan.standing ? ' ends on' : '’s paid through'} ${p.plan.paidThrough ? `<strong>${escapeEmailHtml(p.plan.paidThrough)}</strong>` : 'its renewal date'}. To keep the paid plan after that date, take it up with your own card on Plan &amp; billing.</p>`
    : p.plan.kind === 'ended'
      ? '<p>The team’s plan has ended, so the team is on the free plan. To have the paid plan again, take it up with your own card on Plan &amp; billing.</p>'
      : '';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You now own ${team}</h2>
    <p>${closer} is no longer the team’s owner, so you, as the team’s head coach, are its owner now, with Plan &amp; billing.</p>
    ${planLine}
    ${warmEmailButton(`Open ${team}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">Questions? Write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * org_co_owner_notice — Close my account Stage 3, ruling S3-5: every OTHER active owner of a club hears that one owner made an
 * admin a co-owner (an owner can delete the club's records, so no owner is added quietly). A CASL service message on /legal's
 * condition: it never names a plan, price or offer.
 */
export function coOwnerNoticeHtml(p: { orgName: string; byName: string | null; newOwnerName: string | null; openUrl: string; boardWord: string }) {
  const org = escapeEmailHtml(p.orgName);
  const by = p.byName ? escapeEmailHtml(p.byName) : 'Another owner';
  const who = p.newOwnerName ? escapeEmailHtml(p.newOwnerName) : 'an admin';
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${org} has a new co-owner</h2>
    <p>${by} made ${who} a co-owner of ${org}. They can now do everything an owner can, as you can.</p>
    ${warmEmailButton(`Open ${p.boardWord}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t expect this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * The emailed code (Club seats Stage 3, ruling 5): sent to a person with no two-step when they make an Admin, make a
 * co-owner or step down as owner. A transactional security message (no plan, price or offer). The code is in the body only,
 * never the subject (a lock screen shows subjects), and the sent-email log keeps the kind's label, never the body.
 */
export function stepCodeHtml(p: { code: string; what: string; orgName: string }) {
  const org = escapeEmailHtml(p.orgName);
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your code</h2>
    <p>Type this code in FieldLogicHQ to ${escapeEmailHtml(p.what)} in ${org}:</p>
    <p style="font-size:1.8rem;font-weight:700;letter-spacing:0.2em;color:${WARM_EMAIL.ink};margin:1rem 0;">${escapeEmailHtml(p.code)}</p>
    <p>It works once, for 10 minutes.</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t ask for this, someone may be signed in as you. Change your password, then write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

/**
 * An owner stepped down (Club seats Stage 3, rulings 6 and 7): every other active owner gets one (`toStepper` false), and the
 * one stepping down gets a copy (`toStepper` true). Names the billing email's move when it moved. A CASL service message on
 * the co-owner notice's terms: it never names a plan, price or offer.
 */
export function ownerSteppedDownHtml(p: {
  orgName: string;
  stepperName: string | null;
  /** What the person who stepped down chose. */
  then: 'admin' | 'leave';
  toStepper: boolean;
  /** The owner the billing email moved to, when it moved; `toYou` when that is this email's reader. */
  billingMovedTo: { name: string | null; toYou: boolean } | null;
  openUrl: string;
  /** What the organization calls the page the button opens (`membersLabel`): "The board", or "Members" on a Tournament plan. */
  boardWord: string;
}) {
  const org = escapeEmailHtml(p.orgName);
  const who = p.stepperName ? escapeEmailHtml(p.stepperName) : 'An owner';
  const billing = p.billingMovedTo
    ? p.billingMovedTo.toYou
      ? '<p>The plan’s billing email is now your address. The card on the plan hasn’t changed: check it in Plan &amp; billing.</p>'
      : `<p>The plan’s billing email moved to ${p.billingMovedTo.name ? escapeEmailHtml(p.billingMovedTo.name) : 'another owner'}. The card on the plan hasn’t changed.</p>`
    : '';
  if (p.toStepper) {
    return wrap(`
      <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">You stepped down as an owner of ${org}</h2>
      <p>${p.then === 'admin'
        ? `You’re now an Admin of ${org}. Its other owners were told.`
        : `You left ${org}. Your account stays. Its other owners were told, and can invite you again.`}</p>
      ${billing}
      ${p.then === 'admin' ? warmEmailButton('Open the club', p.openUrl) : ''}
      <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t do this, someone may be signed in as you. Change your password, then write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
    `);
  }
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">${who} stepped down as an owner of ${org}</h2>
    <p>${who} ${p.then === 'admin' ? 'is now an Admin of' : 'left'} ${org}. You’re still an owner.</p>
    ${billing}
    ${warmEmailButton(`Open ${p.boardWord}`, p.openUrl)}
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">If you didn’t expect this, write to us at ${FIELDLOGICHQ_CONTACT_EMAIL}.</p>
  `);
}

export function memberRemovedHtml(p: {
  orgName: string;
}) {
  // org.name is admin-editable → escape before interpolating into the (different) recipient's HTML body.
  const org = escapeEmailHtml(p.orgName);
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Your access to ${org} was removed</h2>
    <p>An administrator at <strong>${org}</strong> has removed your access on <strong>FieldLogicHQ</strong>.</p>
    <p>You no longer have access to this workspace. If you think this was a mistake, please contact an administrator at ${org} directly — they can re-invite you.</p>
    <p style="color:${WARM_EMAIL.secondary};font-size:0.82rem;">This message is about your access to ${org} only. Your account and any other organizations, teams, or coaching portals you belong to are unaffected.</p>
  `);
}

export function orgDeletionRequestHtml(p: {
  orgName: string;
  orgSlug: string;
  orgId: string;
  ownerEmail: string;
  planLabel: string;
  reason: string;
  requestedAt: string;
}) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:0.4rem 1rem 0.4rem 0;color:${WARM_EMAIL.secondary};white-space:nowrap;vertical-align:top;">${label}</td><td style="padding:0.4rem 0;color:${WARM_EMAIL.ink};">${value}</td></tr>`;
  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.4rem;margin:0 0 1rem;">Organization Deletion Request</h2>
    <div style="${warmPanelStyle('secondary', { margin: '1.25rem 0' })}">
      <table style="border-collapse:collapse;width:100%;font-size:0.88rem;line-height:1.5;">
        ${row('Organization', `<strong>${escapeHtml(p.orgName)}</strong>`)}
        ${row('Slug', escapeHtml(p.orgSlug))}
        ${row('Org ID', `<span style="${DATA_FACE}font-size:0.8rem;">${escapeHtml(p.orgId)}</span>`)}
        ${row('Owner', escapeHtml(p.ownerEmail))}
        ${row('Plan', escapeHtml(p.planLabel))}
        ${row('Reason', p.reason ? escapeHtml(p.reason) : '<em>No reason provided</em>')}
        ${row('Requested at', escapeHtml(p.requestedAt))}
      </table>
    </div>
  `);
}

/**
 * The acknowledgement of a deletion request, to EVERY active owner (Settings in both workspaces Session 1; /legal L-B,
 * ruled 2026-11-20: a co-owner can object in reply). Words: `ORG_DELETION_WORDS.email`. A reply to the owner's own request,
 * so not a commercial message (CASL, finding 10): no offer, no price, no "come back". The reason is left out on purpose —
 * it can be personal to the sender. Replies go to privacy@ (the send sets `replyTo`).
 */
export function orgDeletionReceivedHtml(lines: { asked: string; reply: string; object: string; signature: string }) {
  return wrap(`
    <p style="margin:0 0 1rem;">${escapeHtml(lines.asked)}</p>
    <p style="margin:0 0 1rem;">${escapeHtml(lines.reply)}</p>
    <p style="margin:0 0 1rem;">${escapeHtml(lines.object)}</p>
    <p style="margin:0;color:${WARM_EMAIL.secondary};">${escapeHtml(lines.signature)}</p>
  `);
}

export function cancellationConfirmationHtml(p: {
  orgName: string;
  planLabel: string;
  retentionUntil: string;
  retainedTournaments: number;
  resubscribeUrl: string;
  /** S4 Part 3: free time caught the end — this sentence ("{org} goes back to free Tournament Plus through {date}.") in
   *  place of the suspension, and no data panel (nothing is suspended or counted down). */
  fellBack?: string | null;
}) {
  // Plans end at renewal Stage 4: this goes on the END date (or End now), so it says the plan has ended, in the windows' words
  // ("suspended", "kept until"), with the billing page's own door, Reactivate {Plan}. /legal 2026-11-16 (CASL): after the end there
  // is no subscription left, so this stays a DATA NOTICE — the date and where to restore it; never a price or an offer.
  if (p.fellBack) {
    // The same notice, transactional: what ended and what the club is on now. No offer, no price, no door to buy.
    return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">${escapeHtml(p.planLabel)} has ended</h2>
    <p style="margin:0 0 1rem;"><strong>${escapeHtml(p.planLabel)}</strong> for <strong>${escapeHtml(p.orgName)}</strong> has ended. ${escapeHtml(p.fellBack)}</p>
  `);
  }
  const archived = p.retainedTournaments === 0 ? ''
    : p.retainedTournaments === 1 ? ' Its tournament is archived.' : ` Its ${p.retainedTournaments} tournaments are archived.`;

  return wrap(`
    <h2 style="color:${WARM_EMAIL.ink};font-size:1.3rem;font-weight:700;margin:0 0 1rem;">${escapeHtml(p.planLabel)} has ended</h2>
    <p style="margin:0 0 1rem;"><strong>${escapeHtml(p.planLabel)}</strong> for <strong>${escapeHtml(p.orgName)}</strong> has ended, and ${escapeHtml(p.orgName)} is now suspended.${archived}</p>
    <div style="${warmPanelStyle('secondary')}">
      <p style="${WARM_EMAIL_STYLE.panelLabel}">Your data</p>
      <p style="margin:0;line-height:1.75;color:${WARM_EMAIL.ink};">Your data is kept until <strong>${p.retentionUntil}</strong>. You can restore it from Plan &amp; billing before then.</p>
    </div>
    ${warmEmailButton(`Reactivate ${escapeHtml(p.planLabel)}`, p.resubscribeUrl)}
  `);
}

/**
 * An allocation reminder to a team's money people (Club Tier Stage 3a, Ask 4). The words are
 * `reminderEmailLines` (lib/club-money-words.ts, /marketing's words, settled 2026-10-07); every line is plain text and
 * escaped here. The reply goes to the club person who sent it — the send sets `replyTo`.
 */
export function allocationReminderHtml(words: { intro: string; items: string[]; total: string; outro: string }): string {
  return wrap(`
      <p style="margin:0 0 0.75rem;">${escapeHtml(words.intro)}</p>
      <ul style="margin:0 0 0.75rem;padding-left:1.25rem;">${words.items.map(i => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      <p style="margin:0 0 0.75rem;font-weight:700;">${escapeHtml(words.total)}</p>
      <p style="margin:0;">${escapeHtml(words.outro)}</p>`);
}
