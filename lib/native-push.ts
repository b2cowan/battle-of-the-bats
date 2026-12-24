/**
 * lib/native-push.ts — Server-only sender for the store app's phones (One App, Android session 2)
 *
 * The browser's alert path is lib/web-push.ts (Web Push, VAPID). The store app is a WebView with no browser alerts, so its
 * phone is addressed through Firebase Cloud Messaging (FCM): this file is the ONE function that sends there, beside the web
 * one, and the only place that knows how. Callers (lib/notify.ts, lib/fan-notify.ts, the test route) hold a person's web
 * rows and phone rows (native_push_devices, mig 649) and send each through its own sender with the SAME payload shape:
 * title, body and a relative `link`. Nothing here decides who is told or what the alert says.
 *
 * Apple's route is not built. `platform` on the row and `sendNativePush` being the single door are what a later iPhone
 * session extends (an `ios` row would go through APNs by way of the same FCM message, or its own branch here).
 *
 * ⚠ Awaited by every caller, time-boxed to PUSH_TIMEOUT_MS: our hosting freezes work started after the reply (the
 * dropped-sends plan, docs/projects/active/HOSTING_DROPPED_SENDS_FIX_PLAN.md), and a guard test fails a send that is not
 * awaited. A token Firebase says is no longer valid throws an error with `statusCode` 410, exactly as the web path's dead
 * subscription does, so every existing "delete the dead address" branch handles it without a second shape.
 *
 * ⚠ The service account's key is a SERVER ENVIRONMENT VALUE the owner sets (FCM_SERVICE_ACCOUNT_JSON: the key file's
 * contents, or the same text base64-encoded). It never enters a repo, a log or a message. No key = `not_configured`, a
 * state and not an error, like the web path with no VAPID keys.
 *
 * Never import from client code.
 */
import { createSign } from 'node:crypto';
/** The same time-box as the web sender (lib/web-push.ts PUSH_TIMEOUT_MS), repeated so this file loads without the web-push package. */
const PUSH_TIMEOUT_MS = 5_000;

/** The two alert groups a phone shows in its own settings (Android "channels"). Created by the shell (MainActivity). */
export type NativeAlertChannel = 'scores' | 'team_club';

export interface NativePushPayload {
  title: string;
  body?: string;
  /** Origin-relative screen to open on a tap (the shell opens it inside the app, on our own address only). */
  link?: string;
  /** Which group the alert files under. Staff and family notices are `team_club`; followed-team scores are `scores`. */
  channel: NativeAlertChannel;
}

/** A thrown send error. `statusCode` 410 = Firebase says this token is no longer valid (delete the row). */
export class NativePushError extends Error {
  statusCode?: number;
  /** Firebase itself named the token as dead. Google can answer a bare 410 for its own reasons; that never sets this. */
  tokenDead: boolean;
  constructor(message: string, statusCode?: number, tokenDead = false) {
    super(message);
    this.name = 'NativePushError';
    this.statusCode = statusCode;
    this.tokenDead = tokenDead;
  }
}

interface ServiceAccount { project_id: string; client_email: string; private_key: string }

let account: ServiceAccount | null | undefined;
/** The service account from the environment, parsed once. Null when it is not set or not readable. */
function serviceAccount(): ServiceAccount | null {
  if (account !== undefined) return account;
  account = null;
  const raw = process.env.FCM_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return account;
  try {
    const text = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    const j = JSON.parse(text) as Partial<ServiceAccount>;
    if (j.project_id && j.client_email && j.private_key) {
      account = { project_id: j.project_id, client_email: j.client_email, private_key: j.private_key };
    } else {
      console.warn('[native-push] FCM_SERVICE_ACCOUNT_JSON is missing project_id, client_email or private_key; phone alerts are off.');
    }
  } catch {
    // Never print the value: it is a key.
    console.warn('[native-push] FCM_SERVICE_ACCOUNT_JSON could not be read; phone alerts are off.');
  }
  return account;
}

if (!process.env.FCM_SERVICE_ACCOUNT_JSON) {
  // Warn at startup, don't crash: the product still boots without phone alerts configured (as web-push does).
  console.warn('[native-push] FCM_SERVICE_ACCOUNT_JSON is not set. Alerts to the store app will be disabled until it is configured.');
}

/** True when the sending key is present and readable, i.e. sendNativePush will attempt delivery rather than no-op. */
export function isNativePushConfigured(): boolean {
  return serviceAccount() !== null;
}

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
// One access token covers both the send and Firebase Installations' server delete (cloud-platform covers every Google API
// the service account has a role for; firebase.messaging alone would not reach Installations).
const SCOPES = 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/cloud-platform';

const b64url = (b: Buffer | string) => Buffer.from(b).toString('base64url');

let cached: { value: string; expiresAt: number } | null = null;
// A mint already in flight: a batch of sends on a cold instance shares one Google round-trip instead of signing one each.
let minting: Promise<string> | null = null;

async function mintAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPES, aud: GOOGLE_TOKEN_URL, iat: now, exp: now + 3600 }));
  const signature = createSign('RSA-SHA256').update(`${head}.${claims}`).sign(sa.private_key);
  const assertion = `${head}.${claims}.${b64url(signature)}`;

  const res = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
    // Its own time-box, not a caller's: one caller giving up must not fail everyone waiting on the same mint.
    signal: AbortSignal.timeout(PUSH_TIMEOUT_MS),
  });
  if (!res.ok) throw new NativePushError(`Google sign-in for the alert service failed (${res.status})`, res.status);
  const j = await res.json() as { access_token?: string; expires_in?: number };
  if (!j.access_token) throw new NativePushError('Google sign-in for the alert service returned no token');
  cached = { value: j.access_token, expiresAt: now + (j.expires_in ?? 3600) };
  return j.access_token;
}

