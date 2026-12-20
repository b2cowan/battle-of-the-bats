import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ADMIN DESIGN CONTINUITY · SLICE 6 — THE CLUB WINDOWS STAND ON THE PORTAL'S DIALOG FLOOR, AND THE
 * PROVE STEP'S TWO OTHER FIXES (owner, 2026-09-27: "build it here, before the walk"; Q5 "colour it";
 * Q4 the public preview's Warm tab bar).
 *
 *   1. Every club window (`KitDialog`: Invite, Manage, the plan move, every question) is the coaches
 *      portal's own floor — Tab trapped, focus returned, Escape for the top window, phone Back one
 *      level. Before slice 6 it hand-rolled Escape and nothing else. A question is `role="dialog"`,
 *      as the portal's are: the floor holds Back while an `alertdialog` is on screen.
 *   2. The floor traps Tab among the controls that are RENDERED — a phone-only ← hidden at desktop
 *      width let Shift+Tab walk out (found by this slice's browser probe, 34 of 80 presses outside).
 *   3. (Retired by Club seats Stage 2, 2A, owner 2026-12-19: Settings has no page-wide form, so no guard history
 *      entry and no leave buttons — the tests below pin that none came back.)
 *   4. The public tournament preview marks its SHELL as the public page too (R2): its ground is the
 *      public dark, not the kit's paper, under the public tab row.
 *   5. The phone bar's tab you are on is coloured by its name as well as its pill (Q5).
 * Proven in a browser: `.probe/6/windows.mjs` (29 checks) — this pins the source so it stays true.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

describe('the club windows stand on the dialog floor', () => {
  const dialog = readCode('components/shared/KitDialog.tsx');

  it('KitDialog calls the floor, and hand-rolls no key listener of its own', () => {
    assert.match(dialog, /import \{ useDialogFloor \} from '@\/components\/coaches\/useDialogFloor';/);
    // Stage 3d: a level inside a window gives Back somewhere to go first (`onBack`), and the floor re-seats focus when
    // the level changes (`focusKey`) — still the floor's own keys, never a listener here.
    // One Window Stage 2 (owner A, 2026-10-19): Escape and Back go through the window's one closer, which asks in the
    // foot first when the caller says something is typed (`dirty`).
    // One Window 2d: a window opened from a menu item names where focus goes home (`opener`, the floor's own).
    assert.match(dialog, /useDialogFloor\(true, panelRef, \{ onClose: requestClose, onBack: goUp, busy, focusKey: levelKey \?\? null, address: address \?\? null, opener \}\);/);
    assert.doesNotMatch(dialog, /addEventListener\(\s*'keydown'/, 'Escape and Tab belong to the floor — a second listener would answer twice');
  });

  it('a question is role="dialog", never alertdialog — or Back would do nothing on it', () => {
    assert.match(dialog, /role="dialog"/);
    assert.doesNotMatch(dialog, /alertdialog/);
  });

  it('the floor traps Tab among rendered controls only', () => {
    const floor = readCode('components/coaches/useDialogFloor.ts');
    assert.match(floor,
      /querySelectorAll<HTMLElement>\(FOCUSABLE\)\)\s*\.filter\(el => el\.getClientRects\(\)\.length > 0 && getComputedStyle\(el\)\.visibility !== 'hidden'\)/);
  });
});

describe('Settings has no unsaved-changes guard left to share the Back stack', () => {
  // Club seats Stage 2 (Session 2A, owner 2026-12-19): Settings is rows that open record windows, each saving on its own,
  // so there is no page-wide form and the page's guard (a marked history entry, a pop handler, the two leave buttons) is gone.
  // What it protected survives where the windows are: a window's own Back step is the dialog floor's (above), and no page
  // handler is left to mistake a window's tidy-up for a Back on the page.
  const settings = readCode('components/admin/kit/club/SettingsKit.tsx');
  const windows = ['ClubDetailsWindow', 'TwoStepWindow', 'PrivacyPolicyWindow', 'BirthdaysWindow']
    .map(name => readCode(`components/admin/kit/club/settings/${name}.tsx`));

  it('the page marks no history entry and listens for no pop or unload — nothing replaced the guard', () => {
    for (const src of [settings, ...windows]) {
      assert.doesNotMatch(src, /settingsGuard|GUARD_ENTRY|pushState|popstate|beforeunload/,
        'a page-level guard would answer a window\'s own Back step as a Back on the page');
    }
  });

  it('the leave buttons went with the guard', () => {
    assert.doesNotMatch(settings, /Discard and leave|Save and continue|pendingHref|setGuardOpen/);
  });
});

describe('R2 — the tournament preview is the public page down to its ground', () => {
  it('the preview shell carries the island marker, and the island turns the kit off inside it', () => {
    // Admin Design Continuity Part B (2026-09-29): the switch-off branch is gone, so the marker rides the
    // preview shell alone — every other admin shell is the kit's own ground.
    const chrome = readCode('app/[orgSlug]/admin/AdminChrome.tsx');
    assert.match(chrome, /<div className=\{shellClassName\} \{\.\.\.\(isTournamentPreview \? \{ 'data-public-preview': '' \} : \{\}\)\} \{\.\.\.\(!isFocused \? \{ 'data-admin-locked': '' \} : \{\}\)\}>/);
    assert.match(chrome, /<div className=\{styles\.previewIsland\} data-public-preview><AdminKitProvider on=\{false\}>\{children\}<\/AdminKitProvider><\/div>/);
  });
});

describe('Q5 — the phone bar names the tab you are on', () => {
  it('the active name is the primary ink in Dark and olive in Warm, at a weight that beats the warm grey', () => {
    const bar = readCode('components/coaches/CoachesBottomNav.module.css');
    assert.match(bar, /\.tab\.active \{ color: var\(--text-primary\); \}/);
    assert.match(bar, /:global\(html\[data-user-theme="warm"\] \[data-coach-warm-enabled\]\) \.tab\.active \{ color: var\(--home-olive\); \}/);
  });
});
