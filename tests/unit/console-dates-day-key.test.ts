import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { consoleDay } from '../../lib/console-dates.ts';
import { tournamentToday } from '../../lib/timezone.ts';

/**
 * Club Website staff take-down cleanup, item 4: `consoleDay` given a bare day key ("2027-01-01") treats it as the day
 * itself. It used to read it as UTC midnight, which is the evening before in Toronto, so a January 1 key took the previous
 * year's decision about whether to print the year. An instant still resolves through the org zone.
 */
const THIS_YEAR = Number(tournamentToday().slice(0, 4));

describe('consoleDay with a day key', () => {
  it('prints a January 1 of this year without the year', () => {
    assert.equal(consoleDay(`${THIS_YEAR}-01-01`), 'Jan 1');
  });

  it('prints a January 1 of next year with the year', () => {
    assert.equal(consoleDay(`${THIS_YEAR + 1}-01-01`), `Jan 1, ${THIS_YEAR + 1}`);
  });

  it('prints a December 31 of last year with the year', () => {
    assert.equal(consoleDay(`${THIS_YEAR - 1}-12-31`), `Dec 31, ${THIS_YEAR - 1}`);
  });

  it('is unchanged for an instant: the Toronto evening before a new year is still the old year', () => {
    // 03:00 UTC on Jan 1 is 22:00 on Dec 31 in Toronto.
    assert.equal(consoleDay(`${THIS_YEAR + 1}-01-01T03:00:00Z`), 'Dec 31');
    assert.equal(consoleDay(`${THIS_YEAR + 1}-01-01T12:00:00Z`), `Jan 1, ${THIS_YEAR + 1}`);
  });

  it('says a dash for nothing', () => {
    assert.equal(consoleDay(null), '—');
    assert.equal(consoleDay(undefined), '—');
  });
});
