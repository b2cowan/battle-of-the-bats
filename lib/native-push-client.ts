'use client';
/**
 * lib/native-push-client.ts — the store app's side of alerts (One App, Android session 2; plan ONE_APP_PLAN.md §9).
 *
 * Inside the store app (a WebView, no browser alerts) the phone is addressed through Firebase Cloud Messaging. The shell
 * carries @capacitor/push-notifications (permission, token, token-refresh event) and the shell's own FlhqAlerts plugin
 * (installation id, notification settings, model name); this module is the page's only door to both. Browsers never reach
 * it: `isPushSupported()` in lib/push-client.ts stays exactly what it was for them, and lib/push-client.ts calls in here
 * only when `isNativePushAvailable()`.
 *
 * Why the page reads `window.Capacitor.Plugins`: the product is a remote page (the shell's server.url) and bundles no
 * Capacitor code; the shell's bridge puts every native plugin on `window.Capacitor.Plugins` (the same way the status-bar
 * colour reaches the shell). The shell refuses FlhqAlerts calls from any page but ours.
 *
 * What it does, in order, when a person turns alerts on (`enableNativeAlerts`): if Android's permission is already given,
 * register; otherwise show OUR screen first (what the alerts are, optional, stoppable) and only then Android's box; after
 * two refusals Android never asks again, so say so and offer the phone's settings. Registering = ask the phone for its
 * token and Firebase installation id and send both to the server against the signed-in person. Sign-out removes the row
 * and deletes the token (`detachNativeOnSignOut`), so the next person on the phone is not addressable as the last.
 */

import { isAppShell } from './app-shell';
import { STORE_APP_ALERT_WORDS as W } from './store-app-words';

type PermissionState = 'granted' | 'prompt' | 'prompt-with-rationale' | 'denied';

interface PluginHandle { remove: () => Promise<void> }
interface PushPlugin {
  checkPermissions(): Promise<{ receive: PermissionState }>;
  requestPermissions(): Promise<{ receive: PermissionState }>;
  register(): Promise<void>;
  unregister(): Promise<void>;
  addListener(event: 'registration', cb: (e: { value: string }) => void): Promise<PluginHandle>;
  addListener(event: 'registrationError', cb: (e: { error: string }) => void): Promise<PluginHandle>;
}
interface AlertsPlugin {
  info(): Promise<{ model?: string }>;
  installationId(): Promise<{ id: string }>;
  openSettings(): Promise<void>;
}

function plugins(): { push: PushPlugin; alerts: AlertsPlugin } | null {
  if (typeof window === 'undefined') return null;
  const P = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown> } }).Capacitor?.Plugins;
  const push = P?.PushNotifications as PushPlugin | undefined;
  const alerts = P?.FlhqAlerts as AlertsPlugin | undefined;
  return push && alerts ? { push, alerts } : null;
}

/** True only inside the store app, when the shell carries the alert plugins. False in every browser. */
export function isNativePushAvailable(): boolean {
  return isAppShell() && plugins() !== null;
}

/** The app's version from its marker (`FieldLogicHQApp/0.5 (Android; …)`), for the stored row. */
function appVersion(): string | null {
  return /FieldLogicHQApp\/([^\s]+)/.exec(navigator.userAgent)?.[1] ?? null;
}

export type NativePermission = PermissionState;

/** Android's permission for alerts. `denied` after two refusals means Android will not ask again. */
export async function nativePermission(): Promise<NativePermission> {
  const p = plugins();
  if (!p) return 'denied';
  try {
    lastSeen = (await p.push.checkPermissions()).receive;
  } catch {
    lastSeen = 'denied';
  }
  return lastSeen;
}
/** The last answer Android gave, so a change made in the phone's settings can be noticed when the app comes back. */
let lastSeen: PermissionState | null = null;

export function openPhoneNotificationSettings(): Promise<void> {
  return plugins()?.alerts.openSettings().catch(() => {}) ?? Promise.resolve();
}

// ── The token: one listener for the life of the page, so a refresh from Firebase is never missed ──────────────────────

let currentToken: string | null = null;
let turnedOff = false;              // this phone's alerts were turned off in this launch: a plain read must not quietly register again
let wantRows = false;               // a signed-in registration succeeded this launch: refreshed tokens go to the server
let listening = false;
const waiters = new Set<(token: string | null) => void>();

async function sendToServer(token: string): Promise<void> {
  const p = plugins();
  let model: string | null = null;
  let installationId: string | null = null;
  try { model = (await p?.alerts.info())?.model ?? null; } catch { /* the label is a nicety */ }
  try { installationId = (await p?.alerts.installationId())?.id ?? null; } catch { /* server then cannot ask Firebase to delete it */ }
  const res = await fetch('/api/notifications/push/native', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, installationId, deviceLabel: W.deviceLabel(model), appVersion: appVersion(), platform: 'android' }),
  });
  if (!res.ok) throw new Error(res.status === 401 ? 'signedOut' : 'save');
}

function ensureListeners(p: PushPlugin): void {
  if (listening) return;
  listening = true;
  void p.addListener('registration', e => {
    currentToken = e.value;
    waiters.forEach(w => w(e.value));
    waiters.clear();
    // Firebase changed the phone's address while the app was open: tell the server (signed-in registrations only).
    if (wantRows) void sendToServer(e.value).catch(() => {});
  });
  void p.addListener('registrationError', () => {
    waiters.forEach(w => w(null));
    waiters.clear();
  });
}

