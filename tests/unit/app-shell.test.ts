import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { APP_SHELL_ATTR, APP_SHELL_UA_TOKEN, STORE_HIDDEN_PATHS, isAppShellUserAgent, isStoreHiddenPath } from '../../lib/app-shell.ts';
import { readCodeOnly as readCode } from './_source-code';

/** The store app's marker (lib/app-shell.ts; One app, Android session 1, 2026-12-12). */
describe('the store app marker', () => {
  it('recognises the shell\'s user agent and nothing a browser sends', () => {
    assert.equal(isAppShellUserAgent('Mozilla/5.0 (Linux; Android 17; Pixel 9) AppleWebKit/537.36 Chrome/157.0 Mobile Safari/537.36 FieldLogicHQApp/0.4 (Android; captest)'), true);
    assert.equal(isAppShellUserAgent('Mozilla/5.0 (Linux; Android 17; Pixel 9) AppleWebKit/537.36 Chrome/158.0 Mobile Safari/537.36'), false);
    assert.equal(isAppShellUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1'), false);
    assert.equal(isAppShellUserAgent('Googlebot/2.1 (+http://www.google.com/bot.html)'), false);
    assert.equal(isAppShellUserAgent(null), false);
    assert.equal(isAppShellUserAgent(undefined), false);
    assert.equal(isAppShellUserAgent(''), false);
  });

  it('hides each plan page and everything under it, and nothing that merely starts with the same letters', () => {
    for (const p of ['/pricing', '/pricing/x', '/start', '/start/tournament', '/coaches/start', '/for-coaches/walkthrough', '/pitch/abc']) {
      assert.equal(isStoreHiddenPath(p), true, p);
    }
    for (const p of ['/', '/discover', '/starter', '/coaches', '/coaches/team/1', '/my-club/start', '/for-coach', '/auth/signup']) {
      assert.equal(isStoreHiddenPath(p), false, p);
    }
  });

  it('the no-flash script carries the same token and attribute (it cannot import them)', () => {
    const script = readCode('lib/no-flash-script.ts');
    assert.ok(script.includes(`navigator.userAgent.indexOf('${APP_SHELL_UA_TOKEN}') !== -1) root.setAttribute('${APP_SHELL_ATTR}', '')`));
    // Set beside the theme, before the theme-only return, so the restore after a root hydration failure puts it back too.
    assert.ok(script.indexOf(APP_SHELL_ATTR) < script.indexOf('if (themeOnly) return;'));
  });

  it('the one installed test knows the store app, and the old copies use it', () => {
    assert.match(readCode('lib/device.ts'), /return \(\s*isAppShell\(\) \|\|/);
    for (const f of ['components/InstallAppPrompt.tsx', 'components/LegacyInstallBanner.tsx', 'components/public/PublicAppOnly.tsx']) {
      assert.doesNotMatch(readCode(f), /display-mode/, `${f} must ask lib/device.ts, never a fresh display-mode test`);
    }
  });
});

/** Back closes a phone More sheet before it leaves the page (One app, Android session 1; plan §9 gap 3). */
describe('the phone More sheets stand on the shared Back step', () => {
  for (const f of ['components/coaches/CoachesBottomNav.tsx', 'components/coaches/CoachFreeBottomNav.tsx', 'components/admin/kit/AdminKitBottomNav.tsx']) {
    it(f, () => {
      const code = readCode(f);
      // One hook for the three sheets since Staff on a phone S1-D (2026-12-25); each bar held its own copy of the step.
      assert.match(code, /const \{ moreOpen, setMoreOpen, moreRef \} = useMoreSheet\(\);/);
      assert.doesNotMatch(code, /useDismissable\(|useBackStep\(/, 'no second copy of the sheet\'s open and close rules');
      assert.doesNotMatch(code, /addEventListener\('popstate'|history\.pushState/, 'no hand-rolled history (SettingsKit\'s pattern is not copied)');
    });
  }
  it('the one hook: Back, a tap outside, a new page, and the bar going at 900 each close the sheet', () => {
    const hook = readCode('components/coaches/useMoreSheet.ts');
    assert.match(hook, /useBackStep\(moreOpen, \(\) => setMoreOpen\(false\)\);/);
    assert.match(hook, /useDismissable\(moreOpen, moreRef, \(\) => setMoreOpen\(false\)\);/);
    // A tablet turned past 900 hides the bar: an open sheet kept its Back step with nobody able to see it (S1-D).
    assert.match(hook, /const barDrawn = useIsPhoneNav\(\);/);
    assert.match(hook, /\}, \[pathname, barDrawn\]\);/);
  });
});

describe('Get the app, inside the app (One app C3, ruling 14, owner 2026-12-23)', () => {
  it('opens Account inside the app, on the one detector, and a browser keeps the page', () => {
    const page = readCode('app/(consumer)/account/get-the-app/page.tsx');
    assert.match(page, /if \(isAppShellUserAgent\(\(await headers\(\)\)\.get\('user-agent'\)\)\) redirect\('\/account'\);/);
    assert.match(page, /<GetAppQr size=\{92\} \/>/, 'a browser still gets the code');
  });

  it('is decided in the page, not added to the plan pages the proxy sends to the front door', () => {
    assert.ok(!(STORE_HIDDEN_PATHS as readonly string[]).includes('/account/get-the-app'));
    assert.ok(!readCode('proxy.ts').includes('get-the-app'));
  });
});
