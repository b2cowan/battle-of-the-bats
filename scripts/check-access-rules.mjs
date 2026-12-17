/**
 * check-access-rules.mjs — ACCESS RULES STAY ON EVERY TABLE (Release process hardening, Stage 3, owner yes 2026-12-16).
 *
 * Fails when (owner ruling 2026-12-16, "All three"):
 *   1. a table's access rules (row-level security) are SWITCHED OFF, on either database;
 *   2. a rule is ADDED, REMOVED or CHANGED without being accepted on purpose in scripts/.access-rules-accepted.json;
 *   3. dev and production differ (the parity check carries the dev-vs-prod comparison of each rule; this check holds
 *      each database to the one accepted list).
 * The reasoning and the 2026-12-16 measurement are in scripts/lib/access-rules-core.mjs.
 *
 *   node scripts/check-access-rules.mjs                      AUTHORING (verify:changed): offline, the committed
 *                                                            snapshots. Rules off anywhere fails; DEV must equal the
 *                                                            accepted list. Production lagging is reported, not failed
 *                                                            (a rule change reaches production at the release).
 *   node scripts/check-access-rules.mjs --live=prod          RELEASE GATE / DAILY READ: reads the database itself
 *   node scripts/check-access-rules.mjs --live=prod --against=origin/master
 *                                                            hold production to the list as of a git ref (the daily
 *                                                            read: production should hold what production's code accepted)
 *   node scripts/check-access-rules.mjs --accept             write the accepted list from the DEV snapshot, and print
 *                                                            what it accepts. The decision point: the diff of the list is
 *                                                            what a reviewer reads.
 *   --json                                                   machine output only
 *
 * Reads schema only (pg_policies, pg_class), never a row. A live read needs that database's key in .env.local (the dev
 * key, or the production READ key: scripts/lib/supabase-keys.mjs).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POLICIES_SQL, RLS_STATE_SQL, diffPolicies, judgeDatabase, toAccepted } from './lib/access-rules-core.mjs';
import { keyFor } from './lib/supabase-keys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SNAP = path.join(ROOT, 'docs/agents/db/schema-snapshots');
const ACCEPTED_REL = 'scripts/.access-rules-accepted.json';
const ACCEPTED = path.join(ROOT, ACCEPTED_REL);
const PROJECTS = { dev: 'npgnrxaitgbtbtvvykto', prod: 'qcttcboqysynwcdyghil' };

const argv = process.argv.slice(2);
const liveArg = argv.find((a) => a.startsWith('--live='));
const live = liveArg === undefined ? null : liveArg.slice(7);
const against = argv.find((a) => a.startsWith('--against='))?.slice(10) ?? null;
const acceptMode = argv.includes('--accept');
const jsonMode = argv.includes('--json');
const known = ['--live=', '--against=', '--accept', '--json'];
const unknown = argv.filter((a) => !known.some((k) => a === k || a.startsWith(k)));
if (unknown.length) { console.error(`✖ Unknown flag(s): ${unknown.join(' ')}`); process.exit(2); }
// `--live=` with nothing after it must not fall back to the offline read (review 2026-12-17).
if (live !== null && !PROJECTS[live]) { console.error(`✖ --live must be dev or prod, not "${live}"`); process.exit(2); }

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const snap = (f) => path.join(SNAP, f);

function readAccepted() {
  if (against) {
    const r = spawnSync('git', ['show', `${against}:${ACCEPTED_REL}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error(`cannot read ${ACCEPTED_REL} at ${against}: ${(r.stderr || '').trim().split('\n')[0]}`);
    return JSON.parse(r.stdout).rules ?? {};
  }
  if (!existsSync(ACCEPTED)) throw new Error(`${ACCEPTED_REL} is missing (create it with --accept)`);
  return readJson(ACCEPTED).rules ?? {};
}

function loadEnvFile() {
  const f = path.join(ROOT, '.env.local');
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    if (i > 0 && !t.startsWith('#') && !process.env[t.slice(0, i)]) process.env[t.slice(0, i)] = t.slice(i + 1).trim();
  }
}

async function query(env, sql) {
  // This check reads schema only, and it holds production's key: it sends its two fixed reads and nothing else.
  if (sql !== POLICIES_SQL && sql !== RLS_STATE_SQL) throw new Error('refusing to send anything but the two schema reads');
  loadEnvFile();
  const token = keyFor(env); // one key per database: production is read with its READ key (Release safety Stage 7)
  const r = await fetch(`https://api.supabase.com/v1/projects/${PROJECTS[env]}/database/query`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
    signal: AbortSignal.timeout(60_000),
  });
  const body = await r.text();
  if (!r.ok) throw new Error(`the ${env} database answered ${r.status}: ${body.slice(0, 160)}`);
  return JSON.parse(body);
}

/** The committed snapshot for one env: { rlsRows, policies } (policies null when the snapshot predates Stage 3). */
function fromSnapshot(env) {
  const combined = readJson(snap('schema_dumps.json'));
  const pf = snap(`schema-dump-policies-${env}.json`);
  return { rlsRows: combined?.[env]?.rls ?? [], policies: existsSync(pf) ? readJson(pf) : null };
}

