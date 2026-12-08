/**
 * A FIELD'S LIST HANGS OVER THE WINDOW IT SITS IN (owner ruling, §80 walk 2026-08-23) — held for the payee and
 * payment-method pickers.
 *
 * Found 2026-10-09 on the club Ledger's Add entry window: the "Paid to" list was `position: absolute` inside the
 * window's scroll box, so it was cut off at the window's footer, directly under a "Filed under" picker that already
 * hung over it. The two pickers share one stylesheet and now one placement hook (`useFieldMenu`), which every screen
 * they appear on inherits: the club Ledger's Add entry and line windows, the coach expense form, the coach's
 * commitment window.
 *
 * The venue field (`WhereField`) joined them 2026-10-09 (§284): flipped above the field in the coach's Add practice
 * window, its own guess at the room (a `position: absolute` list in the window's scroll box) cut its top rows off at
 * the window's top edge. Every form that asks where wears it: the coach's event window, a tryout day's session window
 * and house league's game and practice windows. The tag and opponent pickers, which carried the same guess, joined
 * the same day: every tag field (money, practice, drill, goal) and the Add Game opponent. The add-a-test list in a
 * development session keeps its pane on purpose (C11).
 *
 * ⚠ EVERY CALLER IS ON THE ROLL BELOW (2026-10-13). The club's multi-pick field (a permit block's facilities and days;
 * New schedule's teams, facilities and "only for") called the hook from the day it was built, but its list's CSS never
 * said `fixed` — so the hook's writes meant nothing, the list sat in the window's body, and the footer covered it
 * (New schedule → Rules → Facilities for a group). This guard named its callers one by one, so a new one walked past
 * it. Now a caller that is not on the roll fails here until its list is checked.
 */
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { cssRule, readCode } from './_source-code.ts';

const css = readCode('components/accounting/PayeeCombobox.module.css');
const payee = readCode('components/accounting/PayeeCombobox.tsx');
const method = readCode('components/accounting/PaymentMethodCombobox.tsx');
const hooks = readCode('lib/overlay-hooks.ts');
const whereCss = readCode('components/venue/WhereField.module.css');
const where = readCode('components/venue/WhereField.tsx');
const coachCss = readCode('app/[orgSlug]/coaches/coaches.module.css');
const tags = readCode('components/coaches/TagSearchCombobox.tsx');
const opponent = readCode('components/coaches/OpponentCombobox.tsx');
const metric = readCode('components/coaches/MetricPickerCombobox.tsx');
const pick = readCode('components/admin/kit/club/PickField.tsx');

/** Every caller of the hook → the stylesheet and rule of the list it places. */
const ROLL: Record<string, [css: string, rule: string]> = {
  'components/accounting/PayeeCombobox.tsx': ['components/accounting/PayeeCombobox.module.css', '.dropdown'],
  // Sponsorships › Offer a deal's Business field (Board Ready Stage 6 Part 2): the payee picker's own list rule.
  'components/admin/kit/club/sponsorships/BusinessPicker.tsx': ['components/accounting/PayeeCombobox.module.css', '.dropdown'],
  // Sponsorships › a deal's place field (search-and-select): the payee picker's own list rule, like the Business field.
  'components/admin/kit/club/sponsorships/PlacePicker.tsx': ['components/accounting/PayeeCombobox.module.css', '.dropdown'],
  // The library-only Venue box (a club event, a permit's block, house league's own time): the one Venue field's list.
  'components/admin/kit/club/events/VenuePicker.tsx': ['components/venue/WhereField.module.css', '.list'],
  'components/accounting/PaymentMethodCombobox.tsx': ['components/accounting/PayeeCombobox.module.css', '.dropdown'],
  'components/venue/WhereField.tsx': ['components/venue/WhereField.module.css', '.list'],
  'components/coaches/TagSearchCombobox.tsx': ['app/[orgSlug]/coaches/coaches.module.css', '.tagComboDropdown'],
  'components/coaches/OpponentCombobox.tsx': ['app/[orgSlug]/coaches/coaches.module.css', '.tagComboDropdown'],
  'app/[orgSlug]/coaches/teams/[teamId]/accounting/expenses/panel.tsx': ['app/[orgSlug]/coaches/coaches.module.css', '.convWhatList'],
  'components/admin/kit/club/PickField.tsx': ['components/admin/kit/club/Permits.module.css', '.pickMenu'],
  'app/[orgSlug]/admin/tournaments/rules/RuleIconField.tsx': ['app/[orgSlug]/admin/tournaments/rules/rules.module.css', '.iconList'],
  'app/[orgSlug]/admin/tournaments/registrations/page.tsx': ['app/[orgSlug]/admin/tournaments/registrations/teams-admin.module.css', '.repLinkPopover'],
  // The shared calendar and time list (Themed Date Picker, 2026-10-25): one panel rule for both.
  'components/shared/DateInput.tsx': ['components/shared/DateInput.module.css', '.panel'],
  'components/shared/TimeInput.tsx': ['components/shared/DateInput.module.css', '.panel'],
};

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(name)) out.push(p.split(path.sep).join('/'));
  }
  return out;
}

