/**
 * lib/platform-email-templates.ts
 *
 * The bridge between the operator-editable `platform_email_templates` rows and the
 * actual email that goes out. This is the "resolver" the migration-083 comment
 * referenced but which was never built — until now, editing a template saved to the
 * DB but never changed a single sent email.
 *
 * Two consumption modes:
 *
 *  1. TRANSACTIONAL (builder-native default): the hardcoded lib/email.ts builder stays
 *     the source of truth for the DEFAULT. The stored template is applied ONLY when an
 *     operator has explicitly customised it (`is_customised = true`). Safety property:
 *     a non-customised transactional email is byte-for-byte what it is today.
 *
 *  2. MARKETING (markup-native): the founding-season campaigns live entirely as markup
 *     rows (seeded in migration 179). Both the default AND any customisation are the
 *     row's markup, so send == preview == default. `alwaysRenderFromTemplate: true`
 *     selects this mode. The `fallback` is a belt-and-suspenders default used only if
 *     the row is missing (e.g. migration not yet applied in some environment).
 *
 * Either way, ANY DB error falls back to the provided default — the send never breaks
 * because a template lookup failed.
 */

import { supabaseAdmin } from '@/lib/supabase-admin';
import { wrap, sendEmail, type SendEmailResult } from '@/lib/email';
import type { EmailKind } from '@/lib/email-kinds';
import { warmEmailDocument } from '@/lib/email-envelope-warm';
import { familySenderName, type ClubEmailFacts, type FamilyMailFace } from '@/lib/email-club-identity';
import { accountNoticeFootnoteHtml } from '@/lib/family-mail-footer';
import type { MailFace } from '@/lib/club-email-context';
import {
  renderHeadingAndBody,
  fillSubjectTokens,
  type EmailVars,
  type TokenMode,
} from '@/lib/email-markup';

/**
 * Render a full platform email (heading + body markup) inside the shared FieldLogicHQ
 * envelope (`wrap()`: the warm one, for every key, since The public face's S3a). Used by the send path and the
 * server-side preview so both render through the exact same pipeline. `footerHtml` is appended inside the envelope (e.g. a
 * sample unsubscribe block for previews); real marketing sends get their unsubscribe
 * footer injected downstream by lib/email-sender.ts, so send callers pass none.
 */
export function renderPlatformEmailHtml(p: {
  heading: string;
  body: string;
  vars?: EmailVars;
  footerHtml?: string;
  /** A family email's club (The public face, warm: S3b): the card wears its band and platform line. Omitted, the plain envelope. */
  club?: ClubEmailFacts | null;
  mode?: TokenMode;
}): string {
  const inner = renderHeadingAndBody({ heading: p.heading, body: p.body, vars: p.vars, mode: p.mode });
  const content = `${inner}\n${p.footerHtml ?? ''}`;
  return p.club ? warmEmailDocument(content, p.club) : wrap(content);
}

/**
 * A FAMILY email's club-facing parts for a customised template: the club to wear and the footnote (why it was sent, where a
 * reply goes). The operator's heading and body stay theirs; only the card around them is the club's. `reason` completes
 * "Sent by {club} because …".
 */
export type FamilyTemplateFace = { face: FamilyMailFace; reason: string };

export function familyTemplateParts(family: FamilyTemplateFace | undefined): { club?: ClubEmailFacts; footerHtml?: string } {
  if (!family) return {};
  return {
    club: family.face.club,
    footerHtml: accountNoticeFootnoteHtml({ clubName: family.face.club.name, reason: family.reason, replyLine: family.face.replyLine }),
  };
}

export type PlatformEmailTemplate = {
  key: string;
  label: string;
  description: string;
  subject: string;
  heading: string;
  body: string;
  cta_label: string | null;
  cta_url_pattern: string | null;
  variables: string[];
  category: string;
  is_customised: boolean;
  updated_at: string;
  updated_by: string | null;
};

export type ResolvedEmail = {
  subject: string;
  html: string;
  /** Which source produced this render — useful for logging / debugging. */
  source: 'customised' | 'template' | 'default';
};

