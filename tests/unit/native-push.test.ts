import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { after, before, describe, it } from 'node:test';

/**
 * The store app's alert sender (lib/native-push.ts; One App Android session 2). Firebase is never called: fetch is replaced,
 * and the service account is a throwaway key generated here. Pins what the product promises about a phone alert: the SAME
 * payload shape as the web one (title, body, relative link), high priority, the alert group named, a dead token read as
 * 410 (so every existing delete-the-dead-address branch handles it), no key = a quiet no-op, and the key never in an error.
 */

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
process.env.FCM_SERVICE_ACCOUNT_JSON = Buffer.from(JSON.stringify({ project_id: 'test-proj', client_email: 'svc@test-proj.iam.gserviceaccount.com', private_key: pem })).toString('base64');

const real = globalThis.fetch;
let calls: Array<{ url: string; init?: RequestInit }> = [];
let googleStatus = 200;
let fcmHangs = false;
let fcmAnswer: { status: number; body: unknown } = { status: 200, body: { name: 'projects/test-proj/messages/1' } };

before(() => {
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, init });
    if (u.includes('oauth2.googleapis.com')) return new Response(JSON.stringify({ access_token: 'tok', expires_in: 3600 }), { status: googleStatus });
    if (fcmHangs) return new Promise<Response>(() => {});
    if (init?.method === 'DELETE') return new Response('{}', { status: fcmAnswer.status });
    return new Response(JSON.stringify(fcmAnswer.body), { status: fcmAnswer.status });
  }) as typeof fetch;
});
after(() => { globalThis.fetch = real; });

const { sendNativePush, isNativeTokenDead, isNativePushConfigured, deleteFirebaseInstallation } = await import('../../lib/native-push.ts');

describe('sendNativePush', () => {
  it('is configured from the environment value (base64 or raw JSON)', () => {
    assert.equal(isNativePushConfigured(), true);
  });

  it('sends the web path\'s payload shape: title, body, relative link, high priority, the named alert group', async () => {
    calls = [];
    fcmAnswer = { status: 200, body: {} };
    await sendNativePush('device-token-1', { title: 'Falcons 3, Ravens 2', body: 'Final', link: '/org/event/schedule?gameId=9', channel: 'scores' });
    const send = calls.find(c => c.url.includes('fcm.googleapis.com'))!;
    assert.match(send.url, /\/v1\/projects\/test-proj\/messages:send$/);
    assert.equal((send.init!.headers as Record<string, string>).Authorization, 'Bearer tok');
    const m = JSON.parse(String(send.init!.body)).message;
    assert.equal(m.token, 'device-token-1');
    assert.deepEqual(m.notification, { title: 'Falcons 3, Ravens 2', body: 'Final' });
    assert.deepEqual(m.data, { link: '/org/event/schedule?gameId=9' });
    assert.equal(m.android.priority, 'HIGH');
    assert.equal(m.android.notification.channel_id, 'scores');
    assert.equal(m.android.ttl, '86400s');
  });

  it('a staff notice files under "team_club"; a missing link opens home', async () => {
    calls = [];
    await sendNativePush('t', { title: 'x', channel: 'team_club' });
    const m = JSON.parse(String(calls.find(c => c.url.includes('fcm.googleapis.com'))!.init!.body)).message;
    assert.equal(m.android.notification.channel_id, 'team_club');
    assert.deepEqual(m.data, { link: '/' });
    assert.equal('body' in m.notification, false);
  });

  it('reads Firebase\'s "no longer valid" answers as 410, as the web path reads a dead subscription', async () => {
    fcmAnswer = { status: 404, body: { error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } } };
    await assert.rejects(sendNativePush('t', { title: 'x', channel: 'scores' }), (e: { statusCode?: number }) => e.statusCode === 410);
    fcmAnswer = { status: 400, body: { error: { status: 'INVALID_ARGUMENT', message: 'The registration token is not a valid FCM registration token' } } };
    await assert.rejects(sendNativePush('t', { title: 'x', channel: 'scores' }), (e: { statusCode?: number }) => e.statusCode === 410);
  });

  it('any other refusal keeps its status and is NOT a dead token (a bad message must not delete a phone)', async () => {
    fcmAnswer = { status: 400, body: { error: { status: 'INVALID_ARGUMENT', message: 'Invalid value at message.data' } } };
    await assert.rejects(sendNativePush('t', { title: 'x', channel: 'scores' }), (e: { statusCode?: number }) => e.statusCode === 400);
    fcmAnswer = { status: 503, body: { error: { status: 'UNAVAILABLE' } } };
    await assert.rejects(sendNativePush('t', { title: 'x', channel: 'scores' }), (e: { statusCode?: number }) => e.statusCode === 503);
  });

  it('no token, no error text carries the key or the token', async () => {
    fcmAnswer = { status: 500, body: {} };
    await assert.rejects(sendNativePush('SECRET-DEVICE-TOKEN', { title: 'x', channel: 'scores' }), (e: Error) => !e.message.includes('SECRET-DEVICE-TOKEN') && !e.message.includes('PRIVATE KEY'));
  });
});

describe('isNativeTokenDead (the old install clean-up asks without sending)', () => {
  it('asks in check-only mode, so the phone shows nothing; a real send never carries the flag', async () => {
    calls = [];
    fcmAnswer = { status: 200, body: {} };
    assert.equal(await isNativeTokenDead('t'), false);
    assert.equal(JSON.parse(String(calls.at(-1)!.init!.body)).validate_only, true);
    await sendNativePush('t', { title: 'x', channel: 'scores' });
    assert.equal('validate_only' in JSON.parse(String(calls.at(-1)!.init!.body)), false);
  });

  it('only Firebase\'s own "no longer valid" answer is a yes; an outage, a refused key or a bare 404 keeps the phone', async () => {
    fcmAnswer = { status: 404, body: { error: { status: 'NOT_FOUND', details: [{ errorCode: 'UNREGISTERED' }] } } };
    assert.equal(await isNativeTokenDead('t'), true);
    for (const status of [400, 403, 404, 410, 429, 500, 503, 401]) {
      fcmAnswer = { status, body: { error: { status: 'X' } } };
      assert.equal(await isNativeTokenDead('t'), false, String(status));
    }
    // The 401 above dropped the kept sign-in, so this check signs in again and Google refuses with a 410 of its own.
    googleStatus = 410;
    assert.equal(await isNativeTokenDead('t'), false, 'a refused Google sign-in says nothing about the phone');
    googleStatus = 200;
  });

  it('a silent Firebase holds a registration up for two seconds at most, and the phone stays', async () => {
    fcmHangs = true;
    const started = Date.now();
    assert.equal(await isNativeTokenDead('t'), false);
    fcmHangs = false;
    assert.ok(Date.now() - started < 3_500);
  });
});

describe('deleteFirebaseInstallation', () => {
  it('treats success and "already gone" as done, any other refusal as an error', async () => {
    fcmAnswer = { status: 200, body: {} };
    await deleteFirebaseInstallation('fid-1');
    fcmAnswer = { status: 404, body: {} };
    await deleteFirebaseInstallation('fid-1');
    fcmAnswer = { status: 403, body: {} };
    await assert.rejects(deleteFirebaseInstallation('fid-1'), (e: { statusCode?: number }) => e.statusCode === 403);
    assert.ok(calls.some(c => c.init?.method === 'DELETE' && c.url.endsWith('/instanceId/fid-1')));
  });
});
