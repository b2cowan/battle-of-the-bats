/**
 * THE TAB ICON ON A CLUB'S OWN WEB ADDRESS (loose ends Session C, ask 6; owner 2026-12-23: T1 A, T2 A, T3 A).
 *
 * The tab on www.lakeshorelynx.ca showed FieldLogicHQ's icon. It now shows the club's logo, on a small white rounded square,
 * when the club has one close to square (3 : 4 to 4 : 3), its site is open and it is not a preview; else FieldLogicHQ's
 * icon as today. Only the tab: the home-screen tile stays FieldLogicHQ's, and our own hosts are untouched.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  BRAND_ICONS, BRAND_TAB_ICON_PATH, clubTabIconApplies, clubTabIcons, parseTabIconSize, tabIconShapeFits,
} from '../../lib/club-tab-icon.ts';
import { routeClubHostPath } from '../../lib/club-host.ts';
import { readCode } from './_source-code.ts';

const REPO = path.join(import.meta.dirname, '..', '..');
const club = (over: Record<string, unknown> = {}) => ({
  logoUrl: 'https://x.supabase.co/storage/v1/object/public/org-logos/a.png', logoAspect: 1, isPreview: false, isPublic: true,
  subscriptionStatus: 'active', ...over,
}) as Parameters<typeof clubTabIconApplies>[0];

describe('T1 A: only a logo close to square', () => {
  it('3 : 4 to 4 : 3 qualifies, edges included', () => {
    for (const a of [1, 0.75, 4 / 3, 0.9, 1.2]) assert.equal(tabIconShapeFits(a), true, String(a));
  });
  it('anything wider or taller keeps FieldLogicHQ\u2019s icon - tighter than the navigation\u2019s 1 : 2 to 2 : 1', () => {
    // 5 : 3 and 3 : 5 pass the navigation's rule and are a blur at 16 pixels (the drawing).
    for (const a of [5 / 3, 3 / 5, 2, 0.5, 4, 0.25, 0.74, 1.34]) assert.equal(tabIconShapeFits(a), false, String(a));
  });
  it('a shape not measured yet keeps today\u2019s icon', () => {
    for (const a of [null, undefined, NaN, Infinity, 0]) assert.equal(tabIconShapeFits(a as number | null), false, String(a));
  });
});

describe('who gets the club\u2019s picture', () => {
  it('a club with a square logo and an open site does', () => {
    assert.equal(clubTabIconApplies(club()), true);
  });
  it('no logo, an unmeasured logo or a wordmark does not', () => {
    assert.equal(clubTabIconApplies(club({ logoUrl: undefined })), false);
    assert.equal(clubTabIconApplies(club({ logoAspect: undefined })), false);
    assert.equal(clubTabIconApplies(club({ logoAspect: 4 })), false);
  });
  it('a closed site and a preview club never show the club\u2019s picture: a tab must not name them', () => {
    assert.equal(clubTabIconApplies(club({ isPublic: false })), false);
    assert.equal(clubTabIconApplies(club({ isPreview: true })), false);
  });
});

describe('what the page links', () => {
  it('two cuts at the club\u2019s own host\u2019s paths, and FieldLogicHQ\u2019s home-screen tile (T3 A)', () => {
    const icons = clubTabIcons('lakeshore-lynx');
    assert.deepEqual(icons.icon.map((i) => [i.url, i.sizes, i.type]), [
      ['/tab-icon/16', '16x16', 'image/png'], ['/tab-icon/32', '32x32', 'image/png'],
    ]);
    assert.equal(icons.apple, '/icons/fl-apple-180.png');
    assert.equal(BRAND_ICONS.apple, icons.apple);
  });
  it('the club\u2019s own host serves that path as the club\u2019s picture', () => {
    for (const s of [16, 32]) {
      assert.deepEqual(routeClubHostPath('lakeshore-lynx', `/tab-icon/${s}`), { kind: 'rewrite', to: `/lakeshore-lynx/tab-icon/${s}` });
    }
  });
  it('only the two cuts are asked for', () => {
    assert.equal(parseTabIconSize('16'), 16);
    assert.equal(parseTabIconSize('32'), 32);
    for (const bad of ['', '8', '64', '16.0', '016', 'x', '-16']) assert.equal(parseTabIconSize(bad), null, bad);
  });
  it('FieldLogicHQ\u2019s own cuts exist on disk (the fallback and every other page)', () => {
    for (const p of [...Object.values(BRAND_TAB_ICON_PATH), ...BRAND_ICONS.icon.map((i) => i.url), BRAND_ICONS.apple]) {
      assert.ok(existsSync(path.join(REPO, 'public', p)), p);
    }
  });
});

describe('the pages and the route use that one rule', () => {
  it('the club layout names the club\u2019s icons only on its own address and only when the rule says so', () => {
    const layout = readCode('app/[orgSlug]/layout.tsx');
    assert.match(layout, /\.\.\.\(!isOwnHost\(host\) && clubTabIconApplies\(org\) \? \{ icons: clubTabIcons\(orgSlug\) \} : \{\}\)/);
  });
  it('the root layout declares FieldLogicHQ\u2019s icons through metadata, not as head tags a club cannot override', () => {
    const root = readCode('app/layout.tsx');
    assert.match(root, /icons: BRAND_ICONS,/);
    assert.doesNotMatch(root, /<link rel="(apple-touch-)?icon"/);
  });
  it('the picture\u2019s route asks the rule and falls back to FieldLogicHQ\u2019s cut, never a broken picture', () => {
    const route = readCode('app/[orgSlug]/tab-icon/[size]/route.tsx');
    assert.match(route, /clubTabIconApplies\(org\)/);
    assert.match(route, /parseTabIconSize\(raw\)/);
    assert.match(route, /status: 302, headers: \{ Location: BRAND_TAB_ICON_PATH\[size\]/);
    // Read as the exports and the preview card read a logo: our own storage or a stock logo only, under a pixel ceiling.
    assert.match(route, /deriveLogoDataUrl\(org\.logoUrl\)/);
  });
  it('the tournament pages still name no icons of their own', () => {
    assert.doesNotMatch(readCode('app/[orgSlug]/[tournamentSlug]/layout.tsx'), /\bicons\s*:/);
  });
});
