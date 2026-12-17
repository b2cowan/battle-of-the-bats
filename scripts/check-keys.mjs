/**
 * check-keys.mjs — `npm run check:keys` (Release process hardening, Stage 7, owner "build it now" 2026-12-17).
 *
 * Proves the one-key-per-database split holds, by asking the host itself (scripts/lib/supabase-keys.mjs has the keys):
 *   1. the DEV key is refused on production;
 *   2. the production READ key reads production (`select 1`);
 *   3. the production READ key is refused a write: it tries `create temporary table …`, which a read-only session
 *      refuses (a temporary table would vanish with the session even if it were made, so the probe leaves nothing);
 *   4. the production READ key is refused on dev;
 *   5. no release write key is lying around (.env.prod-write.local exists only during a release);
 *   6. the changeover fallback to the old account-wide key is off.
 * Exit 0 = every line passed. "Cannot verify" is a failure. Reads no row: `select 1` and project metadata only.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OLD_KEY_FALLBACK, REFS, WRITE_KEY_FILE, isSet, keyFor } from './lib/supabase-keys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lines = [];
const note = (ok, what, detail) => { lines.push(ok); console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${what.padEnd(44)} ${detail}`); };

async function call(key, ref, sql) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}${sql ? '/database/query' : ''}`, {
    method: sql ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    ...(sql ? { body: JSON.stringify({ query: sql }) } : {}),
    signal: AbortSignal.timeout(30_000),
  });
  return { status: r.status, text: (await r.text()).slice(0, 160).replace(/\s+/g, ' ') };
}
const refused = (s) => s === 401 || s === 403 || s === 404;

async function main() {
  console.log('Keys check · one key per database (Release safety Stage 7)\n');
  let dev; let read;
  try { dev = keyFor('dev'); } catch (e) { note(false, 'the dev key', `cannot verify: ${e.message}`); }
  // Never probe with the changeover fallback: that would be the old full-access key trying a write on production.
  if (!isSet('SUPABASE_PROD_READ_TOKEN')) note(false, 'the production read key', 'cannot verify: SUPABASE_PROD_READ_TOKEN is not set in .env.local');
  else try { read = keyFor('prod'); } catch (e) { note(false, 'the production read key', `cannot verify: ${e.message}`); }

  if (dev) {
    const r = await call(dev, REFS.prod);
    note(refused(r.status), 'dev key on production', refused(r.status) ? `refused (${r.status})` : `ANSWERED (${r.status}): the dev key reaches production`);
  }
  if (read) {
    const ok = await call(read, REFS.prod, 'select 1 as ok');
    note(ok.status === 200 || ok.status === 201, 'production read key reads production', `${ok.status}`);
    const w = await call(read, REFS.prod, 'create temporary table stage7_key_check (x int)');
    const blocked = !(w.status === 200 || w.status === 201);
    note(blocked, 'production read key refused a write', blocked ? `refused (${w.status}: ${w.text})` : 'the write WENT THROUGH: the key is not read-only');
    const d = await call(read, REFS.dev);
    note(refused(d.status), 'production read key on dev', refused(d.status) ? `refused (${d.status})` : `ANSWERED (${d.status}): it is not limited to production`);
  }
  const writeFile = existsSync(path.join(ROOT, WRITE_KEY_FILE)) || isSet('SUPABASE_PROD_WRITE_TOKEN');
  note(!writeFile, 'no release write key lying around', writeFile ? `${WRITE_KEY_FILE} (or the environment) still holds one: delete it, and the key in the dashboard` : 'none');
  note(!OLD_KEY_FALLBACK, 'the changeover fallback is off', OLD_KEY_FALLBACK ? 'ON: a missing production key still falls back to the old account-wide key' : 'off');

  const ok = lines.every(Boolean);
  console.log(`\n${ok ? '✓ Keys: each database has its own key, and production reads cannot write.' : `✖ Keys: ${lines.filter((l) => !l).length} line(s) failed.`}`);
  // exitCode, not exit(): on Windows a forced exit while fetch sockets close trips a libuv assertion.
  process.exitCode = ok ? 0 : 1;
}

main().catch((e) => { console.log(`✖ Keys: cannot verify — ${e.message}`); process.exitCode = 1; });
