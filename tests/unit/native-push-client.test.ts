import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

/**
 * The store app's page-side alerts flow (lib/native-push-client.ts; One App Android session 2). The shell's plugins are
 * faked on `window.Capacitor.Plugins`, exactly where the product reads them. Pins the permission story the owner ruled:
 * our own screen comes first and only when Android would ask; "Not now" and one refusal are choices, not errors; only a
 * permanent refusal reads "turned off in this phone's settings", and that screen offers the settings instead of looping;
 * a phone already allowed registers without a screen; and nothing runs outside the app.
 */

const g = globalThis as unknown as Record<string, unknown>;
Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Linux; Android 17) FieldLogicHQApp/0.6 (Android; captest)' }, configurable: true });
g.window = globalThis;
g.dispatchEvent = () => true;

type Perm = 'granted' | 'prompt' | 'prompt-with-rationale' | 'denied';
let perm: Perm = 'prompt';
let afterRequest: Perm = 'granted';
let posts: Array<{ url: string; body: Record<string, unknown> }> = [];
let settingsOpened = 0;
let unregistered = 0;
const registrationHandlers: Array<(e: { value: string }) => void> = [];

function install() {
  g.Capacitor = {
    Plugins: {
      PushNotifications: {
        checkPermissions: async () => ({ receive: perm }),
        requestPermissions: async () => { perm = afterRequest; return { receive: perm }; },
        register: async () => { setTimeout(() => registrationHandlers.forEach(h => h({ value: 'tok-1' })), 0); },
        unregister: async () => { unregistered++; },
        addListener: async (event: string, cb: (e: { value: string }) => void) => { if (event === 'registration') registrationHandlers.push(cb); return { remove: async () => {} }; },
      },
      FlhqAlerts: {
        info: async () => ({ model: 'Pixel 9' }),
        installationId: async () => ({ id: 'fid-9' }),
        openSettings: async () => { settingsOpened++; },
      },
    },
  };
}
g.fetch = async (url: string, init?: RequestInit) => {
  posts.push({ url, body: JSON.parse(String(init?.body ?? '{}')) });
  return new Response('{}', { status: 200 });
};

const m = await import('../../lib/native-push-client.ts');

beforeEach(() => { install(); perm = 'prompt'; afterRequest = 'granted'; posts = []; settingsOpened = 0; unregistered = 0; m.setAlertsScreenAsker(null); });

describe('the store app alerts flow', () => {
  it('is available only inside the app with both shell plugins', () => {
    assert.equal(m.isNativePushAvailable(), true);
    delete (g.Capacitor as { Plugins: Record<string, unknown> }).Plugins.FlhqAlerts;
    assert.equal(m.isNativePushAvailable(), false);
  });

  it('first ask: our screen, then Android\'s box, then the phone is registered with its token and installation id', async () => {
    const seen: string[] = [];
    m.setAlertsScreenAsker(async s => { seen.push(s); return 'continue'; });
    const out = await m.enableNativeAlerts();
    assert.deepEqual(seen, ['ask']);
    assert.deepEqual(out, { ok: true, token: 'tok-1' });
    assert.equal(posts[0].url, '/api/notifications/push/native');
    assert.deepEqual(
      { token: posts[0].body.token, installationId: posts[0].body.installationId, label: posts[0].body.deviceLabel, v: posts[0].body.appVersion, p: posts[0].body.platform },
      { token: 'tok-1', installationId: 'fid-9', label: 'Pixel 9 · app', v: '0.6', p: 'android' },
    );
  });

  it('"Not now" leaves the switch off, asks Android nothing, sends nothing', async () => {
    m.setAlertsScreenAsker(async () => 'notNow');
    const out = await m.enableNativeAlerts();
    assert.deepEqual(out, { ok: false, reason: 'notNow' });
    assert.equal(perm, 'prompt');
    assert.equal(posts.length, 0);
  });

  it('one refusal at Android\'s box is "not now" (it may ask again), not a block', async () => {
    afterRequest = 'prompt-with-rationale';
    m.setAlertsScreenAsker(async () => 'continue');
    assert.deepEqual(await m.enableNativeAlerts(), { ok: false, reason: 'notNow' });
    assert.equal(posts.length, 0);
  });

  it('a permanent refusal says so and offers the phone\'s settings; it never loops back to the box', async () => {
    perm = 'denied';
    const seen: string[] = [];
    m.setAlertsScreenAsker(async s => { seen.push(s); return 'continue'; });
    assert.deepEqual(await m.enableNativeAlerts(), { ok: false, reason: 'denied' });
    assert.deepEqual(seen, ['blocked']);
    assert.equal(settingsOpened, 1);
    assert.equal(posts.length, 0);
    // declining the settings offer opens nothing
    seen.length = 0; settingsOpened = 0;
    m.setAlertsScreenAsker(async s => { seen.push(s); return 'notNow'; });
    assert.deepEqual(await m.enableNativeAlerts(), { ok: false, reason: 'denied' });
    assert.equal(settingsOpened, 0);
  });

  it('a phone that is already allowed registers with no screen at all', async () => {
    perm = 'granted';
    let asked = 0;
    m.setAlertsScreenAsker(async () => { asked++; return 'continue'; });
    assert.equal((await m.enableNativeAlerts()).ok, true);
    assert.equal(asked, 0);
  });

  it('sign-out removes this phone\'s row, then deletes its token', async () => {
    perm = 'granted';
    await m.registerNativeDevice();
    const calls: string[] = [];
    g.fetch = async (url: string, init?: RequestInit) => { calls.push(`${init?.method} ${url} ${init?.body}`); return new Response('{}'); };
    await m.detachThisPhone();
    assert.deepEqual(calls, ['DELETE /api/notifications/push/native {"token":"tok-1"}']);
    assert.equal(unregistered, 1);
  });

  it('nothing happens outside the app', async () => {
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 Chrome/158' }, configurable: true });
    assert.equal(m.isNativePushAvailable(), false);
    assert.equal(await m.getCurrentNativeToken(), null);
    await m.reattachNativeOnSignIn();
    assert.equal(posts.length, 0);
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'FieldLogicHQApp/0.6' }, configurable: true });
  });
});
