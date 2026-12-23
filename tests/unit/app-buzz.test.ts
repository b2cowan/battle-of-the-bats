import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { buzzDone } from '../../lib/app-buzz.ts';
import { readCodeOnly as readCode } from './_source-code';

/**
 * The store app's light buzz once something a person did took effect (One app Track C, Session C2-C, ruled by the
 * owner 2026-12-23: saves, approvals, check-ins, scores and irreversible actions once done; the phone's own confirm
 * buzz through the shell; success only; the phone's Touch feedback setting is the only off switch).
 */
const APP_UA = 'Mozilla/5.0 (Linux; Android 17; Pixel 9) Chrome/157.0 Mobile Safari/537.36 FieldLogicHQApp/0.8 (Android; captest)';
const BROWSER_UA = 'Mozilla/5.0 (Linux; Android 17; Pixel 9) Chrome/158.0 Mobile Safari/537.36';

const g = globalThis as Record<string, unknown>;
const saved = { window: g.window, document: g.document, navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), now: Date.now };
let clock = 1_000_000;
let calls = 0;

function page({ ua = APP_UA, hidden = false, buzz = true }: { ua?: string; hidden?: boolean; buzz?: boolean } = {}) {
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: ua }, configurable: true, writable: true });
  g.document = { visibilityState: hidden ? 'hidden' : 'visible' };
  g.window = { Capacitor: { Plugins: { FlhqShell: buzz ? { buzz: async () => { calls++; return { done: true }; } } : {} } } };
}

describe('the store app buzz', () => {
  beforeEach(() => { calls = 0; clock += 10_000; Date.now = () => clock; });
  afterEach(() => {
    Date.now = saved.now;
    g.window = saved.window;
    g.document = saved.document;
    if (saved.navigator) Object.defineProperty(globalThis, 'navigator', saved.navigator);
  });

  it('buzzes in the app once the shell offers it', () => {
    page();
    buzzDone();
    assert.equal(calls, 1);
  });

  it('does nothing in a browser, in an older app build, or while the page is hidden', () => {
    page({ ua: BROWSER_UA });
    buzzDone();
    page({ buzz: false }); // build 0.7 and earlier: the shell has no buzz
    clock += 10_000; buzzDone();
    page({ hidden: true });
    clock += 10_000; buzzDone();
    assert.equal(calls, 0);
  });

  it('one press reaching two success paths makes one buzz; the next press buzzes again', () => {
    page();
    buzzDone();
    clock += 100; buzzDone();
    assert.equal(calls, 1);
    clock += 1_000; buzzDone();
    assert.equal(calls, 2);
  });

  it('never throws when the shell call fails', () => {
    page();
    (g.window as { Capacitor: { Plugins: { FlhqShell: { buzz: () => never } } } }).Capacitor.Plugins.FlhqShell.buzz = () => { throw new Error('no'); };
    assert.doesNotThrow(() => buzzDone());
  });
});

describe('where the buzz fires (guard)', () => {
  it('a good page notice buzzes, unless the screen marks it a status (an upgrade still going through)', () => {
    const notice = readCode('components/shared/PageNotice.tsx');
    assert.match(notice, /if \(!buzz \|\| !good \|\| gone\.has\(notice\) \|\| buzzed\.has\(notice\)\) return;/);
    assert.match(notice, /const inPlaceGood = buzz && !inline && inWindow && notice\.tone === 'good';/);
    assert.match(readCode('components/billing/PlanMoveDialog.tsx'), /text: W\.clubUpgrade\.finishing \}\} buzz=\{false\}/);
  });

  it('the confirmation pill buzzes only where the screen says it is a success (/review: 24 of 48 pills also carry failures)', () => {
    const kit = readCode('components/admin/kit/club/RepKit.tsx');
    assert.match(kit, /buzz = false \}: \{/);
    assert.match(kit, /const buzzes = useRef\(buzz && !error && !news && !stay\);/);
    // The score entry is ruled; its pill carries only the saved score (failures go to the page notice, a sent-back game is news).
    assert.match(readCode('app/[orgSlug]/scorekeeper/page.tsx'), /<NoticePill buzz\b/);
    // Two screens the review found carrying a failure through the plain pill: never marked.
    for (const f of ['app/[orgSlug]/admin/public-site/page.tsx', 'components/admin/kit/club/trophies/TrophyCase.tsx']) {
      assert.ok(!/<NoticePill buzz\b/.test(readCode(f)), f);
    }
  });

  it('the successes that show no line call it after the OK; game-day attendance does not (its no-vibration ban)', () => {
    for (const f of [
      'components/admin/CheckInBoard.tsx',
      'components/rep-teams/TryoutCheckIn.tsx',
      'app/[orgSlug]/admin/tournaments/registrations/page.tsx',
    ]) assert.ok(readCode(f).includes('buzzDone();'), f);
    assert.ok(!readCode('app/[orgSlug]/coaches/teams/[teamId]/game/[eventId]/page.tsx').includes('buzzDone'),
      'the game console keeps "no sound or vibration" until the owner rules otherwise');
  });

  it('the Teams desk buzzes only when its action took effect, never on a refusal or a no-op', () => {
    const desk = readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx');
    assert.match(desk, /if \(done !== false\) buzzDone\(\);/);
    // The three refusals that open a window instead of throwing (has games, has money, a locked fee) say nothing took effect.
    for (const head of ["title: 'This team has games'", 'title: TEAM_RECORD_WORDS.moneyTitle', 'title: TEAM_RECORD_WORDS.cantLinkTitle']) {
      const at = desk.indexOf(head);
      assert.ok(at > 0, head);
      const end = desk.indexOf('return false;', at);
      assert.ok(end > at && end - at < 600, `${head}: returns false right after`);
      assert.ok(!/\breturn;/.test(desk.slice(at, end)), `${head}: a bare return before the false`);
    }
    // Reminders that sent none, a bulk change that changed none, a shuffle with a refused swap.
    assert.match(desk, /if \(sent === 0\) return false;/);
    assert.match(desk, /if \(n === 0\) return false;/);
    assert.match(desk, /if \(refused > 0\) return false;/);
  });

  it('the page bundles no haptics plugin and no vibrate: only the shell buzzes (it obeys Touch feedback)', () => {
    const helper = readCode('lib/app-buzz.ts');
    assert.ok(!helper.includes('@capacitor/'), 'no Capacitor import in the page');
    assert.ok(!/navigator\.vibrate|Plugins\??\.Haptics/.test(helper), 'never the vibrator directly');
    assert.ok(helper.includes('FlhqShell'));
  });
});
