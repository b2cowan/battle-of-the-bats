import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { SIDEBAR_STRIP_ATTR, SIDEBAR_STRIP_KEY, SIDEBAR_STRIP_VALUE } from '../../lib/sidebar-strip.ts';
import { NO_FLASH_SCRIPT } from '../../lib/no-flash-script.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SIDEBAR STRIP (Sidebar Strip & Grid Width, Stage 2 — ratified hub 5s1QP7HHsctVso78u5tUjC).
 * Every portal's sidebar folds to a 64 strip of icons, by choice, per device. What this pins:
 *
 *   1. ONE SETTING, EVERY PORTAL. The club/tournament, Premium coach and free coach sidebars all end
 *      in the shared "Collapse sidebar" row, which reads and writes `lib/sidebar-strip.ts` — and the
 *      no-flash script reads the SAME key into the SAME attribute before the first paint.
 *   2. NO SIDEBAR WIDTH IS HARD-CODED outside its variable, so everything pinned to a sidebar's edge
 *      (the coach Save bar, the free header band and content) follows it into the strip.
 *   3. EVERY ROW KEEPS AN ACCESSIBLE NAME in the strip: its label is hidden by the clip recipe, never
 *      `display: none`, and every row the rails draw carries it.
 *   4. NO COUNT, DOT OR DOOR IS LOST: every badge and dot the full rail renders sits on its icon's
 *      corner in the strip, and a group folded shut keeps its rows in the page for the strip to show.
 *   5. PHONES ARE UNCHANGED: every strip rule lives above 900px.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const SETTING = 'lib/sidebar-strip.ts';
const SHARED = 'components/shared/SidebarStrip.tsx';
const SHARED_CSS = 'components/shared/SidebarStrip.module.css';
const ADMIN_RAIL = 'components/admin/kit/AdminKitRail.tsx';
const ADMIN_CSS = 'components/admin/kit/AdminKitFrame.module.css';
const ADMIN_SHELL_CSS = 'app/[orgSlug]/admin/admin.module.css';
const COACH_RAIL = 'components/coaches/CoachesSidebar.tsx';
const COACH_CSS = 'app/[orgSlug]/coaches/coaches.module.css';
const FREE_SHELL = 'components/coaches/CoachPortalShell.tsx';
const FREE_CSS = 'components/coaches/CoachPortalShell.module.css';
const RAILS = [ADMIN_RAIL, COACH_RAIL, FREE_SHELL];
const STRIP_CSS = [SHARED_CSS, ADMIN_CSS, ADMIN_SHELL_CSS, COACH_CSS, FREE_CSS];

/** The bodies of every `@media (min-width: 901px) { … }` block in a stylesheet, by brace matching. */
function desktopBlocks(css: string): string[] {
  const out: string[] = [];
  const re = /@media \(min-width: 901px\) \{/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(css))) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < css.length && depth > 0; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
    }
    out.push(css.slice(m.index, i));
  }
  return out;
}

/** One rule's declarations (`selector { … }`), first match. */
function rule(css: string, selector: RegExp): string {
  const m = css.match(new RegExp(`${selector.source}\\s*\\{([^}]*)\\}`, selector.flags));
  return m?.[1] ?? '';
}

/** A rail's own markup: the free shell also draws the phone header, which is no part of the sidebar. */
function railCode(f: string): string {
  const code = readCode(f);
  if (f !== FREE_SHELL) return code;
  const start = code.indexOf('<aside className={styles.rail}');
  return code.slice(start, code.indexOf('</aside>', start));
}

