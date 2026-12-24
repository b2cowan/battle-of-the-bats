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
    // Two steps since Staff on a phone S1-A (2026-12-24): the leave question counts every session's failed ticks, the bar this one's.
    assert.match(phone, /const notGone = \[\.\.\.waiting\.values\(\)\]\.filter\(t => unsent\.has\(t\)\);/);
    assert.match(phone, /const waitingHere = notGone\.filter\(t => t\.sessionId === sessionId\)\.length;/);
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

describe('a tick that waited stays ticked once its send lands (/review 2026-12-23)', () => {
  const tick = phone.slice(phone.indexOf('async function tick('), phone.indexOf('async function openHealth('));
  const flush = phone.slice(phone.indexOf('const flush = useCallback'), phone.indexOf('const sessions = home?.kind'));
  it('the retry shows the tick on the list, as the tap does (else the box clears while the server holds it)', () => {
    assert.match(flush, /applyHere\(t\)/);
    assert.match(tick, /applyHere\(t\)/);
  });
  it('a tick the instructor has since changed is neither sent by the retry nor shown over the newer one', () => {
    assert.match(flush, /if \(waitingRef\.current\.get\(t\.rowId\) !== t\) continue;/);
    assert.match(flush, /const latest = waitingRef\.current\.get\(t\.rowId\) === t;/);
    assert.match(tick, /const latest = waitingRef\.current\.get\(c\.rowId\) === t;/);
  });
  it('one retry pass runs at a time', () => {
    assert.match(flush, /if \(flushing\.current\) return;/);
    assert.match(flush, /finally \{ flushing\.current = false; \}/);
  });
});

describe('the emailed invite link keeps answering after it is accepted (/review 2026-12-23)', () => {
  it('accepting does not clear the token, so a second open reads "Already accepted" and not "not valid"', () => {
    const src = readFileSync('lib/club-camp-instructor-server.ts', 'utf8');
    const write = src.slice(src.indexOf('async function writeAccept('), src.indexOf('export { instructorPath }'));
    assert.doesNotMatch(write, /token_hash: null/);
    assert.match(write, /\.is\('accepted_at', null\)/, 'the accept stays one-time');
  });
});
