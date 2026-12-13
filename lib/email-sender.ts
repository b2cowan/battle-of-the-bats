/**
 * lib/email-sender.ts
 *
 * Resend wrapper for FieldLogicHQ marketing emails.
 *
 * Responsibilities:
 *  1. Opt-out check — skip sending if org has email_marketing_opt_out = true
 *  2. Pre-send logging to email_sends (status: 'queued')
 *  3. Unsubscribe token injection into every email footer
 *  4. Resend API call
 *  5. Post-send update to email_sends (status: 'sent' | 'failed')
 *  6. Batch counter increments on email_batches when batchId is provided
 *
 * Usage:
 *   import { sendMarketingEmail } from '@/lib/email-sender';
 *   const result = await sendMarketingEmail({ ... });
 *   // result: 'sent' | 'suppressed' | 'failed'
 */

import { supabaseAdmin } from '@/lib/supabase-admin';
import { FIELDLOGICHQ_CONTACT_EMAIL } from '@/lib/fieldlogichq-contact';
import { buildUnsubscribeUrl, buildUserUnsubscribeUrl, oneClickUnsubscribeHeaders } from '@/lib/unsubscribe-token';
import { isPreviewOrgId } from '@/lib/preview-org-server';
import { isAddressStopped } from '@/lib/email-address-stops';
import { insertAtWarmCardEnd, warmUnsubscribeFooterHtml } from '@/lib/email-envelope-warm';
import { isUndeliverableAddress } from '@/lib/email-undeliverable';
import { fromHeaderFor } from '@/lib/email-club-identity';

const RESEND_API = 'https://api.resend.com/emails';
const FROM = process.env.RESEND_FROM ?? 'FieldLogicHQ <hello@fieldlogichq.ca>';

function htmlToText(html: string): string {
  return html
    // A whole-document email (the warm envelope) has a head with a style block: none of it is words.
    .replace(/<head\b[\s\S]*?<\/head>/i, '')
    // A tournament band's tile (its initials or logo; the game-day reminder, Public tournament pages Ask 12) is a picture
    // of the name beside it, not words, as lib/email-plain-text.ts leaves it out. No email of our own carries one.
    .replace(/<td\b[^>]*\bdata-fl-tile=[^>]*>[\s\S]*?<\/td>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<\/tr>/gi, '\n')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/gi, '$2 ($1)')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Appends a CASL-compliant unsubscribe footer to outgoing marketing email HTML.
 * Injected before the closing </body> or at the end of the HTML string.
 */
function injectUnsubscribeFooter(html: string, unsubscribeUrl: string): string {
  // Inside the card, at its end; before </body> or at the end for a document that is not the envelope
  return insertAtWarmCardEnd(html, warmUnsubscribeFooterHtml(unsubscribeUrl));
}

export interface SendEmailOptions {
  emailKey: string;
  orgId: string;
  toEmail: string;
  toName?: string;
  subject: string;
  html: string;
  batchId?: string;
  /**
   * Set true for transactional emails (welcome, billing) that bypass the
   * marketing opt-out check. CASL allows transactional messages regardless
   * of consent status.
   */
  skipOptOutCheck?: boolean;
  /**
   * Set for emails targeted at an INDIVIDUAL (a coach), not an org. When present, opt-out is
   * checked against that person's own opt-out and the unsubscribe footer opts out THAT PERSON
   * — never the org the send is attributed to (CASL fix). `orgId` is still used for logging.
   */
  recipientUserId?: string;
  /**
   * Optional ISO 8601 timestamp (or Resend natural-language string like "in 1 day")
   * to schedule the send for later via Resend's native `scheduled_at`. When omitted
   * the email sends immediately. Used for the post-plan-selection welcome / upsell
   * emails — no cron required.
   */
  scheduledAt?: string;
  /**
   * A tournament's email to a team sent through here (the game-day reminder; Public tournament pages, Ask 12): the
   * sender name in front of our own address ("{Organizer} via FieldLogicHQ", `tournamentMailFace(...).sendOpts`) and
   * where a reply goes (null: nowhere). Both absent → FieldLogicHQ's own From and contact, as all our own email sends.
   */
  fromName?: string | null;
  replyTo?: string | null;
}

export type SendResult = 'sent' | 'suppressed' | 'failed';

