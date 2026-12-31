/**
 * STAFF ON A PHONE, THE FLOOR, SESSION F-B — "Best on a computer" (PHONE_STANDARD.md PH8; owner F1 2026-12-19, its four questions
 * 2026-12-31, all as recommended). One part draws the line, on a phone only, in the 11 places where it is true. The layout check's
 * `best-on-a-computer` rule holds the other half on screen: once on each of those screens at 640 and under, nowhere else.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { readCode, readSource } from './_source-code.ts';

const PART = 'components/shared/BestOnAComputer.tsx';
const MONEY = 'app/[orgSlug]/coaches/teams/[teamId]/accounting';
const SCHEDULE = 'app/[orgSlug]/admin/tournaments/schedule';

/** Every file that puts the line on a screen, and the places it covers. A new one is the owner's call (ruled question 2). */
const PLACES: Record<string, string[]> = {
  'app/[orgSlug]/admin/accounting/budget/page.tsx': ['Club Budget'],
  'app/[orgSlug]/admin/accounting/budget-vs-actual/page.tsx': ['Club Budget vs. Actual'],
  [`${MONEY}/page.tsx`]: ['Coach Budget', 'Coach Budget vs. Actual'],
  'components/admin/kit/club/league/teams/TeamsScreen.tsx': ['House league: Teams & draft'],
  'components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx': ['House league: Generate games'],
  [`${SCHEDULE}/Generator.tsx`]: ['Round-robin generator'],
  [`${SCHEDULE}/PlayoffGenerator.tsx`]: ['Playoff generator'],
  [`${SCHEDULE}/page.tsx`]: ['Bracket editor'],
  'components/admin/tournament/ImportSheet.tsx': ['Import games', 'Import teams'],
};
/** The page headers that draw it in their row of buttons, when a page above asks. */
const HEADERS = ['components/coaches/CoachPageHeader.tsx', 'components/admin/AdminPageHeader.tsx', 'components/admin/tournament/TournamentAdminUI.tsx'];

describe('"Best on a computer"', () => {
  it('is one part: the words, the mark a screen reader skips, nothing to press', () => {
    const code = readCode(PART);
    assert.match(code, /<span>Best on a computer<\/span>/);
    assert.match(code, /<Monitor size=\{13\}[^>]*aria-hidden/);
    assert.match(code, /data-best-on-a-computer=""/);
    assert.doesNotMatch(code, /<a\b|<button|<Link|onClick|role=/);
  });

  it('is the support size, in the quiet ink, and a phone\'s only', () => {
    const css = readCode('components/shared/BestOnAComputer.module.css');
    assert.match(css, /^\s*\.line \{ display: none; \}/);
    assert.equal((css.match(/@media/g) ?? []).length, 1);
    assert.match(css, /@media \(max-width: 640px\) \{\s*\.line \{[^}]*font-size: var\(--type-support\);[^}]*color: var\(--text-secondary\);/);
  });

  it('sits in the 11 places where it is true, and no other file draws it or writes the words', () => {
    assert.equal(Object.values(PLACES).flat().length, 11);
    const found = ['app', 'components'].flatMap((root) => readdirSync(root, { recursive: true, encoding: 'utf8' })
      .map((f) => path.posix.join(root, f.replace(/\\/g, '/'))))
      .filter((f) => f.endsWith('.tsx') && f !== PART && /BestOnAComputer|Best on a computer/i.test(readCode(f)));
    assert.deepEqual(found.sort(), [...Object.keys(PLACES), ...HEADERS].sort());
    for (const f of Object.keys(PLACES)) {
      const drawn = readCode(f).match(/<BestOnAComputer \/>|\bbestOnAComputer=\{/g) ?? [];
      assert.equal(drawn.length, 1, `${f}: once`);
    }
  });

  it('comes with the work: not while Money\'s table, the bracket editor or house league\'s time is still loading', () => {
    for (const f of ['budget/panel.tsx', 'budget-vs-actual/panel.tsx']) {
      assert.match(readCode(`${MONEY}/${f}`), /const tableUp = !ctxLoading && [^;]*!loading && !error/, f);
    }
    assert.match(readCode(`${SCHEDULE}/page.tsx`), /const bracketEditorOpen = editingBracket && !tournamentLoading && !gamesLoading/);
    assert.match(readCode('components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx'), /\(level === 'time' \? time : level === 'drafts' \|\| plan\) && <BestOnAComputer \/>/);
  });

  it('is not said over an empty year or a team with no budget: no table runs off the screen there', () => {
    assert.match(readCode(`${MONEY}/budget/panel.tsx`), /const tableUp = [^;]*!!plan && !trueEmpty;/);
    assert.match(readCode(`${MONEY}/budget-vs-actual/panel.tsx`), /const tableUp = [^;]*data\.effectiveBudget !== 0;/);
    assert.match(readCode('app/[orgSlug]/admin/accounting/budget/page.tsx'), /\{!isEmpty && <BestOnAComputer \/>\}/);
    assert.match(readCode('app/[orgSlug]/admin/accounting/budget-vs-actual/page.tsx'), /\{!empty && <BestOnAComputer \/>\}/);
  });

  it('is held on screen by the layout check', () => {
    assert.match(readSource('scripts/check-layout-invariants.mjs'), /const due = bestOnAComputer && [^;]* && window\.innerWidth <= 640 \? 1 : 0;/);
    const screens = readSource('scripts/layout-screens.mjs');
    for (const id of ['coach-budget', 'coach-budget-vs-actual', 'admin-accounting-budget', 'admin-accounting-bva', 'admin-hl-teams', 'admin-hl-schedule-generate', 'admin-t-teams-import', 'admin-t-schedule-import']) {
      assert.match(screens, new RegExp(`\\{ id: '${id}', bestOnAComputer: true,`), id);
    }
    assert.match(screens, /\/-\(\?:bracket-editor\|generator\|playoff-generator\)\$\/\.test\(id\) \? \{ bestOnAComputer: true \}/);
  });
});