/** Ask the phone for its token (permission must already be granted). Null if Firebase could not give one in time. */
async function obtainToken(): Promise<string | null> {
  const p = plugins();
  if (!p) return null;
  ensureListeners(p.push);
  const got = new Promise<string | null>(resolve => {
    waiters.add(resolve);
    setTimeout(() => { waiters.delete(resolve); resolve(null); }, 10_000);
  });
  await p.push.register().catch(() => {});
  return got;
}

/** This phone's current token if alerts are on here (permission granted), else null. Used to flag "this device". */
export async function getCurrentNativeToken(): Promise<string | null> {
  if (!isNativePushAvailable()) return null;
  if ((await nativePermission()) !== 'granted') return null;
  if (!currentToken && turnedOff) return null;
  return currentToken ?? obtainToken();
}

/** Register THIS phone for the signed-in person: permission already granted. Returns the token. Throws 'save'/'signedOut'. */
export async function registerNativeDevice(): Promise<string> {
  const token = await obtainToken();
  if (!token) throw new Error('failed');
  await sendToServer(token);
  wantRows = true;
  turnedOff = false;
  window.dispatchEvent(new CustomEvent<boolean>('fl-push-device-change', { detail: true }));
  return token;
}

/** Quiet re-attach at sign-in and at launch: only when Android already allows alerts (never prompts). Never throws. */
export async function reattachNativeOnSignIn(): Promise<void> {
  try {
    if (!isNativePushAvailable() || (await nativePermission()) !== 'granted') return;
    await registerNativeDevice();
  } catch {
    // Best-effort: the next launch or sign-in tries again.
  }
}

/** Turn THIS phone off (sign-out, or the person's own "Turn off"): the server row first, then the Firebase token. */
export async function detachNativeOnSignOut(token: string): Promise<void> {
  wantRows = false;
  await fetch('/api/notifications/push/native', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  }).catch(() => {});
  await removeNativeToken();
}

/** Sign-out in the app: remove THIS phone's row and token. Needs the live session, so it runs before the session ends. */
export async function detachThisPhone(): Promise<void> {
  const token = currentToken ?? (await getCurrentNativeToken().catch(() => null));
  if (token) await detachNativeOnSignOut(token);
  else await removeNativeToken();
}

/** Delete the phone's Firebase token so it stops being addressable (the next person gets a new one). */
export async function removeNativeToken(): Promise<void> {
  currentToken = null;
  wantRows = false;
  turnedOff = true;
  await plugins()?.push.unregister().catch(() => {});
}

// ── Our own screen, before Android's box ───────────────────────────────────────────────────────────────────────────────

export type AlertsScreen = 'ask' | 'blocked';
export type AlertsScreenAnswer = 'continue' | 'notNow';
type ScreenAsker = (screen: AlertsScreen) => Promise<AlertsScreenAnswer>;
let asker: ScreenAsker | null = null;

/** The one window component (components/shared/NativeAlertsWindow.tsx) registers itself here while mounted. */
export function setAlertsScreenAsker(a: ScreenAsker | null): void { asker = a; }

export type NativeEnableOutcome =
  | { ok: true; token: string }
  | { ok: false; reason: 'notNow' | 'denied' | 'failed' | 'save' | 'signedOut' };

/**
 * The whole "turn alerts on" for the app, called from a tap. Our screen first (only when Android would ask), then Android's
 * box, then register. `notNow` is the person's own choice, not an error: callers leave the switch off with the one line.
 */
export async function enableNativeAlerts(): Promise<NativeEnableOutcome> {
  let state = await nativePermission();
  if (state === 'granted') return finish();

  const screen: AlertsScreen = state === 'denied' ? 'blocked' : 'ask';
  const answer = asker ? await asker(screen) : 'continue';
  if (answer === 'notNow') return { ok: false, reason: state === 'denied' ? 'denied' : 'notNow' };
  if (state === 'denied') {
    // Android will not ask again: the screen offered the phone's settings; nothing more to do here.
    await openPhoneNotificationSettings();
    return { ok: false, reason: 'denied' };
  }

  const p = plugins();
  if (!p) return { ok: false, reason: 'failed' };
  try {
    state = (await p.push.requestPermissions()).receive;
  } catch {
    return { ok: false, reason: 'failed' };
  }
  // One refusal leaves Android willing to ask again: that is "not now" (the switch stays off, with the line). Only a
  // permanent refusal reads "turned off in this phone's settings".
  if (state === 'prompt' || state === 'prompt-with-rationale') return { ok: false, reason: 'notNow' };
  if (state !== 'granted') return { ok: false, reason: 'denied' };
  return finish();

  async function finish(): Promise<NativeEnableOutcome> {
    try {
      return { ok: true, token: await registerNativeDevice() };
    } catch (e) {
      const m = e instanceof Error ? e.message : '';
      return { ok: false, reason: m === 'signedOut' ? 'signedOut' : m === 'save' ? 'save' : 'failed' };
    }
  }
}

// The phone's settings can change while the app is away (a person allows alerts there): when the app comes back and
// Android now allows what it did not a moment ago, attach this phone, and tell every alerts control on the page. Only on
// that change, never on every return: a person who turned this phone's alerts off keeps them off.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !isNativePushAvailable()) return;
    const before = lastSeen;
    if (before === null || before === 'granted') return;
    void nativePermission().then(now => { if (now === 'granted' && !wantRows) void reattachNativeOnSignIn(); });
  });
}
