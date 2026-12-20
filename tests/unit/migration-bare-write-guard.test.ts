import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readCode, readSource } from './_source-code.ts';

// A database function the app calls over the API may not hold a bare DELETE or UPDATE (one with no WHERE): the API's
// database login preloads `safeupdate`, which refuses it with SQLSTATE 21000. The story is in mig 602's header.
// Migrations before 602 are grandfathered: mig 519 is the proof this check sees the bug.
// A first line of defence, not a parser: any WHERE in the same statement counts, and dynamic SQL inside a string
// (EXECUTE 'delete from x') is not seen. Only dollar-quoted bodies are read.
const FIRST_CHECKED = 602;

/** Every bare DELETE or UPDATE inside a dollar-quoted block (a function or DO body), comments and string literals blanked. */
function bareWrites(sql: string): string[] {
  const found: string[] = [];
  const noComments = sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
  for (const m of noComments.matchAll(/\$(\w*)\$([\s\S]*?)\$\1\$/g)) {
    const body = m[2].replace(/'(?:[^']|'')*'/g, "''");
    for (const stmt of body.split(';')) {
      const del = stmt.search(/\bdelete\s+from\b/i);
      const upd = stmt.search(/(?<!\bdo\s)\bupdate\s+[\w."]+(?:\s+(?:as\s+)?\w+)?\s+set\b/i);
      for (const at of [del, upd]) {
        if (at < 0) continue;
        const tail = stmt.slice(at);
        if (!/\bwhere\b/i.test(tail)) found.push(tail.replace(/\s+/g, ' ').trim().slice(0, 90));
      }
    }
  }
  return found;
}

describe('no bare DELETE or UPDATE in a migration function (safeupdate, SQLSTATE 21000)', () => {
  test('the check sees the bug it was written for: mig 519 held a bare DELETE', () => {
    const found = bareWrites(readSource('supabase/migrations/519_a_reopened_season_keeps_its_answers.sql'));
    assert.ok(found.some(s => /^delete from club_form_retention_due$/i.test(s)), `saw: ${JSON.stringify(found)}`);
  });

  test('it passes a statement with a WHERE, a DELETE ... USING with a WHERE, and an upsert', () => {
    assert.deepEqual(bareWrites(`create function f() returns void as $$ begin
      delete from a where true; update b set x = 1 where id = 2;
      delete from c using d where c.id = d.id;
      insert into e (k) values (1) on conflict (k) do update set k = 2;
      select 1 from t for update; end $$ language plpgsql;`), []);
  });

  test('it refuses a bare one, even with a WHERE word only in a comment or a string', () => {
    assert.equal(bareWrites(`create function f() returns void as $$ begin delete from a; end $$ language plpgsql;`).length, 1);
    assert.equal(bareWrites(`create function f() returns void as $$ begin update a set x = 1; end $$ language plpgsql;`).length, 1);
    assert.equal(bareWrites(`create function f() returns void as $$ begin delete from a; -- where it says\n end $$ language plpgsql;`).length, 1);
    assert.equal(bareWrites(`create function f() returns void as $$ begin update a set x = 'where'; end $$ language plpgsql;`).length, 1);
  });

  test(`every migration from ${FIRST_CHECKED} on is free of one`, () => {
    const bad: string[] = [];
    for (const f of filesUnder('supabase/migrations', '.sql')) {
      if (parseInt(f.split('/').pop()!, 10) < FIRST_CHECKED) continue;
      for (const w of bareWrites(readSource(f))) bad.push(`${f}: ${w}`);
    }
    assert.deepEqual(bad, [], 'add a WHERE (WHERE true if you mean every row)');
  });
});

describe('the sweep route says which step failed', () => {
  test('every step records its own Postgres code, and the audit row carries the list', () => {
    const src = readCode('app/api/platform-admin/club-form-files-sweep/route.ts');
    for (const step of ['waiting-files', 'retention', 'storage-removal', 'held-spot-release', 'event-signup-cleanup', 'unpaid-email-cleanup', 'camp-offer-lapse', 'camp-signup-cleanup']) {
      assert.match(src, new RegExp(`miss\\('${step}', e\\)`), step);
    }
    assert.match(src, /signups, released, unpaidEmails, \.\.\.camps, error, errors \}\);/);
    assert.doesNotMatch(src, /\.message\b/, 'a code only, never a message (a message can carry a value)');
  });
});
