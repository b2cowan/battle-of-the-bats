import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { sendEmail } from './email';
import { isUndeliverableAddress } from './email-undeliverable';
import { getBootstrapAdminEmails } from './platform-auth';
import { legalToday } from './legal-documents';
import {
  noticeNewUse, noticeStillSendable, policyNoticeEmail, policyNoticeFor, policyNoticeSubject, POLICY_NOTICE_REPLY_TO,
  sendByDate, STALE_CLAIM_MS, stillOwed, type PolicyNotice,
} from './policy-notice-words';

/**
 * "SEND THE NOTICE" (Club Website Stage 3, Session 3A2; Privacy §13). One email per account holder per notice, sent only when
 * the owner presses the button in platform admin — nothing here runs by itself, and no job calls it.
 *
 *   · WHO: `policy_notice_audience()` (mig 558) — confirmed, live, not staff, not an account whose every club is a test club
 *     or a preview — less any reserved test address (`isUndeliverableAddress`), which would be answered "sent" unsent.
 *   · ONCE: each send is CLAIMED first (a row in `policy_notice_sends`, unique on notice and account), then sent, then stamped
 *     `sent_at`. A failed send deletes its claim; a claim left with no `sent_at` by a cut-off request is taken again after
 *     `STALE_CLAIM_MS` under the same once-only key (the mail service remembers it 24 hours). A second press sends nobody twice.
 *   · PACED: one email at a time, at least SEND_GAP_MS apart, inside a BUDGET per request (server functions end at about 30
 *     seconds, the `two-step-grace-emails.ts` reasoning). The page presses again by itself until nobody is left.
 *   · REFUSED once fewer than 30 days remain before the date (owner ruling 2026-11-27: the fix is to move the upcoming version
 *     later, which is a new notice), and when no approved words cover the texts it announces (`noticeNewUse`).
 */

const SEND_GAP_MS = 600;
export const POLICY_NOTICE_BUDGET_MS = 15_000;
const SEND_TIMEOUT_MS = 6_000;
const PAGE = 1000;

type AudienceRow = { user_id: string; email: string; claimed_at: string | null; sent_at: string | null };

export interface PolicyNoticeStatus {
  notice: PolicyNotice | null;
  /** The email's subject line; null with no notice. */
  subject: string | null;
  /** The last day it may be sent; null with no notice. */
  sendBy: string | null;
  /** Approved words cover what it announces (`noticeNewUse`). */
  hasWords: boolean;
  sendable: boolean;
  /** Account holders this notice reaches, and how many of them it has reached. */
  total: number;
  sent: number;
  remaining: number;
}

async function audience(notice: PolicyNotice): Promise<AudienceRow[]> {
  const exclude = getBootstrapAdminEmails();
  const out: AudienceRow[] = [];
  let after: string | null = null;
  for (;;) {
    const { data, error } = await supabaseAdmin.rpc('policy_notice_audience', {
      p_notice_key: notice.key, p_exclude_emails: exclude, p_after: after, p_limit: PAGE,
    });
    if (error) throw error;
    const rows = (data ?? []) as AudienceRow[];
    // Ends on an EMPTY page, never a short one: a server row cap below PAGE would otherwise cut the audience silently.
    if (rows.length === 0) return out;
    out.push(...rows.filter(r => !isUndeliverableAddress(r.email)));
    after = rows[rows.length - 1].user_id;
  }
}

/** The page's figures, from rows already read (`extraSent` = sent in this request since the read). */
function statusOf(notice: PolicyNotice, today: string, rows: AudienceRow[], now: number, extraSent = 0): PolicyNoticeStatus {
  const sent = rows.filter(r => r.sent_at).length + extraSent;
  return {
    notice, subject: policyNoticeSubject(notice), sendBy: sendByDate(notice.effectiveOn), hasWords: noticeNewUse(notice) !== null,
    sendable: noticeStillSendable(notice, today), total: rows.length, sent,
    remaining: Math.max(0, rows.filter(r => stillOwed(r, now)).length - extraSent),
  };
}

const NO_NOTICE: PolicyNoticeStatus = {
  notice: null, subject: null, sendBy: null, hasWords: false, sendable: false, total: 0, sent: 0, remaining: 0,
};

export async function policyNoticeStatus(today: string = legalToday(), now: number = Date.now()): Promise<PolicyNoticeStatus> {
  const notice = policyNoticeFor(today);
  return notice ? statusOf(notice, today, await audience(notice), now) : NO_NOTICE;
}