function report(results, extra = []) {
  const ok = results.every((r) => r.ok);
  if (jsonMode) {
    console.log(JSON.stringify({ ok, results: results.map(({ env, ok: o, off, diff, drift, held }) => ({ env, ok: o, held, off, drift, diff })) }, null, 2));
    return ok;
  }
  for (const r of results) {
    if (r.lines.length) console.log(`${r.held ? '✖' : '⚠'} ${r.env}:${r.held ? '' : ' (reported, not failed: production takes a rule change at the release)'}`);
    for (const l of r.lines) console.log(`    ${l}`);
  }
  for (const l of extra) console.log(l);
  const total = results.map((r) => `${r.env} ${r.policyCount ?? '?'} rule(s) on ${r.tableCount} table(s), ${r.off.length} switched off`).join(' · ');
  if (ok) console.log(`✓ Access rules: every table's rules are on, and the rules match the accepted list (${total}).`);
  else {
    console.log(`✖ Access rules: ${results.filter((r) => !r.ok).map((r) => r.env).join(', ')} failed (${total}).`);
    console.log('  A rule change on purpose: apply its migration to dev, refresh the snapshots, then run');
    console.log('  `node scripts/check-access-rules.mjs --accept` and commit the list with the migration.');
    console.log('  A table switched off, or a change nobody made on purpose: that is the finding. Fix the database.');
  }
  return ok;
}

try {
  if (acceptMode) {
    const { policies } = fromSnapshot('dev');
    if (!policies) throw new Error('the dev snapshot has no access rules yet: run `npm run refresh:snapshots` first');
    const before = existsSync(ACCEPTED) ? readJson(ACCEPTED).rules ?? {} : {};
    const d = diffPolicies(policies, before);
    writeFileSync(ACCEPTED, JSON.stringify({
      _readme: [
        'The access rules every database must hold (Release process hardening Stage 3, owner ruling 2026-12-16).',
        'scripts/check-access-rules.mjs fails when a database differs from this list, or when a table has its rules',
        'switched off. Change it only with --accept, in the same commit as the migration that changes a rule: the diff of',
        'this file is the review of what the change lets people read or write.',
      ],
      rules: toAccepted(policies),
    }, null, 2) + '\n');
    console.log(`✓ Accepted ${Object.keys(toAccepted(policies)).length} rule(s) from the dev snapshot into ${ACCEPTED_REL}.`);
    for (const k of d.added) console.log(`    + ${k}`);
    for (const k of d.removed) console.log(`    - ${k}`);
    for (const c of d.changed) console.log(`    ~ ${c.key}`);
    process.exit(0);
  }

  const accepted = readAccepted();
  const results = [];
  if (live) {
    const [rlsRows, policies] = [await query(live, RLS_STATE_SQL), await query(live, POLICIES_SQL)];
    const j = judgeDatabase({ env: live, rlsRows, policies, accepted, held: true });
    results.push({ ...j, env: live, held: true, policyCount: policies?.length, tableCount: rlsRows?.length ?? 0 });
  } else {
    for (const env of ['dev', 'prod']) {
      const { rlsRows, policies } = fromSnapshot(env);
      if (!policies) throw new Error(`the ${env} snapshot has no access rules yet: run \`npm run refresh:snapshots\` and commit it`);
      const held = env === 'dev';
      const j = judgeDatabase({ env, rlsRows, policies, accepted, held });
      results.push({ ...j, env, held, policyCount: policies.length, tableCount: rlsRows.filter((r) => r.kind === 'RLS').length });
    }
  }
  process.exit(report(results) ? 0 : 1);
} catch (e) {
  // "Cannot verify" is a failure, never a pass.
  console.log(`✖ Access rules: cannot verify — ${e.message}`);
  process.exit(1);
}
