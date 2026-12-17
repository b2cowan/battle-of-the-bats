/**
 * ONE KEY PER DATABASE (Release process hardening, Stage 7, owner "build it now" 2026-12-17).
 *
 * Until Stage 7 one account-wide access token (SUPABASE_ACCESS_TOKEN) reached both databases, and a script's own
 * `--prod` flag was all that kept it off production: six scripts could write production with it and one asked first.
 * The host scopes tokens since 2026-10-06 (per project, read or read-write per permission, an expiry), so each database
 * now has its own key and a production WRITE needs a key that is not on the PC on an ordinary day:
 *
 *   SUPABASE_ACCESS_TOKEN        .env.local            the DEV project only, read-write. The everyday key.
 *   SUPABASE_PROD_READ_TOKEN     .env.local            PRODUCTION only, every permission READ-ONLY (never "API key
 *                                                      secrets"). The host refuses a write made with it, whatever the
 *                                                      script asks: SQL runs read-only.
 *   SUPABASE_PROD_WRITE_TOKEN    .env.prod-write.local PRODUCTION only, read-write, expiring the next day. Created for a
 *                                (or the environment)  release's production database change and deleted after it
 *                                                      (.claude/commands/release.md). Absent on an ordinary day, so no
 *                                                      script can write production by accident.
 *
 * The plan: docs/projects/active/RELEASE_PROCESS_HARDENING_PLAN.md §6.6. The environment wins over the files, so a
 * one-off run can hand a key in without writing it down. Values are never printed.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const REFS = { dev: 'npgnrxaitgbtbtvvykto', prod: 'qcttcboqysynwcdyghil' };
export const WRITE_KEY_FILE = '.env.prod-write.local';

/**
 * ⚠ THE CHANGEOVER (2026-12-17): while the owner creates the new keys, a missing production key falls back to the old
 * account-wide key, with a warning, so other sessions sharing this working copy keep working. It is switched OFF in
 * the commit that follows the owner's new keys, and then a missing key is a refusal.
 */
export const OLD_KEY_FALLBACK = true;

/** One setting from a local env file, without loading the rest of it into this process (the AWS-key lesson). */
function fromFile(file, name) {
  const f = path.join(ROOT, file);
  if (!existsSync(f)) return null;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    if (i > 0 && !t.startsWith('#') && t.slice(0, i).trim() === name) return t.slice(i + 1).trim().replace(/^["']|["']$/g, '') || null;
  }
  return null;
}

const setting = (name, file = '.env.local') => process.env[name]?.trim() || fromFile(file, name);

/** Whether a key of its own is set (not the changeover fallback). Never returns the value. */
export const isSet = (name) => Boolean(name === 'SUPABASE_PROD_WRITE_TOKEN' ? setting(name, WRITE_KEY_FILE) : setting(name));

let warned = false;
function fallback(why, envName) {
  const old = setting('SUPABASE_ACCESS_TOKEN');
  if (!OLD_KEY_FALLBACK || !old) return null;
  if (!warned) {
    console.error(`⚠ ${envName} is not set: using the old account-wide key for production (${why}). `
      + 'Create the production keys (Release safety Stage 7) so this stops.');
    warned = true;
  }
  return old;
}

/** 'dev' | 'prod' | a project ref → 'dev' | 'prod'. */
export function envOf(refOrEnv) {
  if (refOrEnv === 'dev' || refOrEnv === REFS.dev) return 'dev';
  if (refOrEnv === 'prod' || refOrEnv === REFS.prod) return 'prod';
  throw new Error(`unknown database "${refOrEnv}"`);
}

/**
 * The key for one database. `write: true` asks for production's WRITE key; for dev it changes nothing (the dev key
 * writes). Throws a plain sentence when the key is missing: "cannot verify" or "cannot write" is never a pass.
 * @param {'dev'|'prod'|string} refOrEnv
 * @param {{ write?: boolean }} [opts]
 */
export function keyFor(refOrEnv, { write = false } = {}) {
  const env = envOf(refOrEnv);
  const dev = setting('SUPABASE_ACCESS_TOKEN');
  if (env === 'dev') {
    if (!dev) throw new Error('SUPABASE_ACCESS_TOKEN (the dev key) is not set in .env.local');
    return dev;
  }
  const name = write ? 'SUPABASE_PROD_WRITE_TOKEN' : 'SUPABASE_PROD_READ_TOKEN';
  const key = write ? setting(name, WRITE_KEY_FILE) : setting(name);
  if (key) {
    // A production key copied into the dev slot (or the other way round) would undo the split: refuse it.
    if (!OLD_KEY_FALLBACK && key === dev) throw new Error(`${name} is the same key as the dev key: each database needs its own`);
    return key;
  }
  const old = fallback(write ? 'a production WRITE' : 'a production read', name);
  if (old) return old;
  throw new Error(write
    ? `${name} is not set: a production change needs the release's write key in ${WRITE_KEY_FILE} (release.md, the production database change)`
    : `${name} (the production read key) is not set in .env.local`);
}
