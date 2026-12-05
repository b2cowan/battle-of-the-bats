import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { sendEmail, sendEmailBatch, signupButton, EMAIL_BATCH_SIZE, escapeHtml, type SendEmailResult } from './email';
import type { UnloggedEmailKind } from './email-kinds';
import { buildGuardianUnsubscribeUrl, oneClickUnsubscribeHeaders } from './unsubscribe-token';
import { normalizeGuardianEmail, isSendableGuardianEmail } from './guardian-email';
import { fetchAll as readAllPaged, chunked } from './supabase-paging';
import { familyEnvelopeFooterWords } from './family-mail-footer';
import { WARM_EMAIL_STYLE, warmEmailDocument, warmEmailFootnote, warmEmailHeading } from './email-envelope-warm';
import { eyebrowRepeatsBand, familySenderName, type ClubEmailFacts } from './email-club-identity';

/**
 * lib/family-email.ts — the ONE way to email a family.
 *
 * CASL compliance for family mail is two rules: never mail an address that opted out, and
 * always carry a working per-family unsubscribe with the sender identified. Before this
 * module those two rules lived inside each sender, which meant they held only for as long as
 * every future sender remembered them. Compliance that depends on remembering is compliance
 * that eventually lapses.
 *
 * So `sendFamilyEmail` is the choke point: it re-checks the suppression list itself and
 * appends the footer itself. A caller CANNOT mail an opted-out family through it, and a
 * caller that reaches for the raw `sendEmail` instead is now a visible mistake rather than an
 * indistinguishable one.
 *
 * Callers that need the suppression list up front (to tell a coach "2 families have
 * unsubscribed" before a send) fetch it once with `getFamilySuppressionList` and hand it
 * back in — the guard still runs, it just does not re-query per recipient.
 *
 * ⚠ WHO IS STILL OUTSIDE THIS DOOR, and why (audited 2026-08-18, recounted 2026-08-26, one added
 * 2026-09-17 — the count is the point, so correct it here if you change one):
 *  - **Dues reminders (4 senders).** Deliberate. Transactional — a family cannot mute a bill by
 *    unsubscribing from club announcements (owner ruling 2026-08-18). They identify their sender
 *    but skip the suppression check ON PURPOSE. Do not "fix" them by routing them through here.
 *  - **Tryout offer / waitlist / release USED TO BE ON THIS LIST and no longer exist at all**
 *    (owner ruling 2026-08-26): the platform sends a tryout family nothing on a coach's behalf,
 *    because a rep offer is a custom letter the family signs. The senders were deleted, not
 *    routed through this guard — so this is one fewer exception, but NOT progress on closing the
 *    remaining ones.
 *  - **The free-tier coach's "Email families"** (`lib/basic-coach-announcements.ts`). NOT
 *    deliberate, and NOT fixable by routing it here: `basic_coach_teams` has no `org_id`, and
 *    both the suppression list and the unsubscribe token are keyed on an ORG. A free team has
 *    no org to key against. Closing it needs its own per-team opt-out record — an owner
 *    decision, not a re-route. Until then a paid coach's announcement honours an unsubscribe
 *    and the free-tier one does not, which is the inconsistency to weigh.
 *  - **House-league service notices (Club Tier 9c, owner 2026-10-25, ruling 9c·4): the placement email, the
 *    moved-team email, the practice-change email (11b, `lib/club-schedule-league-mail.ts`) and, since House League 9d-2b
 *    Part 4, the two schedule emails — Schedule published and Games changed (`lib/league-schedule-mail.ts`).** Deliberate, and INSIDE this module rather than beside it: they go through
 *    `sendFamilyServiceBatch` below — the batched sender's service mode. On the dues-reminder ground: news about the
 *    family's own child, so an unsubscribe from club news does not mute it. Same batching, no suppression list, no
 *    unsubscribe link; the club's footnote says why it arrived. Never counted toward a cap (Q12c).
 *  - **The practice plan a coach sends to the STAFF (1 sender — `…/practice-plan/send`,
 *    `lib/practice-plan-email.ts`).** Deliberate, and NOT family mail at all: it goes to the
 *    team's staff, a colleague addressing colleagues about tonight, only when the coach ticks
 *    "Also email them" (owner ruling J, 2026-09-17). On the dues-reminder ground — it skips the
 *    per-event email preference AND the master pause on purpose — and with the same two
 *    boundaries: it names the coach as the sender and its footer says why it arrived. No
 *    unsubscribe: it is not a subscription. Do not route it here (this door is keyed on
 *    families); do not route it through `notify()`'s email channel (that would make it a
 *    preference).
 */