/** A Google access token for the service account (signed-JWT bearer grant), reused until a minute before it expires. */
async function googleAccessToken(): Promise<string> {
  const sa = serviceAccount();
  if (!sa) throw new NativePushError('not configured');
  if (cached && cached.expiresAt - 60 > Math.floor(Date.now() / 1000)) return cached.value;
  minting ??= mintAccessToken(sa).finally(() => { minting = null; });
  return minting;
}

/** Firebase's answers that mean "this token will never work again": delete the row. */
function tokenIsDead(status: number, body: unknown): boolean {
  const err = (body as { error?: { status?: string; message?: string; details?: Array<{ errorCode?: string }> } } | null)?.error;
  const code = err?.details?.find(d => d.errorCode)?.errorCode;
  if (code === 'UNREGISTERED') return true;
  // A bare 404 is NOT a dead token (a wrong project key or a disabled Firebase API answers 404 too, and treating that as dead
  // would delete every phone it touches): only Firebase's own UNREGISTERED answer, handled above, says the token is gone.
  // INVALID_ARGUMENT is also what a malformed message gets; only a complaint about the token itself is a dead address.
  return status === 400 && err?.status === 'INVALID_ARGUMENT' && /registration token/i.test(err.message ?? '');
}

/**
 * Send one alert to one phone. Resolves when Firebase accepted it. Resolves quietly (no send) when no key is configured.
 * Throws NativePushError: `statusCode` 410 when the token is dead (delete its row), the HTTP status otherwise.
 */
export async function sendNativePush(token: string, payload: NativePushPayload, opts: { checkOnly?: boolean } = {}): Promise<void> {
  const sa = serviceAccount();
  if (!sa) return;
  const access = await googleAccessToken();
  // The send's own time-box: see PUSH_TIMEOUT_MS.
  const signal = AbortSignal.timeout(PUSH_TIMEOUT_MS);
  const res = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.project_id)}/messages:send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access}` },
    body: JSON.stringify({
      // Firebase judges the message and the address and answers as a real send would, but delivers nothing.
      ...(opts.checkOnly ? { validate_only: true } : {}),
      message: {
        token,
        // A display message: Android draws it itself with the app closed (the shell's code is not running then), and the
        // tap hands `data` to the shell as extras, which opens `link` (MainActivity.openFromIntent).
        notification: { title: payload.title, ...(payload.body ? { body: payload.body } : {}) },
        // Always a path on our own address (one leading slash): the shell opens it inside the app, never another site.
        data: { link: payload.link && /^\/(?!\/)/.test(payload.link) ? payload.link : '/' },
        android: {
          priority: 'HIGH',
          ttl: '86400s', // 24 hours, as the web path: survives a phone that is off for a while
          notification: { channel_id: payload.channel },
        },
      },
    }),
    signal,
  });
  if (res.ok) return;
  if (res.status === 401) cached = null; // Google revoked it early: mint a fresh one next time instead of failing until expiry
  const body = await res.json().catch(() => null);
  if (tokenIsDead(res.status, body)) throw new NativePushError('token is no longer valid', 410, true);
  throw new NativePushError(`Firebase refused the alert (${res.status})`, res.status);
}

/**
 * Does Firebase say this address will never work again? Asked without sending anything (the phone shows nothing). Only
 * Firebase's own "no longer valid" answer is a yes: no key, a refusal, a timeout or an outage all read as "not known dead",
 * so a working phone is never dropped on a doubt. Never throws, and gives up after CHECK_WAIT_MS (Google sign-in included):
 * a person turning alerts on is waiting for it.
 */
export async function isNativeTokenDead(token: string): Promise<boolean> {
  const answer = sendNativePush(token, { title: 'FieldLogicHQ', channel: 'team_club' }, { checkOnly: true })
    .then(() => false, (err: unknown) => err instanceof NativePushError && err.tokenDead);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const gaveUp = new Promise<boolean>(resolve => { timer = setTimeout(() => resolve(false), CHECK_WAIT_MS); });
  try {
    return await Promise.race([answer, gaveUp]);
  } finally {
    clearTimeout(timer);
  }
}
/** How long the check above may hold up a registration. An unanswered check is simply asked again at the next one. */
const CHECK_WAIT_MS = 2_000;

/**
 * Ask Firebase to delete one installation (Close my account, plan §9.3): Firebase then clears it from live and backup
 * systems within 180 days (its own privacy page). "Already gone" (404) counts as done. Throws on any other refusal, so
 * the close can say the address was not fully removed. No key configured = nothing to call; resolves.
 */
export async function deleteFirebaseInstallation(installationId: string): Promise<void> {
  const sa = serviceAccount();
  if (!sa || !installationId) return;
  const access = await googleAccessToken();
  const signal = AbortSignal.timeout(PUSH_TIMEOUT_MS);
  const res = await fetch(
    // The endpoint Firebase's own Admin SDK uses for installations().deleteInstallation() (firebase-admin-node,
    // installations-request-handler.ts, read 2026-12-15): Firebase documents only the SDK call, not this REST address, so
    // it is proven against a real installation on dev (plan §9 "Session 2 results").
    `https://console.firebase.google.com/v1/project/${encodeURIComponent(sa.project_id)}/instanceId/${encodeURIComponent(installationId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${access}` }, signal },
  );
  if (res.ok || res.status === 404) return;
  throw new NativePushError(`Firebase would not delete the installation (${res.status})`, res.status);
}
