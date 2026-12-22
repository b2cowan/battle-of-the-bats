import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { HelpSection } from '../../lib/help-content/index.ts';
import { sectionsForApp, sectionsForWidth } from '../../lib/help-content/app-hidden.ts';
import { buildHelpArticles, buildHelpHashIndex } from '../../lib/help-content/articles.ts';
import { readSource } from './_source-code';

/**
 * ⚖ ONE APP TRACK C, SESSION C2-B — TOUCH (rulings H1 and P5, owner 2026-12-19; the press and the "click" asks, owner
 * 2026-12-21; plan docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md "Session C2-B"). What a phone gets, held in place:
 *   1. field text 16px on a phone in every portal, a computer unchanged (H1) — one token, and the layout sweep's rule;
 *   2. a press answers under a finger, and a hover never sticks after a tap (ask 1: the olive tint);
 *   3. the phone's Back closes the sheets and menus that ignored it, on the ONE shared Back stack;
 *   4. the matching keyboard on the shared search field;
 *   5. the app's own pages say what happened on the product's one notice line;
 *   6. a Help topic about a computer-only control is not offered at phone width (P5).
 */

describe('C2-B · field text 16px on a phone (H1)', () => {
  const css = readSource('app/globals.css');

  it('one token: 0 on a computer, 16px in the touch band, and NOT a type step', () => {
    assert.match(css, /--field-min: 0px;/);
    assert.match(css, /@media \(max-width: 768px\) \{\s*:root \{ --field-min: 1rem; \}\s*\}/);
    assert.match(css, /--type-body: {4}0\.875rem;/, 'body copy stays 14px: the ruling moves fields, not the ladder');
  });

  it('the shared field rules say their size through the floor, so a computer keeps today\'s size', () => {
    assert.match(css, /font-size: max\(0\.9375rem, var\(--field-min\)\);/, 'the global .form-input / .form-select / .form-textarea');
    const coach = readSource('app/[orgSlug]/coaches/coaches.module.css');
    assert.match(coach, /\.input, \.select, \.textarea \{[^}]*font-size: max\(var\(--type-body\), var\(--field-min\)\);/);
    const club = readSource('components/admin/kit/club/ClubKit.module.css');
    assert.match(club, /font-size: max\(var\(--type-body\), var\(--field-min\)\);/);
  });

  it('a field no class sizes takes its container\'s size, never under the floor, at element weight', () => {
    assert.match(css, /input:where\(:not\(\[type="checkbox"\][^)]*\)\),\s*textarea,\s*select \{ font-size: max\(1em, var\(--field-min\)\); \}/);
  });

  it('the layout sweep fails a visible typed-in field under 16px at touch widths', () => {
    const sweep = readSource('scripts/check-layout-invariants.mjs');
    assert.match(sweep, /if \(wanted\('field-size'\) && tapFloor > 0\)/);
    assert.match(sweep, /add\('field-size'/);
  });
});

