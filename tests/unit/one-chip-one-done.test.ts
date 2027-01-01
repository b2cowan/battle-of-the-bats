/**
 * ONE CHIP, ONE "DONE" (Club seats Stage 5, ask 11, owner 2026-12-30). BUTTON_AND_COLOUR_STANDARD.md §3b.
 * The club had two chips with different greens and two ways of saying a thing worked, one of which put a green tick on
 * failures. These hold the one of each.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { readCode } from './_source-code.ts';

const files = ['app', 'components'].flatMap(root => (readdirSync(root, { recursive: true }) as string[])
  .map(f => `${root}/${f.split('\\').join('/')}`).filter(f => f.endsWith('.tsx')));
const using = (re: RegExp) => files.filter(f => re.test(readFileSync(f, 'utf8')));

describe('one "done"', () => {
  it('only the scorekeeper keeps the brief pill; every other screen uses the shared notice', () => {
    assert.deepEqual(using(/<NoticePill\b/), ['app/[orgSlug]/scorekeeper/page.tsx']);
    assert.ok(using(/<PageNotice\b/).length > 60, 'this check has lost sight of the notices');
  });
  it('a failure is never said with a tick', () => {
    const ticked = files.flatMap(f => [...readFileSync(f, 'utf8').matchAll(/saidDone\(([^;\n]*)/g)]
      .filter(m => /\berror\b|[fF]ailed\b|refus|couldn|wrongState|notSaved/.test(m[1].split(' : ')[0]))
      .map(m => `${f}: ${m[0].slice(0, 100)}`));
    assert.deepEqual(ticked, []);
  });
  it('an Undo pressed later reads the club schedule as it is then, not as it was when the notice was made', () => {
    const page = readCode('app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx');
    assert.match(page, /run: \(\) => void undoNow\.current\(back\)/);
    assert.match(page, /useEffect\(\(\) => \{ undoNow\.current = undo; \}\);/);
  });
});

describe('one chip', () => {
  it('the club kit draws no chip of its own: RepChip is the chip', () => {
    assert.doesNotMatch(readCode('components/admin/kit/club/ClubKit.module.css'), /\.chip(Good|Warn)?\b/);
    assert.deepEqual(using(/\bck\.chip/), []);
  });
});
