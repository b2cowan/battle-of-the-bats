import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  ACCOUNT_LINK_VERDICTS,
  CLASSIFIED_LINKS,
  END_STATE_LINKS,
  AUTH_SCHEMA_LINKS,
  KEEP_AS_WHO_LINKS,
  NO_KEY_PERSON_COLUMNS,
  NOT_A_PERSON,
  PERSON_COLUMN_SHAPE,
  SCRUB_COPIES,
  STATUS_AT_CLOSE,
  SUSPENDED_TABLES,
  linksWithVerdict,
  wipeEndState,
  type CloseVerdict,
  type LinkKey,
} from '../../lib/account-close-plan.ts';
import { ACCOUNT_GUARDED_LINKS, ACCOUNT_RECORD_LINKS } from '../../lib/member-account-keep.ts';

/**
 * Close my account, Stage 1 (CLOSE_MY_ACCOUNT_PLAN.md §5, §10 tests 1 and 2): every link from an account to the rest of the
 * database has one decided fate, and a new one fails the build until somebody decides it.
 */

type Constraint = { table_name: string; column_name: string; constraint_type: string; foreign_table: string | null; delete_rule: string | null };
type Column = { table_name: string; column_name: string; data_type: string; udt_name: string };
const snapshot = <T>(name: string): T[] =>
  JSON.parse(readFileSync(new URL(`../../docs/agents/db/schema-snapshots/${name}`, import.meta.url), 'utf8')) as T[];

const foreignKeys = (env: 'dev' | 'prod') => snapshot<Constraint>(`schema-dump-constraints-${env}.json`).filter(r => r.constraint_type === 'FOREIGN KEY');
// The snapshots leave foreign_table null for a target outside `public`; every such key is to auth.users (read live on dev
// 2026-12-14: 251 to auth.users, 0 to anything else).
const accountLinks = (env: 'dev' | 'prod') => new Map(foreignKeys(env)
  .filter(r => r.foreign_table === null).map(r => [`${r.table_name}.${r.column_name}` as LinkKey, r.delete_rule]));
const sorted = (xs: Iterable<string>) => [...xs].sort();

describe('every foreign key to an account has one verdict for closing (§10 test 1)', () => {
  const dev = accountLinks('dev');

  it('dev: every link is classified, and nothing that no longer exists is', () => {
    assert.ok(dev.size > 200, 'the dev snapshot looks empty: the check below would pass vacuously');
    const classified = new Set(Object.keys(ACCOUNT_LINK_VERDICTS));
    assert.deepEqual(sorted([...dev.keys()].filter(k => !classified.has(k))), [], 'new links to classify in lib/account-close-plan.ts');
    assert.deepEqual(sorted([...classified].filter(k => !dev.has(k as LinkKey))), [], 'verdicts for links that no longer exist');
  });

  it('prod: every link it has is classified', () => {
    const prod = accountLinks('prod');
    assert.ok(prod.size > 200, 'the prod snapshot looks empty: the check below would pass vacuously');
    const classified = new Set(Object.keys(ACCOUNT_LINK_VERDICTS));
    assert.deepEqual(sorted([...prod.keys()].filter(k => !classified.has(k))), []);
  });

  it('no key is classified twice (a keep-as-who link listed again would be silently overridden)', () => {
    const keep = new Set<string>(KEEP_AS_WHO_LINKS);
    assert.deepEqual(Object.keys(CLASSIFIED_LINKS).filter(k => keep.has(k)), []);
  });

  it('"a record names them" at wipe is keep-as-who plus keeps-account (money records and the season coaching record)', () => {
    assert.deepEqual(END_STATE_LINKS, sorted([...linksWithVerdict('keep-as-who'), ...linksWithVerdict('keeps-account')]));
    for (const k of ['accounting_entries.created_by', 'rep_dues_payments.created_by', 'tournament_team_payments.created_by', 'rep_team_coaches.user_id']) {
      assert.ok(END_STATE_LINKS.includes(k as LinkKey), k);
    }
  });

  it('keep-as-who is exactly the record links Remove member already keeps an account for (reused, §6.4 ruled C)', () => {
    const blocking = [...dev].filter(([, rule]) => rule === 'NO ACTION' || rule === 'RESTRICT').map(([k]) => k);
    const guarded = ACCOUNT_GUARDED_LINKS.map(([t, c]) => `${t}.${c}`);
    assert.deepEqual(linksWithVerdict('keep-as-who'), sorted([...blocking, ...guarded]));
    assert.deepEqual(sorted(KEEP_AS_WHO_LINKS), sorted([...ACCOUNT_RECORD_LINKS, ...ACCOUNT_GUARDED_LINKS].map(([t, c]) => `${t}.${c}`)));
  });

  it('each verdict agrees with what the database does on a delete today', () => {
    // What a verdict needs from the key's ON DELETE rule. A rule change on a classified key is a decision to re-make.
    const rules: Record<CloseVerdict, ReadonlyArray<string>> = {
      'sign-in': ['CASCADE'],
      'suspend-then-delete': ['CASCADE', 'SET NULL'], // family_links.user_id is SET NULL: the engine deletes it, never blanks it
      'delete-at-close': ['CASCADE'],
      'delete-at-wipe': ['CASCADE'],
      scrub: ['SET NULL'],
      'keep-as-who': ['NO ACTION', 'SET NULL'], // SET NULL only for the guard-refused four
      'keeps-account': ['SET NULL', 'CASCADE'], // the database lets go; closing keeps the account so the record keeps its name
      'legal-record': ['SET NULL'],
      'owner-seat': ['SET NULL'],
      blank: ['SET NULL'],
      'goes-with-account': ['CASCADE'],
    };
    for (const [env, links] of [['prod', accountLinks('prod')]] as const) {
      const off = [...links].filter(([k, rule]) => ACCOUNT_LINK_VERDICTS[k] && !rules[ACCOUNT_LINK_VERDICTS[k]].includes(rule ?? '')).map(([k]) => k);
      assert.deepEqual(off, [], env);
    }
    const wrong = [...dev].filter(([k, rule]) => !rules[ACCOUNT_LINK_VERDICTS[k]].includes(rule ?? '')).map(([k, rule]) => `${k} (${rule} → ${ACCOUNT_LINK_VERDICTS[k]})`);
    assert.deepEqual(wrong, []);
    const setNullKeeps = linksWithVerdict('keep-as-who').filter(k => dev.get(k) === 'SET NULL');
    assert.deepEqual(setNullKeeps, sorted(ACCOUNT_GUARDED_LINKS.map(([t, c]) => `${t}.${c}`)));
    assert.deepEqual(linksWithVerdict('suspend-then-delete').filter(k => dev.get(k) === 'SET NULL'), ['family_links.user_id']);
  });

  // A census marker, not a guard: the auth schema is outside the snapshots, so a new auth link is found only by re-reading it.
  it('the sign-in service\'s own links, as read on dev 2026-12-14 (261 = 251 public + 10 auth at the census)', () => {
    assert.equal(Object.keys(AUTH_SCHEMA_LINKS).length, 10);
    assert.ok(Object.keys(AUTH_SCHEMA_LINKS).every(k => k.startsWith('auth.')));
  });
});