describe('a picker’s list hangs over its window (§80)', () => {
  it('every caller of the hook is on the roll, and every list on it is viewport-fixed over its window', () => {
    const callers = ['app', 'components', 'lib'].flatMap(d => sources(d))
      .filter(f => f !== 'lib/overlay-hooks.ts' && /\buseFieldMenu\(/.test(readCode(f)));
    assert.deepEqual(callers.sort(), Object.keys(ROLL).sort(),
      'a new caller joins the roll with its list’s rule — the hook writes a place, and only `position: fixed` makes it one');
    for (const [caller, [sheet, rule]] of Object.entries(ROLL)) {
      const list = cssRule(readCode(sheet), rule);
      assert.match(list, /position: fixed;/, `${caller}: ${rule} is fixed — inside the window's body, its footer covers the list`);
      assert.match(list, /z-index: 500;/, `${caller}: ${rule} sits over everything in its window, the footer included`);
      assert.match(list, /overscroll-behavior: contain;/, `${caller}: a flick at the list’s end stays in the list`);
      assert.doesNotMatch(list, /max-height/, `${caller}: the hook measures the height; a fixed ceiling fights it`);
    }
  });

  it('the multi-pick field places its list while it is open, on the list it renders', () => {
    assert.match(pick, /useFieldMenu\(open, wrap, menu,/, 'measured from the field, placed exactly while the list is mounted');
    assert.match(pick, /\{open && \(\s*<div className=\{`\$\{own\.pickMenu\}[^\n]*ref=\{menu\}/, 'the list carries the ref the hook places');
  });

  it('the shared list is viewport-fixed over its window, never absolute', () => {
    const dropdown = cssRule(css, '.dropdown');
    assert.match(dropdown, /position: fixed;/, 'fixed — a window’s scroll box cannot clip it');
    assert.doesNotMatch(dropdown, /position: absolute;/, 'absolute is what the window’s footer cut off');
    assert.doesNotMatch(dropdown, /top: calc\(100%/, 'placement is measured, not hung from the field');
    assert.match(dropdown, /z-index: 500;/, 'over everything inside its own window — the footer included');
  });

  for (const [who, src] of [['payee', payee], ['payment method', method]] as const) {
    it(`the ${who} picker places its list with the shared hook`, () => {
      assert.match(src, /import \{[^}]*useFieldMenu[^}]*\} from '@\/lib\/overlay-hooks';/);
      assert.match(src, /useFieldMenu\([^)]*containerRef, menuRef,/, 'measured from the field, written onto the list');
      assert.match(src, /useFieldMenu\(listShown,/, 'placed exactly while the list is mounted');
      assert.match(src, /\{listShown && \(\s*<div className=\{styles\.dropdown\} ref=\{menuRef\}>/, 'the list carries the ref the hook places');
    });
  }

  it('the venue field’s list hangs over its window with the same hook, and keeps no guess of its own', () => {
    const list = cssRule(whereCss, '.list');
    assert.match(list, /position: fixed;/, 'fixed — the window’s scroll box cut the flipped list off at its top');
    assert.doesNotMatch(list, /position: absolute;|top: calc\(100%/, 'placement is measured, not hung from the field');
    assert.match(list, /z-index: 500;/, 'over everything inside its own window — the footer included');
    assert.match(list, /overscroll-behavior: contain;/);
    assert.doesNotMatch(whereCss, /\.listUp\b/, 'the hook decides above or below; no second flip rule');
    assert.match(where, /import \{[^}]*useFieldMenu[^}]*\} from '@\/lib\/overlay-hooks';/);
    assert.match(where, /useFieldMenu\(listShown, inputRef, listRef,/, 'measured from the field, written onto the list, placed while mounted');
    assert.match(where, /\{listShown && \(\s*<div id=\{`\$\{venueId\}-list`\} ref=\{listRef\}/, 'the list carries the ref the hook places');
    assert.doesNotMatch(where, /dropUp|getBoundingClientRect/, 'its own room-guess (270px of room for a 300px list) is gone');
  });

  it('the tag and opponent lists hang over their window with the same hook; the add-a-test list is the ruled exception', () => {
    const list = cssRule(coachCss, '.tagComboDropdown');
    assert.match(list, /position: fixed;/, 'fixed — the guess it replaced still cut the list off where neither side had room');
    assert.doesNotMatch(list, /position: absolute;|top: calc\(100%|max-height/, 'placement and height are measured, not hung from the field');
    assert.match(list, /z-index: 500;/, 'over everything inside its own window — the footer included');
    assert.match(list, /overscroll-behavior: contain;/);
    assert.doesNotMatch(coachCss, /\.tagComboDropdownUp\b/, 'the hook decides above or below; no second flip rule');
    for (const [who, src, shown] of [['tag', tags, 'listShown'], ['opponent', opponent, 'showList']] as const) {
      assert.match(src, /import \{[^}]*useFieldMenu[^}]*\} from '@\/lib\/overlay-hooks';/, `${who}: imports the hook`);
      assert.match(src, new RegExp(`useFieldMenu\\(${shown}, inputRef, listRef,`), `${who}: placed exactly while its list is mounted`);
      assert.match(src, new RegExp(`\\{${shown} && \\(\\s*<div ref=\\{listRef\\} className=\\{styles\\.tagComboDropdown\\}>`), `${who}: the list carries the ref`);
      assert.doesNotMatch(src, /dropUp|getBoundingClientRect/, `${who}: its own room-guess is gone`);
    }
    // ⚖ C11 (2026-09-15): always below, inside the session sheet's pane, which scrolls to hold it.
    assert.match(cssRule(coachCss, '.tagComboDropdownInPane'), /position: absolute;/);
    assert.match(metric, /styles\.tagComboDropdown\} \$\{styles\.tagComboDropdownInPane\}/, 'the add-a-test list keeps its pane');
    assert.doesNotMatch(metric, /useFieldMenu/);
  });

  it('the team record’s rep-team picker hangs over its window too — wider than its button, and only its LIST scrolls', () => {
    const teamsPage = readCode('app/[orgSlug]/admin/tournaments/registrations/page.tsx');
    const teamsCss = readCode('app/[orgSlug]/admin/tournaments/registrations/teams-admin.module.css');
    const pop = cssRule(teamsCss, '.repLinkPopover');
    assert.doesNotMatch(pop, /top: calc\(100%/, 'placement is measured, not hung from the button');
    assert.match(pop, /overflow: hidden;/, 'the panel never scrolls itself — a second scrollbar hid its search');
    assert.match(cssRule(teamsCss, '.repLinkList'), /overflow-y: auto;/, 'the list is the one thing that scrolls');
    assert.match(teamsPage, /useFieldMenu\(repLinkPickerId !== null, repLinkWrapRef, repLinkPopRef, [^\n]*\{ width: 320, align: 'end' \}\)/, 'placed from its button while open, at its own width');
    assert.match(teamsPage, /className=\{styles\.repLinkPopover\} ref=\{repLinkPopRef\}/, 'the panel carries the ref the hook places');
    assert.doesNotMatch(teamsPage, /useAnchoredMenu/, 'that hook re-measures the panel it has already capped, so it resizes as the page scrolls');
  });

  it('the hook flips above the field, follows a scroll, and lets the list scroll itself', () => {
    const body = hooks.slice(hooks.indexOf('export function useFieldMenu('));
    assert.match(body, /const tallest = shape\?\.height \?\? FIELD_MENU_MAX;/, 'a list is as tall as the ceiling; only a panel that says its own height (the calendar) is taller');
    assert.match(body, /const up = below < Math\.min\(tallest, above\);/, 'opens above when there is genuinely more room there');
    assert.match(body, /window\.visualViewport/, 'room is what a phone can SEE above its keyboard');
    assert.match(body, /addEventListener\('scroll', schedule, true\)/, 'a scroll re-places it — capture, so the window’s own body counts');
    assert.match(body, /menuRef\.current\?\.contains\(t\)\) return;/, 'the list’s own scroll is someone reading it');
  });

  it('it closes only once its field has left the box that scrolls it, and never strands its first rows', () => {
    const body = hooks.slice(hooks.indexOf('export function useFieldMenu('));
    assert.match(body, /const b = box \? box\.getBoundingClientRect\(\) : \{ top: 0, bottom: layoutHeight \};/,
      'the window’s scroll box, or the LAYOUT viewport (a phone’s keyboard covers the visual one before it pans)');
    assert.match(body, /if \(r\.bottom <= b\.top \|\| r\.top >= b\.bottom\) \{ onLostRef\.current\(\); return; \}/,
      'lost only when the field is wholly outside its boundary');
    assert.equal(body.match(/onLostRef\.current\(\)/g)?.length, 1, 'that check is the ONLY way the hook gives the list up — a scroll alone never closes it');
    assert.match(body, /const floor = up \? Math\.min\(FIELD_MENU_MIN, Math\.max\(0, above\)\) : FIELD_MENU_MIN;/,
      'an upward list is never taller than the room above the field');
    assert.match(cssRule(css, '.dropdown'), /overscroll-behavior: contain;/, 'a flick at the list’s end stays in the list');
  });
});
