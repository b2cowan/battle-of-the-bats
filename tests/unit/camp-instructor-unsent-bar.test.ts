/**
 * THE INSTRUCTOR'S "NOT SENT YET" (owner 2026-12-22). A tick on its way to the server is not a tick that failed to send: the
 * "1 tick isn't sent yet" bar above the list, and a row's "Not sent yet", show only once a send has failed. Counting every tick
 * from the tap made the bar flash in for the half-second round trip on every tap, shoving the boxes down under the finger.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';

const phone = readFileSync('components/camp-instructor/InstructorPhone.tsx', 'utf8');

describe('the instructor phone says "not sent" only after a send failed', () => {
  it('the bar counts failed ticks, not every waiting one', () => {
    assert.match(phone, /const waitingHere = \[\.\.\.waiting\.values\(\)\]\.filter\(t => t\.sessionId === sessionId && unsent\.has\(t\)\)/);
  });
  it('a row says "Not sent yet" only for a failed tick', () => {
    assert.match(phone, /const notSent = !!w && unsent\.has\(w\);/);
    assert.match(phone, /\{notSent \? P\.notSent : c\.age\}/);
  });
  it('a tick is marked unsent on no signal, a server error, or an ended sign-in, in both the tap and the retry', () => {
    const tick = phone.slice(phone.indexOf('async function tick('), phone.indexOf('async function openHealth('));
    const flush = phone.slice(phone.indexOf('const flush = useCallback'), phone.indexOf('const sessions = home?.kind'));
    for (const [name, src] of [['tick', tick], ['flush', flush]] as const) {
      assert.match(src, /res\.status === 401\) \{ markUnsent\(t\); setSignedOut\(true\)/, `${name}: 401`);
      assert.match(src, /catch \{ markUnsent\(t\);/, `${name}: no signal`);
      assert.ok((src.match(/markUnsent\(t\)/g) ?? []).length >= 3, `${name}: a server error too`);
    }
  });
});
