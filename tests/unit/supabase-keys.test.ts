import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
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
  it('every script that can write production asks first, however the command is typed', () => {
    const ask: string[] = JSON.parse(readFileSync('.claude/settings.json', 'utf8')).permissions.ask;
    // The host's documented rule: `*` matches any text, the rest is literal, and the whole command must match.
    const asks = (shell: string, cmd: string) => ask.filter((r) => r.startsWith(`${shell}(`)).some((r) => new RegExp(
      `^${r.slice(shell.length + 1, -1).split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[\\s\\S]*')}$`,
    ).test(cmd));
    const spellings = (file: string, flag: string) => [
      `node scripts/${file} ${flag}`,
      `node ./scripts/${file} ${flag}`,
      `node scripts\\${file} ${flag}`,
      `node "scripts/${file}" ${flag}`,
      `node --env-file=.env.local scripts/${file} ${flag}`,
      `./scripts/${file} ${flag}`,
      `powershell -Command "node scripts/${file} ${flag}"`,
    ];
    const cases: [string, string[], string][] = [
      ['apply-migration-api', ['--prod', '--production', '--env=prod', '--env prod', '--target prod', '--target=prod'], 'supabase/migrations/600_x.sql'],
      ...['backfill-card-on-file', 'backfill-org-logo-aspect', 'backfill-team-crest-aspect', 'resave-org-images', 'set-team-plan-gating']
        .map((n): [string, string[], string] => [n, ['--prod'], '--apply']),
    ];
    for (const shell of ['Bash', 'PowerShell']) {
      for (const [name, flags, devArgs] of cases) {
        for (const flag of flags) for (const cmd of spellings(`${name}.mjs`, `${devArgs} ${flag}`)) assert.ok(asks(shell, cmd), `${shell}: ${cmd}`);
        assert.ok(!asks(shell, `node scripts/${name}.mjs ${devArgs}`), `${shell}: a dev run of ${name} does not ask`);
      }
    }
  });
  it('the database structure snapshot reads value rules in a way a read-only key can see', () => {
    assert.doesNotMatch(readFileSync('scripts/refresh-db-snapshots.mjs', 'utf8'), /(FROM|JOIN) information_schema\.(check_constraints|table_constraints)/);
  });
  it('the write key file is never committed, and the keys check is wired and watched', () => {
    assert.match(readFileSync('.gitignore', 'utf8'), /^\.env\*$/m);
    assert.equal(JSON.parse(readFileSync('package.json', 'utf8')).scripts['check:keys'], 'node scripts/check-keys.mjs');
    const watch = readFileSync('scripts/check-agent-automation.mjs', 'utf8');
    assert.ok(watch.includes("'scripts/lib/supabase-keys.mjs'"));
    assert.ok(watch.includes("'scripts/check-keys.mjs'"));
  });
});

describe('the keys check cannot pass by mistake (against a stand-in host, no network)', () => {
  // A healthy host: each key answers on its own database only, and the read key is read-only with no secrets.
  const host = `
    const over = JSON.parse(process.env.S7_HOST);
    globalThis.fetch = async (url, init) => {
      const [, , , ref, ...rest] = new URL(url).pathname.split('/');
      const key = init.headers.Authorization.slice(7);
      const sub = rest.join('/');
      const what = sub === 'api-keys' ? 'keys' : !sub ? 'project' : String(init.body).includes('create temporary') ? 'write' : 'select';
      const own = ref === (key === 'dev-key' ? '${REFS.dev}' : '${REFS.prod}');
      const healthy = !own ? [403, 'no'] : what === 'write' ? [400, 'ERROR: 25006: cannot execute CREATE TABLE in a read-only transaction']
        : what === 'keys' ? [200, '[{"name":"service_role","api_key":"eyJ...hidden"}]'] : [200, '[]'];
      const [status, body] = over[(own ? 'own ' : 'other ') + key + ' ' + what] ?? healthy;
      return new Response(body, { status });
    };`;
  const run = (over: Record<string, [number, string]> = {}) => spawnSync(process.execPath,
    ['--import', `data:text/javascript,${encodeURIComponent(host)}`, 'scripts/check-keys.mjs'], {
      encoding: 'utf8',
      env: { ...process.env, SUPABASE_ACCESS_TOKEN: 'dev-key', SUPABASE_PROD_READ_TOKEN: 'read-key', S7_HOST: JSON.stringify(over) },
    }).stdout;
  const line = (out: string, what: string) => out.split('\n').find((l) => l.includes(`  ${what}  `)) ?? `no line for ${what}\n${out}`;
  const verdict = (what: string, want: 'PASS' | 'FAIL', over?: Record<string, [number, string]>) => {
    const out = run(over);
    assert.match(line(out, what), new RegExp(`^  ${want} `), line(out, what));
    return out;
  };

  it('passes every probe on a healthy split', () => {
    const out = run();
    for (const what of ['dev key works on dev', 'dev key on production', 'production read key reads production',
      'production read key refused a write', 'production read key hides secret keys', 'production read key on dev']) {
      assert.match(line(out, what), /^  PASS /, line(out, what));
    }
  });
  it('an expired dev key is not a pass', () => { verdict('dev key works on dev', 'FAIL', { 'own dev-key select': [401, 'bad token'] }); });
  it('a dev key that can query production fails, even if it cannot read the project', () => {
    verdict('dev key on production', 'FAIL', { 'other dev-key select': [201, '[]'] });
  });
  it('a busy or broken host is not a refused write', () => {
    for (const status of [429, 500, 503]) verdict('production read key refused a write', 'FAIL', { 'own read-key write': [status, 'try later'] });
  });
  it('a write that goes through fails; a permission refusal passes', () => {
    verdict('production read key refused a write', 'FAIL', { 'own read-key write': [201, '[]'] });
    verdict('production read key refused a write', 'PASS', { 'own read-key write': [400, 'ERROR: 42501: permission denied'] });
  });
  it('a read key that reveals a secret key fails, and the key is never printed', () => {
    const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    // Built at run time, so no secret-shaped text sits in the repository.
    for (const secret of [['sb', 'secret', 'x'.repeat(30)].join('_'), [part({ alg: 'HS256' }), part({ role: 'service_role' }), 'sig'].join('.')]) {
      const out = verdict('production read key hides secret keys', 'FAIL', { 'own read-key keys': [200, JSON.stringify([{ api_key: secret }])] });
      assert.ok(!out.includes(secret));
    }
    verdict('production read key hides secret keys', 'PASS', { 'own read-key keys': [403, 'no'] });
    verdict('production read key hides secret keys', 'FAIL', { 'own read-key keys': [500, 'oops'] });
  });
});