describe('C2-B · the press, and no hover stuck after a tap (ask 1, owner 2026-12-21)', () => {
  it('the shared buttons answer a finger, and a computer keeps its hover', () => {
    const css = readSource('app/globals.css');
    assert.match(css, /@media \(hover: none\) \{\s*\.btn-outline:where\(:not\(:disabled\)\):active,/);
    assert.match(css, /@media \(hover: hover\) \{\s*\.btn-primary:hover:where\(:not\(:disabled\)\) \{[^}]*translateY\(-1px\)/, 'the lift only where a device can hover');
    const coach = readSource('app/[orgSlug]/coaches/coaches.module.css');
    assert.match(coach, /@media \(hover: none\) \{\s*\.btnSecondary:active:not\(:disabled\),/);
    assert.match(coach, /@media \(hover: none\) \{ \.rowListDoor:active \{/);
  });

  it('the shared door rows and the app\'s own rows take the same tint', () => {
    assert.match(readSource('components/admin/kit/club/ClubKit.module.css'), /@media \(hover: none\) \{ button\.row:active:not\(:disabled\), a\.row:active \{ background: var\(--home-olive-soft\); \} \}/);
    assert.match(readSource('components/consumer/TodayClient.module.css'), /@media \(hover: none\) \{ \.row:active \{ background: var\(--home-olive-soft\); \} \}/);
  });
});

describe('C2-B · the phone\'s Back closes the last sheets and menus (the one shared Back stack)', () => {
  const STEPS: [file: string, call: RegExp][] = [
    ['components/admin/BottomSheet.tsx', /useBackStep\(open, onClose\);/],
    ['components/shared/SidebarMenu.tsx', /useBackStep\(open, onClose\);/],
    ['components/consumer/StartMenu.tsx', /useBackStep\(open, close\);/],
    ['components/chat/NewRoomDialog.tsx', /useBackStep\(true, \(\) => \{ if \(!busy\) onCancel\(\); \}\);/],
  ];
  for (const [file, call] of STEPS) {
    it(`${file} holds a step while it is open, through the shared hook`, () => {
      const src = readSource(file);
      assert.match(src, call);
      assert.match(src, /import \{ useBackStep \} from '@\/components\/coaches\/useBackStep';/, 'no second Back mechanism');
    });
  }
});

describe('C2-B · the matching keyboard', () => {
  it('the shared search field labels the return key "Search"', () => {
    assert.match(readSource('components/shared/SearchField.tsx'), /type="search"\s*enterKeyHint="search"/);
  });
});

describe('C2-B · the app\'s own pages use the one notice line', () => {
  for (const file of [
    'app/(consumer)/account/security/SecurityClient.tsx',
    'app/(consumer)/account/plans/PlansClient.tsx',
    'app/(consumer)/account/notifications/AccountNotificationsClient.tsx',
    'app/(consumer)/account/security/close/CloseAccountClient.tsx',
    'components/consumer/FollowingList.tsx',
    'components/consumer/AppearanceCard.tsx',
    'components/consumer/TodayClient.tsx',
  ]) {
    it(`${file} says what happened through PageNotice`, () => {
      const src = readSource(file);
      assert.match(src, /from '@\/components\/shared\/PageNotice';/);
      assert.match(src, /<PageNotice notice=/);
    });
  }
});

describe('C2-B · Help does not offer a phone a computer-only topic (P5)', () => {
  const sections = (): HelpSection[] => [
    { id: 'plain', heading: 'Plain', content: 'x' },
    { id: 'collapse', heading: 'Collapse the sidebar', content: 'x', computerOnly: true },
    { heading: 'Unnamed', content: 'x', subtopics: [{ title: 'Keep me', content: 'x' }, { id: 'strip', title: 'The strip', content: 'x', computerOnly: true }] },
  ];

  it('a computer is handed the very same array', () => {
    const s = sections();
    assert.equal(sectionsForWidth(s, false), s);
  });

  it('at phone width the topic and the sub-topic are gone, and nothing else is renamed', () => {
    const phone = sectionsForWidth(sections(), true);
    assert.deepEqual(phone.map((s) => s.id), ['plain', 'unnamed-3'], 'the unnamed section keeps the id its place gave it');
    assert.deepEqual(phone[1].subtopics?.map((t) => t.title), ['Keep me']);
    const ids = new Set(buildHelpArticles(phone).map((a) => a.id));
    const hash = buildHelpHashIndex(phone);
    assert.ok(!ids.has('collapse') && hash.get('collapse') === undefined, 'no page and no deep link: the guide stays on its contents');
  });

  it('runs after the store app\'s cut, and both together still rename nothing', () => {
    const both = sectionsForWidth(sectionsForApp(sections(), true), true);
    assert.deepEqual(both.map((s) => s.id), ['plain', 'unnamed-3']);
  });

  it('the guide, the "?" panel and the server\'s rows all take the cut', () => {
    const layout = readSource('components/help/HelpPageLayout.tsx');
    assert.match(layout, /sectionsForWidth\(sectionsForApp\(allSections, inApp\), phone\)/);
    assert.match(layout, /data-computer-only=\{section\.computerOnly \? '' : undefined\}/);
    assert.match(readSource('lib/help-content/registry.ts'), /sectionsForWidth\(sectionsForApp\(mod\.sections, opts\?\.inApp === true\), opts\?\.phone === true\)/);
    assert.match(readSource('app/globals.css'), /@media \(max-width: 900px\) \{\s*\[data-computer-only\] \{ display: none !important; \}\s*\}/);
  });

  it('the first uses: "How to collapse the sidebar" in the coach and the club guides', () => {
    for (const file of ['lib/help-content/coaches.tsx', 'lib/help-content/org.tsx']) {
      assert.match(readSource(file), /id: 'collapse-sidebar',[\s\S]{0,260}computerOnly: true,/, file);
    }
  });
});
