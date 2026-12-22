/**
 * Club Website loose ends, Session B (owner 2026-12-21): a club page left open corrects its notice and its closed places when the
 * visitor comes back to it. The rule (a minute away), what an answer must look like, and the pins that keep it from becoming a
 * poll, from reading a failure as "nothing", or from running in the editor's preview.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { NOTICE_AWAY_MS, asksAgain, takeBoxes } from '../../lib/hooks/useClubNoticeBoxes.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

describe('when a page asks again', () => {
  it('only after a minute out of sight, and never when it was not hidden', () => {
    assert.equal(NOTICE_AWAY_MS, 60_000);
    assert.equal(asksAgain(null, 1_000_000), false, 'never hidden: nothing to catch up on');
    assert.equal(asksAgain(1_000_000, 1_000_000 + 59_999), false, 'a text or a code costs nothing');
    assert.equal(asksAgain(1_000_000, 1_000_000 + 60_000), true);
  });
  it('takes only an answer that carries both boxes, and reads null as "none showing"', () => {
    assert.equal(takeBoxes(null), null);
    assert.equal(takeBoxes({ error: 'x' }), null, 'a refusal is not "nothing is closed"');
    assert.equal(takeBoxes({ notice: null }), null);
    assert.deepEqual(takeBoxes({ notice: null, closures: null }), { notice: null, closures: null });
    const strip = { groups: [{ endsAt: '2026-11-29T05:00:00.000Z', sentence: 'Lions Park is closed today.' }], smallLine: 'Posted 7:10 a.m. by the club' };
    assert.deepEqual(takeBoxes({ notice: null, closures: strip }), { notice: null, closures: strip });
  });
});

describe('the re-check is a return-to-tab read, never a loop', () => {
  it('the hook listens for the tab coming back and has no timer of its own', () => {
    const hook = code('lib/hooks/useClubNoticeBoxes.ts');
    assert.match(hook, /addEventListener\('visibilitychange'/);
    assert.doesNotMatch(hook, /setInterval|setTimeout/);
    assert.match(hook, /mine === asked/, 'an older answer never lands over a newer one');
  });
  it('the frame turns it off in the editor\'s preview', () => {
    const frame = read('components/public/ClubFrame.tsx');
    assert.match(frame, /useClubNoticeBoxes\(club\.slug, \{ notice: club\.notice, closures: club\.closures \}, !preview\)/);
  });
});

describe('the route', () => {
  const route = code('app/api/public/club-notices/[orgSlug]/route.ts');
  it('asks the page\'s own gate and its own reads, strictly: a failure is a 503, never an empty answer', () => {
    assert.match(route, /resolvePublicClub\(orgSlug, 'home'\)/);
    assert.match(route, /clubSiteIsOn\(org\)/);
    assert.match(route, /readNoticeBoxes\(org\.id, new Date\(\)\.toISOString\(\), true\)/);
    assert.match(route, /status: 503/);
  });
  it('takes no query, holds one answer 5 seconds at the edge, never holds a refusal or failure, reads no cookie', () => {
    assert.match(route, /new URL\(req\.url\)\.search/);
    assert.match(route, /'public, max-age=0, s-maxage=5'/);
    assert.doesNotMatch(route, /stale-while-revalidate/);
    assert.doesNotMatch(route, /cookies\(|headers\(\)/);
    assert.equal((route.match(/NEVER_HELD/g) ?? []).length >= 4, true, 'the 400, 404 and 503 are never held');
  });
  it('the shared reader throws on a failed read only when asked to (the page stays tolerant)', () => {
    const data = read('lib/club-frame-data.ts');
    assert.match(data, /getLiveClubNotice\(orgId, nowIso, strict\)/);
    assert.match(read('lib/db.ts'), /if \(strict\) throw error; return null;/);
  });
  it('the service worker keeps no copy of it', () => {
    assert.match(read('tests/unit/sw-private-copies.test.ts'), /'\/api\/public\/club-notices\/o'/);
  });
});

describe('a page opened in a background tab (review finding 2, 2026-12-22)', () => {
  it('counts the time it sat unseen from the moment it loaded', async () => {
    const { initialHiddenAt } = await import('../../lib/hooks/useClubNoticeBoxes.ts');
    assert.equal(initialHiddenAt('hidden', 5_000), 5_000, 'loaded out of sight: the clock starts now');
    assert.equal(initialHiddenAt('visible', 5_000), null, 'loaded in front of the visitor: nothing to catch up on');
    assert.equal(asksAgain(initialHiddenAt('hidden', 1_000_000), 1_000_000 + NOTICE_AWAY_MS), true, 'read ten minutes later, it asks');
  });
  it('the hook starts from it', () => {
    assert.match(code('lib/hooks/useClubNoticeBoxes.ts'), /let hiddenAt: number \| null = initialHiddenAt\(document\.visibilityState, Date\.now\(\)\)/);
  });
});