/** Fetch a single template row (or null if missing / on error). */
export async function resolvePlatformTemplate(
  key: string,
): Promise<PlatformEmailTemplate | null> {
  const { data, error } = await supabaseAdmin
    .from('platform_email_templates')
    .select('*')
    .eq('key', key)
    .maybeSingle();

  if (error || !data) return null;
  return data as PlatformEmailTemplate;
}

/** Has a platform admin customised this email's words? A sender that adds something the template has no place for (the
 *  registration email's confirm panel, Signed-in family accounts Stage 2, Part 4) asks first. Never throws: an error
 *  reads as "no", and that sender then sends its own built email, never the template. */
export async function isPlatformTemplateCustomised(key: EmailKind): Promise<boolean> {
  try {
    return (await resolvePlatformTemplate(key))?.is_customised === true;
  } catch {
    return false;
  }
}

/**
 * If the CTA is expressed via the dedicated cta_label / cta_url_pattern columns (as the
 * transactional templates are), append it to the body markup as a `::button` so the one
 * renderer handles it. Marketing campaigns carry their CTAs inline in the body and leave
 * these columns null, so this is a no-op for them.
 */
function bodyWithCta(row: PlatformEmailTemplate, dropCta = false): string {
  if (dropCta || !row.cta_label) return row.body;
  const url = row.cta_url_pattern ?? '#';
  return `${row.body}\n\n::button ${row.cta_label} | ${url}`;
}

/**
 * Render subject + branded HTML from an ALREADY-FETCHED template row + variable values.
 * Used by the marketing send path (which fetches the row once, then renders per
 * recipient) and by the preview endpoint. Whether the row is a default seed or an
 * operator customisation, the render is identical — so send == preview == default.
 */
export function renderTemplateEmail(
  row: PlatformEmailTemplate,
  vars: EmailVars,
  opts?: { footerHtml?: string },
): { subject: string; html: string } {
  const html = renderPlatformEmailHtml({
    heading: row.heading,
    body: bodyWithCta(row),
    vars,
    footerHtml: opts?.footerHtml,
  });
  return { subject: fillSubjectTokens(row.subject, vars), html };
}

/**
 * Resolve the subject + branded HTML for a platform email.
 *
 * @param key                    the platform_email_templates key
 * @param vars                   variable values to fill into subject/body tokens
 * @param fallback               the hardcoded default { subject, html } (built by the caller)
 * @param alwaysRenderFromTemplate  true for markup-native marketing campaigns
 */
export async function renderResolvedEmail(opts: {
  key: string;
  vars: EmailVars;
  fallback: { subject: string; html: string };
  alwaysRenderFromTemplate?: boolean;
  /** A family email's club, footnote and reply line, for a customised template (the builders' own default already wears them). */
  family?: FamilyTemplateFace;
  /** A tournament email's band alone (Public tournament pages, Ask 12): a customised template wears it, with no family
   *  footnote. The builder's own default already wears it. Ignored beside `family`. */
  club?: ClubEmailFacts | null;
  /** Words a template must NOT change, rendered by code after the operator's body when it is customised (the caller's default
   *  already holds them): the purchase email's figures, cancel and refund lines (GST/HST 6.4, /legal 6). */
  fixedHtml?: string;
  /** The fixed words carry the email's one button (the yearly reminder's billing button, GST/HST 6.6 fixes): a customised row's
   *  own button is dropped, so the email never shows two. Only with `fixedHtml`; every other email renders as before. */
  fixedCarriesButton?: boolean;
}): Promise<ResolvedEmail> {
  const { key, vars, fallback, alwaysRenderFromTemplate = false } = opts;

  let row: PlatformEmailTemplate | null = null;
  try {
    row = await resolvePlatformTemplate(key);
  } catch {
    row = null;
  }

  const useTemplate = !!row && (row.is_customised || alwaysRenderFromTemplate);
  if (!row || !useTemplate) {
    return { subject: fallback.subject, html: fallback.html, source: 'default' };
  }

  const face = opts.family ? familyTemplateParts(opts.family) : { club: opts.club ?? undefined };
  // The fixed words go after the operator's body, before a family email's own foot.
  const fixed = opts.fixedHtml ? { footerHtml: [opts.fixedHtml, face.footerHtml].filter(Boolean).join('\n') } : {};
  const html = renderPlatformEmailHtml({
    ...face,
    ...fixed,
    heading: row.heading,
    body: bodyWithCta(row, !!opts.fixedHtml && opts.fixedCarriesButton === true),
    vars,
  });
  const subject = fillSubjectTokens(row.subject, vars);
  return { subject, html, source: row.is_customised ? 'customised' : 'template' };
}

