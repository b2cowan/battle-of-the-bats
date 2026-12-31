import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { describe, it } from 'node:test';
import { filesUnder, functionBody, reachableFrom, readCode, readSource } from './_source-code.ts';
import { clubPhotosOn, photoPolicyInForce, PHOTO_POLICY_VERSION } from '../../lib/club-photos-switch.ts';
import { servePhoto, PHOTO_RESPONSE_HEADERS } from '../../lib/club-photos-serve.ts';
import * as W from '../../lib/club-photo-words.ts';
import { isPublishedVersion, publishedFilePath, publishedVersions } from '../../lib/legal-documents.ts';
import { addCalendarDays } from '../../lib/timezone.ts';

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
  it('is off on production before the photo versions’ own day', () => {
    // An injected day, never today: from the release day on, production is meant to be on.
    assert.equal(photoPolicyInForce(PHOTO_POLICY_VERSION, addCalendarDays(PHOTO_POLICY_VERSION!, -1)), false);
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
  it('opens ON the versions’ own date, never before (zero days, owner 2026-11-30: "Clubs can use both from {date}")', () => {
    // A version production served long ago, so the second lock (that version in force that day) answers for the injected day.
    assert.equal(photoPolicyInForce('2026-11-28', '2026-11-28'), true);
    assert.equal(photoPolicyInForce('2026-11-28', '2026-11-27'), false);
    assert.equal(photoPolicyInForce('2026-11-28', '2026-11-29'), true);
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
  // Session 3F: the clear-out only LISTS and REMOVES files (never reads one, never signs a link to one); tests/unit/club-photos-sweep.test.ts holds it to that.
  const CLEAR_OUT = new Set(['lib/club-photos-sweep.ts']);

  it('only the rule touches the private bucket, and nothing signs a link to it', () => {
    for (const f of SOURCE) {
      const src = read(f);
      if (/['"]club-photos['"]/.test(src) || /CLUB_PHOTO_BUCKET/.test(src)) {
        assert.ok(RULE_HOME.has(f) || STORAGE_LIST.has(f) || CLEAR_OUT.has(f), `${f} names the club-photos bucket — only lib/club-photos.ts reads it`);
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
    // A camp's, changed on Your sign-up (Board Ready Stage 7, camps answers Session 2).
    'lib/club-camp-family-edit.ts',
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
    assert.match(functionBody(readCode('lib/club-photos.ts'), 'photoQuestionContact'), /readPhotoQuestionContact\(/);
    assert.match(functionBody(readCode('lib/club-photos.ts'), 'readPhotoQuestionContact'), /clubPhotosOn\(\)/);
    for (const f of ['app/[orgSlug]/league/[seasonSlug]/register/page.tsx', 'app/[orgSlug]/teams/[teamSlug]/tryouts/register/page.tsx']) {
      assert.match(readCode(f), /photoQuestionContact\(/, `${f} shows the question without the check`);
    }
    assert.match(functionBody(answersCode, 'yourSignupPhotos'), /photoQuestionContact\(/);
  });
  it('Your sign-up’s photo answer has its own path and never takes the teams-made lock (P4, /db trap 4)', () => {
    const src = readCode('app/api/league/[orgSlug]/[seasonSlug]/photo-answer/route.ts');
    assert.doesNotMatch(src, /answersOpen|teamsMade/, 'the photo answer must stay changeable after the teams are made');
    // A family can change its answer at any time while the page works, the season's end included (Privacy 2026-12-01).
    assert.doesNotMatch(src, /door\.finished|isFinishedLeagueSeason/, 'the photo answer must stay changeable after the season ends');
    assert.doesNotMatch(read('app/api/league/[orgSlug]/[seasonSlug]/form/answers/route.ts'), /photo/i);
  });
  it('a family’s own answer keeps no email (Privacy 2026-12-01: only a written answer keeps one)', () => {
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
    // 3E (A7): the roster question "Copy the question" copies, with /legal's optional paragraph and the reply line.
    W.photoQuestionLine({ kind: 'roster', team: '{team}', year: '{year}' as unknown as number }),
    W.photoRosterOptional('{Club}'),
    W.PHOTO_ROSTER_REPLY,
  ].join('|');
  const PINS: Record<string, [string, string, string]> = {
    question: [W.PHOTO_QUESTION_VERSION, '2026-12-02', pin(question)],
    senderTick: [W.PHOTO_SENDER_TICK_VERSION, '2026-11-27', pin(W.PHOTO_SENDER_TICK)],
    noOneRecognizable: [W.PHOTO_NO_ONE_RECOGNIZABLE_VERSION, '2026-11-27', pin(W.PHOTO_NO_ONE_RECOGNIZABLE)],
  };
  const EXPECTED: Record<string, string> = {
    question: '1adcab58f2fb571a', // 2026-12-02: the club's own words may name a player (owner ruling, /legal's words)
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

// ── The club's side (Session 3E) ──────────────────────────────────────────────────────────────────────────────────────
describe('the club’s side (Session 3E)', () => {
  const CLUB_ROUTES = [
    'app/api/admin/photos/route.ts',
    'app/api/admin/photos/[photoId]/route.ts',
    'app/api/admin/photos/answers/route.ts',
    'app/api/admin/photos/roster/route.ts',
    'app/api/admin/photos/upload/route.ts',
    'app/api/admin/photos/written-no/route.ts',
  ];
  it('every club photo route passes the one door: the switch, then News and Photos on a plan with the public site', () => {
    const door = readCode('lib/club-photos-route.ts');
    assert.match(door, /clubPhotosOn\(\)/);
    assert.match(door, /opensClubPhotos\(ctx, ctx\.org\)/);
    for (const f of CLUB_ROUTES) {
      const src = readCode(f);
      for (const handler of src.matchAll(/export const (GET|POST) = withObservability\(async \(req[^)]*\)[^{]*\{([\s\S]*?)\n\}, \{ route/g)) {
        assert.match(handler[2], /await clubPhotoRoute\(req/, `${f} ${handler[1]} skips the door`);
      }
    }
  });
  it('only owners and admins record a written answer or change (/legal S2), never the holder alone', () => {
    const access = readCode('lib/club-photos-access.ts');
    assert.match(access, /recordsPhotoYes = \(role: OrgRole\): boolean => role === 'owner' \|\| role === 'admin';/);
    assert.match(access, /recordsPhotoYes\(member\.role\) && opensClubPhotos\(member, org\)/);
    assert.match(readCode('app/api/admin/photos/answers/route.ts'), /export const POST[\s\S]*clubPhotoRoute\(req, \{ record: true \}\)/);
  });
  it('the holder never receives a parent’s name or email: the history gets them only for someone who records', () => {
    assert.match(readCode('app/api/admin/photos/answers/route.ts'), /playerPhotoAnswerHistory\(ctx\.org\.id, team\.id, team\.programYearId, player, records\)/);
    assert.match(functionBody(readCode(ANSWERS), 'playerPhotoAnswerHistory'), /from: withContact && /);
  });
  it('the Answers list reads the roster only — a tryout applicant is never listed (the 3C switch-on gate, T1)', () => {
    const body = functionBody(readCode(ANSWERS), 'photoRoster');
    assert.match(body, /from\('rep_roster_players'\)/);
    assert.match(body, /\.in\('status', \['active', 'callup'\]\)/);
  });
  it('the T1 words: the tryout note and the upcoming Privacy Policy both say "while the team is being picked"', () => {
    assert.match(W.PHOTO_TRYOUT_NOTE, /never see it while the team is being picked\.$/);
    assert.match(readSource(publishedFilePath('privacy', PHOTO_POLICY_VERSION!)).replace(/\s+/g, ' '), /never see the answer given on the tryout form while the team is being picked/);
  });
  it('Q6f: a photo our staff took off clears after 90 days, and the upcoming Privacy Policy says so', () => {
    assert.match(readSource(publishedFilePath('privacy', PHOTO_POLICY_VERSION!)).replace(/\s+/g, ' '), /A photo our staff took off because a parent asked us to take it down is deleted \*\*90 days\*\* after it was taken off/);
    assert.match(read('supabase/migrations/566_a_club_looks_at_its_photos.sql'), /photo_staff_take_off[\s\S]*LEAST\(clear_after, now\(\) \+ interval '90 days'\)/);
  });
  it('a recorded No takes the photos it holds down in the database, so a later Yes never brings one back by itself (Q3)', () => {
    const mig = read('supabase/migrations/566_a_club_looks_at_its_photos.sql');
    assert.match(mig, /CREATE TRIGGER photo_answers_no_takes_photos_down AFTER INSERT ON public\.photo_answers\s+FOR EACH ROW WHEN \(NEW\.answer = 'no'\)/);
    assert.match(mig, /taken_down_source = 'answer'/);
    assert.match(mig, /clear_after = LEAST\(clear_after, now\(\) \+ interval '90 days'\)\s+WHERE id = ANY \(v_down\)/);
  });
  it('the club can never put back a photo our staff took off (Q6d)', () => {
    const club = readCode('lib/club-photos-club.ts');
    assert.match(club, /const chooseAgainOpen = [\s\S]{0,200}state === 'kept' && !!pl && !isLive\(pl\) && !\(pl\.taken_down_at && pl\.taken_down_source === 'platform'\);/);
    // The window offers it and the action refuses it by the one answer.
    // Stage 4 (4B): offered only while the window speaks of the photo's PAGE place, never a post's.
    assert.match(club, /const chooseAgain = !told && pl\?\.place !== 'news' && chooseAgainOpen\(photo\.state, pl\);/);
    assert.match(functionBody(club, 'chooseClubPhotoAgain'), /return placeIfOpen\([\s\S]*?chooseAgainOpen\(photo\.state, pl\)\)/);
    assert.match(functionBody(club, 'placeIfOpen'), /if \(!open\([\s\S]*?\)\) return 'refused';[\s\S]*placeKeptPhoto\([\s\S]*placed === 'told' \|\| placed === 'past' \? 'refused'/);
    // A past season's team photo has no page: the one door refuses it (mig 573), and the window never offers it.
    assert.match(read('supabase/migrations/573_a_photo_that_comes_off_gets_its_full_time.sql'),
      /IF p\.team_id IS NOT NULL AND NOT photo_team_page_open\(p\.team_id, p\.program_year_id\) THEN\s+RETURN 'past';/);
    assert.match(club, /const current = chooseAgain \|\| place \? await onAPageNow\(orgId, photo\) : false;/);
    // 3F: every club-hand placing (the pick, Put it on the team page, Choose it again, the banner) goes through the one door,
    // and our staff's 'told' is the club's refusal.
    assert.match(functionBody(club, 'placeKeptPhoto'), /rpc\('photo_place', \{ p_org_id: orgId, p_photo_id: photoId, p_user_id: userId \}\)/);
    assert.doesNotMatch(functionBody(club, 'placeKeptPhoto'), /p_staff/);
    assert.equal((club.match(/rpc\('photo_place'/g) ?? []).length, 1, 'one call of the one door in the club module');
    assert.match(functionBody(club, 'placeClubPhoto'), /return placeIfOpen\(orgId, photoId, userId, placeOpen\);/);
    // Stage 4 (4B): read from the photo's PAGE place, so a photo that is only in a post may still go on its team page.
    assert.match(club, /const place = !told && placeOpen\(photo, page\);/);
  });
  it('3F: the pick puts a photo on the team page only once nobody ticked holds it back', () => {
    const win = readCode('components/admin/kit/club/photos/ClubPhotoWindows.tsx');
    assert.match(win, /const teamPhotoOpen = !!group\.teamId && roster !== null && ticked\.length > 0 && holds\.length === 0;/);
    assert.match(win, /where: placing \? 'team_page' : 'later'/);
    const club = readCode('lib/club-photos-club.ts');
    assert.match(functionBody(club, 'chooseClubPhoto'), /if \(where !== 'team_page'\) return 'chosen';[\s\S]*placeKeptPhoto\(/);
  });
  it('the pick’s record button: owners and admins only, on a blank row only, beside the tick’s label and never inside it', () => {
    const win = readCode('components/admin/kit/club/photos/ClubPhotoWindows.tsx');
    // After the row's </label> comes the gate, so a press on the button can never untick the player.
    assert.match(win, /<\/label>[\s\S]{0,200}?\{records && p\.answer === null && \(!working \|\| team\) && \(\s*<button/);
    // Raised over the pick, which keeps its unticks, label and place.
    assert.match(win, /<RecordWindow raised /);
    assert.match(win, /<WrittenNoWindow raised /);
    // A roster that predates a recorded answer is never chosen from.
    assert.match(win, /disabled=\{busy \|\| stale \|\| roster === null\}/);
  });
  it('our staff’s door never reaches the answers, directly or through another module', () => {
    const doors = SOURCE.filter(f => f === 'lib/club-photos-staff.ts' || f.startsWith('app/api/platform-admin/orgs/[id]/photos/'));
    assert.ok(doors.length >= 3, 'the module and its two routes');
    for (const f of doors) assert.equal(reachableFrom(f).has(ANSWERS), false, f + ' reaches the answers');
  });
  it('a held photo is never placed, and a photo we told the club about never goes back by the club’s hand (/review 3E)', () => {
    const mig = read('supabase/migrations/566_a_club_looks_at_its_photos.sql');
    const place = mig.slice(mig.indexOf('CREATE OR REPLACE FUNCTION public.photo_place('), mig.indexOf('photo_staff_take_off(): step two'));
    assert.match(place, /IF NOT COALESCE\(p_staff, false\)\s+AND EXISTS \(SELECT 1 FROM photo_staff_requests r WHERE r\.photo_id = p_photo_id AND r\.put_back_at IS NULL\) THEN\s+RETURN 'told';/);
    assert.match(place, /photo_effective_answer\(s\.roster_player_id\) IS DISTINCT FROM 'yes'\)\)\) THEN\s+RETURN 'held';/);
    // Both refusals come before anything is written.
    assert.ok(place.indexOf("RETURN 'held';") < place.indexOf('INSERT INTO photo_placements'), 'refused before the placement');
    assert.match(place, /WHERE id IN \(SELECT photo_id FROM off\) AND id <> p_photo_id/, 'the replaced photo’s clock restarts');
    // Only our put-back says it is staff.
    const callers = SOURCE.filter(f => /p_staff: true/.test(read(f)));
    assert.deepEqual(callers, ['lib/club-photos-staff.ts']);
    assert.match(functionBody(readCode('lib/club-photos-staff.ts'), 'putBack'), /p_staff: true/);
  });
  it('a failed urgent take-off is undone and said, never read as done', () => {
    const tell = functionBody(readCode('lib/club-photos-staff.ts'), 'tellClub');
    assert.match(tell, /if \(offError\) \{[\s\S]*?\.delete\(\)[\s\S]*?\.is\('taken_off_at', null\)[\s\S]*?return refuse\(500/);
  });
  it('every pick, untick, take-down and delete keeps who and when', () => {
    const mig = read('supabase/migrations/566_a_club_looks_at_its_photos.sql');
    assert.match(mig, /SET unticked_at = now\(\), unticked_by = p_user_id/);
    assert.match(mig, /decided_by = p_user_id, decided_at = now\(\)/);
    const club = readCode('lib/club-photos-club.ts');
    assert.match(functionBody(club, 'takeClubPhotoDown'), /taken_down_at: new Date\(\)\.toISOString\(\), taken_down_source: 'club', taken_down_by: userId/);
    assert.match(functionBody(club, 'deleteClubPhoto'), /state: 'removed', removed_by: userId, removed_at: now/);
  });
  it('the club’s photos stream through the photo route’s one answer (no-store, noindex, one not-found)', () => {
    const src = readCode('app/api/admin/photos/[photoId]/route.ts');
    assert.match(src, /servePhoto\(photoId, \{ photoToServe: id => clubPhotoFile\(door\.ctx\.org\.id, id\), readPhoto \}\)/);
    assert.match(src, /if \(door\.error\) return photoNotFound\(\);/);
  });
  it('the club’s screens draw a photo with a plain <img>, never a name in its alt text, and email nobody', () => {
    for (const f of SOURCE.filter(x => x.startsWith('components/admin/kit/club/photos/') || x === 'lib/club-photos-club.ts')) {
      const src = read(f);
      assert.doesNotMatch(src, /from ['"]next\/image['"]/, `${f} imports next/image`);
      assert.doesNotMatch(src, /sendEmail|resend|nodemailer|lib\/email/i, `${f} reaches an email sender (W4: nobody is emailed about photos)`);
      for (const m of src.matchAll(/alt=\{?["'`]([^"'`]*)["'`]/g)) assert.equal(m[1], '', `${f}: alt text "${m[1]}"`);
    }
  });
  it('a club upload under no team needs the "nobody can be recognized" tick; under a team, the sender’s tick', () => {
    const route = readCode('app/api/admin/photos/upload/route.ts');
    assert.match(route, /form\.get\('tick'\) !== 'yes'/);
    const body = functionBody(readCode('lib/club-photos-club.ts'), 'uploadClubPhoto');
    assert.match(body, /no_one_recognizable_version: PHOTO_NO_ONE_RECOGNIZABLE_VERSION/);
    assert.match(body, /sender_tick_version: PHOTO_SENDER_TICK_VERSION, state: 'waiting'/);
  });
});

// ── Session 3F: the public places, and the leak half (tab 11 guards 3, 4, 5, 11) ──────────────────────────────────────────
describe('3F-2: a written No for a player who has left or a past season, and the untick after the pick', () => {
  const MIG = 'supabase/migrations/572_a_written_no_reaches_every_season_and_a_photo_remembers_who_it_counted.sql';
  const NO_ROUTE = 'app/api/admin/photos/written-no/route.ts';
  const fn = (mig: string, name: string) => mig.slice(mig.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`), mig.indexOf(`REVOKE ALL ON FUNCTION public.${name}(`));

  it('only owners and admins reach the written No: every handler asks the door with record, and the door shows only to them', () => {
    const src = readCode(NO_ROUTE);
    const handlers = [...src.matchAll(/export const (GET|POST) = withObservability\(async \(req[^)]*\)[^{]*\{([\s\S]*?)\n\}, \{ route/g)];
    assert.equal(handlers.length, 2);
    for (const h of handlers) assert.match(h[2], /^\s*const door = await clubPhotoRoute\(req, \{ record: true \}\);/, `${h[1]} skips the record door`);
    assert.match(readCode('components/admin/kit/club/photos/ClubPhotoAnswers.tsx'), /const door = read\.records \? \(\s*<div className=\{css\.writtenNoDoor\}>/);
    // The door shows with no team in season too (that is when a past season's player needs it).
    assert.match(readCode('components/admin/kit/club/photos/ClubPhotoAnswers.tsx'), /if \(!read\.team\) return [^\n]*\{door\}/);
  });
  it('no coach route or screen reaches either door, directly or through another module', () => {
    const coach = SOURCE.filter(f =>
      f.startsWith('app/api/coaches/') || f.startsWith('app/coaches/') || f.startsWith('components/coaches/')
      || /^lib\/coach[-_]/.test(f) || /^app\/\[orgSlug\]\/teams\//.test(f));
    const reached = reachableFrom(...coach);
    for (const f of [NO_ROUTE, 'components/admin/kit/club/photos/WrittenNoWindow.tsx', 'lib/club-photos-club.ts']) {
      assert.equal(reached.has(f), false, `a coach surface reaches ${f}`);
    }
  });
  it('a No for a departed player takes the photo down and holds it: every place of the child, any status, one transaction', () => {
    const mig = read(MIG);
    const body = fn(mig, 'photo_record_written_no');
    // Every rep roster place of the child: no status, team or season filter (B2 A).
    assert.match(body, /FROM rep_roster_players rp\s+WHERE rp\.org_id = p_org_id AND rp\.child_id = p_child_id;/);
    assert.doesNotMatch(body, /status/);
    // A club No on each, through the one table, so mig 566's trigger takes each place's photos down (and holds them).
    assert.match(body, /INSERT INTO photo_answers \([\s\S]*?\)\s+VALUES \(p_org_id, v_place, 'no',[\s\S]*?'club'/);
    // The photos are locked first, in the one order.
    assert.ok(body.indexOf('ORDER BY id FOR UPDATE') < body.indexOf('INSERT INTO photo_answers'), 'locks before the inserts');
    // The caller stores the confirmed sentence with its own version (/legal MUST-FIX 1).
    const record = functionBody(readCode(ANSWERS), 'recordWrittenNo');
    assert.match(record, /rpc\('photo_record_written_no'/);
    assert.match(record, /p_words_version: PHOTO_WRITTEN_NO_VERSION, p_words_shown: photoWrittenNoTick\(child\.first\)/);
    assert.match(record, /writtenFrom\(input, tournamentToday\(undefined, input\.timeZone\)\);\s+if \(!from\.ok\) return from;/);
    assert.match(functionBody(readCode(ANSWERS), 'writtenFrom'), /input\.writtenOn > today\) return \{ ok: false, reason: 'bad_date' \}/);
    // The Answers list still reads the working roster only (T1): the one other reader of left and past places is this door.
    assert.match(read('tests/sql/club-photos-fixture.sql'), /18\. a written No for a child reaches every team and season/);
  });
  it('an untick never re-opens a staff take-down, and never places anything', () => {
    const body = fn(read(MIG), 'photo_untick');
    assert.ok(body.indexOf("r.put_back_at IS NULL) THEN RETURN -2") > 0, 'refuses a photo our staff told the club about');
    assert.ok(body.indexOf('RETURN -2') < body.indexOf('UPDATE photo_subjects'), 'refused before anything is written');
    assert.doesNotMatch(body, /photo_placements|photo_place\(/);
    assert.match(body, /SET unticked_at = now\(\), unticked_by = p_user_id/);
    const club = readCode('lib/club-photos-club.ts');
    const untick = club.slice(club.indexOf('export async function untickClubPhoto('), club.indexOf('export interface ClubWrittenNoPlace'));
    assert.match(untick, /rpc\('photo_untick'/);
    assert.doesNotMatch(untick, /placeKeptPhoto|photo_place/);
    assert.match(club, /const untick = !told && holds\.some\(h => h\.subjectId !== null\);/);
    assert.match(read('tests/sql/club-photos-fixture.sql'), /an untick was taken on a photo our staff told the club about/);
  });
  it('the untick goes through the one door, for the same people as the pick (C4 A)', () => {
    const src = readCode('app/api/admin/photos/[photoId]/route.ts');
    const post = src.slice(src.indexOf('export const POST'));
    assert.match(post, /const door = await clubPhotoRoute\(req\);[\s\S]*case 'untick':[\s\S]*untickClubPhoto\(orgId, photoId, subjects, userId\)/);
  });
  it('a photo remembers who it counted, and a deleted child leaves nothing behind (C3 A; /legal)', () => {
    const mig = read(MIG);
    assert.match(mig, /ADD COLUMN IF NOT EXISTS child_id uuid REFERENCES public\.org_children\(id\) ON DELETE SET NULL/);
    assert.match(fn(mig, 'photo_subjects_guard'), /NEW\.child_id := r_child;/);
  });
  it('the written No’s tick has its own version, and the upcoming policies say what it keeps (L1 A)', () => {
    assert.match(W.PHOTO_WRITTEN_NO_VERSION, /^written-no \d{4}-\d{2}-\d{2}$/);
    assert.equal(W.photoWrittenNoTick('Leo'),
      'I have it in writing from Leo’s parent or legal guardian that the club should not show photos that include Leo, and the club keeps it.');
    const privacy = readSource(publishedFilePath('privacy', PHOTO_POLICY_VERSION!)).replace(/\s+/g, ' ');
    assert.match(privacy, /or, for an answer the club records from a family's writing, the sentence the club confirmed, and its version/);
    assert.match(privacy, /a written request not to show photos/);
    assert.match(privacy, /the family says yes again or the club says that player isn't in it, and the club chooses the photo again/);
    assert.match(readSource(publishedFilePath('data-terms', PHOTO_POLICY_VERSION!)).replace(/\s+/g, ' '), /the family says yes again or you say that player isn't in it, and you choose it again/);
  });
});

describe('4h: a written No for a child no roster lists (mig 576; ruled 2026-11-30 N1–N4, L1 A)', () => {
  const MIGS = 'supabase/migrations';
  const ordered = filesUnder(MIGS, '.sql').filter(f => /\/\d+_[^/]*\.sql$/.test(f))
    .sort((a, b) => parseInt(a.slice(MIGS.length + 1), 10) - parseInt(b.slice(MIGS.length + 1), 10));
  /** The body of a function as the LAST migration that defines it wrote it: what the database runs now. */
  const live = (name: string): string => {
    const re = new RegExp(`create or replace function public\\.${name}\\(`, 'i');
    const file = [...ordered].reverse().find(f => re.test(read(f)));
    assert.ok(file, `some migration defines ${name}`);
    const sql = read(file!);
    const start = sql.search(re);
    const end = sql.slice(start).search(new RegExp(`revoke all on function public\\.${name}\\(`, 'i'));
    return sql.slice(start, start + end).replace(/--[^\n]*/g, '');
  };
  const MIG = read(`${MIGS}/576_a_written_no_is_kept_on_the_child_when_the_place_goes.sql`);

  it('a No for a child with no roster place is recorded on the child, and takes their photos down and holds them', () => {
    const body = live('photo_record_written_no');
    assert.doesNotMatch(body, /IF v_places IS NULL THEN RETURN NULL/, 'no early return without places');
    assert.match(body, /IF v_places IS NULL AND v_removed IS NULL THEN RETURN NULL/);
    assert.match(body, /VALUES \(p_org_id, p_child_id, 'no',[\s\S]*?'club'/, 'the child row');
    assert.ok(body.indexOf('ORDER BY id FOR UPDATE') < body.indexOf('INSERT INTO photo_answers'), 'locks before the inserts (573’s order)');
    // The insert's trigger takes down every photo still counting the child through a removed place.
    assert.match(live('photo_answers_no_takes_photos_down'),
      /NEW\.child_id IS NOT NULL AND s\.child_id = NEW\.child_id AND s\.roster_player_id IS NULL\s+AND s\.unticked_at IS NULL/);
    // A removed subject holds the photo whatever anyone answered: the rule is unchanged.
    assert.match(live('photo_may_show'), /s\.roster_player_id IS NULL\s+OR photo_effective_answer/);
    // The app no longer turns a child with no place away before the database is asked.
    const record = functionBody(readCode(ANSWERS), 'recordWrittenNo');
    assert.match(record, /childNames\(input\.orgId, \[input\.childId\]\)/);
  });

  it('a removed call-up’s No survives on the child and still holds; a tryout place copies nothing (N3)', () => {
    assert.match(MIG, /CREATE TRIGGER photo_answers_follow_the_child BEFORE DELETE ON public\.rep_roster_players/);
    const copy = live('photo_answers_follow_the_child');
    assert.match(copy, /tr\.team_id = OLD\.team_id AND tr\.program_year_id = OLD\.program_year_id\) THEN\s+RETURN OLD;/, 'a tryout place copies nothing');
    assert.match(copy, /IF NOT FOUND OR a\.answer <> 'no' THEN RETURN OLD;/, 'only a No is kept');
    assert.match(copy, /NOT EXISTS \(SELECT 1 FROM organizations WHERE id = OLD\.org_id\)/, 'a club being deleted copies nothing');
    assert.match(copy, /NOT EXISTS \(SELECT 1 FROM rep_teams WHERE id = OLD\.team_id\)/, 'a team being deleted copies nothing');
    // Every photo one of the place's Nos took down names the copy, not only the latest No's.
    assert.match(copy, /FOR v_old IN SELECT id FROM photo_answers WHERE roster_player_id = OLD\.id LOOP[\s\S]*?UPDATE photo_placements SET taken_down_answer_id = v_copy WHERE taken_down_answer_id = v_old;/);
    // The placement guard lets exactly that re-naming through, and nothing else.
    assert.match(live('photo_placements_guard'), /current_setting\('app\.photo_no_from', true\)[\s\S]*current_setting\('app\.photo_no_to', true\)/);
    // The photo's list reads it: "Said no · No longer on the roster", and the untick warning is the said-no one.
    const club = readCode('lib/club-photos-club.ts');
    assert.match(club, /childrenWhoSaidNo\(orgId, \[\.\.\.children\.keys\(\)\], \{ teamId: photo\.team_id, programYearId: photo\.program_year_id \}\)/);
    const said = functionBody(readCode(ANSWERS), 'childrenWhoSaidNo');
    assert.match(said, /childRecordNos\(orgId, childIds\), tryoutAnswersFor\(orgId, childIds, season\)/);
    assert.equal(W.CLUB_PHOTO_WORDS.holdWhyAndGone(W.CLUB_PHOTO_WORDS.holdWhySaidNo), 'Said no · No longer on the roster');
    assert.match(readCode('components/admin/kit/club/photos/ClubPhotoWindows.tsx'), /if \(h\.removed\) return W\.holdWhyAndGone\(reason\);/);
    assert.match(read('tests/sql/club-photos-fixture.sql'), /25\. a removed call-up’s No moves onto the child/);
  });

  it('a No kept on the child never answers a season: only a club No, and the season’s answer never reads it (N2)', () => {
    assert.match(MIG, /num_nonnulls\(league_registration_id, tryout_registration_id, roster_player_id, child_id\) = 1/);
    assert.match(MIG, /CONSTRAINT photo_answers_child_is_a_club_no CHECK \(\s+child_id IS NULL OR \(recorded_by_kind = 'club' AND answer = 'no'\)\)/);
    assert.doesNotMatch(live('photo_effective_answer'), /child_id/);
    // The Answers list and a season's history read places and tryouts only.
    assert.doesNotMatch(functionBody(readCode(ANSWERS), 'answersForPlaces'), /\.in\('child_id'/);
    assert.match(read('tests/sql/club-photos-fixture.sql'), /a No kept on the child answered a new season/);
  });

  it('only owners and admins reach it: the search, the child’s read and the record are the written-No route’s alone', () => {
    const users = SOURCE.filter(f => /\b(searchWrittenNoPlayers|clubWrittenNoPlayer|recordWrittenNo)\(/.test(read(f)))
      .filter(f => f !== ANSWERS && f !== 'lib/club-photos-club.ts');
    assert.deepEqual(users, ['app/api/admin/photos/written-no/route.ts']);
  });

  it('N4: a No kept on the child goes with the last photo it covers — the clear-out and the club’s Delete', () => {
    const tidy = live('photo_child_nos_tidy');
    assert.match(tidy, /DELETE FROM photo_answers a\s+WHERE a\.child_id IS NOT NULL/);
    assert.match(tidy, /ph\.state <> 'removed'[\s\S]*s\.child_id = a\.child_id AND s\.roster_player_id IS NULL/);
    assert.match(MIG, /ADD COLUMN IF NOT EXISTS child_id uuid REFERENCES public\.org_children\(id\) ON DELETE CASCADE/);
    assert.match(readCode('lib/club-photos-sweep.ts'), /rpc\('photo_child_nos_tidy', \{ p_org_id: null \}\)/);
    assert.match(readCode('app/api/platform-admin/club-photos-sweep/route.ts'), /childNos = await tidyChildRecordNos\(\);/);
    assert.match(functionBody(readCode('lib/club-photos-club.ts'), 'deleteClubPhoto'), /rpc\('photo_child_nos_tidy', \{ p_org_id: orgId \}\)/);
  });

  it('a child join carries the No kept on the absorbed child, and only the join may move it', () => {
    const join = live('org_children_join');
    const move = join.indexOf('update public.photo_answers set child_id = p_keep where child_id = p_absorb');
    assert.ok(move > 0 && move < join.indexOf('delete from public.org_children where id = p_absorb'), 'moved before the delete');
    assert.match(live('photo_answers_append_only'), /current_setting\('app\.child_join_absorb', true\)[\s\S]*current_setting\('app\.child_join_keep', true\)/);
  });

  it('the words as drawn, and the upcoming Privacy Policy says what is kept and for whom (L1 A)', () => {
    const w = W.CLUB_PHOTO_WORDS;
    assert.equal(w.writtenNoSeasonLine('U13 Ospreys', 2027, 'removed'), 'U13 Ospreys, 2027 season (removed from the roster)');
    assert.equal(w.writtenNoSeasonLine('U13 Ospreys', 2027, 'left'), 'U13 Ospreys, 2027 season (left the team)');
    assert.doesNotMatch(w.writtenNoEmpty, /won’t appear/);
    assert.match(w.writtenNoNoMatch, /in no photo isn’t listed/);
    assert.equal(w.writtenNoTickSmallChild('Kai'),
      'It’s recorded on Kai’s own record, with your name and today’s date. It covers the photos listed above and doesn’t count as an answer for any later season.');
    const privacy = readSource(publishedFilePath('privacy', PHOTO_POLICY_VERSION!)).replace(/\s+/g, ' ');
    assert.match(privacy, /a written request not to show photos for a player on one of its rep teams or counted in one of its photos/);
    assert.match(privacy, /One exception: a No the club recorded from a family's writing is kept on the child's own record when the team place it belonged to is removed while a photo still counts the child, and when the club records one for a child whose place was removed\. It covers only those photos, never a later season, and is deleted when the last of those photos is deleted\./);
  });
});

describe('the public places (Session 3F)', () => {
  const TEAM_PAGE = 'app/[orgSlug]/teams/[teamSlug]/page.tsx';
  it('the team photo is the live season’s, asked of the one rule, absent when it may not show, never named', () => {
    const page = readCode(TEAM_PAGE);
    assert.match(page, /photoShowingOn\(org\.id, \{ place: 'team_page', teamId: team\.id, programYearId: liveYear\.id \}\)/);
    // D2: no families' email, no photo (and the line under it quotes that address).
    assert.match(page, /const photoId = email \? teamPhotoId : null;/);
    assert.match(page, /alt=\{PW\.teamPhotoAlt\}/);
    assert.match(page, /mailto:\$\{email\}\?subject=\$\{encodeURIComponent\(PW\.takeDownSubject\(team\.name\)\)\}/);
    assert.equal(W.PUBLIC_PHOTO_WORDS.teamPhotoAlt, 'Team photo');
    assert.equal(W.PUBLIC_PHOTO_WORDS.takeDownAsk('Kestrel Bay'), 'Want a photo taken down? Email Kestrel Bay at');
    // The page's card is the text card it was (generateMetadata never names a photo).
    const meta = page.slice(page.indexOf('export async function generateMetadata'), page.indexOf('export default async function'));
    assert.doesNotMatch(meta, /photo/i);
  });
  it('the banner is the shelf’s through the one rule; an old banner only while the club has not chosen from Photos', () => {
    const home = readCode('lib/club-home-data.ts');
    assert.match(home, /photosOn \? photoShowingOn\(org\.id, \{ place: 'banner' \}\)/);
    assert.match(home, /bannerUrl: shelfBanner \? photoSrc\(shelfBanner\) : org\.heroBannerUrl \?\? null,/);
    // A9 B rides the switch: with it off, phones leave the banner out as before.
    assert.match(home, /bannerOnPhones: photosOn,/);
    const css = readSource('components/public/ClubSiteHome.module.css');
    assert.match(css, /\.bannerPhones \{[^}]*height: 130px;[^}]*background-position: center 40%;/);
  });
  it('with the switch on, the site editor’s upload goes into Photos under no team, never the public bucket (MUST-FIX 5)', () => {
    const route = readCode('app/api/admin/org-hero-banner/route.ts');
    const post = route.slice(route.indexOf('export const POST'));
    assert.ok(post.indexOf('if (shelfBanner(org)) return shelfPost(') < post.indexOf('.upload(path'), 'the shelf branch comes before the public upload');
    const shelf = route.slice(route.indexOf('async function shelfPost'), route.indexOf('const BUCKET'));
    assert.ok(shelf.length > 200, 'shelfPost is read');
    assert.match(shelf, /form\.get\('tick'\) !== 'yes'/);
    assert.match(shelf, /uploadClubPhoto\(\{[^}]*file: \{ kind: 'none' \} \}\)/);
    assert.doesNotMatch(shelf, /org-assets|BUCKET\)\.upload|getPublicUrl/);
    // F2 in the database too: only a no-team photo with the tick may be the banner (mig 559's placement guard).
    assert.match(read('supabase/migrations/559_a_club_keeps_its_photos_privately.sql'), /IF p\.team_id IS NOT NULL OR p\.no_one_recognizable_at IS NULL THEN/);
  });
  it('a photo stops being served when the site is Offline or cancelled (the pages’ own rule)', () => {
    assert.match(readCode('lib/club-photos.ts'), /if \(!isPublicClubSiteOpen\(/);
  });
  it('the phone crop is a plain centre crop; no face detection anywhere (guard 11)', () => {
    for (const f of SOURCE) {
      assert.doesNotMatch(read(f), /face-api|@vladmandic\/face|FaceDetector|detectFaces|smartcrop|@tensorflow-models\/blazeface/, `${f} detects faces`);
    }
  });
});

describe('the leak half: no club photo outside the club’s own pages (Session 3F, tab 11 guards 3, 4, 5)', () => {
  // What a photo may not reach: a share card or link preview, the sitemap, robots and the app manifest, a calendar feed, a PDF,
  // an email, a push. Each is a copy that outlives a family's No.
  const OUTSIDE = SOURCE.filter(f =>
    /opengraph-image|twitter-image/.test(f)
    || /^app\/(manifest|robots|sitemap)\b/.test(f)
    || f === 'lib/directory.ts' || f === 'lib/club-share.ts' || f === 'lib/club-share-card-image.tsx'
    || (/calendar/.test(f) && /route\.tsx?$/.test(f))
    || /^lib\/export\//.test(f) || /pdf/i.test(f)
    || /^lib\/email/.test(f) || f === 'lib/notify.ts' || f === 'lib/fan-notify.ts' || f === 'lib/web-push.ts'
    || /from ['"](@\/lib\/|\.\/|\.\.\/)*(lib\/)?email(-sender)?['"]/.test(read(f)));
  // The modules that hold, list or serve a photo. lib/club-photos.ts also answers the family's question's contact (3C), so a
  // sign-up route that asks it and then sends its confirmation email reaches it; the builders themselves never do (STRICT).
  const SERVING = ['lib/club-photos-club.ts', 'lib/club-photos-serve.ts', 'lib/club-photos-coach.ts', 'lib/club-photos-sweep.ts'];
  const STRICT = (f: string) => !f.startsWith('app/api/') || /opengraph-image|calendar|pdf/i.test(f);

  it('the scan finds every kind of outside surface', () => {
    for (const kind of [/opengraph-image/, /^app\/sitemap/, /^app\/robots/, /calendar/, /pdf/i, /^lib\/email/, /web-push/]) {
      assert.ok(OUTSIDE.some(f => kind.test(f)), `no ${kind} surface found — the scan has gone stale`);
    }
    assert.ok(OUTSIDE.length > 25, `only ${OUTSIDE.length} outside surfaces found`);
  });
  for (const f of OUTSIDE) {
    it(f, () => {
      const src = read(f);
      assert.doesNotMatch(src, /\/api\/public\/club-photos|photoSrc\(|photoShowingOn\(|heroBannerUrl|hero_banner_url/, 'names a club photo or the banner');
      const reach = reachableFrom(f);
      for (const m of SERVING) assert.equal(reach.has(m), false, `reaches ${m}`);
      if (STRICT(f)) assert.equal(reach.has('lib/club-photos.ts'), false, 'reaches lib/club-photos.ts');
    });
  }
  it('the manifest names no photo', () => {
    const manifest = SOURCE.filter(f => /^app\/manifest/.test(f)).map(read).join('\n');
    assert.doesNotMatch(manifest, /club-photos|banner/i);
  });
  it('no photo, caption or answer reaches an AI service (the Data Terms)', () => {
    const AI = /@anthropic-ai\/|from ['"]openai['"]|api\.anthropic\.com|api\.openai\.com|generativelanguage\.googleapis|bedrock-runtime/;
    const PHOTO = new Set([...SERVING, 'lib/club-photos.ts', 'lib/club-photo-words.ts', 'lib/club-photo-answers.ts', 'lib/club-photos-sweep.ts']);
    for (const f of SOURCE) {
      if (!AI.test(read(f))) continue;
      const reach = reachableFrom(f);
      for (const m of PHOTO) assert.equal(reach.has(m), false, `${f} talks to an AI service and reaches ${m}`);
    }
    // And the photo modules call no AI service themselves.
    for (const m of PHOTO) assert.doesNotMatch(read(m), AI, m);
  });
  it('a stored file name is ours, never a name (guard 4)', () => {
    assert.match(readCode('lib/club-photos.ts'), /export const photoStoragePath = \(orgId: string, photoId: string\): string => `\$\{orgId\}\/\$\{photoId\}\.jpg`;/);
  });
  it('the share builders say so (the "never a player" header names the team photo and the banner)', () => {
    assert.match(readSource('lib/club-share.ts'), /NEVER A PHOTO, the team photo and the banner included/);
  });
});

describe('the fixes ruled on walks §601 and §602 (2026-11-30)', () => {
  const WINDOWS = 'components/admin/kit/club/photos/ClubPhotoWindows.tsx';
  const WRITTEN = 'components/admin/kit/club/photos/WrittenNoWindow.tsx';
  const club = () => readCode('lib/club-photos-club.ts');

  it('a replaced team or banner photo says it was replaced, with no social media line (§601 1A, mig 579)', () => {
    const mig = read('supabase/migrations/579_a_replaced_photo_says_it_was_replaced.sql');
    assert.match(mig, /taken_down_source = CASE WHEN pl\.photo_id = p_photo_id THEN 'club' ELSE 'replaced' END/);
    assert.match(mig, /CHECK \(taken_down_source IS NULL OR taken_down_source IN \('club', 'platform', 'answer', 'season', 'replaced'\)\)/);
    // Still the one door, with 573's refusals.
    for (const answer of ['gone', 'told', 'past', 'held', 'placed']) assert.match(mig, new RegExp(`RETURN '${answer}';`));
    assert.match(club(), /pl\.taken_down_source === 'replaced'\) status = \{ kind: 'off_replaced', since: orgDayKey\(pl\.taken_down_at\), place: pl\.place \}/);
    const w = W.CLUB_PHOTO_WORDS;
    assert.equal(w.offReplaced('Nov 30', w.whyReplaced(false)),
      'Off the site since Nov 30: it was replaced by another team photo. It comes back only if you choose it again.');
    assert.equal(w.offReplaced('Nov 30', w.whyReplaced(true)),
      'Off the site since Nov 30: it was replaced by another banner photo. It comes back only if you choose it again.');
    assert.doesNotMatch(w.offReplaced('Nov 30', w.whyReplaced(true)), /social media/);
    // One a parent asked about keeps the told sentence; one a player in it has since said No to gets the social line back.
    assert.match(readCode(WINDOWS),
      /\(detail\.told \? W\.offSinceTold : detail\.replacedSaidNo \? W\.offSince : W\.offReplaced\)\(day\(s\.since\), W\.whyReplaced\(s\.place === 'banner'\)\)/);
    assert.equal(w.offSince('Nov 30', w.whyReplaced(false)),
      'Off the site since Nov 30: it was replaced by another team photo. It comes back only if you choose it again. If you posted it on your own social media pages, that post is yours to take down.');
    // Asked of every replaced team photo, a past season's included, without listing anyone it wasn't already listing.
    const detail = functionBody(club(), 'clubPhotoDetail');
    assert.match(detail, /const replaced = status\.kind === 'off_replaced' && !!photo\.team_id;\s+const read = asked \|\| replaced \? await holdsOf\(orgId, photo\) : null;\s+const held = asked \? read : null;/);
    assert.match(detail, /const replacedSaidNo = replaced && !!read\?\.holds\.some\(h => h\.why === 'said_no'\);/);
    // Our console still reads it as the club's own take-down.
    assert.match(readCode('lib/club-photos-staff.ts'), /pl\.taken_down_source === 'club' \|\| pl\.taken_down_source === 'replaced' \? 'club_took_down'/);
  });
  it('picking another player in the written-No window blanks what was typed; going back alone loses nothing (§601 2A)', () => {
    const src = readCode(WRITTEN);
    assert.match(src, /if \(typedFor\.current !== childId\) \{ setName\(''\); setEmail\(''\); setOn\(tournamentToday\(\)\); typedFor\.current = childId; \}/);
    assert.match(src, /onClick=\{\(\) => pickChild\(m\.childId\)\}/);
    // The pick is the only door to a player from the search.
    assert.equal(src.match(/setPick\(\{ child: /g)?.length, 1);
    const back = src.match(/const backToFind = \(\) => \{[^}]*\};/)?.[0] ?? '';
    assert.match(back, /setTick\(false\)/);
    assert.doesNotMatch(back, /setName|setEmail/);
  });
  it('a photo the No takes down is dated 90 days out, showing or not (§601 2A)', () => {
    const body = functionBody(club(), 'clubWrittenNoPlayer');
    // Stage 4 (mig 585): a photo in a News post comes down with the No too.
    assert.match(body, /return comesDown && \(\(pl && isLive\(pl\)\) \|\| inPosts\.has\(id\)\) \? ninetyDays : clearsOn\(kept\.get\(id\)!\.clear_after\);/);
    assert.match(body, /clearsLast: lastClear\(off, true\)/);
    assert.match(body, /clearsLast: lastClear\(off, place\.answer !== 'no'\)/);
  });
  it('an untick clears the refused placing’s line (§601 2A)', () => {
    assert.match(readCode(WINDOWS), /unticked\.current = true; setError\(null\); setAsking\(null\);/);
  });
  it('the written-No window’s clear date says its year (§602 1A)', () => {
    const src = readCode(WRITTEN);
    assert.equal(src.match(/dayWithYear\((p|g)\.clearsLast\)/g)?.length, 2);
    assert.doesNotMatch(src, /[^A-Za-z]day\((p|g)\.clearsLast\)/);
  });
  it('the coach’s call-up Remove question says no game record changes, and nothing about photos (§602 2A)', () => {
    const roster = readSource('app/[orgSlug]/coaches/teams/[teamId]/roster/page.tsx');
    assert.match(roster, /message: 'They have not played a game, so no game record changes\. You can call them up again any time\.',/);
    assert.doesNotMatch(roster, /so nothing is affected/);
  });
});

// Added after 3E shipped to dev with a read of a column that does not exist (the tryout row's date): every source scan
// passed, because none of them asked the database. This one asks the dev snapshot.
describe('every photo read names a column the table has', () => {
  const columns = JSON.parse(readSource('docs/agents/db/schema-snapshots/schema-dump-columns-dev.json')) as Array<{ table_name: string; column_name: string }>;
  const has = new Set(columns.map(c => c.table_name + '.' + c.column_name));
  const tables = new Set(columns.map(c => c.table_name));
  const files = SOURCE.filter(f => /^lib\/club-photo[^/]*\.ts$/.test(f)
    || /^app\/api\/(admin|platform-admin\/orgs\/\[id\]|coaches\/\[orgSlug\]\/teams\/\[teamId\])\/photos\//.test(f));
  it('in each select list, including a list held in a constant of the same file', () => {
    const missing: string[] = [];
    let seen = 0;
    for (const f of files) {
      const src = read(f);
      const constants = new Map([...src.matchAll(/const (\w+) = '([^']*)'/g)].map(m => [m[1], m[2]]));
      for (const m of src.matchAll(/\.from\('([a-z_0-9]+)'\)\s*\.select\(\s*(?:'([^']*)'|([A-Z_]+))/g)) {
        const [, table, literal, name] = m;
        if (!tables.has(table)) continue;
        const list = literal ?? constants.get(name);
        assert.ok(list !== undefined, f + ': the select list ' + name + ' of ' + table + ' could not be read');
        // Embedded reads (table(col, …)) name another table's columns: left out.
        for (const column of list.replace(/[\w!:]+\([^()]*\)/g, '').split(',').map(c => c.trim()).filter(c => /^[a-z_0-9]+$/.test(c))) {
          seen += 1;
          if (!has.has(table + '.' + column)) missing.push(f + ': ' + table + '.' + column);
        }
      }
    }
    assert.ok(seen > 100, 'only ' + seen + ' columns found: the scan has stopped seeing the reads');
    assert.deepEqual(missing, []);
  });
});
