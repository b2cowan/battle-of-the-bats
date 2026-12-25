/**
 * lib/notify.ts — Central notification dispatch
 *
 * Call notify() from any API route when an event occurs.
 * It resolves recipients, checks opt-outs and preferences,
 * then writes to the bell table and (later) sends push/email.
 *
 * Push dispatch is a Phase E stub — the TODO comment marks the insertion point.
 */

import { supabaseAdmin } from './supabase-admin';
import { reachableEmail } from './account-reachable';
import { effectiveOrgFactsForId } from './entitlement-grants';
import { sendEmail, escapeHtml } from './email';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph } from './email-envelope-warm';
import { sendWebPush, isPushConfigured } from './web-push';
import { sendNativeToUser } from './native-push-send';
import { phoneAlertWords } from './phone-alert-words';
import { captureError } from './observability';
import { membersReachingTournament } from './tournament-limit-server';
import { hasPlanFeature, type PlanFeature } from './plan-features';
import { PUSH_DEFAULT_ON_EVENTS, NOTIFICATION_CATEGORY, OWN_EMAIL_EVENTS, emailStartsOn } from './notification-labels';
import { PAUSE_EXEMPT_EVENTS, filterUnpausedUsers } from './notification-pause';
import { isPreviewOrgId } from './preview-org-server';
import type { NotificationEventType, OrgRole } from './types';

// ── Types ─────────────────────────────────────────────────────────────────────

export type { NotificationEventType };

export interface NotifyOptions {
  orgId: string;
  /** Pass when the event is scoped to a specific tournament (enables opt-out check + staff scoping). */
  tournamentId?: string;
  eventType: NotificationEventType;
  title: string;
  body?: string;
  /** Words for the store app's phone alert when a sender knows its own are not safe there (lib/phone-alert-words.ts). */
  phone?: { title: string; body?: string };
  /** Relative path for deep-link, e.g. /slug/admin/tournaments/registrations */
  link?: string;
  metadata?: Record<string, unknown>;
  /**
   * Optional plan-feature gate (defense-in-depth). When set, notify() skips the
   * entire dispatch if the org's plan does not include this feature — so a call
   * site that forgets its own gate cannot leak a higher-tier notification.
   */
  requiredFeature?: PlanFeature;
  /**
   * Explicit recipient user IDs. If omitted, all active org members are notified
   * (with anyone the club limited to some tournaments kept only for theirs when tournamentId is provided).
   */
  userIds?: string[];
  /**
   * User IDs to exclude from dispatch — typically the user who performed the action.
   * Nobody should be notified about their own actions.
   */
  excludeUserIds?: string[];
}

interface ChannelPrefs {
  bell: boolean;
  push: boolean;
  email: boolean;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Events that never write an in-app bell row (Notification Center Rework P3).
 * Chat ("talk") has its own surface — the Chat-tab unread badge (`useChatUnread`,
 * counted directly off `chat_messages`, independent of the notifications table) — so a
 * bell row would double-count it. Push and email are unaffected: a mention still reaches
 * a user who muted general chat, via push.
 *
 * Derived from `NOTIFICATION_CATEGORY === 'talk'` — the SAME source the bell API uses to
 * exclude these from the list + unread count — so the write side and read side can never
 * drift (a future 'talk' type is auto-suppressed here too, not just hidden by the API).
 */
const BELL_SUPPRESSED_EVENTS: ReadonlySet<NotificationEventType> = new Set(
  (Object.entries(NOTIFICATION_CATEGORY) as [NotificationEventType, string][])
    .filter(([, cat]) => cat === 'talk')
    .map(([evt]) => evt),
);

/** System defaults applied when no preference row exists for a user+org+event. */
function systemDefaults(eventType: NotificationEventType, role: string): ChannelPrefs {
  return {
    bell:  true,
    // Push ON by default for the time-sensitive, action-worthy events (see PUSH_DEFAULT_ON_EVENTS).
    // Only ever reaches a device that has explicitly opted in, so ON here never spams anyone.
    push:  PUSH_DEFAULT_ON_EVENTS.has(eventType),
    // payment_failed starts on for owners and admins; the club's own emails start on for everyone they reach
    email: emailStartsOn(eventType, role),
  };
}

/**
 * ⚠ TITLE AND BODY ARE ESCAPED (Club Tier Stage 3a, 2026-09-30). They are plain text — the bell renders
 * them as text — and many carry words people typed: team names, request descriptions, and from 3a the
 * club's reason for undoing, declining or reversing. They used to be pasted into this HTML raw, so a
 * reason containing markup became markup in someone's inbox. No caller passes HTML (checked at the
 * change: all 33 `notify({` call sites).
 */
function notificationEmailHtml(rawTitle: string, rawBody?: string, link?: string, appUrl = '') {
  const title = escapeHtml(rawTitle);
  const body = rawBody ? escapeHtml(rawBody) : rawBody;
  const linkHtml = link ? warmEmailButton('View', `${appUrl}${link}`) : '';
  const bodyHtml = body ? warmEmailParagraph(body) : '';
  return warmEmailDocument(`
${warmEmailHeading(title)}
${bodyHtml}
${linkHtml}`);
}

// ── Main dispatch ─────────────────────────────────────────────────────────────

export async function notify(opts: NotifyOptions): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
  // Report a missing-VAPID misconfiguration at most once per dispatch (not per
  // recipient/device) so a broken deploy surfaces as a single observability issue.
  let pushMisconfigReported = false;

