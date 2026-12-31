/**
 * A dropdown never runs a name and its detail together in one browser option ("Out — the club paid", "Monthly · $39"): an
 * answer with a detail is the two-line list, `ChoiceField` in the club kit or `SublinedChoice` (owner 2026-10-22; Accounting,
 * then everywhere a customer goes, 2026-12-31). Platform admin is our own console and isn't held.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readSource } from './_source-code.ts';

describe('two-line dropdowns', () => {
  it('no native option joins a name and its detail with a dash or a dot', () => {
    const found: string[] = [];
    for (const raw of [...filesUnder('app', '.tsx'), ...filesUnder('components', '.tsx')]) {
      const f = raw.replace(/\\/g, '/');
      if (f.includes('platform-admin')) continue;
      const code = readSource(raw).replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of code.matchAll(/<option\b[\s\S]*?<\/option>/g)) {
        if (/[^\s'"`>] (?:—|·) [^\s]|['`] (?:—|·) /.test(m[0])) found.push(`${f}: ${m[0].replace(/\s+/g, ' ')}`);
      }
    }
    assert.deepEqual(found, []);
  });
  it('re-picking the chosen answer changes nothing (it would clear a budget word or a typed amount)', () => {
    assert.match(readSource('components/admin/kit/club/ChoiceField.tsx'), /if \(v !== value\) onChange\(v\);/);
  });
});