/* PostgREST caps an unbounded read at 1000 rows and says nothing about it. Under-reading HERE
   means failing to suppress someone who opted out, so every read below is paged to exhaustion
   rather than trusted to be short. `.in()` lists are chunked too — that one is a URL-length
   limit, not a row limit, and it fails loudly, but chunking costs nothing. The two loops live in
   lib/supabase-paging.ts (this file kept a private copy until Club Tier Stage 5a, E05, lifted it). */

/** Normalized addresses that have opted out of this org's family email — INCLUDING every other
 *  address belonging to a person who opted out under any one of them.
 *
 *  ⚠ THE EXPANSION IS THE WHOLE POINT (mig 251's recorded Phase-3 warning, closed here
 *  2026-08-18). Opt-outs are filed against an ADDRESS; people change addresses. A parent who
 *  unsubscribed years ago under `old@x` and registers today under `new@y` is the same person and
 *  has already answered. Expanding the set here — rather than asking each sender to look the
 *  person up — is what makes that structural: every caller of `sendFamilyEmail` gets
 *  through-the-person suppression without knowing the concept exists, including callers written
 *  after this comment. The previous design passed the person's addresses in per-call, which held
 *  only for the one door that remembered to do it.
 *
 *  Throws rather than returning empty on error — the send path must FAIL CLOSED. Refusing to
 *  send is a missed message; mailing someone who opted out is a compliance breach, and those
 *  are not the same size of mistake. (Deliberately the opposite posture from the
 *  notification-pause lookup, which fails open because a missed alert is the worse outcome
 *  there.) */
export async function getFamilySuppressionList(orgId: string): Promise<Set<string>> {
  // ⚠ EVERY paged read below is ORDERED, and the ordering column is UNIQUE within the org
  // (`family_email_optouts` is unique on (org_id, email); `org_person_emails` on
  // (org_id, email_normalized)). Page-by-page reads without a deterministic order are not
  // guaranteed to return each row exactly once — a row can shift between requests and be missed
  // by both pages. Here a missed row is an address we fail to suppress, which is the one outcome
  // this module exists to prevent. Paging without ordering is only half of paging.
  const optedOut = await readAllPaged<{ email: string }>((from, to) =>
    supabaseAdmin.from('family_email_optouts')
      .select('email').eq('org_id', orgId).order('email').range(from, to));
  const direct = optedOut.map(row => row.email);
  if (direct.length === 0) return new Set();

  // Which PEOPLE do those addresses belong to? An address nobody has been attached to simply
  // returns no person — it still suppresses itself, via `direct`.
  //
  // Chunks run in PARALLEL: they have no dependency on each other, and this function is also on
  // a page-load path (a coach opening the announcement composer reads the same list to show a
  // reach count), so serialising them would tax a screen, not just a send.
  const personRows = await Promise.all(chunked(direct).map(chunk =>
    readAllPaged<{ person_id: string }>((from, to) =>
      supabaseAdmin.from('org_person_emails')
        .select('person_id').eq('org_id', orgId).in('email_normalized', chunk)
        .order('email_normalized').range(from, to))));
  const personIds = [...new Set(personRows.flat().map(r => r.person_id))];
  if (personIds.length === 0) return new Set(direct);

  // ...and every address those people have ever used, current or former.
  const addressRows = await Promise.all(chunked(personIds).map(chunk =>
    readAllPaged<{ email_normalized: string }>((from, to) =>
      supabaseAdmin.from('org_person_emails')
        .select('email_normalized').eq('org_id', orgId).in('person_id', chunk)
        .order('email_normalized').range(from, to))));
  return new Set([...direct, ...addressRows.flat().map(r => r.email_normalized)]);
}

