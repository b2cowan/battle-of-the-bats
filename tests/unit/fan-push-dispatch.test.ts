import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupeByEndpoint, dispatchFanPush, FAN_PUSH_CONCURRENCY, type FanPushSteps } from '../../lib/fan-push-dispatch.ts';
import { inBatches } from '../../lib/in-batches.ts';

/**
 * Hosting dropped-sends Phase 1 (2026-12-13): fan alerts are now AWAITED inside the score save (Amplify has no
 * waitUntil, so a detached send was frozen when the reply returned), so they go to many devices at once, a capped batch
 * at a time. What must survive the change from one-by-one: the same device is sent once (account row first), a gone
 * device is cleaned up and is not a failure, every other failure is counted and reported, and nothing throws.
 */
type T = { id: string; endpoint: string };
const t = (id: string, endpoint = `https://push.example/${id}`): T => ({ id, endpoint });
const goneError = (code: number) => Object.assign(new Error('gone'), { statusCode: code });
const tick = () => new Promise(r => setTimeout(r, 1));

function recorder(over: Partial<FanPushSteps<T>> = {}) {
  const log = { sent: [] as string[], used: [] as string[], removed: [] as string[], reported: [] as string[] };
  const steps: FanPushSteps<T> = {
    send: async x => { await tick(); log.sent.push(x.id); },
    markUsed: async x => { log.used.push(x.id); },
    removeDead: async x => { log.removed.push(x.id); },
    reportFailure: async x => { log.reported.push(x.id); },
    ...over,
  };
  return { log, steps };
}

describe('dedupeByEndpoint', () => {
  test('keeps the first row per endpoint, so the account registration listed first wins', () => {
    const account = t('account', 'https://push.example/phone');
    const anonymous = t('anonymous', 'https://push.example/phone');
    assert.deepEqual(dedupeByEndpoint([account, t('b'), anonymous]).map(x => x.id), ['account', 'b']);
  });
});

describe('dispatchFanPush', () => {
  test('sends each distinct device once and refreshes its last use', async () => {
    const { log, steps } = recorder();
    const out = await dispatchFanPush([t('a'), t('b'), t('a2', 'https://push.example/a')], steps);
    assert.deepEqual(out, { sent: 2, failed: 0 });
    assert.deepEqual(log.sent.sort(), ['a', 'b']);
    assert.deepEqual(log.used.sort(), ['a', 'b']);
  });

  test('runs several devices at once but never more than the cap', async () => {
    let inFlight = 0;
    let peak = 0;
    const { steps } = recorder({
      send: async () => { inFlight++; peak = Math.max(peak, inFlight); await tick(); inFlight--; },
    });
    const many = Array.from({ length: 35 }, (_, i) => t(`d${i}`));
    const out = await dispatchFanPush(many, steps, 10);
    assert.equal(out.sent, 35);
    assert.ok(peak > 1, 'devices go out in parallel, not one after another');
    assert.ok(peak <= 10, `at most the cap at once (saw ${peak})`);
    assert.equal(FAN_PUSH_CONCURRENCY, 10);
  });

  test('a gone device (410 or 404) is removed and is not a failure', async () => {
    const { log, steps } = recorder({
      send: async x => { if (x.id === 'gone410') throw goneError(410); if (x.id === 'gone404') throw goneError(404); },
    });
    const out = await dispatchFanPush([t('ok'), t('gone410'), t('gone404')], steps);
    assert.deepEqual(out, { sent: 1, failed: 0 });
    assert.deepEqual(log.removed.sort(), ['gone404', 'gone410']);
    assert.deepEqual(log.reported, []);
    assert.deepEqual(log.used, ['ok']);
  });

  test('any other failure is counted and reported, and the other devices still get the alert', async () => {
    const { log, steps } = recorder({
      send: async x => { if (x.id === 'bad') throw goneError(500); },
    });
    const out = await dispatchFanPush([t('bad'), t('a'), t('b')], steps, 1);
    assert.deepEqual(out, { sent: 2, failed: 1 });
    assert.deepEqual(log.reported, ['bad']);
    assert.deepEqual(log.used, ['a', 'b']);
  });

  test('never throws, even when the clean-up, the last-use refresh or the report itself fails', async () => {
    const { steps } = recorder({
      send: async x => { if (x.id === 'gone') throw goneError(410); if (x.id === 'bad') throw new Error('boom'); },
      markUsed: async () => { throw new Error('db down'); },
      removeDead: async () => { throw new Error('db down'); },
      reportFailure: async () => { throw new Error('observability down'); },
    });
    const out = await dispatchFanPush([t('ok'), t('gone'), t('bad')], steps);
    assert.deepEqual(out, { sent: 1, failed: 1 });
  });

  test('no devices: nothing sent, nothing thrown', async () => {
    const { steps } = recorder();
    assert.deepEqual(await dispatchFanPush([], steps), { sent: 0, failed: 0 });
  });
});

describe('inBatches (the shared batch runner: fan push, game-day reminders, per-team staff notices)', () => {
  test('runs every item, never more than the batch size at once', async () => {
    let inFlight = 0;
    let peak = 0;
    const done: number[] = [];
    await inBatches([1, 2, 3, 4, 5, 6, 7], 3, async n => { inFlight++; peak = Math.max(peak, inFlight); await tick(); inFlight--; done.push(n); });
    assert.deepEqual(done.sort(), [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(peak, 3);
  });

  test('never throws: a rejecting or synchronously throwing item settles with the rest', async () => {
    const done: number[] = [];
    await inBatches([1, 2, 3], 2, n => {
      if (n === 1) throw new Error('sync');
      if (n === 2) return Promise.reject(new Error('async'));
      done.push(n);
      return Promise.resolve();
    });
    assert.deepEqual(done, [3]);
  });

  test('a nonsense batch size still runs everything, one at a time', async () => {
    const done: number[] = [];
    await inBatches([1, 2], Number.NaN, async n => { done.push(n); });
    assert.deepEqual(done, [1, 2]);
  });
});
