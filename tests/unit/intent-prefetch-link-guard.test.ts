/**
 * THE BIG MENUS LOAD A PAGE AHEAD ONLY ON INTENT (Lighter page loads Stage 1; owner ruling 2026-12-17 Ask 1 = A;
 * docs/projects/active/PAGE_LOAD_COST_PLAN.md). A plain `next/link` loads its page ahead as soon as it is on screen, and
 * each load ahead is a full server pass — two while `experimental.optimisticRouting` is off (prefetch-loop-guard.test.ts).
 * The menus below show many links at once, so they use `components/shared/IntentPrefetchLink.tsx`, which waits for a
 * pointer resting on a link, a touch or keyboard focus. An ordinary in-page link (an attention item, an event card, a
 * row) keeps `next/link`: that is the ruling, not an oversight.
 *
 * Adding a menu: put its file in MENU_FILES. A menu file that brings a plain `next/link` back fails here.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readSource as read } from './_source-code.ts';

/** Every file whose links are all menu links. */
const MENU_FILES = [
  // the coaches portal: desktop sidebar, phone bars, the More sheet, the free portal's rail
  'components/coaches/CoachesSidebar.tsx',
  'components/coaches/CoachesBottomNav.tsx',
  'components/coaches/CoachFreeBottomNav.tsx',
  'components/coaches/MoreSheetTiles.tsx',
  'components/coaches/MoreSheetFoot.tsx',
  'components/coaches/MoreSheetYou.tsx',
  'components/coaches/CoachPortalShell.tsx',
  // the club admin: phone bar and sidebar
  'components/admin/kit/AdminKitBottomNav.tsx',
  'components/admin/kit/AdminKitRail.tsx',
  // the one tab row: the admin's top bar and the coach hubs
  'components/shared/HubTabBar.tsx',
  // shared headers: the workspace switcher, the FieldLogicHQ logo, the public/staff flip pill
  'components/shared/WorkspacesPill.tsx',
  'components/shared/BrandLockup.tsx',
  'components/shared/FlipPill.tsx',
  // the public club site's header: the club's name, its section tabs, Sign in
  'components/public/ClubBar.tsx',
  'components/public/OrgSectionTabs.tsx',
];

describe('menus load a page ahead only on intent', () => {
  it('every menu file links through IntentPrefetchLink and never imports next/link', () => {
    for (const f of MENU_FILES) {
      const src = read(f);
      assert.doesNotMatch(src, /from ['"]next\/link['"]/, `${f} imports next/link: a menu link must be IntentPrefetchLink`);
      assert.match(src, /import IntentPrefetchLink from '@\/components\/shared\/IntentPrefetchLink'/, `${f} no longer uses IntentPrefetchLink`);
    }
  });

  // Club seats Stage 1 (ask 13): the program cards became "Around your club", a map of every place the person opens — each
  // row a menu door, so the Overview never loads the whole club's pages ahead on arrival.
  it("the club hub's map of places are menu doors; the door card keeps the plain link for in-page cards", () => {
    assert.match(read('components/admin/kit/club/ClubHubKit.tsx'), /<IntentPrefetchLink href=\{place\.href\} className=\{styles\.placeRow\}>/);
    assert.match(read('components/coaches/kit/CoachCard.tsx'), /const Door = menu \? IntentPrefetchLink : Link;/);
  });

  it('the link waits for intent — pointer, touch and focus — then loads ahead as a plain link would', () => {
    const src = read('components/shared/IntentPrefetchLink.tsx');
    assert.match(src, /prefetch=\{intent \? prefetch : false\}/);
    for (const handler of ['onMouseEnter', 'onTouchStart', 'onFocus']) {
      assert.match(src, new RegExp(`${handler}=\\{\\(e\\) => \\{ setIntentFor\\(to\\); ${handler}\\?\\.\\(e\\); \\}\\}`), handler);
    }
    // Intent is held per address, so a link whose address changes waits again.
    assert.match(src, /const intent = intentFor === to;/);
    // Every other prop reaches the link untouched, so a menu's markup does not change.
    assert.match(src, /<Link\s+\{\.\.\.rest\}/);
  });
});