  // ── Preview-club outbound silence ───────────────────────────────────────────────
  // A preview club (Track P, T1) can never notify anyone — no bell row, no push, no email.
  //
  // FAIL-CLOSED, unlike the user-level pause below: if the preview-club list cannot be resolved we
  // return without dispatching. Staying silent when we cannot tell is the only safe direction —
  // the cost of a wrong "no" is a missed notification on a real org during an outage; the cost
  // of a wrong "yes" is a prospect's preview mailing a stranger.
  try {
    if (await isPreviewOrgId(opts.orgId)) return;
  } catch {
    return;
  }

  try {
    // ── 0. Optional plan-feature guard (defense-in-depth) ───────────────────────
    if (opts.requiredFeature) {
      const facts = await effectiveOrgFactsForId(opts.orgId);
      if (!facts || !hasPlanFeature(facts.planId, opts.requiredFeature)) {
        return;
      }
    }

    // ── 1. Resolve recipients ──────────────────────────────────────────────────

    type Recipient = { userId: string; email: string; role: string };
    const recipients: Recipient[] = [];

    if (opts.userIds && opts.userIds.length > 0) {
      // Explicit list. Each keeps their real role in the org, read in one query: the role decides a default
      // (`systemDefaults` — "Payment failed" emails owners and admins), and a list that named the club's owners
      // used to arrive as plain members and silently lose it (Needs attention clears itself, 2026-10-16: the
      // failed-payment notice now names its owners rather than reaching every member).
      const { data: memberRoles } = await supabaseAdmin
        .from('organization_members')
        .select('user_id, role')
        .eq('organization_id', opts.orgId)
        .in('user_id', opts.userIds);
      const roleOf = new Map((memberRoles ?? []).map(m => [m.user_id as string, m.role as string]));
      for (const userId of opts.userIds) {
        const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
        // A list by account id reaches a closed (banned) account unless it asks (Close my account, test 11).
        const email = reachableEmail(data?.user);
        if (email) recipients.push({ userId, email, role: roleOf.get(userId) ?? 'member' });
      }
    } else {
      // All active org members
      const membersQuery = (cols: string) => supabaseAdmin
        .from('organization_members')
        .select(cols)
        .eq('organization_id', opts.orgId)
        .eq('status', 'active');
      type ReadMember = { id: string; user_id: string; role: OrgRole; limited_to_tournaments?: boolean | null };
      const firstRead = await membersQuery('id, user_id, role, limited_to_tournaments').returns<ReadMember[]>();
      let allMembers = firstRead.data;
      const membersErr = firstRead.error;
      if (membersErr) {
        // Never a silent notice to nobody (/review 2026-12-19): logged, and read again without the limit's fact (a database
        // that has not taken mig 665 yet). A tournament's notice then counts every non-owner as limited to their ticks
        // (`membersReachingTournament` reads a missing fact as limited): fewer people, never more.
        await captureError(membersErr, {
          route: 'lib/notify (all members)', severity: 'warning', org: { id: opts.orgId },
          requestContext: { eventType: opts.eventType },
        });
        allMembers = (await membersQuery('id, user_id, role').returns<ReadMember[]>()).data;
      }

      // For a tournament's notice, anyone the club limited to some tournaments (any role but owner, owner ruling
      // 2026-12-18; mig 665) hears it only when it is one of theirs (`membersReachingTournament`, the one rule).
      let members = allMembers ?? [];
      if (opts.tournamentId) {
        try {
          members = await membersReachingTournament(members, opts.tournamentId);
        } catch (aErr) {
          // A failed read fails CLOSED (owner ruling 2026-11-27): only the owners hear this one notice, never "every
          // tournament" for someone who is limited.
          await captureError(aErr, {
            route: 'lib/notify (tournament-scoped recipients)',
            severity: 'warning',
            org: { id: opts.orgId },
            requestContext: { eventType: opts.eventType, tournamentId: opts.tournamentId },
          });
          members = members.filter(m => m.role === 'owner');
        }
      }

      for (const member of members) {
        const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(member.user_id);
        const email = reachableEmail(authUser?.user);
        if (email) {
          recipients.push({
            userId: member.user_id,
            email,
            role:   member.role as string,
          });
        }
      }
    }

    // ── 2. Filter excluded users (actors should not receive their own actions) ──

    const excludeSet = new Set(opts.excludeUserIds ?? []);
    const filteredRecipients = excludeSet.size > 0
      ? recipients.filter(r => !excludeSet.has(r.userId))
      : recipients;

    // ── 2½. Account-level master pause (Layer 0) ────────────────────────────────
    // A paused user receives NOTHING except the protected floor (payment_failed,
    // chat_mention), which pierce the pause — mirrors the @mention-pierces-mute rule in
    // chat-service. Resolved once per dispatch; skipped entirely for the exempt events
    // (they always deliver, so there's nothing to look up).
    //
    // Fail-open: a lookup error (a transient blip, or the mig-194 table not yet existing if
    // code ships ahead of the migration) must NOT black out the whole dispatch — deliver
    // without the pause filter, matching this function's degrade-gracefully convention.
    let allowedUnpaused: Set<string> | null = null;
    if (!PAUSE_EXEMPT_EVENTS.has(opts.eventType)) {
      try {
        allowedUnpaused = new Set(await filterUnpausedUsers(filteredRecipients.map(r => r.userId)));
      } catch (pauseErr) {
        console.error('[notify] pause lookup failed; delivering without pause filter (fail-open):', pauseErr);
        allowedUnpaused = null;
      }
    }

    // ── 3. Dispatch per recipient ──────────────────────────────────────────────

    for (const recipient of filteredRecipients) {

      // Layer 0: skip a paused recipient (unless this is an exempt, always-on event).
      if (allowedUnpaused && !allowedUnpaused.has(recipient.userId)) continue;

      // 2a. Tournament-level opt-out check (Layer 2)
      if (opts.tournamentId) {
        const { data: tournamentPref } = await supabaseAdmin
          .from('tournament_notification_preferences')
          .select('opted_out')
          .eq('user_id', recipient.userId)
          .eq('tournament_id', opts.tournamentId)
          .eq('event_type', opts.eventType)
          .maybeSingle();

        if (tournamentPref?.opted_out === true) continue;
      }

      // 2b. Global channel preferences (Layer 1) — fall back to system defaults
      const { data: globalPref } = await supabaseAdmin
        .from('notification_preferences')
        .select('channel_bell, channel_push, channel_email')
        .eq('user_id', recipient.userId)
        .eq('org_id', opts.orgId)
        .eq('event_type', opts.eventType)
        .maybeSingle();

      const prefs: ChannelPrefs = globalPref
        ? {
            bell:  globalPref.channel_bell,
            push:  globalPref.channel_push,
            email: globalPref.channel_email,
          }
        : systemDefaults(opts.eventType, recipient.role);

      // 2c. Bell — write to notifications table. Chat events are suppressed here (P3):
      // the Chat-tab unread badge is their surface; a bell row would double-count them.
      if (prefs.bell && !BELL_SUPPRESSED_EVENTS.has(opts.eventType)) {
        const { error: insertErr } = await supabaseAdmin
          .from('notifications')
          .insert({
            org_id:     opts.orgId,
            user_id:    recipient.userId,
            event_type: opts.eventType,
            title:      opts.title,
            body:       opts.body   ?? null,
            link:       opts.link   ?? null,
            metadata:   opts.metadata ?? {},
          });

        // A unique refusal means this exact notice is already open for them (mig 366 — one open copy of an online
        // payments notice): two raises raced, the other won. They have it, so send them nothing more.
        if (insertErr?.code === '23505') continue;
        if (insertErr) {
          console.error('[notify] Bell insert failed:', insertErr.message);
        }
      }

      // 2d. Push — dispatch to all active subscriptions for this user
      if (prefs.push) {
        const { data: subs } = await supabaseAdmin
          .from('push_subscriptions')
          .select('id, endpoint, keys_p256dh, keys_auth')
          .eq('user_id', recipient.userId);

        // If this user has registered devices but the server can't sign pushes,
        // every send below silently no-ops. Surface that once so it's not invisible.
        if ((subs?.length ?? 0) > 0 && !isPushConfigured() && !pushMisconfigReported) {
          pushMisconfigReported = true;
          await captureError(
            new Error('Web push not configured — VAPID keys missing at runtime; push notifications are silently no-op\'ing.'),
            {
              route: 'lib/notify (push dispatch)',
              severity: 'error',
              title: 'Web push not configured (VAPID keys missing)',
              org: { id: opts.orgId },
              requestContext: { eventType: opts.eventType, deviceCount: subs?.length ?? 0 },
            },
          );
        }

        for (const sub of subs ?? []) {
          try {
            await sendWebPush(
              {
                endpoint: sub.endpoint,
                keys: {
                  p256dh: sub.keys_p256dh,
                  auth:   sub.keys_auth,
                },
              },
              {
                title: opts.title,
                body:  opts.body,
                link:  opts.link,
              }
            );

            // Update last_used_at so stale subscriptions can be identified later
            await supabaseAdmin
              .from('push_subscriptions')
              .update({ last_used_at: new Date().toISOString() })
              .eq('id', sub.id);

          } catch (pushErr: unknown) {
            // 410 = subscription expired or revoked — remove it
            const status = (pushErr as { statusCode?: number })?.statusCode;
            if (status === 410 || status === 404) {
              await supabaseAdmin
                .from('push_subscriptions')
                .delete()
                .eq('id', sub.id);
              console.info('[notify] Removed expired push subscription:', sub.endpoint);
            } else {
              // Log AND record to observability — push is best-effort so we never
              // rethrow, but a persistent failure (e.g. a 401/403 VAPID mismatch)
              // must be visible on the error dashboard, not just in CloudWatch.
              console.error('[notify] Push send failed for', sub.endpoint, pushErr);
              await captureError(pushErr, {
                route: 'lib/notify (push dispatch)',
                severity: 'warning',
                title: 'Web push send failed',
                org: { id: opts.orgId },
                user: { id: recipient.userId },
                statusCode: status,
                requestContext: { eventType: opts.eventType },
              });
            }
          }
        }
      }

      // 2d-native. The same alert to the store app's phones (native_push_devices, mig 649): staff notices file under the
      // phone's "Your team and club" group. A person with a browser row AND a phone row is sent both (no guessing they
      // are one phone). Awaited, time-boxed and never throws (lib/native-push-send.ts).
      if (prefs.push) {
        // Google can read this road, so a notice naming a person shows a plain line here (lib/phone-alert-words.ts).
        await sendNativeToUser(recipient.userId, { ...(opts.phone ?? phoneAlertWords(opts.eventType, opts.title, opts.body)), link: opts.link, channel: 'team_club' }, {
          route: 'lib/notify (push dispatch)',
          orgId: opts.orgId,
          eventType: opts.eventType,
        });
      }

      // 2e. Email. Never for a notice whose sender writes the email itself: it asks the same switch, and this would be a second copy.
      if (prefs.email && !OWN_EMAIL_EVENTS.has(opts.eventType)) {
        try {
          const html = notificationEmailHtml(opts.title, opts.body, opts.link, appUrl);
          await sendEmail(recipient.email, opts.title, html, { kind: 'notification', orgId: opts.orgId });
        } catch (emailErr) {
          console.error('[notify] Email send failed for', recipient.email, emailErr);
        }
      }
    }
  } catch (err) {
    // notify() must never throw — it's fire-and-forget from API routes
    console.error('[notify] Dispatch error:', err);
  }
}
