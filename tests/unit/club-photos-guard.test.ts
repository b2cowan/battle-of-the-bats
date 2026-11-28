import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { filesUnder, functionBody, reachableFrom, readCode, readSource } from './_source-code.ts';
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

// Every source file is read once (the scans below walk the whole tree several times).
const texts = new Map<string, string>();
const read = (p: string): string => {
  let text = texts.get(p);
  if (text === undefined) { text = readSource(p); texts.set(p, text); }
  return text;
};
const SOURCE = ['app', 'lib', 'components']
  .flatMap(dir => [...filesUnder(dir, '.ts'), ...filesUnder(dir, '.tsx')])
  .filter(f => !/\.test\.tsx?$/.test(f));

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
    assert.match(read('lib/club-photos.ts'), /if \(!isUuid\(photoId\) \|\| !clubPhotosOn\(\)\) return null;/);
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
  it('only the photo modules touch the photo tables, and only the rule calls photo_may_show', () => {
    // The photo shelf's own server modules (lib/club-photo*.ts, lib/club-photos*.ts) are the only readers and writers; a
    // screen or route asks them, so nothing reads a storage path or a placement around the rule.
    const PHOTO_MODULES = /^lib\/club-photos?[-.]|^lib\/club-photos\.ts$/;
    for (const f of SOURCE) {
      const src = read(f);
      if (!PHOTO_MODULES.test(f)) {
        assert.doesNotMatch(src, /from\(['"]photo(s|_subjects|_placements)['"]\)/, `${f} reads a photo table — ask lib/club-photos.ts`);
      }
      if (!RULE_HOME.has(f)) assert.doesNotMatch(src, /photo_may_show/, `${f} calls photo_may_show — ask lib/club-photos.ts`);
    }
  });
  it('no page draws a club photo through the Next image optimizer (it keeps its own copy for hours, past a No)', () => {
    for (const f of SOURCE) {
      const src = read(f);
      if (!/photoSrc\(|\/api\/public\/club-photos/.test(src) || f === 'lib/club-photos.ts') continue;
      assert.doesNotMatch(src, /from ['"]next\/image['"]/, `${f} shows a club photo and imports next/image — use a plain <img>`);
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

// ── No coach route or screen reaches the answers, directly or through another module (the shared walker: static imports,
//    re-exports and import('…'), comments stripped so a comment naming the module is not an import of it) ───────────────
const ANSWERS = 'lib/club-photo-answers.ts';

describe('a coach never learns an answer (the build rule; /legal MUST-FIX 1)', () => {
  const COACH_ENTRIES = SOURCE.filter(f =>
    f.startsWith('app/api/coaches/') || f.startsWith('app/coaches/') || f.startsWith('components/coaches/')
    || /^lib\/coach[-_]/.test(f) || /^app\/\[orgSlug\]\/teams\//.test(f));

  it('there are coach entry points to check', () => {
    assert.ok(COACH_ENTRIES.length > 50, `found only ${COACH_ENTRIES.length}`);
  });
  it('no coach route, screen or coach module imports the answers module, even through another module', () => {
    if (!reachableFrom(...COACH_ENTRIES).has(ANSWERS)) return;
    const culprits = COACH_ENTRIES.filter(f => reachableFrom(f).has(ANSWERS));
    assert.fail(`a coach surface reaches the answers: ${culprits.join(', ')}`);
  });
  // The tryout's answer never reaches the evaluators' scorecards (the tokened scoring page and its route) or the club's
  // tryout lists (/legal MUST-FIX 1; Session 3C). Only the family's own form writes it, and only through the answers module.
  const TRYOUT_ENTRIES = SOURCE.filter(f =>
    f.startsWith('app/tryout-score/') || f.startsWith('app/api/tryout-score/')
    || /^app\/api\/admin\/rep-teams\/.*\/tryouts\//.test(f) || /^app\/\[orgSlug\]\/admin\/rep-teams\//.test(f)
    || f.startsWith('components/rep-teams/'));
  it('no evaluator scorecard, tryout list or tryout screen reaches the answers', () => {
    assert.ok(TRYOUT_ENTRIES.some(f => f.startsWith('app/tryout-score/')), 'the scorecard page moved: point this guard at it');
    const culprits = TRYOUT_ENTRIES.filter(f => reachableFrom(f).has(ANSWERS));
    assert.deepEqual(culprits, [], `a tryout surface reaches the answers: ${culprits.join(', ')}`);
  });
  it('the tryout form sends the answer as its own field and the scorecard data never carries it', () => {
    assert.match(read('components/rep-teams/TryoutRegisterForm.tsx'), /photoAnswer/);
    for (const f of TRYOUT_ENTRIES.filter(x => x.startsWith('app/tryout-score/') || x.startsWith('app/api/tryout-score/'))) {
      assert.doesNotMatch(read(f), /photo/i, `${f} mentions photos: the scorecard must never carry the photo answer`);
    }
  });
  it('the rule itself never reads an answer, a name or a reason, so a coach screen may ask it for "Held"', () => {
    assert.equal(reachableFrom('lib/club-photos.ts').has(ANSWERS), false);
    assert.doesNotMatch(read('lib/club-photos.ts'), /photo_answers|photo_effective_answer|player_first_name|guardian/);
  });
});

describe('the family’s question (Session 3C)', () => {
  const WRITERS = [
    'app/api/league/[orgSlug]/[seasonSlug]/register/route.ts',
    'app/api/rep-teams/[orgSlug]/[teamSlug]/tryouts/[yearId]/register/route.ts',
    'app/api/league/[orgSlug]/[seasonSlug]/photo-answer/route.ts',
  ];
  const answersCode = readCode(ANSWERS);
  it('a family’s answer is written only through the one family write, which asks "is it asked here" itself (the page is never trusted)', () => {
    assert.match(functionBody(answersCode, 'appendFamilyPhotoAnswers'), /photoQuestionContact\(/);
    for (const f of WRITERS) {
      const code = readCode(f);
      assert.match(code, /appendFamilyPhotoAnswers\(/, `${f} writes a family’s answer some other way`);
      assert.doesNotMatch(code, /\bappendPhotoAnswer\b/, `${f} writes through the raw append, which does not ask whether the club asks`);
    }
  });
  it('every page that shows the question reads the same check, which reads the switch', () => {
    assert.match(functionBody(readCode('lib/club-photos.ts'), 'photoQuestionContact'), /clubPhotosOn\(\)/);
    for (const f of ['app/[orgSlug]/league/[seasonSlug]/register/page.tsx', 'app/[orgSlug]/teams/[teamSlug]/tryouts/register/page.tsx']) {
      assert.match(readCode(f), /photoQuestionContact\(/, `${f} shows the question without the check`);
    }
    assert.match(functionBody(answersCode, 'yourSignupPhotos'), /photoQuestionContact\(/);
  });
  it('Your sign-up’s photo answer has its own path and never takes the teams-made lock (P4, /db trap 4)', () => {
    const src = readCode('app/api/league/[orgSlug]/[seasonSlug]/photo-answer/route.ts');
    assert.doesNotMatch(src, /answersOpen|teamsMade/, 'the photo answer must stay changeable after the teams are made');
    // A family can change its answer at any time while the page works, the season's end included (Privacy 2027-01-11).
    assert.doesNotMatch(src, /door\.finished|isFinishedLeagueSeason/, 'the photo answer must stay changeable after the season ends');
    assert.doesNotMatch(read('app/api/league/[orgSlug]/[seasonSlug]/form/answers/route.ts'), /photo/i);
  });
  it('a family’s own answer keeps no email (Privacy 2027-01-11: only a written answer keeps one)', () => {
    assert.match(answersCode, /guardian_email: record\.by === 'club' \?/);
    assert.match(answersCode, /export type FamilyAnswerRecord = \{ by: 'family' \};/);
  });
  it('the saved line names the season and claims nothing the club has not been shown yet (/legal 3C MUST-FIX 3)', () => {
    const no = W.photoSavedLine('Kestrel Bay', 'Ava', '2027 House League', 'no', 'info@example.test');
    assert.match(no, /^Saved\. For the 2027 House League,/);
    assert.doesNotMatch(no, /has been told/);
  });
  it('a blank is never written: every writer takes only a Yes or a No', () => {
    for (const f of WRITERS) assert.match(readCode(f), /photoPickIn\(/, `${f} reads the answer without the one parser`);
    assert.equal(W.PHOTO_BLANK_COUNTS_AS_NO, 'A blank answer counts as No.');
  });
});

describe('the answers’ words have one home with a version (P5)', () => {
  // Changing a sentence is a new version: move the version constant and this pin in the same commit.
  const pin = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);
  const question = [
    W.photoQuestionBody('{Club}'),
    W.photoQuestionLine({ kind: 'season', child: '{child}', season: '{season}' }),
    W.photoQuestionLine({ kind: 'camp', child: '{child}', camp: '{camp}' }),
    // The pin hashes the sentence with its slot named; the type takes a number.
    W.photoQuestionLine({ kind: 'tryout', team: '{team}', year: '{year}' as unknown as number }),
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
    assert.match(W.photoWordsShown('Kestrel Bay', { kind: 'tryout', team: 'U13 Ospreys', year: 2027 }), /evaluators never see it/);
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

// ── The coach's send (Session 3D) ─────────────────────────────────────────────────────────────────────────────────────
describe('the coach’s send (Session 3D)', () => {
  const COACH = 'lib/club-photos-coach.ts';
  const ROUTES = {
    list: 'app/api/coaches/[orgSlug]/teams/[teamId]/photos/route.ts',
    from: 'app/api/coaches/[orgSlug]/teams/[teamId]/photos/from/route.ts',
    file: 'app/api/coaches/[orgSlug]/teams/[teamId]/photos/[photoId]/route.ts',
    takeOff: 'app/api/coaches/[orgSlug]/teams/[teamId]/photos/[photoId]/take-off/route.ts',
  };

  it('the coach entry points include the Coaches Portal pages (app/[orgSlug]/coaches/…), and none reaches the answers', () => {
    const pages = SOURCE.filter(f => f.startsWith('app/[orgSlug]/coaches/'));
    assert.ok(pages.some(f => f.endsWith('/photos/page.tsx')), 'the team’s Photos page moved: point this guard at it');
    const culprits = pages.filter(f => reachableFrom(f).has(ANSWERS));
    assert.deepEqual(culprits, [], `a Coaches Portal page reaches the answers: ${culprits.join(', ')}`);
  });
  it('the coach’s module never reads an answer, a subject, a player or a reason — "Held" is one word for every cause', () => {
    assert.equal(reachableFrom(COACH).has(ANSWERS), false);
    const src = readCode(COACH);
    assert.doesNotMatch(src, /photo_answers|photo_effective_answer|photo_subjects|roster_player|player_first_name|guardian/,
      'the coach’s photo module reads only the photo, its placements and the rule’s yes or no');
    assert.match(src, /photosShowingNow\(/, 'the chips ask the one rule');
  });
  it('a chip is worked out from the state, the placement and the rule’s yes/no only', async () => {
    const { coachChipFor } = await import('../../lib/club-photos-coach-chip.ts');
    assert.equal(coachChipFor('waiting', null, false), 'awaiting');
    assert.equal(coachChipFor('kept', null, false), 'kept');
    assert.equal(coachChipFor('kept', { taken_off_at: null }, true), 'on_site');
    assert.equal(coachChipFor('kept', { taken_off_at: null }, false), 'held');
    assert.equal(coachChipFor('kept', { taken_off_at: '2026-11-26T12:00:00Z' }, false), 'taken_off');
    assert.equal(coachChipFor('passed', null, false), 'passed');
    assert.equal(coachChipFor('removed', { taken_off_at: null }, true), 'removed');
    assert.equal(W.COACH_PHOTO_WORDS.lineHeld, W.PHOTO_HELD_LINE);
  });
  it('a send needs the live season, the coach’s switch (W2), the open shelf and the tick, every time', () => {
    const route = readCode(ROUTES.list);
    const post = route.slice(route.indexOf('export const POST'));
    assert.match(post, /resolveLiveCoachTeamContext\(/);
    assert.match(post, /denyUnless\(canSendPhotos\(assignment\.capabilities\)/);
    assert.match(post, /coachPhotoShelf\(ctx\.org\)/);
    assert.match(post, /form\.get\('tick'\) !== 'yes'/);
    assert.match(readCode(ROUTES.from), /denyUnless\(canSendPhotos\(/);
  });
  it('the switch decides SEEING as well as sending (owner 2026-11-28): the list, a photo and a take-off each ask it', () => {
    const list = readCode(ROUTES.list);
    const get = list.slice(list.indexOf('export const GET'), list.indexOf('export const POST'));
    assert.ok(get.includes('if (!canSend) return NextResponse.json({ open: true, club: shelf.club, canSend: false });'),
      'a coach without the switch learns only that the shelf is open: no count, no list');
    assert.ok(get.indexOf('if (!canSend)') < get.indexOf('teamPhotoList('), 'the switch is asked before the list is read');
    assert.ok(get.indexOf('if (!canSend)') < get.indexOf('teamPhotosOnSite('), 'the switch is asked before the count is read');
    assert.ok(readCode(ROUTES.file).includes('if (!canSendPhotos(assignment.capabilities) || !(await coachPhotoShelf(ctx.org))) return photoNotFound();'));
    assert.ok(readCode(ROUTES.takeOff).includes('denyUnless(canSendPhotos(assignment.capabilities)'));
    const glance = read('components/coaches/photos/CoachPhotosGlance.tsx');
    assert.ok(glance.includes('if (!shelf?.open || !shelf.canSend) return null;'), 'the glance row (both widths share it) needs the switch');
    assert.ok(read('lib/coach-schedule-doors.ts').includes('photos: ev.isGame && canSendPhotos(caps)'), 'a game’s Photos row rides the door model');
    assert.ok(read('app/[orgSlug]/coaches/teams/[teamId]/tournaments/[registrationId]/page.tsx').includes('photos={canSendPhotos(assignment.capabilities) ?'),
      'a tournament’s Send photos is offered only to a coach who holds the switch');
  });
  it('a sent photo stores the tick’s version, our own file name, and goes through the one re-save', () => {
    const src = readCode(COACH);
    assert.match(src, /sender_tick_version: PHOTO_SENDER_TICK_VERSION/);
    assert.match(src, /savePhotoFile\(input\.orgId, photoId, input\.bytes\)/, 'the one store: re-saved, our path, zero cache');
    assert.match(src, /discardPhotoFile\(saved\.storagePath\)/, 'a failed row takes its file with it');
    assert.doesNotMatch(src, /file\.name|\.name\b.*storage_path/, 'the phone’s file name is never kept');
  });
  it('the shelf opens only where the family question is asked — the public site’s plan, which a coach’s own team lacks', async () => {
    const body = functionBody(readCode(COACH), 'coachPhotoShelf') ?? '';
    assert.match(body, /photoQuestionContact\(org\.id\)/);
    const { PLAN_CONFIG } = await import('../../lib/plan-config.ts');
    assert.ok(!(PLAN_CONFIG.team.moduleEntitlements as readonly string[]).includes('module_public_site'),
      'a coach’s own team (the Team plan) gained the public site: the photo shelf would open on it — decide that first');
  });
  it('Try again never stores a photo twice: the window’s own id is the photo’s id, and one already with the club is answered "sent"', () => {
    const body = functionBody(readCode(COACH), 'sendTeamPhoto');
    assert.ok(body.includes('const photoId = input.clientKey;'));
    assert.ok(body.includes("if (!isUuid(input.clientKey)) return { ok: false, reason: 'failed' };"), 'the id is checked before it is used as a path');
    assert.ok(body.includes('already.data.org_id === input.orgId && already.data.team_id === input.teamId'), 'another team’s photo id is refused');
    assert.ok(readCode('components/coaches/photos/CoachPhotoSend.tsx').includes("body.append('key', batch[i].key);"));
  });
  it('a full shelf refuses and is recorded for the club; nothing is removed', () => {
    const src = readCode(COACH);
    assert.match(src, /count >= PHOTOS_PER_CLUB/);
    assert.match(src, /recordFullShelf\(/);
    assert.doesNotMatch(src, /\.from\('photos'\)\s*\.delete\(/, 'a send never removes a photo');
  });
  it('a coach’s own thumbnails stream through the photo route’s one answer (no-store, noindex, one not-found)', () => {
    const route = readCode(ROUTES.file);
    assert.ok(route.includes('servePhoto(photoId, { photoToServe: id => teamPhotoFile(ctx.org.id, teamId, id), readPhoto })'));
    assert.ok(route.includes('photoPreviewBytes(await readPhotoBytes(path))'), 'a preview is made from the stored photo, never kept');
    assert.doesNotMatch(route, /supabase|storage|\.from\(/);
  });
  it('a take-off is one-way: it marks the live team placement taken off and never puts one back or deletes', () => {
    const body = functionBody(readCode(COACH), 'takeTeamPhotoOff') ?? '';
    assert.match(body, /taken_off_by: userId, taken_off_at:/);
    assert.match(body, /\.is\('taken_down_at', null\)\s*\.is\('taken_off_at', null\)/);
    assert.doesNotMatch(body, /\.delete\(|taken_off_at: null|state: 'removed'/);
    assert.match(readCode(ROUTES.takeOff), /takeTeamPhotoOff\(ctx\.org\.id, teamId, photoId, ctx\.user\.id\)/);
  });
  it('the coach’s screens draw a photo with a plain <img>, never a name in its alt text', () => {
    for (const f of SOURCE.filter(x => x.startsWith('components/coaches/photos/'))) {
      const src = read(f);
      assert.doesNotMatch(src, /from ['"]next\/image['"]/, `${f} imports next/image`);
      for (const m of src.matchAll(/alt=\{?["'`]([^"'`]*)["'`]/g)) assert.match(m[1], /^(Photo|)$/, `${f}: alt text "${m[1]}"`);
    }
  });
});
