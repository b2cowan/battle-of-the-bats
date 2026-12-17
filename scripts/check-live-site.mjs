/**
 * check-live-site.mjs — `npm run check:live-site` (Release process hardening, Stage 3, owner yes 2026-12-16).
 *
 * A look at the LIVE site after each deploy, run by the release session in Phase 2b right after the production build
 * succeeds. Read-only:
 *   1. the deploy: Amplify's newest master build SUCCEEDED and built origin/master (the release just pushed);
 *   2. a short list of public pages answer 200 with no render-failure marker, each within 20 s;
 *   3. ONE signed-in read: the live-check test account (owner ruling 2026-12-16: a plain account on a plus-address of the
 *      admin inbox, in no club, holding no person's information) signs in, opens Account (which must say "Signed in"
 *      with its own address) and reads its role summary, then signs out.
 * Writes .probe/release-<date>/live-site.json. Exit 0 = every line passed. "Cannot verify" is a failure.
 *
 *   npm run check:live-site                                      production (https://www.fieldlogichq.ca)
 *   npm run check:live-site -- --base=https://dev.fieldlogichq.ca   staging, for a trial (skips the deploy line)
 *
 * Needs in .env.local: SUPABASE_ACCESS_TOKEN (to look up the project's PUBLIC sign-in key, the one every visitor's
 * browser already holds; the rest of the host's answer is dropped unread and nothing is printed or saved),
 * LIVE_CHECK_EMAIL and LIVE_CHECK_PASSWORD (the test account). Reads no row about a person: the only account it reads
 * is its own test account.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROD = { base: 'https://www.fieldlogichq.ca', ref: 'qcttcboqysynwcdyghil' };
const STAGING = { base: 'https://dev.fieldlogichq.ca', ref: 'npgnrxaitgbtbtvvykto' };
const AMPLIFY = { app: 'd3ld0l2bgmmlga', region: 'us-east-2' };
/** The pages a visitor reaches first. Each must answer 200. Kept short: this is a look, not a sweep. */
export const LIVE_PAGES = [
  '/', '/pricing', '/for-clubs', '/legal/terms', '/legal/privacy', '/auth/login',
  '/platform-admin/login?next=%2Fplatform-admin', '/robots.txt', '/sitemap.xml',
];
/** The same markers the signed-in smoke check uses for a page that rendered a failure. */
const RENDER_FAILURE = /Could not find the module|React Client Manifest|Application error|Internal Server Error/i;

const baseArg = process.argv.find((a) => a.startsWith('--base='))?.slice(7);
const target = !baseArg || baseArg === PROD.base ? PROD : baseArg === STAGING.base ? STAGING : null;
if (!target) { console.error(`✖ --base must be ${PROD.base} or ${STAGING.base}`); process.exit(2); }
const isProd = target === PROD;

/**
 * Only the three settings this check needs. ⚠ Loading the whole file once put a bookkeeping-only AWS key in front of the
 * AWS CLI's own profile, and the deploy line was refused (2026-12-16).
 */
const NEEDED = ['SUPABASE_ACCESS_TOKEN', 'LIVE_CHECK_EMAIL', 'LIVE_CHECK_PASSWORD'];
function loadEnvFile() {
  const f = path.join(ROOT, '.env.local');
  if (!existsSync(f)) return;
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    const t = line.trim();
    const i = t.indexOf('=');
    const k = t.slice(0, i).trim();
    if (i > 0 && !t.startsWith('#') && NEEDED.includes(k) && !process.env[k]) process.env[k] = t.slice(i + 1).trim();
  }
}

/** A child program's settings WITHOUT this check's secrets: the AWS CLI and git need none of them (review 2026-12-17). */
const childEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !NEEDED.includes(k)));

