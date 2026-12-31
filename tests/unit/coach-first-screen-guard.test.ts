import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource, stripComments } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════
 * THE FIRST SCREEN ON A PHONE (phone re-evaluation stage 1, owner rulings 2026-09-21)
 *
 * Four rulings, each of which a later "tidy-up" could quietly undo without any test failing:
 *
 *   B1 **THE TEAM NAME IS THE SWITCHER'S DOOR.** With two or more teams the masthead's name is a
 *      button that opens the team sheet; the More sheet no longer lists the teams. One switcher
 *      per width — the sidebar's select on a desktop, the name on a phone — so a second copy in
 *      More is drift, and a name that is a button for a one-team coach is a door onto nothing.
 *
 *   B2 **THE BAR NEVER CHANGES SHAPE UNDER SCROLL, AT ANY WIDTH.** The phone collapse (a 64/12
 *      hysteresis toggle that snapped 59→36 and hid the "?") was deleted, and the Overview wears
 *      the same one-line rest form as every other screen; its club · season line is an unpinned
 *      sibling under the bar. A scroll listener that sets state, or an Overview exception on the
 *      rest class, is the collapse coming back.
 *
 *   B3 **ON A PHONE A TILE IS A ROW.** The Overview renders its six tiles twice — the grid and the
 *      row list — and the stylesheet shows one per width. The rows are the portal's one row recipe
 *      (`CoachRowList`), not a second card system — through `CoachFigureRows` since 2026-09-25,
 *      when the Insights scoreboard took the same rows.
 *
 *   B5 **THE BOARD'S GROUND IS ONE WHITE FRAME, NOT SIX ROW-CARDS** (owner, 2026-09-20 — "why are
 *      these tiles grey?"). The recipe's phone form broke the board into six olive-washed cards
 *      where the approved drawing was white; the board declared the recipe's framed phone form
 *      (`phoneFrame`, walk rule S.7) — and since P1 (2026-09-29, "Phone lists in one frame") that
 *      form is the recipe's ONLY one: nothing at ≤640 strips the frame, so a row-card rule coming
 *      back, or a "6px gap" rule on the board, is the grey coming back.
 *
 *   B6 **A PHONE ROW CARRIES A FACT OR NOTHING, AND NO ICON** (owner, 2026-09-21 — "a little squished
 *      and cluttered"). The qualifier is the flag, the pips, or the sub only when the tile has NOT
 *      marked it a hint (`subIsHint` — decided beside the sub, never inferred from its words); a row
 *      with nothing factual stays one line. No mark on a row. Rows are 52px (0.45rem, 1px between
 *      the lines) — the ceiling that keeps six above the bar; the figure is bold, not extra-bold.
 *
 *   B4 **THE CARD'S DOORS GROUP BY DESTINATION; ITS FACTS SIT ON THE META LINE.** Three of the
 *      four door-chips open the same page; four doors to two pages was the shape refused.
 *
 * Asserted against SOURCE with comments stripped (see `_source-code.ts` for why).
 * ══════════════════════════════════════════════════════════════════════════════════════════
 */
const MASTHEAD = 'components/coaches/CoachTeamHeader.tsx';
const SHEET = 'components/coaches/CoachTeamSwitchSheet.tsx';
const NAV = 'components/coaches/CoachesBottomNav.tsx';
const OVERVIEW = 'app/[orgSlug]/coaches/teams/[teamId]/page.tsx';
const STYLES = 'app/[orgSlug]/coaches/coaches.module.css';

describe('B1 — the team name is the switcher\'s door', () => {
  const masthead = stripComments(readSource(MASTHEAD));
  const nav = stripComments(readSource(NAV));
  const sheet = stripComments(readSource(SHEET));

  // ⚖ Since navigation Phase 5 (E8, owner 2026-11-12) the door is the bar's SMALL LINE — the team's name under the page's name,
  // one 44px target over both lines — rather than a team name heading the bar. B1's decisions stand: one switcher per width, a
  // door only with somewhere to go, the More sheet's row density.
  it('the masthead offers the button only with somewhere to switch to, and only below the nav breakpoint', () => {
    assert.match(masthead, /const canSwitch = isPhoneNav && desk\?\.kind !== 'back' && coachTeamRoster\(assignments, closedAssignments\)\.teamCount > 1;/,
      'a second TEAM (counted as the sidebar\'s cell counts them), gated on the phone nav — a one-team coach and a desktop see plain text; and never one level down, where the name is the record\'s (owner 2026-11-12)');
    // MOVED BY STAFF ON A PHONE S1-E (owner 2026-12-30): the door is the shared bar's.
    assert.match(masthead, /line=\{canSwitch \? \(\s*(?:\/\*[\s\S]*?\*\/\s*)?<PageBarDoor/, 'the line is a real popup button');
    assert.match(readCode('components/shared/PageBar.tsx'), /<button ref=\{ref\} type="button" aria-haspopup="menu"/);
    assert.ok(masthead.includes('<CoachTeamSwitchSheet'), 'the button opens the team sheet');
  });

  it('the sheet\'s rows are the More sheet\'s rows, not a second copy — with the computer list\'s words (F8)', () => {
    // Sheet Frame step 2 (2026-10-05): the container, dim, label and focus hand-back are `SheetFrame`'s, held
    // by `sheet-frame-guard.test.ts`; this guard keeps B1's own decisions about the rows.
    assert.ok(sheet.includes("from './CoachesBottomNav.module.css'"), 'one row stylesheet — the nav module\'s');
    for (const cls of ['sheet.dropItem', 'sheet.dropActive', 'sheet.dropItemName', 'sheet.dropItemLine']) {
      assert.ok(sheet.includes(cls), `the rows draw with the nav module\'s \`${cls.slice(6)}\``);
    }
    assert.ok(sheet.includes('teamSwitchGroups('), 'the rows are the computer list\'s (one source for both widths)');
    assert.ok(sheet.includes('<SidebarLogoTile'), 'each row leads with the team\'s tile — crest, colour, initials (E10)');
    assert.ok(sheet.includes("aria-current={row.current ? 'true' : undefined}"), 'the current team is marked, not linked as a door');
    assert.ok(!/<Check\b/.test(sheet), 'tinted, never checked (owner, §228 walk 2026-09-24)');
    assert.ok(!sheet.includes('useOverlayOpen'), 'the sheet is drawn ABOVE the bar and must not hide it');
  });

  it('the More sheet no longer lists the teams', () => {
    assert.ok(!nav.includes('Your teams'), 'the "Your teams" block left More for the masthead');
    assert.ok(!/closedAssignments\.map\(/.test(nav), 'no closed-season rows in More');
  });
});

describe('B2 — the bar never changes shape under scroll', () => {
  const masthead = stripComments(readSource(MASTHEAD));
  const styles = stripComments(readSource(STYLES));

  it('no scroll-driven state in the masthead', () => {
    assert.ok(!/addEventListener\('scroll'/.test(masthead), 'the collapse listener is gone');
    assert.ok(!/setCollapsed|teamHeaderCollapsed/.test(masthead), 'no collapsed state, no collapsed class');
    assert.ok(!/\.teamHeaderCollapsed\b/.test(styles), 'the collapsed form has no rules left in the stylesheet');
  });

  // ⚖ The one-line rest form B2 chose is retired by E8 on purpose (navigation Phase 5, owner 2026-11-12): the bar is two lines —
  // the page's name over the team's line — on every screen from the first frame, and B2's reason survives whole: one form,
  // the Overview included, never changed by scroll.
  it('one form on every screen, the Overview included', () => {
    assert.match(masthead, /className=\{`\$\{styles\.teamHeader\}\$\{onChat \? ` \$\{styles\.teamHeaderPhoneChat\}` : ''\}`\}/,
      'the bar\'s class depends on nothing but an open chat room — no Overview exception, no scroll state');
    assert.ok(!masthead.includes('teamHeaderPhoneRest'), 'the retired one-line form is gone, not left as a second shape');
  });

  it('the Overview\'s club · season line is an unpinned sibling of the sticky header', () => {
    assert.match(masthead, /\{onOverview && \(facts\.season \|\| !isTeamWorkspace\) && \(\s*<div className=\{styles\.teamHeaderPageLine\} data-team-page-line>/,
      'rendered on the Overview only, outside the <header>');
    const headerClose = masthead.indexOf('</header>');
    const pageLine = masthead.indexOf('styles.teamHeaderPageLine');
    assert.ok(headerClose > 0 && pageLine > headerClose, 'the page line comes AFTER the header closes — never inside headerRef');
    assert.match(styles, /\.teamHeaderPageLine \{\s*display: none;/, 'hidden above 640, where the bar\'s meta line still carries both');
  });
});

describe('B3 — on a phone a tile is a row', () => {
  const overview = stripComments(readSource(OVERVIEW));
  const styles = stripComments(readSource(STYLES));

  it('the board renders the grid AND the row list from the same tiles', () => {
    assert.ok(overview.includes('<CoachFigureRows labelledBy="board-title">'), 'the rows are the shared figure rows (the Insights scoreboard is the second consumer, 2026-09-25)');
    const figureRows = stripComments(readSource('components/coaches/CoachFigureRows.tsx'));
    assert.ok(figureRows.includes('<CoachRowList className={styles.figureRows} label={label} labelledBy={labelledBy}>'), 'the figure rows are the one row recipe, framed on a phone like every list (B5, P1)');
    const grid = (overview.match(/board\.slots\.map\(key => \{\s*const tile = buildTile\(key\);/g) || []).length;
    assert.equal(grid, 2, 'both renderings read buildTile for the same slots — the resolver knows neither exists');
    assert.match(styles, /\.figureRows \{ display: none; \}/, 'the rows are hidden above 640');
    assert.match(styles, /\.boardGrid \{ display: none; \}/, 'the grid is hidden at ≤640');
  });

  it('B5 · P1 — every row list keeps its frame on a phone: no declaration, no stand-down, no row-card, and the board adds no gap', () => {
    const rowList = stripComments(readSource('components/coaches/CoachRowList.tsx'));
    assert.ok(!rowList.includes('phoneFrame') && !rowList.includes('data-row-list-phone'), 'one phone form — nothing to declare (P1, 2026-09-29)');
    assert.ok(!styles.includes('rowListPhoneFrame'), 'the opt-in class is gone with the opt-in');
    assert.ok(!styles.includes('ul.rowList, ul.rowListInset { border: 0; border-radius: 0; background: none;'), 'nothing at ≤640 strips the frame (the retired stand-down)');
    assert.match(styles, /@media \(max-width: 640px\) \{\s*ul\.rowList \{ overflow: clip; \}/, 'the phone block keeps the frame and only clips it (clip, never hidden — the sticky band)');
    for (const m of styles.matchAll(/\.rowListItem \{([^}]*)\}/g)) {
      assert.ok(!/border-radius|margin-bottom|background:/.test(m[1]), `a row paints nothing and stands apart by nothing but the hairline — found: ${m[1].trim()}`);
    }
    assert.ok(!styles.includes('.figureRows .rowListItem { margin-bottom: 6px; }'), 'the 6px gap between row-cards went with the row-cards');
  });

  it('a row carries one qualifier — the flag, else the pips, else a sub that is a FACT — and never the bar', () => {
    assert.match(overview, /const qualifier = tile\.flag\s*\?/, 'the flag wins the qualifier slot');
    const rows = overview.slice(overview.indexOf('<CoachFigureRows'), overview.indexOf('</CoachFigureRows>'));
    assert.ok(!rows.includes('CoachBar'), 'no progress bar on a row — the page it opens has it');
    assert.ok(!rows.includes('tile.progress'), 'no progress label on a row');
    assert.ok(rows.includes(': tile.subIsHint ? undefined : tile.sub;'), 'B6 — a hint sub is not drawn on a phone row; the row stays one line');
    assert.ok(!rows.includes('mark='), 'B6 — no icon on a phone row');
    assert.ok(!rows.includes('tile.icon'), 'B6 — the row does not read the tile icon');
  });

  it('B6 — every tile decides whether its sub is a hint beside the sub, and the row density is the 52px ceiling', () => {
    assert.ok(overview.includes('subIsHint?: boolean;'), 'the Tile type carries the decision');
    const tiles = overview.slice(overview.indexOf('const buildTile = '), overview.indexOf('const renderSetupRow'));
    const subs = (tiles.match(/^\s+sub: /gm) || []).length;
    const hints = (tiles.match(/^\s+subIsHint: /gm) || []).length;
    assert.equal(hints, subs, `every tile with a sub says whether it is a hint (${hints} of ${subs})`);
    assert.ok(tiles.includes('subIsHint: parts.length <= 1,'), '"in the next 7 days" is a hint; "1 game · 2 other" is a fact');
    assert.ok(tiles.includes('subIsHint: !(tournaments && tournaments.count > 0),'), '"Register for a tournament" is a hint; "next Sep 28" is a fact');
    assert.ok(styles.includes('.figureRows .rowListRow, .figureRows .rowListRow:has(.rowCaption) { padding-top: 0.45rem; padding-bottom: 0.45rem;'), 'the rows breathe at 0.45rem — the 52px ceiling');
    assert.ok(!styles.includes('.figureRows .rowListMark'), 'no mark rule on the board rows — there is no mark');
    const fig = styles.slice(styles.indexOf('.figureRowFigure {'), styles.indexOf('.figureRowFigure[data-tone'));
    assert.ok(fig.includes('font-weight: 700;'), 'the figure is bold, not extra-bold');
  });
});

describe('B4 — doors by destination, facts on the meta line', () => {
  const overview = stripComments(readSource(OVERVIEW));
  const styles = stripComments(readSource(STYLES));

  it('the doors group the chips by href, in first-seen order', () => {
    assert.match(overview, /const door = prepDoors\.find\(d => d\.href === chip\.href\);/, 'grouping is by href');
    assert.match(overview, /const phoneMetaFacts = prepChips\.filter\(c => !c\.href && c\.state === 'fact'\);/, 'the facts are the chips with no door AND no state — a toned chip without a door stays a toned row');
    assert.ok(overview.includes('className={styles.oneDoor}'), 'the doors render as .oneDoor rows');
  });

  it('a clock label on the meta line never splits across a wrap', () => {
    assert.match(styles, /\.oneMetaFactText \{ white-space: nowrap; \}/, 'each fact is nowrap; the dot sits outside it');
  });

  it('the phone shows doors, the desktop shows chips — by stylesheet, never by JS media query', () => {
    assert.match(styles, /\.oneDoors \{ display: none; \}/, 'doors hidden above 640');
    assert.ok(/@media \(max-width: 640px\) \{[^}]*\.oneChips \{ display: none; \}/.test(styles), 'chips hidden at ≤640');
    assert.ok(!/matchMedia\([^)]*640/.test(overview), 'no width branch in the page — the server and the first client frame must agree');
  });
});