describe('1. one setting, every portal', () => {
  it('every sidebar ends in the shared Collapse sidebar row', () => {
    for (const f of RAILS) {
      const code = readCode(f);
      assert.match(code, /from '@\/components\/shared\/SidebarStrip'/, f);
      assert.match(code, /<CollapseSidebarRow\b/, f);
    }
  });

  it('the row reads and writes the one setting module, and nothing else writes the key', () => {
    assert.match(readCode(SHARED), /setSidebarStrip\(!isSidebarStrip\(\)\)/);
    assert.match(readCode(SHARED), /from '@\/lib\/sidebar-strip'/);
    for (const f of [...RAILS, SHARED]) assert.doesNotMatch(readCode(f), /flhq-sidebar|localStorage\.setItem\(SIDEBAR/, f);
  });

  it('the no-flash script reads the same key into the same attribute', () => {
    assert.equal(SIDEBAR_STRIP_KEY, 'flhq-sidebar');
    assert.ok(NO_FLASH_SCRIPT.includes(`'${SIDEBAR_STRIP_KEY}'`), 'the script reads SIDEBAR_STRIP_KEY');
    assert.ok(NO_FLASH_SCRIPT.includes(`'${SIDEBAR_STRIP_ATTR}', '${SIDEBAR_STRIP_VALUE}'`), 'the script sets SIDEBAR_STRIP_ATTR');
  });

  it('every stylesheet keys the strip to that attribute, never to a class React adds after hydration', () => {
    for (const f of STRIP_CSS) {
      const css = readCode(f);
      assert.ok(css.includes(`html[${SIDEBAR_STRIP_ATTR}='${SIDEBAR_STRIP_VALUE}']`), f);
    }
  });

  it('the setting renders the full sidebar on the server and during hydration', () => {
    assert.match(readCode(SETTING), /useSyncExternalStore\(subscribe, isSidebarStrip, serverSnapshot\)/);
    assert.match(readCode(SETTING), /const serverSnapshot = \(\) => false;/);
  });
});

describe('2. no sidebar width is hard-coded outside its variable', () => {
  it('club and tournament: the rail reads --admin-rail-w, declared once (240, the strip 64)', () => {
    assert.match(rule(readCode(ADMIN_CSS), /^\.rail/m), /width: var\(--admin-rail-w\);/);
    const shell = readCode(ADMIN_SHELL_CSS);
    assert.equal(shell.match(/--admin-rail-w: 240px;/g)?.length, 1);
    assert.equal(shell.match(/--admin-rail-w: 64px;/g)?.length, 1);
    assert.doesNotMatch(readCode(ADMIN_CSS), /\b240px\b/);
  });

  it('Premium coach: the sidebar and the Save bar read --coach-sidebar-w with no second copy', () => {
    const css = readCode(COACH_CSS);
    // ⚖ 240 since navigation Phase 4 (E9, owner 2026-11-09): one sidebar width across the portals (was 220).
    assert.equal(css.match(/--coach-sidebar-w: 240px;/g)?.length, 1);
    assert.doesNotMatch(css, /--coach-sidebar-w: 220px;/);
    assert.equal(css.match(/--coach-sidebar-w: 64px;/g)?.length, 1);
    assert.match(rule(css, /^\.sidebar/m), /width: var\(--coach-sidebar-w\);/);
    assert.match(rule(css, /^\.saveBar/m), /left: var\(--coach-sidebar-w\);/);
    assert.doesNotMatch(css, /var\(--coach-sidebar-w, /, 'no fallback width beside the variable');
  });

  it('free coach: the rail, the header band and the content read --coach-rail-w, declared once', () => {
    const css = readCode(FREE_CSS);
    assert.equal(css.match(/--coach-rail-w: 248px;/g)?.length, 1);
    assert.equal(css.match(/--coach-rail-w: 64px;/g)?.length, 1);
    assert.equal(css.match(/var\(--coach-rail-w\)/g)?.length, 3, 'rail width, header margin, content padding');
    assert.doesNotMatch(css.replace('--coach-rail-w: 248px;', ''), /\b248px\b/);
  });
});

describe('3. every row keeps an accessible name in the strip', () => {
  it('the label is hidden by the clip recipe, never display: none', () => {
    const css = readCode(SHARED_CSS);
    const label = rule(css, /:global\(html\[data-sidebar='strip'\]\) \.rowLabel/);
    assert.match(label, /clip-path: inset\(50%\);/);
    assert.doesNotMatch(label, /display: none/);
    for (const f of STRIP_CSS) assert.doesNotMatch(readCode(f), /\.rowLabel\s*\{[^}]*display: none/, f);
  });

  it('every row the rails draw carries its label in the recipe and its name in the bubble', () => {
    for (const f of RAILS) {
      const code = railCode(f);
      assert.ok(code.length > 0, `${f}: the rail's markup was found`);
      // A bare <span> holding a row's words would vanish from sight with no bubble and no recipe.
      assert.doesNotMatch(code, /aria-hidden \/>\s*<span>[^<{]*<\/span>|aria-hidden \/><span>\{?[^<]*<\/span>/, f);
      assert.match(code, /className=\{strip\.rowLabel\}/, f);
    }
    // The bubble reads the row's own name — its aria-label, else that label — so a row needs nothing more.
    assert.match(readCode(SHARED), /row\.getAttribute\('aria-label'\) \?\? row\.querySelector\(`\.\$\{styles\.rowLabel\}`\)/);
    // ⚖ No feedback row in the admin rail any more (the nav standard's N4, Ask B1, 2026-10-17: Send feedback and Sign out
    // live in the account menu only). Where a launcher does draw a row, its title still yields to the strip's bubble.
    assert.doesNotMatch(readCode(ADMIN_RAIL), /<FeedbackLauncher/);
    assert.match(readCode('components/feedback/FeedbackLauncher.tsx'), /title=\{titled \? label : undefined\}/);
  });

  it('what only the full sidebar shows stays hidden in the strip, whatever a host rail sets on the same element', () => {
    // A single class ties a host module's own strip rule (another module: bundle order decides) — the
    // Premium rail's team picker showed an empty box under its tile until this was doubled.
    assert.match(desktopBlocks(readCode(SHARED_CSS)).join('\n'), /\.fullOnly\.fullOnly \{ display: none; \}/);
  });

  it('the collapse row names itself in both states, from the first paint', () => {
    const code = readCode(SHARED);
    assert.match(code, /<span className=\{styles\.whenFull\}>Collapse sidebar<\/span>/);
    assert.match(code, /<span className=\{`\$\{styles\.whenStrip\} \$\{styles\.rowLabel\}`\}>Expand sidebar<\/span>/);
  });
});

describe('4. no count, dot or door is lost in the strip', () => {
  it('every chat badge a rail renders sits on its icon’s corner, and no rail carries a release dot', () => {
    for (const f of RAILS) {
      const code = railCode(f);
      for (const badge of code.match(/<ChatUnreadBadge[^>]*\/>/g) ?? []) {
        assert.match(badge, /className=\{strip\.cornerCount\}/, `${f}: ${badge}`);
      }
      // ⚖ What's new left Help on 2026-11-07 (owner): the dot on a rail's Help row is gone for good.
      assert.doesNotMatch(code, /<ReleaseDot|cornerDot/, `${f}: a release dot is back on a rail`);
    }
    assert.match(readCode(ADMIN_RAIL), /<WaitingCount[^>]*className=\{strip\.cornerCount\}/);
  });

  // ⚖ Club Tier Stage 13i (Ask 2 = A, owner 2026-11-06): a club place's row carries its count at every depth, in both
  // states — nothing opens under it, so there is no "open" count to move onto pages or into a menu.
  it('a club place keeps its count on the row at every depth, full sidebar and strip alike', () => {
    const rail = readCode(ADMIN_RAIL);
    assert.doesNotMatch(rail, /countWhenOpen|hasPages/, 'a count that hides while a place is open is back');
    assert.match(rail, /const placeRow = \(place: KitLink\) => \{\s*const count = placeCount\(place\.key\);/);
    const adminCss = readCode(ADMIN_CSS);
    assert.doesNotMatch(adminCss, /countWhenOpen|programOpen|seasonBlock|subLabelTeam/, 'a retired club rail class is back');
    // The support console's folded heading (its sum pill, then its chevron) still wears the sheet's spacing between them.
    assert.match(adminCss, /\n\.count \+ \.chevron \{ margin-left: 0\.25rem; \}/);
  });

  it('no stylesheet hides a count or a corner mark in the strip', () => {
    for (const f of STRIP_CSS) {
      for (const block of desktopBlocks(readCode(f))) {
        assert.doesNotMatch(block, /\.(count|cornerCount|badge)\b[^{]*\{[^}]*display: none/, f);
      }
    }
  });

  // ⚖ NOTHING FOLDS ANY MORE (E14, owner 2026-11-09): the tournament sidebar since navigation Phase 2 Part A, the coach rail
  // since Phase 4. Every row is always in the page, so the strip shows them all; no rail keeps a folded group or its choice.
  it('no rail folds a group: every row is always in the page for the strip to show', () => {
    for (const f of [ADMIN_RAIL, COACH_RAIL]) {
      const code = readCode(f);
      assert.doesNotMatch(code, /strip\.foldedGroup|toggleGroup|openGroups|flhq-coach-nav-groups|fl_nav_groups/, f);
    }
    assert.match(readCode(COACH_RAIL), /\{group\.items\.map\(renderNavItem\)\}/, 'every row of every group, always');
  });

  // ⚖ Navigation Phase 4, Step 0 (the Phase 2 reviewers' first step): the keyboard contract and the placement live in ONE
  // shared sidebar menu; the strip menu, the event's cell and the coach team cell wear it and copy none of it.
  it('one sidebar menu holds the house menu keys and the placement — its users copy neither', () => {
    const shared = readCode('components/shared/SidebarMenu.tsx');
    assert.match(shared, /rovingMenuKey\(e, /);
    assert.match(shared, /useDismissable\(open, \[anchorRef, panelRef\], onClose, closeToAnchor\)/);
    assert.match(shared, /placement === 'cell'/);
    assert.match(readCode('components/coaches/CoachToolbarMenu.tsx'), /rovingMenuKey\(event, items\(\)\)/);
    const users = [SHARED, 'components/admin/kit/EventSwitchMenu.tsx', 'components/coaches/CoachTeamCell.tsx'];
    for (const f of users) {
      const code = readCode(f);
      assert.match(code, /<SidebarMenu\b/, `${f} wears the shared menu`);
      assert.doesNotMatch(code, /rovingMenuKey|useDismissable|scrollingAncestor|rescueFocusTo|\srole="menu"/, `${f} copies the contract`);
    }
    // The cell's list hangs over the page: ONE layer rule for every sidebar, no rail's own copy.
    assert.match(readCode(SHARED_CSS), /\.stripLayer:has\(\.cellMenu\) \{ z-index: 70; \}/);
    assert.doesNotMatch(readCode(ADMIN_CSS), /:has\(\.switchMenu\)/);
  });

  it('the club and Premium sidebars raise their own layer in the strip (the free rail is already over its page)', () => {
    assert.match(readCode(ADMIN_RAIL), /<aside className=\{`\$\{styles\.rail\} \$\{strip\.stripLayer\}`\}/);
    assert.match(readCode(COACH_RAIL), /<nav className=\{`\$\{styles\.sidebar\} \$\{strip\.stripLayer\}`\}/);
  });

  // ⚖ Club Tier Stage 13i (Ask 2 = A, owner 2026-11-06; N3): the program and Organization menus retired with the pages
  // under the rows. Every club icon is a straight link to its place; the tournament's own tile menu is unchanged (Ask 8).
  it('every club icon is a straight link — no program or Organization menu; the event’s cell opens its list', () => {
    const admin = readCode(ADMIN_RAIL);
    assert.doesNotMatch(admin, /stripMenuRowProps|opensMenu|menuFor\(|StripMenuLink|StripMenuGroup|useSidebarStrip/);
    const club = admin.slice(0, admin.indexOf('function TournamentRail('));
    assert.doesNotMatch(club, /<SidebarStripMenu\b|useStripMenu\(/, 'the club body opens a menu again');
    // ⚖ Phase 2 Part A (T3): the strip's tile menu became the event cell's ONE switch list, under the open cell and beside
    // the folded tile alike (`EventSwitchMenu`).
    const cell = admin.slice(admin.indexOf('function EventCell('), admin.indexOf('export default function AdminKitRail('));
    assert.match(cell, /<EventSwitchMenu\b/);
  });

  it('the pickers become tiles that open their lists — the coach list keeps "No live season"', () => {
    // ⚖ Phase 2 Part A: the admin's tournament picker is the event's cell itself, folded to its logo tile (E10). ⚖ Phase 4: the
    // Premium coach rail's too — the team cell folds to the team's tile (crest, colour, initials) and opens the same list;
    // only the free portal keeps its initials tile (E13, out of scope).
    assert.match(readCode(FREE_SHELL), /<SidebarStripTile\b/);
    assert.doesNotMatch(readCode(COACH_RAIL), /<SidebarStripTile\b|<SidebarStripMenu\b|<select\b|coach-team-select/);
    assert.match(readCode(COACH_RAIL), /<CoachTeamCell orgSlug=\{orgSlug\} currentTeamId=\{currentTeamId\} \/>/);
    assert.match(readCode('components/coaches/CoachTeamCell.tsx'), /<SidebarLogoTile source=\{tile\.source\} aspect=\{tile\.aspect\} color=\{tile\.color\} name=\{name\} \/>/);
    assert.match(readCode('lib/coach-team-tile.ts'), /\{ label: 'No live season', rows: closed\.map/);
    assert.match(readCode(ADMIN_RAIL), /<SidebarLogoTile source=\{source\} aspect=\{aspect\} name=\{name\} \/>/);
    // The tournament list switches only: a new tournament starts on the Tournaments page (owner 2026-10-19).
    assert.doesNotMatch(readCode(ADMIN_RAIL), /New tournament/);
  });

  it('the free portal shows its team header band in the strip on every page whose address names a team', () => {
    assert.match(readCode(FREE_SHELL), /pathNamesFreeTeam\(pathname\)[^}]*styles\.mheadTeamPage/);
    // Nothing hides the header with an attribute since Notifications got its phone bar (Staff on a phone P4, owner 2026-12-24).
    assert.match(desktopBlocks(readCode(FREE_CSS)).join('\n'), /\.mheadTeamOnly\.mheadTeamPage \{ display: block; \}/);
  });
});

describe('5. phones are unchanged', () => {
  it('every strip rule lives above 900px', () => {
    for (const f of STRIP_CSS) {
      const css = readCode(f);
      const inside = desktopBlocks(css).join('\n');
      const total = css.match(/data-sidebar='strip'/g)?.length ?? 0;
      const desk = inside.match(/data-sidebar='strip'/g)?.length ?? 0;
      assert.ok(total > 0, `${f} has strip rules`);
      assert.equal(desk, total, `${f}: a strip rule outside @media (min-width: 901px)`);
    }
  });
});
