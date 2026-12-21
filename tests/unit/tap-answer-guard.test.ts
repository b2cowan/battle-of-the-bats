/**
 * ONE APP C2-A — A TAP ANSWERS AT ONCE; SCREENS ARE FRESH ON RETURN (owner rulings 1 to 3, 2026-12-21).
 *
 * What must stay true:
 *   1. Each bottom-bar link carries `TapSignal` and each bar has one `TapCover`, drawn BESIDE the bar (a blurred bar is its own
 *      frame for anything fixed). One shared piece, no per-screen copy.
 *   2. The sentence at the tap is the screen's own (one sentence for the whole wait), and one the layout sweep can wait out.
 *   3. Every bar destination reads again after a minute away, never over a person's hands, and never for a closed season.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { between, readCode, readSource } from './_source-code.ts';
import { ADMIN_LOADING, APP_LOADING, COACH_LOADING, FREE_COACH_LOADING, VOLUNTEER_LOADING, barWords } from '../../lib/bar-loading-words.ts';
import { holdUnsavedForm, unsavedForms } from '../../lib/unsaved-forms.ts';
import { AWAY_MS, QuietMiss, quietReader, readsAgain } from '../../lib/hooks/useFreshOnReturn.ts';

const COACH = 'app/[orgSlug]/coaches/teams/[teamId]';
const ADMIN = 'app/[orgSlug]/admin';
const BARS = [
  'components/consumer/ConsumerNav.tsx',
  'components/coaches/CoachesBottomNav.tsx',
  'components/coaches/CoachFreeBottomNav.tsx',
  'components/admin/kit/AdminKitBottomNav.tsx',
  'components/volunteer/DayOfBottomBars.tsx',
];

describe('One app C2-A — every bar answers the tap', () => {
  for (const bar of BARS) {
    it(`${bar}: its links say when they are on their way, and one cover stands beside the bar`, () => {
      const code = readCode(bar);
      assert.match(code, /<TapSignal path=/);
      assert.equal(code.split('<TapCover').length - 1, 1, 'one cover');
      for (const nav of code.replace(/<nav[^>]*\/>/g, '').match(/<nav[\s\S]*?<\/nav>/g) ?? []) assert.doesNotMatch(nav, /<TapCover/, 'never inside the bar');
    });
  }

  it('the cover is raised by the link’s own trip, never by the press (a guard may stop it)', () => {
    const code = readCode('components/shared/TapAnswer.tsx');
    assert.match(code, /const \{ pending \} = useLinkStatus\(\);/);
    assert.doesNotMatch(code, /onClick|onPointerDown/);
  });
});

/** Where each tab's screen says its sentence. A screen that takes it from the shared list needs no line here. */
const DRAWN_BY: [string, string][] = [
  [COACH_LOADING['/season-end'], `${COACH}/season-end/page.tsx`],
  [COACH_LOADING['/schedule'], `${COACH}/schedule/page.tsx`],
  [COACH_LOADING['/practice'], `${COACH}/practice/page.tsx`],
  [COACH_LOADING['/chat'], `${COACH}/chat/page.tsx`],
  [COACH_LOADING['/roster'], `${COACH}/roster/page.tsx`],
  [ADMIN_LOADING.overview, 'components/admin/kit/club/ClubHubKit.tsx'],
  [ADMIN_LOADING.calendar, `${ADMIN}/calendar/page.tsx`],
  [ADMIN_LOADING['rep-teams'], `${ADMIN}/rep-teams/page.tsx`],
  [ADMIN_LOADING.accounting, `${ADMIN}/accounting/page.tsx`],
  [ADMIN_LOADING['house-league'], `${ADMIN}/house-league/page.tsx`],
  [ADMIN_LOADING.families, 'components/admin/kit/club/families/FamiliesBook.tsx'],
  [ADMIN_LOADING.dashboard, `${ADMIN}/tournaments/dashboard/page.tsx`],
  [ADMIN_LOADING.registrations, `${ADMIN}/tournaments/registrations/page.tsx`],
  [ADMIN_LOADING.schedule, `${ADMIN}/tournaments/schedule/page.tsx`],
  [ADMIN_LOADING.results, `${ADMIN}/tournaments/results/page.tsx`],
  [ADMIN_LOADING.branding, `${ADMIN}/tournaments/branding/page.tsx`],
  [ADMIN_LOADING.communication, `${ADMIN}/tournaments/communication/page.tsx`],
  [ADMIN_LOADING.chat, 'lib/tournament-chat-words.ts'],
];