/**
 * Send a marketing email with full logging, opt-out suppression,
 * and unsubscribe footer injection.
 */
export async function sendMarketingEmail(opts: SendEmailOptions): Promise<SendResult> {
  const {
    emailKey,
    orgId,
    toEmail,
    toName,
    subject,
    html,
    batchId,
    skipOptOutCheck = false,
    recipientUserId,
    scheduledAt,
    fromName,
    replyTo,
  } = opts;

  // ── 0. Preview-club outbound silence ─────────────────────────────────────────
  // A preview club (Track P, T1) can never send email to anyone. Reported as 'suppressed', the
  // existing outcome for "we deliberately did not send this", so callers and the send log treat
  // it exactly like an opt-out rather than as a failure. FAIL-CLOSED: if the preview-club list cannot
  // be resolved we suppress, because the cost of wrongly staying silent is a missed email and the
  // cost of wrongly sending is a prospect's preview mailing a stranger.
  try {
    if (await isPreviewOrgId(orgId)) return 'suppressed';
  } catch {
    return 'suppressed';
  }

  // ── 1. Opt-out check — per-person for individual (coach) sends, else per-org ──
  if (!skipOptOutCheck) {
    let optedOut = false;

    if (recipientUserId) {
      const { data: row, error: userErr } = await supabaseAdmin
        .from('user_marketing_opt_outs')
        .select('user_id')
        .eq('user_id', recipientUserId)
        .maybeSingle();
      if (userErr) console.error('[email-sender] User opt-out check error:', userErr);
      optedOut = !!row;
    } else {
      const { data: org, error: orgErr } = await supabaseAdmin
        .from('organizations')
        .select('email_marketing_opt_out')
        .eq('id', orgId)
        .maybeSingle();
      if (orgErr) console.error('[email-sender] Opt-out check error:', orgErr);
      optedOut = org?.email_marketing_opt_out === true;
    }
    // Track P Session P4 (owner 2026-11-26): an address that pressed "no more email from FieldLogicHQ" in the preview email
    // gets no promotional email from us at all, whoever it is sent for. Fail-closed (isAddressStopped).
    if (!optedOut) optedOut = await isAddressStopped(toEmail);

    if (optedOut) {
      await logSend({
        emailKey, orgId, toEmail, toName, subject, batchId,
        status: 'suppressed',
        suppressionReason: 'opt_out',
      });
      await incrementBatchCounter(batchId, 'suppressed');
      return 'suppressed';
    }
  }

  // ── 2. Inject unsubscribe footer — opts out the person for individual sends ──
  const unsubscribeUrl = recipientUserId
    ? buildUserUnsubscribeUrl(recipientUserId)
    : buildUnsubscribeUrl(orgId);
  // No secret, no link (lib/unsubscribe-token.ts): a marketing email that cannot carry a working unsubscribe link is not
  // sent at all (CASL), rather than sent with a dead or forgeable one.
  if (!skipOptOutCheck && !unsubscribeUrl) {
    console.error(`[email-sender] UNSUBSCRIBE_SECRET is not set: ${emailKey} to ${toEmail} not sent (it would have no unsubscribe link)`);
    await logSend({ emailKey, orgId, toEmail, toName, subject, batchId, status: 'failed', suppressionReason: 'no_unsubscribe_secret' });
    await incrementBatchCounter(batchId, 'failed');
    return 'failed';
  }
  const htmlWithFooter = skipOptOutCheck || !unsubscribeUrl ? html : injectUnsubscribeFooter(html, unsubscribeUrl);

  // ── 3. Insert queued send record ──────────────────────────────────────────
  const sendId = await logSend({
    emailKey, orgId, toEmail, toName, subject, batchId,
    status: 'queued',
  });

  // ── 4. Call Resend ────────────────────────────────────────────────────────
  // A reserved test or demo address is recorded as sent and never handed over (lib/email-undeliverable.ts).
  if (isUndeliverableAddress(toEmail)) {
    await updateSend(sendId, 'sent');
    await incrementBatchCounter(batchId, 'sent');
    return 'sent';
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn(`[email-sender] RESEND_API_KEY not set — skipping send for ${emailKey} to ${toEmail}`);
    await updateSend(sendId, 'failed', undefined, 'no_api_key');
    await incrementBatchCounter(batchId, 'failed');
    return 'failed';
  }

  try {
    const res = await fetch(RESEND_API, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromHeaderFor(FROM, fromName),
        to: toName ? `${toName} <${toEmail}>` : toEmail,
        subject,
        html: htmlWithFooter,
        text: htmlToText(htmlWithFooter),
        // Absent → our contact (our own mail). A tournament face's null (the coaches switch off and no public contact) sends
        // no Reply-To, as sendEmail does: the switched-off contact is never named, and a reply goes to the From address.
        ...(replyTo === undefined ? { reply_to: FIELDLOGICHQ_CONTACT_EMAIL } : replyTo ? { reply_to: replyTo } : {}),
        // A transactional send carries no footer link and no header; every other one gives the mail client its own button.
        ...(!skipOptOutCheck && unsubscribeUrl ? { headers: oneClickUnsubscribeHeaders(unsubscribeUrl) } : {}),
        ...(scheduledAt ? { scheduled_at: scheduledAt } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[email-sender] Resend error for ${emailKey}:`, errText);
      await updateSend(sendId, 'failed', undefined, 'send_error');
      await incrementBatchCounter(batchId, 'failed');
      return 'failed';
    }

    const resData = await res.json() as { id?: string };
    const resendId = resData.id;

    await updateSend(sendId, 'sent', resendId);
    await incrementBatchCounter(batchId, 'sent');
    return 'sent';
  } catch (err) {
    console.error(`[email-sender] Network error for ${emailKey}:`, err);
    await updateSend(sendId, 'failed', undefined, 'send_error');
    await incrementBatchCounter(batchId, 'failed');
    return 'failed';
  }
}

// ── Internal helpers ──────────────────────────────────────────────────────────

async function logSend(params: {
  emailKey: string;
  orgId: string;
  toEmail: string;
  toName?: string;
  subject: string;
  batchId?: string;
  status: 'queued' | 'sent' | 'failed' | 'suppressed';
  suppressionReason?: string;
  resendMessageId?: string;
}): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('email_sends')
    .insert({
      email_key: params.emailKey,
      subject: params.subject,
      recipient_org_id: params.orgId,
      recipient_email: params.toEmail,
      recipient_name: params.toName ?? null,
      status: params.status,
      suppression_reason: params.suppressionReason ?? null,
      resend_message_id: params.resendMessageId ?? null,
      batch_id: params.batchId ?? null,
      sent_at: params.status === 'sent' ? new Date().toISOString() : null,
    })
    .select('id')
    .single();

  if (error) {
    console.error('[email-sender] Failed to log email send:', error);
    return null;
  }
  return data?.id ?? null;
}

async function updateSend(
  sendId: string | null,
  status: 'sent' | 'failed',
  resendMessageId?: string,
  suppressionReason?: string,
): Promise<void> {
  if (!sendId) return;
  const { error } = await supabaseAdmin
    .from('email_sends')
    .update({
      status,
      resend_message_id: resendMessageId ?? null,
      suppression_reason: suppressionReason ?? null,
      sent_at: status === 'sent' ? new Date().toISOString() : null,
    })
    .eq('id', sendId);

  if (error) {
    console.error('[email-sender] Failed to update email send status:', error);
  }
}

async function incrementBatchCounter(
  batchId: string | undefined,
  counter: 'sent' | 'failed' | 'suppressed',
): Promise<void> {
  if (!batchId) return;

  // Increment the appropriate counter using a raw RPC or update+increment pattern.
  // Supabase doesn't have a built-in atomic increment via the JS client,
  // so we do a read-then-write here. For a batch of a few dozen orgs
  // this is fine; revisit with a Postgres function if send volume grows.
  const { data, error: fetchErr } = await supabaseAdmin
    .from('email_batches')
    .select(`${counter}_count`)
    .eq('id', batchId)
    .single();

  if (fetchErr || !data) {
    console.error('[email-sender] Failed to fetch batch for counter increment:', fetchErr);
    return;
  }

  const current = (data as Record<string, number>)[`${counter}_count`] ?? 0;

  const { error: updateErr } = await supabaseAdmin
    .from('email_batches')
    .update({ [`${counter}_count`]: current + 1 })
    .eq('id', batchId);

  if (updateErr) {
    console.error('[email-sender] Failed to increment batch counter:', updateErr);
  }
}

/**
 * Create a new email_batches row and return the batch ID.
 * Call this before starting a bulk send loop.
 */
export async function createEmailBatch(params: {
  emailKey: string;
  subject: string;
  triggeredBy: string; // 'signup' | 'platform_admin:<email>'
  recipientCount: number;
}): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('email_batches')
    .insert({
      email_key: params.emailKey,
      subject: params.subject,
      triggered_by: params.triggeredBy,
      recipient_count: params.recipientCount,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (error) {
    console.error('[email-sender] Failed to create email batch:', error);
    return null;
  }
  return data?.id ?? null;
}

/**
 * Mark a batch as complete/failed after all sends have been processed.
 */
export async function finalizeBatch(
  batchId: string,
  status: 'complete' | 'failed',
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('email_batches')
    .update({ status, completed_at: new Date().toISOString() })
    .eq('id', batchId);

  if (error) {
    console.error('[email-sender] Failed to finalize batch:', error);
  }
}

/**
 * Cancel a still-scheduled email for an org by email_key (best-effort, never throws).
 *
 * Used for cancel-on-upgrade: when a free-tier org upgrades, cancel the pending
 * `tournament_plus_upsell` (scheduled ~7 days out via Resend `scheduled_at`) so they
 * don't receive a now-stale "here's what you're missing" nudge after they've upgraded.
 *
 * We don't store the Resend id separately — `sendMarketingEmail` already logged it to
 * `email_sends.resend_message_id`. We look up recent sends for this org + key and call
 * Resend's cancel endpoint. Rows are marked suppressed afterwards so a later upgrade
 * doesn't retry them. If the email already went out (cancel window passed), Resend
 * returns an error which we swallow — there's nothing left to cancel.
 */
export async function cancelScheduledEmail(orgId: string, emailKey: string): Promise<void> {
  try {
    const { data: rows, error } = await supabaseAdmin
      .from('email_sends')
      .select('id, resend_message_id')
      .eq('recipient_org_id', orgId)
      .eq('email_key', emailKey)
      .eq('status', 'sent')
      .not('resend_message_id', 'is', null)
      .order('sent_at', { ascending: false })
      .limit(5);

    if (error || !rows || rows.length === 0) return;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return;

    for (const row of rows) {
      try {
        const res = await fetch(`${RESEND_API}/${row.resend_message_id}/cancel`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!res.ok) {
          // Already delivered or already cancelled — nothing more to do.
          const txt = await res.text().catch(() => '');
          console.warn(`[email-sender] cancel ${emailKey} for org ${orgId}: ${res.status} ${txt}`);
        }
      } catch (err) {
        console.error(`[email-sender] cancel ${emailKey} request error (non-fatal):`, err);
      }

      // Mark suppressed regardless of the Resend outcome so we don't retry this row
      // on every future upgrade.
      await supabaseAdmin
        .from('email_sends')
        .update({ status: 'suppressed', suppression_reason: 'cancelled_on_upgrade' })
        .eq('id', row.id);
    }
  } catch (err) {
    console.error('[email-sender] cancelScheduledEmail error (non-fatal):', err);
  }
}

/**
 * Cancel every still-QUEUED email of one key to these recipients in an org, and SAY whether it worked (Online payments
 * Stage 3 Session B2, P2: "Clear personal details" promises no email goes to the addresses it clears, and a cancel that
 * can't be confirmed stops the clear, owner call 2026-12-13). Unlike `cancelScheduledEmailForRecipient` (best-effort, never
 * says), this asks Resend what each logged send is now: a send already delivered, bounced or cancelled needs nothing; one
 * still `scheduled` is cancelled. True = nothing queued is left; false = Resend couldn't be asked or refused a cancel.
 * The log keeps a `sent` row for a delivered email too (no scheduled time is stored), hence the question first. Kept apart
 * from the best-effort cancel on purpose: that one runs for every team on each schedule publish, where a status question per
 * row would be slow and meet Resend's rate limit; here it runs once, for one team. The scheduler cancels a team's previous
 * reminder before it queues the next, so the rows still `sent` here are few (about one per tournament the coach played).
 */
/** A queued send is at most this old: Resend schedules no further ahead than 30 days, so an older row was delivered. */
const QUEUE_LOOKBACK_MS = 31 * 24 * 60 * 60 * 1000;

export async function cancelQueuedEmailsFor(orgId: string, emailKey: string, recipientEmails: readonly (string | null | undefined)[]): Promise<boolean> {
  const normalized = [...new Set(recipientEmails.map(e => (e ?? '').trim().toLowerCase()).filter(Boolean))];
  if (!normalized.length) return true;
  try {
    const { data: rows, error } = await supabaseAdmin
      .from('email_sends')
      .select('id, resend_message_id')
      .eq('recipient_org_id', orgId)
      .eq('email_key', emailKey)
      .in('recipient_email', normalized)
      .eq('status', 'sent')
      .not('resend_message_id', 'is', null)
      .gte('sent_at', new Date(Date.now() - QUEUE_LOOKBACK_MS).toISOString())
      .order('sent_at', { ascending: false })
      .limit(200);
    if (error) return false;
    if (!rows || rows.length === 0) return true;
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return false;
    const headers = { Authorization: `Bearer ${apiKey}` };
    for (const row of rows) {
      const look = await fetch(`${RESEND_API}/${row.resend_message_id}`, { headers });
      if (look.status === 404) continue; // Resend no longer holds it, so nothing of it is queued
      if (!look.ok) return false;
      const { last_event: state } = (await look.json().catch(() => ({}))) as { last_event?: string };
      if (!state) return false; // an answer that names no state proves nothing: fail closed
      if (state !== 'scheduled') continue;
      const res = await fetch(`${RESEND_API}/${row.resend_message_id}/cancel`, { method: 'POST', headers });
      if (!res.ok) return false;
      await supabaseAdmin.from('email_sends')
        .update({ status: 'suppressed', suppression_reason: 'cancelled_details_cleared' })
        .eq('id', row.id);
    }
    return true;
  } catch (err) {
    console.error('[email-sender] cancelQueuedEmailsFor error:', err);
    return false;
  }
}

/** Email key for the per-team game-day reminder (Phase 5m). Shared by the scheduler
 *  (schedule-publish) and the cancel-on-reject sites so the string never drifts. */
export const COACH_GAME_DAY_REMINDER_EMAIL_KEY = 'coach_game_day_reminder';

/**
 * Cancel a still-scheduled email for ONE recipient (org + key + recipient_email), best-effort,
 * never throws (free-tier Coaches Phase 5m). Unlike `cancelScheduledEmail` (org-wide, built for the
 * single per-org upsell), the game-day reminder is per-team, so a withdrawn/rejected team's reminder
 * must be cancelled WITHOUT touching the other teams' scheduled reminders for the same tournament.
 * `recipientEmail` must match the address the reminder was sent to (the resolved coach recipient).
 */
export async function cancelScheduledEmailForRecipient(
  orgId: string,
  emailKey: string,
  recipientEmail: string,
): Promise<void> {
  try {
    const normalized = recipientEmail.trim().toLowerCase();
    if (!normalized) return;
    const { data: rows, error } = await supabaseAdmin
      .from('email_sends')
      .select('id, resend_message_id')
      .eq('recipient_org_id', orgId)
      .eq('email_key', emailKey)
      .eq('recipient_email', normalized)
      .eq('status', 'sent')
      .not('resend_message_id', 'is', null)
      .order('sent_at', { ascending: false })
      .limit(5);

    if (error || !rows || rows.length === 0) return;

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return;

    for (const row of rows) {
      try {
        const res = await fetch(`${RESEND_API}/${row.resend_message_id}/cancel`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}` },
        });
        if (!res.ok) {
          const txt = await res.text().catch(() => '');
          console.warn(`[email-sender] cancel ${emailKey} for ${normalized}: ${res.status} ${txt}`);
        }
      } catch (err) {
        console.error(`[email-sender] cancel ${emailKey} request error (non-fatal):`, err);
      }
      await supabaseAdmin
        .from('email_sends')
        .update({ status: 'suppressed', suppression_reason: 'cancelled_team_withdrawn' })
        .eq('id', row.id);
    }
  } catch (err) {
    console.error('[email-sender] cancelScheduledEmailForRecipient error (non-fatal):', err);
  }
}
