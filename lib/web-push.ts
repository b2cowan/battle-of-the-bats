/**
 * lib/web-push.ts — Server-only Web Push sender
 *
 * IMPORTANT: This module uses the `web-push` npm package which is Node.js-only.
 * Never import this file from client-side code.
 *
 * Consumed by:
 *   - lib/notify.ts         (Phase E9 — dispatch loop)
 *   - API routes are thin callers of notify(), not direct callers here
 */

import webPush from 'web-push';
import { FIELDLOGICHQ_CONTACT_EMAIL } from '@/lib/fieldlogichq-contact';

// ── VAPID setup (runs once on module load) ────────────────────────────────────

const publicKey  = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const email      = process.env.VAPID_EMAIL ?? `mailto:${FIELDLOGICHQ_CONTACT_EMAIL}`;

if (!publicKey || !privateKey) {
  // Warn at startup — don't hard-crash so the app still boots without push configured
  console.warn(
    '[web-push] NEXT_PUBLIC_VAPID_PUBLIC_KEY or VAPID_PRIVATE_KEY is not set. ' +
    'Push notifications will be disabled until these env vars are configured.'
  );
} else {
  webPush.setVapidDetails(email, publicKey, privateKey);
}

/**
 * True when both VAPID keys are present at runtime, i.e. sendWebPush will actually
 * attempt delivery rather than silently no-op. Lets callers (e.g. the self-serve
 * "send test push" route) tell "server not configured" apart from a delivery
 * failure, and lets notify() flag the misconfiguration to observability.
 */
export function isPushConfigured(): boolean {
  return Boolean(publicKey && privateKey);
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface PushSubscriptionKeys {
  p256dh: string;
  auth:   string;
}

export interface PushSubscriptionData {
  endpoint: string;
  keys:     PushSubscriptionKeys;
}

export interface PushPayload {
  title:  string;
  body?:  string;
  link?:  string;
  /** Notification icon URL (e.g. tournament/org logo). The SW falls back to the
   *  platform icon when this is absent. May be absolute or origin-relative. */
  icon?:  string;
}

// ── sendWebPush ───────────────────────────────────────────────────────────────

/** How long one push may sit unanswered before it counts as failed (a socket-idle limit, per device; staff devices go
 *  one after another in lib/notify.ts, so keep it short: a healthy push service answers in well under a second). */
export const PUSH_TIMEOUT_MS = 5_000;

/**
 * Send a Web Push notification to a single subscription.
 *
 * Returns: void on success
 * Throws:  WebPushError with statusCode 410 when the subscription has expired/been revoked
 *          (caller should delete that push_subscriptions row)
 *          Other errors are rethrown as-is.
 */
export async function sendWebPush(
  subscription: PushSubscriptionData,
  payload: PushPayload
): Promise<void> {
  if (!publicKey || !privateKey) {
    // Silently skip — VAPID not configured; don't crash the caller
    return;
  }

  await webPush.sendNotification(
    {
      endpoint: subscription.endpoint,
      keys: {
        p256dh: subscription.keys.p256dh,
        auth:   subscription.keys.auth,
      },
    },
    JSON.stringify(payload),
    {
      TTL: 60 * 60 * 24, // 24 hours — message survives if device is offline
      // Senders wait for this inside the request (Amplify has no waitUntil), so a push service that never answers must
      // not hold a score save or a staff action open: give up after this long (thrown as an ordinary send failure).
      timeout: PUSH_TIMEOUT_MS,
    }
  );
}