describe('One app C2-A — one sentence for the whole wait', () => {
  for (const [words, file] of DRAWN_BY) {
    it(`“${words}” is what ${file} says`, () => {
      assert.ok(readCode(file).replace(/&rsquo;/g, '’').includes(words));
    });
  }

  it('the app’s own pages and the volunteers’ take theirs from the shared list', () => {
    for (const [file, use] of [
      ['components/consumer/TodayClient.tsx', "APP_LOADING['/today']"],
      ['components/consumer/ScheduleClient.tsx', "APP_LOADING['/schedule']"],
      ['components/consumer/ScoresClient.tsx', "APP_LOADING['/scores']"],
      ['components/consumer/InboxClient.tsx', "APP_LOADING['/inbox']"],
      ['app/[orgSlug]/scorekeeper/page.tsx', 'VOLUNTEER_LOADING.score'],
      ['app/[orgSlug]/check-in/page.tsx', 'VOLUNTEER_LOADING.gate'],
    ]) assert.ok(readCode(file).includes(use), `${file} says ${use}`);
  });

  it('no grey blocks are left on them (ruling 2)', () => {
    for (const f of ['TodayClient', 'ScheduleClient', 'ScoresClient']) assert.doesNotMatch(readCode(`components/consumer/${f}.tsx`), /skeleton/i);
    assert.doesNotMatch(readSource('app/[orgSlug]/scorekeeper/scorekeeper.module.css'), /shimmer/);
  });

  it('the layout sweep can wait each one out, and an unknown tab still says something', () => {
    for (const map of [APP_LOADING, COACH_LOADING, FREE_COACH_LOADING, ADMIN_LOADING, VOLUNTEER_LOADING]) {
      for (const words of Object.values(map)) assert.match(words, /^Loading [^.…]{1,40}…$/);
    }
    assert.equal(barWords(ADMIN_LOADING, 'a-program-added-later'), 'Loading…');
  });
});

/** Every bar tab's screen. `useVisiblePoll` screens keep their own faster rhythm and catch up at once. */
const FRESH = [
  'components/consumer/TodayClient.tsx', 'components/consumer/ScheduleClient.tsx', 'components/consumer/InboxClient.tsx',
  'app/(consumer)/discover/DiscoverClient.tsx',
  `${COACH}/page.tsx`, `${COACH}/schedule/page.tsx`, `${COACH}/practice/page.tsx`, `${COACH}/roster/page.tsx`,
  'components/admin/kit/club/ClubHubKit.tsx', `${ADMIN}/calendar/page.tsx`, `${ADMIN}/rep-teams/page.tsx`, `${ADMIN}/accounting/page.tsx`,
  `${ADMIN}/house-league/page.tsx`, 'components/admin/kit/club/families/FamiliesBook.tsx',
  `${ADMIN}/tournaments/registrations/page.tsx`, `${ADMIN}/tournaments/schedule/page.tsx`,
  `${ADMIN}/tournaments/communication/page.tsx`, `${ADMIN}/tournaments/branding/page.tsx`,
  'app/[orgSlug]/scorekeeper/page.tsx',
];

