import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { clubPhotosOn, photoPolicyInForce, PHOTO_POLICY_VERSION } from '../../lib/club-photos-switch.ts';
import { servePhoto, PHOTO_RESPONSE_HEADERS } from '../../lib/club-photos-serve.ts';
import * as W from '../../lib/club-photo-words.ts';
import { isPublishedVersion, publishedVersions } from '../../lib/legal-documents.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════
 * THE CLUB PHOTOS GUARD, the database half (Club Website Stage 3, Session 3B; build prompt §3B step 6).
 *
 *   · the photo route and every page call only the one rule (lib/club-photos.ts + the SQL `photo_may_show`);
 *   · a photo that may not show returns the same not found as one that doesn't exist; never a signed link;
 *   · no coach route or screen reaches the answers module, directly or through another module;
 *   · the answers' words have one home with a version;
 *   · the photo switch is off on production today.
 * The rules that live in the database (a removed roster place keeps holding, a new season starts with no answers, a
 * withdrawal hides at once, a blank counts as No) are proved against dev by tests/sql/club-photos-fixture.sql.
 * ══════════════════════════════════════════════════════════════════════════════════════════
 */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

function walk(dir: string, out: string[] = []): string[] {
  const abs = join(ROOT, dir);
  if (!existsSync(abs)) return out;
  for (const name of readdirSync(abs)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const rel = join(dir, name);
    if (statSync(join(ROOT, rel)).isDirectory()) walk(rel, out);
    else if (/\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name)) out.push(rel);
  }
  return out;
}
const SOURCE = [...walk('app'), ...walk('lib'), ...walk('components')].map(p => p.replace(/\\/g, '/'));

const LIVE = { CLUB_PHOTOS_ENABLED: 'true', STRIPE_SECRET_KEY: 'sk_live_x' };
const TEST = { CLUB_PHOTOS_ENABLED: 'true', STRIPE_SECRET_KEY: 'sk_test_x' };

describe('the photo switch (Q1)', () => {
  it('names a version registered for the Terms, the Privacy Policy and the Data Terms (a release rename moves it too)', () => {
    assert.ok(PHOTO_POLICY_VERSION !== null);
    // Enforced from the moment a version newer than 2026-11-28 (the last one before the photo wording) is registered — 3A2's
    // freeze. Before that the date can't be in force, so the switch is off on a live key whatever it names.
    if (!publishedVersions('terms').some(v => v > '2026-11-28')) {
      assert.equal(photoPolicyInForce(), false);
      return;
    }
    for (const page of ['terms', 'privacy', 'data-terms'] as const) {
      assert.ok(isPublishedVersion(page, PHOTO_POLICY_VERSION),
        `${page} has no version ${PHOTO_POLICY_VERSION}: the photo versions were renamed — move PHOTO_POLICY_VERSION with them`);
    }
  });
  it('is off on production today: the photo versions are not in force yet', () => {
    assert.equal(clubPhotosOn(LIVE), false);
  });
  it('is off without the env var, wherever it runs', () => {
    assert.equal(clubPhotosOn({ STRIPE_SECRET_KEY: 'sk_test_x' }), false);
    assert.equal(clubPhotosOn({ CLUB_PHOTOS_ENABLED: '1', STRIPE_SECRET_KEY: 'sk_test_x' }), false);
    assert.equal(clubPhotosOn({ STRIPE_SECRET_KEY: 'sk_live_x' }, '2000-01-01'), false);
  });
  it('opens on a test key (dev, staging) so the build sessions can be tried', () => {
    assert.equal(clubPhotosOn(TEST), true);
  });
  it('on a live key, opens only when every policy version in force is the photo version or later', () => {
    assert.equal(photoPolicyInForce('2000-01-01'), true);
    assert.equal(clubPhotosOn(LIVE, '2000-01-01'), true);
    assert.equal(photoPolicyInForce('2999-12-31'), false);
    assert.equal(clubPhotosOn(LIVE, '2999-12-31'), false);
    assert.equal(clubPhotosOn({ CLUB_PHOTOS_ENABLED: 'true' }, '2999-12-31'), false, 'no key at all is not a test key');
  });
  it('stays off on the versions’ own date and opens the day after (the notice: "off until after {date}")', () => {
    assert.equal(photoPolicyInForce('2000-01-01', '2000-01-01'), false);
    assert.equal(photoPolicyInForce('2000-01-01', '1999-12-31'), false);
    assert.equal(photoPolicyInForce('2000-01-01', '2000-01-02'), true);
  });
  it('the rule reads the switch', () => {
    assert.match(read('lib/club-photos.ts'), /if \(!clubPhotosOn\(\)\) return false;/);
    assert.match(read('lib/club-photos.ts'), /if \(!isPhotoId\(photoId\) \|\| !clubPhotosOn\(\)\) return null;/);
  });
});