/**
 * Drop-in replacement for a transactional `sendEmail(to, subject, defaultHtml)` call that
 * applies the operator's saved override when the template is customised, and otherwise
 * sends the caller's default (the hardcoded lib/email.ts builder output) BYTE-FOR-BYTE.
 *
 * At a send site:
 *   await sendEmail(to, subject, someBuilderHtml(p));
 * becomes:
 *   await sendTransactionalEmail({ key, to, vars, defaultSubject: subject, defaultHtml: someBuilderHtml(p) });
 *
 * `vars` must use the template's declared token names (see the migration-083 seed's
 * `variables` array), which occasionally differ from the builder's param names.
 */
/** The face a transactional email wears: a family's, a tournament's, or none — never both. */
type TransactionalFace =
  /** A FAMILY email (a registration email, the tryout receipt): the club it wears, why it was sent and where a reply goes. It also names the sender in the inbox. */
  | { family?: FamilyTemplateFace; tournament?: undefined }
  /**
   * A TOURNAMENT email to a team (Public tournament pages, Ask 12): `tournamentMailFace`'s band and its own From and
   * Reply-To, no family footnote. ⚠ Never re-derive the From from the band: a tournament band is named for the
   * TOURNAMENT, and the sender is the organizer (`sendOpts`). Null (a face that could not be read) is the plain card with
   * today's From.
   */
  | { tournament?: Pick<MailFace, 'club' | 'sendOpts'> | null; family?: undefined };

export async function sendTransactionalEmail(opts: {
  /** The template's key, which is also the email's kind (lib/email-kinds.ts; Support console Stage 5, Q8). */
  key: EmailKind;
  to: string;
  vars: EmailVars;
  defaultSubject: string;
  defaultHtml: string;
  /** The club this email is for, or null for our own mail (required, as on sendEmail: a preview's mail is refused). Also the log's club. */
  orgId: string | null;
  /** The person whose action sent it (logged kinds only; lib/email.ts). */
  askedBy?: string | null;
  /** The mail service's once-only key (24 hours): a retried send under the same key goes once (Plans end at renewal, G7). */
  idempotencyKey?: string;
  /** Send the caller's default even when the template is customised: for a copy whose words a template cannot carry
   *  (the second parent's sign-up confirmation, Signed-in family accounts Stage 3). Same kind, log and envelope. */
  builtInOnly?: boolean;
  /** Fixed words a customised template keeps (see renderResolvedEmail). */
  fixedHtml?: string;
  /** The fixed words carry the email's one button (see renderResolvedEmail). */
  fixedCarriesButton?: boolean;
} & TransactionalFace): Promise<SendEmailResult> {
  const { subject, html } = opts.builtInOnly
    ? { subject: opts.defaultSubject, html: opts.defaultHtml }
    : await renderResolvedEmail({
      key: opts.key,
      vars: opts.vars,
      fallback: { subject: opts.defaultSubject, html: opts.defaultHtml },
      family: opts.family,
      club: opts.tournament?.club,
      fixedHtml: opts.fixedHtml,
      fixedCarriesButton: opts.fixedCarriesButton,
    });
  const log = { kind: opts.key, orgId: opts.orgId, askedBy: opts.askedBy, ...(opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : {}) };
  if (opts.tournament) return sendEmail(opts.to, subject, html, { ...log, ...opts.tournament.sendOpts });
  if (!opts.family) return sendEmail(opts.to, subject, html, log);
  return sendEmail(opts.to, subject, html, {
    ...log,
    replyTo: opts.family.face.replyTo ?? null,
    fromName: familySenderName(opts.family.face.club.name),
  });
}
