/**
 * The club's money windows never run a name and its detail together in one browser option ("Out — the club paid"): an
 * answer with a detail is the two-line `ChoiceField` (owner 2026-10-22, applied to Accounting 2026-12-31).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const DIR = 'components/admin/kit/club/money';
const read = (f: string) => readFileSync(f, 'utf8');

describe('the club money pick-one fields', () => {
  it('no native option joins two facts with a dash or a dot', () => {
    for (const f of readdirSync(DIR).filter(n => n.endsWith('.tsx'))) {
      for (const m of read(`${DIR}/${f}`).matchAll(/<option\b[\s\S]*?<\/option>/g)) {
        assert.doesNotMatch(m[0], / [—·] /, `${f}: ${m[0]}`);
      }
    }
  });
  it('the five fields use it', () => {
    for (const [f, id] of [
      ['AddLedgerWindow', 'id="add-ledger-for"'], ['LedgerWindows', 'id={id} label="Money"'], ['LedgerWindows', 'id={id} label="Status"'],
      ['AllocationWindow', 'id="na-from"'], ['BillWindows', 'id="undo-which"'],
    ]) assert.ok(read(`${DIR}/${f}.tsx`).includes(`<ChoiceField ${id}`), `${f}: ${id}`);
  });
  it('re-picking the chosen answer changes nothing (it would clear a budget word or a typed amount)', () => {
    assert.match(read(`${DIR}/MoneyKit.tsx`), /if \(v !== value\) onChange\(v\);/);
  });
});