const lines = [];
const note =(ok, what, detail) => { lines.push({ ok, what, detail }); console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${what.padEnd(46)} ${detail}`); };

async function checkDeploy() {
  if (!isProd) return;
  const git = (args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', env: childEnv() });
  git(['fetch', 'origin', '--quiet']);
  const sha = git(['rev-parse', 'origin/master']).stdout.trim();
  const r = spawnSync(`aws amplify list-jobs --app-id ${AMPLIFY.app} --branch-name master --max-results 5 --region ${AMPLIFY.region} --output json`,
    { shell: true, encoding: 'utf8', timeout: 90_000, env: childEnv() });
  let jobs = null;
  try { jobs = JSON.parse(r.stdout).jobSummaries ?? []; } catch { /* below */ }
  if (r.status !== 0 || !jobs) return note(false, 'deploy: newest master build', `cannot verify: ${(r.stderr || r.stdout || '').trim().split('\n').pop()}`);
  const newest = jobs[0];
  const ok = newest?.status === 'SUCCEED' && newest?.commitId === sha;
  note(ok, 'deploy: newest master build', newest
    ? `job ${newest.jobId} ${newest.status}, built ${String(newest.commitId).slice(0, 9)}${newest.commitId === sha ? ' = origin/master' : `, origin/master is ${sha.slice(0, 9)}`}`
    : 'no master build found');
}

async function fetchPage(url, init = {}) {
  const t0 = Date.now();
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000), ...init });
  const text = await res.text();
  return { res, text, ms: Date.now() - t0 };
}

/** One look at a page: { ok, detail }. */
async function lookAt(p) {
  try {
    const { res, text, ms } = await fetchPage(`${target.base}${p}`);
    const bad = RENDER_FAILURE.test(text);
    return { ok: res.status === 200 && !bad, detail: `${res.status}${bad ? ' with a render-failure marker' : ''}, ${ms} ms` };
  } catch (e) {
    return { ok: false, detail: `no answer: ${e.name === 'TimeoutError' ? 'over 20 s' : e.message}` };
  }
}

async function checkPages() {
  for (const p of LIVE_PAGES) {
    let v = await lookAt(p);
    // One second look after a miss (review 2026-12-17): the first visit to a page after a deploy can be slow while the
    // host warms it, and one slow answer is not a broken release. A page that fails twice is the finding.
    if (!v.ok) {
      await new Promise((r) => setTimeout(r, 5_000));
      const again = await lookAt(p);
      v = again.ok ? { ok: true, detail: `${again.detail} (second look; the first: ${v.detail})` } : { ok: false, detail: `${again.detail} (twice)` };
    }
    note(v.ok, `page ${p}`, v.detail);
  }
}

/** The project's PUBLIC (anon) key: the one the site hands every visitor's browser. Everything else is dropped. */
async function publicKey() {
  const r = await fetch(`https://api.supabase.com/v1/projects/${target.ref}/api-keys`, {
    headers: { Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}` }, signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`the host answered ${r.status} for the public key`);
  const key = (await r.json()).find((k) => k.name === 'anon')?.api_key;
  if (!key) throw new Error('the host listed no public key');
  return key;
}

async function checkSignedIn() {
  const email = process.env.LIVE_CHECK_EMAIL;
  const password = process.env.LIVE_CHECK_PASSWORD;
  if (!email || !password) {
    return note(false, 'signed-in read', 'cannot verify: LIVE_CHECK_EMAIL / LIVE_CHECK_PASSWORD are not in .env.local (the owner creates the test account)');
  }
  let session = null;
  let anon = null;
  const supa = `https://${target.ref}.supabase.co`;
  try {
    if (!process.env.SUPABASE_ACCESS_TOKEN) throw new Error('SUPABASE_ACCESS_TOKEN not set in .env.local');
    anon = await publicKey();
    const s = await fetch(`${supa}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(20_000),
    });
    if (!s.ok) return note(false, 'signed-in read: sign in', `the sign-in was refused (${s.status})`);
    session = await s.json();
    // The cookie @supabase/ssr reads: base64url of the session, split into 3180-character pieces when long.
    const name = `sb-${target.ref}-auth-token`;
    const value = `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`;
    const parts = value.length <= 3180 ? [[name, value]] : value.match(/.{1,3180}/g).map((v, i) => [`${name}.${i}`, v]);
    const Cookie = parts.map(([k, v]) => `${k}=${v}`).join('; ');

    const acct = await fetchPage(`${target.base}/account`, { headers: { Cookie }, redirect: 'manual' });
    const signedIn = acct.res.status === 200 && acct.text.includes('Signed in') && acct.text.includes(email) && !acct.text.includes('Not signed in');
    note(signedIn, 'signed-in read: Account', `${acct.res.status}${signedIn ? ', says "Signed in" as the test account' : ', did NOT render signed in'}, ${acct.ms} ms`);

    const role = await fetchPage(`${target.base}/api/me/role-summary`, { headers: { Cookie, Origin: target.base }, redirect: 'manual' });
    let json = false;
    try { JSON.parse(role.text); json = true; } catch { /* below */ }
    note(role.res.status === 200 && json, 'signed-in read: role summary', `${role.res.status}${json ? ', an answer the server read for this account' : ', not an answer'}, ${role.ms} ms`);
  } catch (e) {
    note(false, 'signed-in read', `cannot verify: ${e.message}`);
  } finally {
    // Sign THIS session out, so each run leaves nothing behind. ⚠ scope=local: the default ("global") would sign the
    // account out on every device, including a browser where the owner is signed in as it.
    if (session?.access_token && anon) {
      await fetch(`${supa}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${session.access_token}` }, signal: AbortSignal.timeout(20_000) }).catch(() => {});
    }
  }
}

loadEnvFile();
console.log(`Live site check · ${target.base}\n`);
await checkDeploy();
await checkPages();
await checkSignedIn();
const ok = lines.every((l) => l.ok);
const dir = path.join(ROOT, '.probe', `release-${new Date().toLocaleDateString('en-CA')}`);
mkdirSync(dir, { recursive: true });
const file = path.join(dir, isProd ? 'live-site.json' : 'live-site-staging.json');
writeFileSync(file, JSON.stringify({ generated: new Date().toISOString(), base: target.base, ok, lines }, null, 2) + '\n');
console.log(`\n${ok ? '✓ Live site: every page answered and the signed-in read worked.' : `✖ Live site: ${lines.filter((l) => !l.ok).length} line(s) failed.`}`);
console.log(`Record: ${path.relative(ROOT, file)}`);
process.exit(ok ? 0 : 1);
