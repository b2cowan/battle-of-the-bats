/**
 * check-keys.mjs — `npm run check:keys` (Release process hardening, Stage 7, owner "build it now" 2026-12-17).
 *
 * Proves the one-key-per-database split holds, by asking the host itself (scripts/lib/supabase-keys.mjs has the keys):
 *   1. the DEV key works on dev (an expired or mistyped key is refused everywhere, so a refusal alone proves nothing);
 *   2. the DEV key is refused on production;
 *   3. the production READ key reads production (`select 1`);
 *   4. the production READ key is refused a write: it tries `create temporary table …`, which a read-only session
 *      refuses (a temporary table would vanish with the session even if it were made, so the probe leaves nothing).
 *      Only a permission or read-only refusal counts: a busy or broken host is "cannot verify";
 *   5. the production READ key cannot reveal a secret API key (one would write anything);
 *   6. the production READ key is refused on dev;
 *   7. no release write key is lying around (.env.prod-write.local exists only during a release);
 *   8. the changeover fallback to the old account-wide key is off.
 * Exit 0 = every line passed. "Cannot verify" is a failure. Reads no row: `select 1`, project metadata and the list of
 * API keys, whose answer is searched and never printed.
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OLD_KEY_FALLBACK, REFS, WRITE_KEY_FILE, isSet, keyFor } from './lib/supabase-keys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const lines = [];
const note = (ok, what, detail) => { lines.push(ok); console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${what.padEnd(44)} ${detail}`); };

async function call(key, ref, { sql, path: sub = '' } = {}) {
  const r = await fetch(`https://api.supabase.com/v1/projects/${ref}${sql ? '/database/query' : sub}`, {
    method: sql ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    ...(sql ? { body: JSON.stringify({ query: sql }) } : {}),
    signal: AbortSignal.timeout(30_000),
  });
  const body = await r.text();
  return { status: r.status, body, text: body.slice(0, 160).replace(/\s+/g, ' ') };
}
const answered = (s) => s === 200 || s === 201;
const refused = (s) => s === 401 || s === 403 || s === 404;

/** A key for one database must be refused on the other, both for the project and for a query. */
async function refusedOn(what, key, ref, reaches) {
  const got = [(await call(key, ref)).status, (await call(key, ref, { sql: 'select 1 as ok' })).status];
  if (got.some(answered)) note(false, what, `ANSWERED (${got.join(', ')}): ${reaches}`);
  else note(got.every(refused), what, got.every(refused) ? `refused (${got.join(', ')})` : `cannot verify (${got.join(', ')})`);
}

/** A secret or service-role key in full, wherever it sits in the answer. A masked one does not match. */
function holdsSecretKey(body) {
  if (/sb_secret_[A-Za-z0-9_-]{20,}/.test(body)) return true;
  return (body.match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g) ?? []).some((jwt) => {
    try { return JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()).role === 'service_role'; } catch { return true; }
  });
}

async function main() {
  console.log('Keys check · one key per database (Release safety Stage 7)\n');
  let dev; let read;
  try { dev = keyFor('dev'); } catch (e) { note(false, 'the dev key', `cannot verify: ${e.message}`); }
  // Never probe with the changeover fallback: that would be the old full-access key trying a write on production.
  if (!isSet('SUPABASE_PROD_READ_TOKEN')) note(false, 'the production read key', 'cannot verify: SUPABASE_PROD_READ_TOKEN is not set in .env.local');
  else try { read = keyFor('prod'); } catch (e) { note(false, 'the production read key', `cannot verify: ${e.message}`); }

  if (dev) {
    const own = await call(dev, REFS.dev, { sql: 'select 1 as ok' });
    note(answered(own.status), 'dev key works on dev', `${own.status}`);
    await refusedOn('dev key on production', dev, REFS.prod, 'the dev key reaches production');
  }
  if (read) {
    const ok = await call(read, REFS.prod, { sql: 'select 1 as ok' });
    note(answered(ok.status), 'production read key reads production', `${ok.status}`);
    const w = await call(read, REFS.prod, { sql: 'create temporary table stage7_key_check (x int)' });
    const blocked = !answered(w.status) && (w.status === 403 || /read-only transaction|permission denied|\b(25006|42501)\b/i.test(w.body));
    note(blocked, 'production read key refused a write', blocked ? `refused (${w.status}: ${w.text})`
      : answered(w.status) ? 'the write WENT THROUGH: the key is not read-only'
        : `cannot verify: not a read-only or permission refusal (${w.status}: ${w.text})`);
    // The answer can hold the keys themselves: report the status only, never the body.
    const k = await call(read, REFS.prod, { path: '/api-keys?reveal=true' });
    const shut = k.status === 401 || k.status === 403;
    const listed = answered(k.status) && k.body.trimStart().startsWith('[');
    const hidden = shut || (listed && !holdsSecretKey(k.body));
    note(hidden, 'production read key hides secret keys', hidden ? (shut ? `refused (${k.status})` : 'listed with no secret value')
      : listed ? 'REVEALED: untick "API key secrets" on this key (or remove its API keys permission)' : `cannot verify (${k.status})`);
    await refusedOn('production read key on dev', read, REFS.dev, 'it is not limited to production');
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