export interface FamilyEmailContent {
  /** Small uppercase kicker above the title — the team, so a family knows which one. */
  teamName: string;
  /** The organization, named in the footer. CASL requires the sender be identifiable, and
   *  the org is the sender a family recognizes; a team name alone is ambiguous in a club. */
  orgName: string | null;
  title: string;
  /** Plain text. Escaped and newline-converted here — callers never hand-build HTML. */
  body: string;
  /** Optional bulleted lines under the body (a club's practice changes, one line a run — Scheduling end to end Stage 8). Escaped here. */
  list?: readonly string[];
  /** Optional call to action, e.g. "See the full schedule →". */
  cta?: { href: string; label: string };
  /** The family's "Your sign-up" button, by the recipient's normalized address (the club's own Email families, when that
   *  family's sign-up has something to do on the form: lib/club-form-email-links.ts). An address not in it gets no button;
   *  the button is the one `signupButton` every house-league family email wears. */
  signupLinks?: ReadonlyMap<string, string>;
  /** Why this family is receiving it, completing "Sent by {org} because …". */
  reason: string;
  /** The club's face (S3b): the band, the foot and the reply line. Omitted, the email is exactly what S3a shipped. */
  club?: ClubEmailFacts | null;
  /** The one sentence that says where a reply goes (lib/email-club-identity.ts familyReplyPlan), placed between the reason and the unsubscribe link. */
  replyLine?: string | null;
}

/** The shared envelope. One home for the markup AND for the footer that carries sender
 *  identification plus the unsubscribe link. */