async function claim(notice: PolicyNotice, row: AudienceRow): Promise<boolean> {
  if (row.claimed_at === null) {
    const { data, error } = await supabaseAdmin
      .from('policy_notice_sends')
      .upsert(
        { notice_key: notice.key, effective_on: notice.effectiveOn, documents: notice.documents, user_id: row.user_id },
        { onConflict: 'notice_key,user_id', ignoreDuplicates: true },
      )
      .select('user_id');
    return !error && (data?.length ?? 0) > 0;
  }
  // A stale claim: take it again only while it is still stale (another press that just took it moved claimed_at to now).
  // Compared as "older than the cut-off", never by equality with the text we read, which a timestamp round trip can alter.
  const { data, error } = await supabaseAdmin
    .from('policy_notice_sends')
    .update({ claimed_at: new Date().toISOString() })
    .eq('notice_key', notice.key).eq('user_id', row.user_id).is('sent_at', null)
    .lt('claimed_at', new Date(Date.now() - STALE_CLAIM_MS).toISOString())
    .select('user_id');
  return !error && (data?.length ?? 0) > 0;
}

async function giveBack(notice: PolicyNotice, userId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('policy_notice_sends').delete().eq('notice_key', notice.key).eq('user_id', userId).is('sent_at', null);
  if (error) console.error('[policy notice] claim not given back', error.message);
}

export type PolicyNoticeRefusal = 'no_notice' | 'too_late' | 'no_words' | 'no_mail_key';
export type PolicyNoticeSendResult =
  | { ok: false; reason: PolicyNoticeRefusal }
  | { ok: true; sentNow: number; failedNow: number; status: PolicyNoticeStatus };

/** One press (or one of the page's follow-on presses): send to whoever is still owed, within the budget. */
export async function sendPolicyNotice(opts: { askedBy: string; origin: string; today?: string; stopAt?: number }): Promise<PolicyNoticeSendResult> {
  const today = opts.today ?? legalToday();
  const stopAt = opts.stopAt ?? Date.now() + POLICY_NOTICE_BUDGET_MS;
  const notice = policyNoticeFor(today);
  if (!notice) return { ok: false, reason: 'no_notice' };
  if (!noticeStillSendable(notice, today)) return { ok: false, reason: 'too_late' };
  const mail = policyNoticeEmail(notice, opts.origin);
  if (!mail) return { ok: false, reason: 'no_words' };
  // No mail key (a local machine): nothing can go, so nothing is claimed and nothing reads as sent.
  if (!process.env.RESEND_API_KEY) return { ok: false, reason: 'no_mail_key' };

  const startedAt = Date.now();
  const rows = await audience(notice);
  let sentNow = 0;
  let failedNow = 0;
  let lastSendAt = 0;
  for (const row of rows) {
    if (!stillOwed(row, Date.now())) continue;
    if (Date.now() + SEND_GAP_MS + SEND_TIMEOUT_MS > stopAt) break;
    if (!(await claim(notice, row))) continue;
    // The gap runs from the last send's start, so the claim's round trip counts toward it.
    const wait = lastSendAt + SEND_GAP_MS - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastSendAt = Date.now();
    const result = await sendEmail(row.email, mail.subject, mail.html, {
      kind: 'policy_notice', orgId: null, askedBy: opts.askedBy, replyTo: POLICY_NOTICE_REPLY_TO,
      idempotencyKey: `policy-notice:${notice.key}:${row.user_id}`, timeoutMs: SEND_TIMEOUT_MS,
    });
    if (result.status === 'sent') {
      const { error } = await supabaseAdmin
        .from('policy_notice_sends').update({ sent_at: new Date().toISOString() })
        .eq('notice_key', notice.key).eq('user_id', row.user_id);
      if (error) console.error('[policy notice] sent but not stamped (the next press re-sends under the same key)', error.message);
      sentNow += 1;
    } else {
      failedNow += 1;
      // A definite refusal (a bad address) keeps its claim, so it is tried again only once it goes stale, not first on every
      // press. Anything else may have gone after all: the claim goes back, and the retry carries the same once-only key.
      if (!result.refused) await giveBack(notice, row.user_id);
      // The mail service is busy: stop this call rather than claiming and giving back every row left; the page calls again.
      if (result.throttled) break;
    }
  }
  // The figures from the one read, moved on by this request's sends (no second read of every account).
  return { ok: true, sentNow, failedNow, status: statusOf(notice, today, rows, startedAt, sentNow) };
}