describe('One app C2-A — fresh on return (ruling 3)', () => {
  it('every bar destination reads again', () => {
    for (const f of FRESH) assert.match(readCode(f), /useFreshOnReturn\(/, f);
    for (const f of ['app/(consumer)/account/page.tsx', 'app/coaches/team/[basicTeamId]/page.tsx', 'app/coaches/team/[basicTeamId]/tournaments/page.tsx']) {
      assert.match(readCode(f), /<RefreshOnReturn \/>/, f);
    }
  });

  it('a closed season is one page and a record: never read again', () => {
    assert.doesNotMatch(readCode(`${COACH}/season-end/page.tsx`), /useFreshOnReturn|RefreshOnReturn/);
    assert.match(readCode(`${COACH}/page.tsx`), /enabled: !loading && !isClosedTeam/);
  });

  it('a minute away reads; less, a save, or full hands does not', () => {
    const at = { hiddenAt: 1_000, now: 1_000 + AWAY_MS, paused: false, busy: false };
    assert.equal(readsAgain(at), true);
    assert.equal(readsAgain({ ...at, now: at.now - 1 }), false);
    assert.equal(readsAgain({ ...at, hiddenAt: null }), false);
    assert.equal(readsAgain({ ...at, paused: true }), false);
    assert.equal(readsAgain({ ...at, busy: true }), false);
  });

  // The one that matters: an answer read before a save and landing after it would put the old score or status back on screen.
  it('an answer lands only on a screen nobody has touched since it was asked for; a failed one never lands', async () => {
    const seen: string[] = [];
    const reader = (touched: boolean) => quietReader({ touched: () => touched, onTouched: () => seen.push('ask again'), onRefused: () => seen.push('reload') });
    const answer = (status: number) => Promise.resolve(new Response('{"a":1}', { status }));
    assert.deepEqual(await (await reader(false)(answer(200))).json(), { a: 1 });
    await assert.rejects(reader(true)(answer(200)), QuietMiss);
    assert.deepEqual(seen, ['ask again']);
    await assert.rejects(reader(false)(answer(500)), QuietMiss);
    await assert.rejects(reader(false)(Promise.reject(new Error('no signal'))), QuietMiss);
    assert.deepEqual(seen, ['ask again'], 'a failure waits for the next return');
    for (const refused of [401, 403]) await assert.rejects(reader(false)(answer(refused)), QuietMiss);
    assert.deepEqual(seen, ['ask again', 'reload', 'reload'], 'the ordinary door answers a refusal');
    assert.equal((await reader(false)(Promise.resolve({ ok: true, status: 200, data: 2 }))).data, 2);
  });

  // /review 2026-12-21: a read the screen may go without, an answer with no body, and a drag.
  it('a soft read hands back its own failure or refusal and only a touch drops it; a bodiless answer still lands', async () => {
    const seen: string[] = [];
    const reader = (touched: boolean) => quietReader({ touched: () => touched, onTouched: () => seen.push('ask again'), onRefused: () => seen.push('reload') });
    assert.equal((await reader(false)(Promise.resolve(new Response(null, { status: 403 })), { soft: true }))?.status, 403);
    assert.equal(await reader(false)(Promise.resolve(null), { soft: true }), null);
    await assert.rejects(reader(true)(Promise.resolve(new Response('{}', { status: 200 })), { soft: true }), QuietMiss);
    assert.deepEqual(seen, ['ask again'], 'a soft refusal never reloads the page');
    for (const status of [204, 205]) assert.equal((await reader(false)(Promise.resolve(new Response(null, { status })))).status, status);
  });

  it('a press counts from its first moment (a drag never becomes a click), and every read a quiet loader waits on goes through the reader', () => {
    assert.match(readCode('lib/hooks/useFreshOnReturn.ts'), /const TOUCHES = \['pointerdown',/);
    for (const [f, read] of [
      [`${ADMIN}/rep-teams/page.tsx`, '/api/admin/accounting/teams'],
      [`${COACH}/page.tsx`, '/dues`'],
      [`${ADMIN}/tournaments/registrations/page.tsx`, '/registration-fields'],
      [`${COACH}/schedule/page.tsx`, '/tryout-sessions`'],
      [`${COACH}/schedule/page.tsx`, '/tournament-games`'],
    ] as const) {
      const at = readCode(f).indexOf(read);
      assert.ok(at > 0, `${f} still reads ${read}`);
      assert.match(readCode(f).slice(at, at + 160), /\{ soft: true \}\)/, `${f}: ${read} goes through the reader`);
    }
  });

  it('every screen that loads for itself passes the answer it must have through the reader', () => {
    for (const f of FRESH) {
      if (f.endsWith('ClubHubKit.tsx')) continue; // presses its own cards and asks the server; it writes nothing
      assert.match(readCode(f), /useFreshOnReturn\((async )?quiet =>/, f);
    }
  });

  it('no screen asks the server to redraw it without checking the signal first (the router would load the whole page instead)', () => {
    assert.match(readCode('components/shared/RefreshOnReturn.tsx'), /quiet\(fetch\([^)]*\)\)\.then\(\(\) => router\.refresh\(\)/);
    for (const f of FRESH) assert.doesNotMatch(readCode(f), /useFreshOnReturn\([^\n]*router\.refresh/, f);
  });

  it('an unsaved form holds it off until it is saved or dropped, and letting go twice counts once', () => {
    const a = holdUnsavedForm(), b = holdUnsavedForm();
    assert.equal(unsavedForms(), 2);
    a(); a();
    assert.equal(unsavedForms(), 1);
    b();
    assert.equal(unsavedForms(), 0);
    assert.match(between(readCode('components/shared/UnsavedChangesGuard.tsx'), 'export default', 'return ('), /active \? holdUnsavedForm\(\)/);
  });
});