describe('the photo route (Q2)', () => {
  const bytes = new Uint8Array([0xff, 0xd8, 0xff]).buffer;
  const allow = { photoToServe: async () => ({ storagePath: 'a/b.jpg' }), readPhoto: async () => bytes };
  const refuse = { photoToServe: async () => null, readPhoto: async () => bytes };
  const id = '0f8fad5b-d9cb-469f-a165-70867728950e';

  it('a photo that may not show answers exactly as one that does not exist, a bad id, a failed rule or a failed read', async () => {
    const answers = await Promise.all([
      servePhoto(id, refuse),
      servePhoto('not-a-uuid', allow),
      servePhoto(id, { photoToServe: async () => { throw new Error('db'); }, readPhoto: async () => bytes }),
      servePhoto(id, { ...allow, readPhoto: async () => null }),
    ]);
    const shape = async (r: Response) => JSON.stringify([r.status, [...r.headers.entries()].sort(), await r.text()]);
    const first = await shape(answers[0]);
    assert.equal(answers[0].status, 404);
    for (const r of answers.slice(1)) assert.equal(await shape(r), first);
  });
  it('a photo that may show streams as a JPEG, never cached, never indexed', async () => {
    const r = await servePhoto(id, allow);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('Content-Type'), 'image/jpeg');
    assert.equal(r.headers.get('Cache-Control'), 'no-store');
    assert.match(r.headers.get('X-Robots-Tag') ?? '', /noindex/);
    assert.equal(PHOTO_RESPONSE_HEADERS['Cache-Control'], 'no-store');
  });
  it('the route passes the one rule and the private read, and nothing else', () => {
    const route = read('app/api/public/club-photos/[photoId]/route.ts');
    assert.match(route, /servePhoto\(photoId, \{ photoToServe, readPhoto: readPhotoBytes \}\)/);
    assert.doesNotMatch(route, /supabase|storage|\.from\(/);
  });
});

