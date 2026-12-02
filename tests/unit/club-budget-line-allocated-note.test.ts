import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { rowsExceedAllocated } from '../../lib/club-money-figures.ts';
import { ALLOCATED_BELOW_ROWS_WORD } from '../../lib/club-money-words.ts';

/**
 * Stage 6 call 3 (owner 2026-12-02): the budget line's window says why its allocation rows can add up to more than its
 * Allocated figure — a credit or money the club owes back comes off Allocated, while each row reads as billed. One quiet
 * line under the rows, only when they do.
 */
describe('the line window\'s note under its allocation rows', () => {
  it('shows only when the rows add up to more than Allocated', () => {
    assert.equal(rowsExceedAllocated([{ allocated: 20000 }, { allocated: 7108 }], 24300), true);
    assert.equal(rowsExceedAllocated([{ allocated: 20000 }, { allocated: 4300 }], 24300), false);
    assert.equal(rowsExceedAllocated([], 0), false);
    assert.equal(rowsExceedAllocated([{ allocated: 100 }], null), false);
  });

  it('counts cents, not floats', () => {
    assert.equal(rowsExceedAllocated([{ allocated: 0.1 }, { allocated: 0.2 }], 0.3), false);
    assert.equal(rowsExceedAllocated([{ allocated: 0.1 }, { allocated: 0.21 }], 0.3), true);
  });

  it('says the sentence the owner approved', () => {
    assert.equal(ALLOCATED_BELOW_ROWS_WORD, 'Allocated is less than these rows add up to: it takes off credits and money the club owes back.');
  });

  it('is wired under the rows, behind the same test', () => {
    const src = readFileSync('components/admin/kit/club/money/BudgetWindows.tsx', 'utf8');
    assert.match(src, /rowsExceedAllocated\(line\.allocations, line\.allocated\) && <p className=\{ck\.hint\}>\{ALLOCATED_BELOW_ROWS_WORD\}<\/p>/);
  });
});
