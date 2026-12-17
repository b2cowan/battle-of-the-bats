import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { REFS, envOf, isSet, keyFor } from '../../scripts/lib/supabase-keys.mjs';

/**
 * ONE KEY PER DATABASE (Release process hardening, Stage 7, owner "build it now" 2026-12-17). Until then one
 * account-wide key reached both databases and a script's own --prod flag was all that kept it off production.
 */
const NAMES = ['SUPABASE_ACCESS_TOKEN', 'SUPABASE_PROD_READ_TOKEN', 'SUPABASE_PROD_WRITE_TOKEN'];
const saved = Object.fromEntries(NAMES.map((n) => [n, process.env[n]]));
afterEach(() => { for (const n of NAMES) { if (saved[n] === undefined) delete process.env[n]; else process.env[n] = saved[n]; } });

describe('each database has its own key', () => {
  it('dev reads the dev key, production the read key, a production change the write key', () => {
    process.env.SUPABASE_ACCESS_TOKEN = 'dev-key';
    process.env.SUPABASE_PROD_READ_TOKEN = 'prod-read-key';
    process.env.SUPABASE_PROD_WRITE_TOKEN = 'prod-write-key';
    assert.equal(keyFor('dev'), 'dev-key');
    assert.equal(keyFor('dev', { write: true }), 'dev-key');
    assert.equal(keyFor('prod'), 'prod-read-key');
    assert.equal(keyFor('prod', { write: true }), 'prod-write-key');
  });
  it('a project ref picks the same key as its name', () => {
    process.env.SUPABASE_ACCESS_TOKEN = 'dev-key';
    process.env.SUPABASE_PROD_READ_TOKEN = 'prod-read-key';
    assert.equal(keyFor(REFS.prod), 'prod-read-key');
    assert.equal(keyFor(REFS.dev), 'dev-key');
    assert.equal(envOf(REFS.prod), 'prod');
  });
  it('an unknown database is refused', () => {
    assert.throws(() => keyFor('somewhere-else'), /unknown database/);
  });
  it('says whether a key is set without returning it', () => {
    process.env.SUPABASE_PROD_READ_TOKEN = 'prod-read-key';
    assert.equal(isSet('SUPABASE_PROD_READ_TOKEN'), true);
  });
});

describe('wired where the stage says', () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith('.mjs') ? [p] : [];
  });
  it('every script that can reach production through the admin API takes its key from the key-picker', () => {
    const missing = files('scripts').filter((f) => {
      const src = readFileSync(f, 'utf8');
      return src.includes('api.supabase.com') && /qcttcboqysynwcdyghil|REFS\.prod|PROJECTS\[/.test(src) && !src.includes('supabase-keys');
    });
    assert.deepEqual(missing, [], 'a script that reaches production must use scripts/lib/supabase-keys.mjs');
  });
  it('a production change asks for the write key', () => {
    for (const f of ['apply-migration-api', 'set-team-plan-gating']) {
      assert.match(readFileSync(`scripts/${f}.mjs`, 'utf8'), /keyFor\([^)]*\{ write: true \}\)/, f);
    }
    assert.match(readFileSync('scripts/backfill-card-on-file.mjs', 'utf8'), /keyFor\(target, \{ write: apply \}\)/);
  });
  it('every script that can write production asks first', () => {
    const ask: string[] = JSON.parse(readFileSync('.claude/settings.json', 'utf8')).permissions.ask;
    for (const f of ['apply-migration-api', 'backfill-card-on-file', 'backfill-org-logo-aspect', 'backfill-team-crest-aspect', 'resave-org-images', 'set-team-plan-gating']) {
      assert.ok(ask.includes(`Bash(node scripts/${f}.mjs *--prod*)`), f);
      assert.ok(ask.includes(`PowerShell(node scripts/${f}.mjs *--prod*)`), f);
    }
  });
  it('the write key file is never committed, and the keys check is wired and watched', () => {
    assert.match(readFileSync('.gitignore', 'utf8'), /^\.env\*$/m);
    assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).scripts['check:keys'], 'node scripts/check-keys.mjs');
    const watch = readFileSync('scripts/check-agent-automation.mjs', 'utf8');
    assert.ok(watch.includes("'scripts/lib/supabase-keys.mjs'"));
    assert.ok(watch.includes("'scripts/check-keys.mjs'"));
  });
});