describe('every photo read goes through the one rule', () => {
  const RULE_HOME = new Set(['lib/club-photos.ts']);
  const ANSWERS_HOME = new Set(['lib/club-photo-answers.ts']);
  const STORAGE_LIST = new Set(['lib/org-storage-purge.ts']);

  it('only the rule touches the private bucket, and nothing signs a link to it', () => {
    for (const f of SOURCE) {
      const src = read(f);
      if (/['"]club-photos['"]/.test(src) || /CLUB_PHOTO_BUCKET/.test(src)) {
        assert.ok(RULE_HOME.has(f) || STORAGE_LIST.has(f), `${f} names the club-photos bucket — only lib/club-photos.ts reads it`);
      }
    }
    assert.doesNotMatch(read('lib/club-photos.ts'), /createSignedUrl|getPublicUrl/);
  });
  it('only the rule reads the placements, and only the rule calls photo_may_show', () => {
    for (const f of SOURCE) {
      if (RULE_HOME.has(f)) continue;
      const src = read(f);
      assert.doesNotMatch(src, /from\(['"]photo_placements['"]\)/, `${f} reads photo_placements — ask photoShowingOn`);
      assert.doesNotMatch(src, /photo_may_show/, `${f} calls photo_may_show — ask lib/club-photos.ts`);
    }
  });
  it('only the answers module reads or writes photo_answers or photo_effective_answer', () => {
    for (const f of SOURCE) {
      if (ANSWERS_HOME.has(f)) continue;
      const src = read(f);
      assert.doesNotMatch(src, /from\(['"]photo_answers['"]\)|photo_effective_answer/, `${f} reads the answers directly`);
    }
  });
  it('there is no stored "showable" flag', () => {
    const mig = read('supabase/migrations/559_a_club_keeps_its_photos_privately.sql');
    assert.doesNotMatch(mig, /\b(showable|is_visible|may_show)\s+boolean/i);
  });
});

// ── No coach route or screen reaches the answers, directly or through another module ─────────────────────────────────────
const IMPORT_RE = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
function resolveImport(fromFile: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith('@/')) base = spec.slice(2);
  else if (spec.startsWith('.')) base = relative(ROOT, resolve(ROOT, dirname(fromFile), spec)).replace(/\\/g, '/');
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    const abs = join(ROOT, c);
    if (existsSync(abs) && statSync(abs).isFile()) return c.replace(/\\/g, '/');
  }
  return null;
}
function reaches(entry: string, target: string, seen = new Set<string>()): string[] | null {
  if (entry === target) return [entry];
  if (seen.has(entry)) return null;
  seen.add(entry);
  for (const m of read(entry).matchAll(IMPORT_RE)) {
    const next = resolveImport(entry, m[1] ?? m[2]);
    if (!next || !/\.(ts|tsx)$/.test(next)) continue;
    const path = reaches(next, target, seen);
    if (path) return [entry, ...path];
  }
  return null;
}

describe('a coach never learns an answer (the build rule; /legal MUST-FIX 1)', () => {
  const COACH_ENTRIES = SOURCE.filter(f =>
    f.startsWith('app/api/coaches/') || f.startsWith('app/coaches/') || f.startsWith('components/coaches/')
    || /^lib\/coach[-_]/.test(f) || /^app\/\[orgSlug\]\/teams\//.test(f));

  it('there are coach entry points to check', () => {
    assert.ok(COACH_ENTRIES.length > 50, `found only ${COACH_ENTRIES.length}`);
  });
  it('no coach route, screen or coach module imports the answers module, even through another module', () => {
    const seen = new Set<string>();
    for (const f of COACH_ENTRIES) {
      const path = reaches(f, 'lib/club-photo-answers.ts', seen);
      assert.equal(path, null, `a coach surface reaches the answers: ${path?.join(' → ')}`);
    }
  });
  it('the rule itself never reads an answer, a name or a reason, so a coach screen may ask it for "Held"', () => {
    assert.equal(reaches('lib/club-photos.ts', 'lib/club-photo-answers.ts'), null);
    assert.doesNotMatch(read('lib/club-photos.ts'), /photo_answers|photo_effective_answer|player_first_name|guardian/);
  });
});

describe('the answers’ words have one home with a version (P5)', () => {
  // Changing a sentence is a new version: move the version constant and this pin in the same commit.
  const pin = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
  const question = [
    W.photoQuestionBody('{Club}'),
    W.photoQuestionLine({ kind: 'season', child: '{child}', season: '{season}' }),
    W.photoQuestionLine({ kind: 'camp', child: '{child}', camp: '{camp}' }),
    W.photoQuestionLine({ kind: 'tryout', team: '{team}', year: '{year}' }),
    W.PHOTO_TRYOUT_NOTE,
  ].join('|');
  const PINS: Record<string, [string, string, string]> = {
    question: [W.PHOTO_QUESTION_VERSION, '2026-11-27', pin(question)],
    senderTick: [W.PHOTO_SENDER_TICK_VERSION, '2026-11-27', pin(W.PHOTO_SENDER_TICK)],
    noOneRecognizable: [W.PHOTO_NO_ONE_RECOGNIZABLE_VERSION, '2026-11-27', pin(W.PHOTO_NO_ONE_RECOGNIZABLE)],
  };
  const EXPECTED: Record<string, string> = {
    question: '0c55835942cf26d8',
    senderTick: 'a1d69ab29bd46f22',
    noOneRecognizable: '486dc7f7976ac795',
  };
  for (const [name, [version, pinnedVersion, hash]] of Object.entries(PINS)) {
    it(`${name}: the words match their version`, () => {
      assert.equal(version, pinnedVersion, `${name} moved its version: update the pin below with the new words' hash`);
      assert.equal(hash, EXPECTED[name], `${name}'s words changed: that is a new version — move its version constant and this pin`);
    });
  }
  it('the stored sentence carries the tryout note only on a tryout', () => {
    assert.match(W.photoWordsShown('Kestrel Bay', { kind: 'tryout', team: 'U13 Ospreys', year: '2027' }), /evaluators never see it/);
    assert.doesNotMatch(W.photoWordsShown('Kestrel Bay', { kind: 'season', child: 'Sam', season: '2027 season' }), /evaluators/);
  });
  it('the sentences live only here', () => {
    for (const f of SOURCE) {
      if (f === 'lib/club-photo-words.ts') continue;
      const src = read(f);
      assert.doesNotMatch(src, /may show photos that include your child/, `${f} restates the question`);
      assert.doesNotMatch(src, /Nobody in these photos can be recognized/, `${f} restates the no-team tick`);
      assert.doesNotMatch(src, /I took these or may send them/, `${f} restates the sender's tick`);
    }
  });
});
