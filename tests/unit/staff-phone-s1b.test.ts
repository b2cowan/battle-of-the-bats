/**
 * STAFF ON A PHONE, SESSION S1-B — a tablet at the field, and a computer's way to Today (owner rulings 2026-12-24: P3, "one width
 * where the phone's frame starts, for the whole product: 900"; and the session's ask, one Today link in the computer's header, left of
 * Sign out, on all three staff tools).
 *
 * The trap this file holds: one stylesheet carries two widths on purpose. The FRAME (the bars, their tokens, what the header shows, the
 * page's own title) switches at 900; the PAGE'S LAYOUT (the pinned status buckets) switches at 640. A rule that drifts to the other
 * width is silent: a bar with no clearance, or a pinned row on a tablet that has room for it in the page.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode, readSource, stripComments } from './_source-code.ts';

const LAYOUTS = ['app/[orgSlug]/scorekeeper/layout.tsx', 'app/[orgSlug]/check-in/layout.tsx', 'app/[orgSlug]/instructor/layout.tsx'];
const css = stripComments(readSource('components/volunteer/DayOfShell.module.css'));

/** Every rule inside the blocks of one media query, joined. */
function at(sheet: string, query: string): string {
  const open = `@media (${query}) {`;
  let out = '';
  for (let from = sheet.indexOf(open); from >= 0; from = sheet.indexOf(open, from + 1)) {
    let i = from + open.length;
    for (let depth = 1; depth > 0 && i < sheet.length; i++) depth += sheet[i] === '{' ? 1 : sheet[i] === '}' ? -1 : 0;
    out += sheet.slice(from + open.length, i - 1);
  }
  return out;
}

describe('P3: the staff tools\' frame starts at 900, the page\'s layout at 640', () => {
  const frame = at(css, 'max-width: 900px');
  const page = at(css, 'max-width: 640px');

  it('the frame is in the 900 blocks and nowhere in the 640 ones', () => {
    for (const rule of [/--dayof-tabbar-h: 72px/, /--dayof-bar-h: 53px/, /\.deskOnly \{/, /\.identity \{ display: none/, /\[data-dayof-named\]/, /\.tabBar \{/, /\.header \{/]) {
      assert.match(frame, rule);
      assert.doesNotMatch(page, rule);
    }
  });
  it('the pinned buckets and their share of the bottom budget stay at 640', () => {
    for (const rule of [/--dayof-filterbar-h: 58px/, /\.shell\.noBuckets \{ --dayof-filterbar-h: 0px/, /\.filterBar \{/, /\.barBtn \{ min-height: 46px/]) {
      assert.match(page, rule);
      assert.doesNotMatch(frame, rule);
    }
  });
  it('the shell knows no third width', () => {
    const widths = [...css.matchAll(/@media \((m(?:ax|in)-width: \d+px)\)/g)].map(m => m[1]);
    assert.deepEqual([...new Set(widths)].sort(), ['max-width: 640px', 'max-width: 900px', 'min-width: 901px']);
  });
  it('on a phone on its side the Account sheet sets its rows two to a line, so Sign out is never below the fold', () => {
    assert.match(at(css, 'max-width: 900px) and (max-height: 480px'), /\.account \{ display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  });
  it('the scorekeeper\'s Refresh moves with the title it stood beside; its Filters fold stays with the buckets', () => {
    const score = stripComments(readSource('app/[orgSlug]/scorekeeper/scorekeeper.module.css'));
    assert.match(at(score, 'max-width: 900px'), /\.header \{ justify-content: flex-end; \}/);
    assert.match(at(score, 'max-width: 640px'), /\.controlsClosed \{\s*display: none;/);
  });
});

describe('a tablet turned on its side with Account open', () => {
  it('the sheet goes with its bar above 900, where the frame has no look (/review 2026-12-24)', () => {
    assert.match(readCode('components/volunteer/DayOfBottomBars.tsx'), /\{open && isPhoneNav && \(\s*<SheetFrame label="Account"/);
  });
});

describe('a computer\'s way to Today (owner 2026-12-24)', () => {
  it('each header carries the one shared Today link, left of Sign out, only where there is no bottom bar', () => {
    for (const f of LAYOUTS) {
      const doors = readCode(f).slice(readCode(f).indexOf('shell.doors'), readCode(f).indexOf('</header>'));
      assert.match(doors, /<TodaySheetRow className=\{`\$\{shell\.hop\} \$\{shell\.deskOnly\}`\} iconSize=\{15\} \/>\s*<span className=\{shell\.deskOnly\}>\s*<ShellSignOutButton \/>/, f);
    }
  });
});