function familyEmailHtml(content: FamilyEmailContent, orgId: string, recipientEmail: string): string {
  const sender = content.orgName ? escapeHtml(content.orgName) : escapeHtml(content.teamName);
  const footer = familyEnvelopeFooterWords(sender, escapeHtml(content.reason));
  const unsubscribeUrl = buildGuardianUnsubscribeUrl(orgId, recipientEmail);
  const signup = signupButton(content.signupLinks?.get(recipientEmail));
  const cta = content.cta
    ? `<p style="${WARM_EMAIL_STYLE.paragraph}margin-top:22px;"><a href="${content.cta.href}" style="${WARM_EMAIL_STYLE.textLink}">${escapeHtml(content.cta.label)}</a></p>`
    : '';
  // The band already names the club: an eyebrow that would repeat it is dropped (copy item 6). A team or season stays.
  const eyebrow = content.club && eyebrowRepeatsBand(content.teamName, content.club.name)
    ? ''
    : `<p style="${WARM_EMAIL_STYLE.eyebrow}">${escapeHtml(content.teamName)}</p>\n`;
  // The club paragraph's fixed order: Sent by … because … → where a reply goes → the way out.
  const reply = content.replyLine ? `${escapeHtml(content.replyLine)}<br>\n` : '';
  return warmEmailDocument(`
${eyebrow}${warmEmailHeading(escapeHtml(content.title))}
<div style="${WARM_EMAIL_STYLE.paragraph}">${escapeHtml(content.body)}</div>
${content.list?.length ? `<ul style="${WARM_EMAIL_STYLE.list}">${content.list.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}${signup}${cta}
${warmEmailFootnote(`${footer.sentBy}<br>
${reply}${unsubscribeUrl ? `<a href="${unsubscribeUrl}" style="${WARM_EMAIL_STYLE.finePrintLink}">${footer.unsubscribe}</a>` : ''}`)}`, content.club);
}

/** The inbox's sender name for a family email: the club's name via FieldLogicHQ when the email wears a club, else the platform's own. */
function familyFromName(content: FamilyEmailContent): string | null {
  return content.club ? familySenderName(content.club.name) : null;
}

export type FamilySendResult = SendEmailResult | { status: 'suppressed' };

/**
 * Send one family email. The ONLY sanctioned way to mail a connected guardian.
 *
 * Pass `suppressed` when the caller already loaded the list (a bulk send); omit it and this
 * fetches per recipient. Either way the guard runs — an opted-out address returns
 * `'suppressed'` without a send, so a caller cannot bypass the check by forgetting it.
 *
 * ⚠ SUPPRESSION THROUGH THE PERSON needs nothing from you (rewritten 2026-08-18). An opt-out
 * filed against a FORMER address silences the current one because
 * `getFamilySuppressionList` already expanded the set to every address of every opted-out
 * person — see its comment. This used to be a `personEmails` argument each caller had to
 * remember to pass, which meant it protected exactly the one door that did. There is now
 * nothing to remember and nothing to forget.
 */
export async function sendFamilyEmail(params: {
  /** What this family email is (lib/email-kinds.ts; required on every send, Support console Stage 5). */
  kind: UnloggedEmailKind;
  orgId: string;
  to: string;
  subject: string;
  content: FamilyEmailContent;
  suppressed?: Set<string>;
  /**
   * Where a reply goes — the person who wrote it (Club Tier Stage 5a, Ask 9: "Message this family" replies to its
   * sender). Additive: a sender that omits it keeps today's no-reply behaviour. It never weakens the guard above.
   */
  replyTo?: string | null;
}): Promise<FamilySendResult> {
  const to = normalizeGuardianEmail(params.to);
  if (!to) return { status: 'suppressed' };

  const suppressed = params.suppressed ?? (await getFamilySuppressionList(params.orgId));
  if (suppressed.has(to)) return { status: 'suppressed' };

  return sendEmail(to, params.subject, familyEmailHtml(params.content, params.orgId, to), {
    kind: params.kind, orgId: params.orgId, replyTo: params.replyTo ?? null, fromName: familyFromName(params.content),
    headers: oneClickUnsubscribeHeaders(buildGuardianUnsubscribeUrl(params.orgId, to)),
  });
}

/**
 * The same door for MANY families at once (Club Tier Stage 7c — Families' Email families). Every address passes the
 * same guard `sendFamilyEmail` runs — normalized, checked against the suppression list, given its OWN footer and
 * unsubscribe link — and the ones left go to the provider `EMAIL_BATCH_SIZE` at a time, one batch after the other.
 * Each address's result comes back in the map (an opted-out one is `'suppressed'` and was never handed to the
 * transport). A batch whose request throws (a network failure) is a `'provider_error'` for its addresses, never an
 * escaped error: the caller's claim must always be completed or given back. `onBatch` runs after each batch with the
 * results so far, so a caller can record progress as it goes.
 */
export async function sendFamilyEmailBatch(params: {
  kind: UnloggedEmailKind;
  orgId: string;
  to: readonly string[];
  subject: string;
  content: FamilyEmailContent;
  suppressed: Set<string>;
  replyTo?: string | null;
  onBatch?: (results: ReadonlyMap<string, FamilySendResult>) => Promise<void>;
}): Promise<Map<string, FamilySendResult>> {
  const results = new Map<string, FamilySendResult>();
  const going = new Set<string>();
  const fromName = familyFromName(params.content);
  for (const raw of params.to) {
    const to = normalizeGuardianEmail(raw);
    if (!to || going.has(to) || results.has(to)) continue;
    if (params.suppressed.has(to)) results.set(to, { status: 'suppressed' });
    // The provider takes a batch whole or not at all: one address that is not an address would fail its 99 neighbours.
    else if (!isSendableGuardianEmail(to)) results.set(to, { status: 'provider_error' });
    else going.add(to);
  }
  for (const chunk of chunked([...going], EMAIL_BATCH_SIZE)) {
    let result: SendEmailResult;
    try {
      result = await sendEmailBatch(chunk.map(to => ({
        kind: params.kind, to, subject: params.subject, html: familyEmailHtml(params.content, params.orgId, to), replyTo: params.replyTo ?? null,
        fromName, headers: oneClickUnsubscribeHeaders(buildGuardianUnsubscribeUrl(params.orgId, to)),
      })), params.orgId);
    } catch (err) {
      console.error('[family-email] a batch threw:', err instanceof Error ? err.message : String(err));
      result = { status: 'provider_error' };
    }
    for (const to of chunk) results.set(to, result);
    // Progress is the caller's record, never the send's: a recorder that throws must not stop the batches still to go.
    if (params.onBatch) {
      try { await params.onBatch(results); }
      catch (err) { console.error('[family-email] a batch progress recorder threw (the send goes on):', err instanceof Error ? err.message : String(err)); }
    }
  }
  return results;
}

/** One family's service notice, already built (each family's names its own children, so each html differs). */
export interface FamilyServiceMessage { to: string; subject: string; html: string }

/**
 * The batched sender's SERVICE mode (Club Tier 9c, owner 2026-10-25): the house-league placement and moved-team emails.
 * A family who unsubscribed from club news still gets these (ruling 9c·4, the dues-reminder ground: it is about their own
 * child), so this does NOT read the suppression list and the html carries no unsubscribe link (the caller's envelope
 * says why it arrived). Everything else is `sendFamilyEmailBatch`'s: normalized, an unsendable address refused before the
 * provider sees it, `EMAIL_BATCH_SIZE` at a time, a batch that throws is a `provider_error` and never an escaped error.
 * The results come back in the messages' own order, so the caller can mark each one's row.
 */
export async function sendFamilyServiceBatch(params: {
  kind: UnloggedEmailKind;
  /** The club (lib/email.ts: a preview's mail is refused). */
  orgId: string;
  messages: readonly FamilyServiceMessage[];
  fromName: string | null;
  replyTo?: string | null;
  /** Called as each batch comes back, with the messages' indexes and the batch's answer — so a caller records its rows'
   *  outcomes as they land, not only after the last batch (a request that dies mid-send keeps what already went). */
  onBatch?: (indexes: number[], result: SendEmailResult) => Promise<void>;
}): Promise<SendEmailResult[]> {
  const results: SendEmailResult[] = params.messages.map(() => ({ status: 'provider_error' }));
  const going: { index: number; to: string; subject: string; html: string }[] = [];
  params.messages.forEach((m, index) => {
    const to = normalizeGuardianEmail(m.to);
    if (to && isSendableGuardianEmail(to)) going.push({ index, to, subject: m.subject, html: m.html });
  });
  for (const chunk of chunked(going, EMAIL_BATCH_SIZE)) {
    let result: SendEmailResult;
    try {
      result = await sendEmailBatch(chunk.map(m => ({
        kind: params.kind, to: m.to, subject: m.subject, html: m.html, replyTo: params.replyTo ?? null, fromName: params.fromName,
      })), params.orgId);
    } catch (err) {
      console.error('[family-email] a service batch threw:', err instanceof Error ? err.message : String(err));
      result = { status: 'provider_error' };
    }
    for (const m of chunk) results[m.index] = result;
    if (params.onBatch) {
      try { await params.onBatch(chunk.map(m => m.index), result); }
      catch (err) { console.error('[family-email] a batch\'s outcome was not recorded:', err instanceof Error ? err.message : String(err)); }
    }
  }
  return results;
}