describe('a seat a close suspends is restored from the snapshot, then deleted at wipe', () => {
  const columns = snapshot<Column>('schema-dump-columns-dev.json');
  it('the suspend-then-delete links are exactly the tables the snapshot names', () => {
    assert.deepEqual(linksWithVerdict('suspend-then-delete'), sorted(SUSPENDED_TABLES.map(t => `${t}.user_id`)));
  });
  it('each has a status column to flip (the statuses already exist in their checks, plan §7)', () => {
    for (const t of SUSPENDED_TABLES) assert.ok(columns.some(c => c.table_name === t && c.column_name === 'status'), t);
    assert.deepEqual(STATUS_AT_CLOSE, {
      organization_members: 'suspended', rep_team_staff_memberships: 'revoked', basic_coach_team_users: 'removed',
      family_links: 'revoked', chat_room_members: 'removed',
    });
  });
});

describe('a person-shaped column with no foreign key is decided too (§10 test 2)', () => {
  const columns = snapshot<Column>('schema-dump-columns-dev.json');
  const keyed = new Set(foreignKeys('dev').map(r => `${r.table_name}.${r.column_name}`));
  const uuidish = (c: Column) => c.data_type === 'uuid' || c.udt_name === '_uuid';

  it('every unkeyed uuid column shaped like a person is listed (or named as not a person)', () => {
    const listed = new Set<string>([...Object.keys(NO_KEY_PERSON_COLUMNS), ...NOT_A_PERSON]);
    const found = columns.filter(c => uuidish(c) && PERSON_COLUMN_SHAPE.test(c.column_name))
      .map(c => `${c.table_name}.${c.column_name}`).filter(k => !keyed.has(k) && !listed.has(k));
    assert.deepEqual(sorted(found), [], 'new unkeyed person columns to decide in NO_KEY_PERSON_COLUMNS');
  });

  it('every listed column still exists on dev as an unkeyed uuid', () => {
    const live = new Set(columns.filter(uuidish).map(c => `${c.table_name}.${c.column_name}`));
    const gone = [...Object.keys(NO_KEY_PERSON_COLUMNS), ...NOT_A_PERSON].filter(k => !live.has(k) || keyed.has(k));
    assert.deepEqual(gone, []);
  });
});

describe('the contact-detail copies a wipe clears', () => {
  const columns = new Set(snapshot<Column>('schema-dump-columns-dev.json').map(c => `${c.table_name}.${c.column_name}`));
  it('every scrubbed column exists, and its row is found by a link this file classifies', () => {
    for (const s of SCRUB_COPIES) {
      for (const c of [...s.columns, s.byColumn]) assert.ok(columns.has(`${s.table}.${c}`), `${s.table}.${c}`);
      const by = `${s.table}.${s.byColumn}` as LinkKey;
      assert.ok(ACCOUNT_LINK_VERDICTS[by] || NO_KEY_PERSON_COLUMNS[by], by);
    }
  });
  it('every scrub verdict has its copies listed', () => {
    const covered = new Set(SCRUB_COPIES.map(s => `${s.table}.${s.byColumn}`));
    assert.deepEqual(linksWithVerdict('scrub').filter(k => !covered.has(k)), []);
  });
  // Stage 2: a NOT NULL copy cannot be cleared to null (the wipe would fail on it every night): `required` names exactly
  // those columns, an email taking the account's placeholder address and a name ''.
  // Nullable in the database, but a CHECK keeps it filled for every row the wipe touches: an adult's People address (mig 670 lets
  // a person under 18 have none, and a teen never has an account, so the wipe never reaches one). It keeps its placeholder.
  const CHECK_REQUIRED = new Set(['club_helpers.email']);
  it('`required` names exactly the NOT NULL copies, in dev and prod', () => {
    for (const env of ['dev', 'prod'] as const) {
      const envColumns = snapshot<Column & { is_nullable: string }>(`schema-dump-columns-${env}.json`);
      const present = new Set(envColumns.map(c => `${c.table_name}.${c.column_name}`));
      const notNull = new Set(envColumns.filter(c => c.is_nullable === 'NO').map(c => `${c.table_name}.${c.column_name}`));
      for (const s of SCRUB_COPIES) {
        for (const c of s.columns) {
          const key = `${s.table}.${c}`;
          if (!present.has(key)) continue; // a table not on this environment yet (a dev-only migration)
          assert.equal(!!s.required?.[c], notNull.has(key) || CHECK_REQUIRED.has(key), `${env}: ${key} ${notNull.has(key) ? 'is NOT NULL: add it to required' : 'is nullable: clear it to null'}`);
          if (s.required?.[c] === 'placeholder') assert.match(c, /email/, `${key}: only an email takes the placeholder address`);
        }
      }
    }
  });
});

describe('the end state at wipe (§6.4, ruled C)', () => {
  it('an account a record names is never deleted', () => assert.equal(wipeEndState(true), 'kept_as_who'));
  it('an account nothing names is deleted', () => assert.equal(wipeEndState(false), 'deleted'));
});

describe('the closure record holds no contact detail (mig 645)', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/645_a_person_can_close_their_account.sql', import.meta.url), 'utf8');
  const body = /CREATE TABLE IF NOT EXISTS public\.account_closures \(([\s\S]*?)\n\);\s*\n/.exec(sql)?.[1] ?? '';
  it('the table has no email, name or phone column and no foreign key on user_id', () => {
    assert.match(body, /\buser_id\s+uuid\s+NOT NULL\s*,/);
    assert.doesNotMatch(body, /\b\w*(email|name|phone|address)\w*\s+(text|citext|varchar|character|char|jsonb)/i);
    assert.doesNotMatch(body, /REFERENCES\s+auth\.users/i);
  });
  it('service role only: RLS on, nothing for anon or authenticated', () => {
    assert.match(sql, /ALTER TABLE public\.account_closures ENABLE ROW LEVEL SECURITY;/);
    assert.match(sql, /REVOKE ALL ON public\.account_closures FROM anon, authenticated;/);
    assert.doesNotMatch(sql, /GRANT[^;]*account_closures[^;]*TO[^;]*(anon|authenticated)/i);
  });
  it('one open close per person', () => assert.match(sql, /UNIQUE INDEX IF NOT EXISTS account_closures_one_open ON public\.account_closures \(user_id\) WHERE state = 'closed'/));
});

describe('the classification stays pure (the four table guards exempt it as data, so it must never read)', () => {
  const code = readFileSync(new URL('../../lib/account-close-plan.ts', import.meta.url), 'utf8');
  it('imports only the member-removal lists, and calls no database', () => {
    assert.deepEqual([...code.matchAll(/^import[^;]*from '([^']+)'/gm)].map(m => m[1]), ['./member-account-keep.ts']);
    assert.doesNotMatch(code, /\.from\(|\.rpc\(|supabase/i);
  });
});
