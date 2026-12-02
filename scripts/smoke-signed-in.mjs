/**
 * npm run smoke:signed-in — signs in as fixture logins and crawls their screens two links deep, failing on any screen
 * that does not render. The broad "do the pages still come alive" check of the deploy-size ladder
 * (docs/projects/active/DEPLOY_SIZE_PLAN.md §5, step 3), and of any change to how the build is put together.
 *
 *   node scripts/smoke-signed-in.mjs                              the three standard logins against http://localhost:3100
 *   node scripts/smoke-signed-in.mjs --base=https://dev.fieldlogichq.ca
 *   node scripts/smoke-signed-in.mjs <email> <start path>         one login (e.g. uat-coach@uat-test-org.local /uat-standalone/coaches)
 *   --limit=<n>                                                   screens per login (default 120)
 *
 * :3100 is a local production build (`next start -p 3100`, the prewalk server's port); the dev server on :3000 is
 * never the target. A failure is a 5xx, no answer within a minute, or a page whose HTML carries a render-failure marker
 * ("Could not find the module", "React Client Manifest", "Application error", "Internal Server Error"). A 4xx is
 * counted, not failed: a link to a page the login may not open (403/404) is the product working. The start screen
 * must answer 200, or the session did not take and the login fails outright. --base accepts only localhost and
 * staging, because the cookie carries a refresh token.
 *
 * DEV DATABASE ONLY. It loads the dev env (.env.local; a local production build otherwise reads .env.production.local)
 * and refuses unless the Supabase project is dev's. Staging shares the dev database, so a staging run passes the
 * same guard. The password comes from SMOKE_PASSWORD, default the standard fixture password.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEV_REF = 'npgnrxaitgbtbtvvykto';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STANDARD = [
  ['uat-coach@uat-test-org.local', '/uat-standalone/coaches'],
  ['uat-club-owner@uat-rep-club.local', '/uat-rep-club/admin'],
  ['uat-admin@uat-test-org.local', '/uat-test-org/admin'],
];
const RENDER_FAILURE = /Could not find the module|React Client Manifest|Application error|Internal Server Error/i;
const SKIP_LINK = /^\/_next|\.(png|ico|svg|json|webmanifest|pdf|xlsx|ics)$|sign-?out|logout/;

const require = createRequire(import.meta.url);
require(path.join(ROOT, 'node_modules/@next/env')).loadEnvConfig(ROOT, true); // dev=true: .env.local, never production
let host = '';
try { host = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname; } catch { /* not a URL */ }
if (host !== `${DEV_REF}.supabase.co`) {
  console.error('✗ Not the dev Supabase project — refusing. This crawl signs in as fixture logins, on the dev database only.');
  process.exit(2);
}
const { createClient } = await import('@supabase/supabase-js');

/** Stops the run with a usage error. */
function usage(message) {
  console.error(`✗ ${message}`);
  process.exit(2);
}

const flags = {};
for (const a of process.argv.slice(2).filter((x) => x.startsWith('--'))) {
  const eq = a.indexOf('=');
  const key = eq < 0 ? a.slice(2) : a.slice(2, eq);
  if (!['base', 'limit'].includes(key) || eq < 0) usage(`unknown or valueless flag "${a}" (use --base=<url> or --limit=<n>)`);
  flags[key] = a.slice(eq + 1);
}
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (positional.length !== 0 && positional.length !== 2) usage('give both an email and a start path, or neither');
if (positional.length === 2 && !positional[1].startsWith('/')) usage(`the start path must begin with / (got "${positional[1]}"; in Git Bash, export MSYS_NO_PATHCONV=1 first)`);
const BASE = (flags.base || 'http://localhost:3100').replace(/\/$/, '');
// The session cookie (refresh token included) goes to BASE, so only our own local and staging hosts may receive it.
let baseUrl;
try { baseUrl = new URL(BASE); } catch { usage(`--base is not a URL: ${BASE}`); }
const localHost = ['localhost', '127.0.0.1'].includes(baseUrl.hostname);
const stagingHost = baseUrl.protocol === 'https:' && (baseUrl.hostname === 'dev.fieldlogichq.ca' || baseUrl.hostname.endsWith('.amplifyapp.com'));
if (!localHost && !stagingHost) usage(`--base must be localhost or staging (dev.fieldlogichq.ca), not ${baseUrl.hostname}`);
const LIMIT = Number(flags.limit ?? 120);
if (!Number.isInteger(LIMIT) || LIMIT < 1) usage(`--limit must be a whole number above 0, got "${flags.limit}"`);
const PASSWORD = process.env.SMOKE_PASSWORD || 'UATPassword2026!';
const logins = positional.length === 2 ? [[positional[0], positional[1]]] : STANDARD;

/** The Supabase session cookie @supabase/ssr writes, chunked as it chunks it. */
function sessionCookie(session) {
  const name = `sb-${DEV_REF}-auth-token`;
  const value = 'base64-' + Buffer.from(JSON.stringify(session)).toString('base64url');
  if (value.length <= 3180) return `${name}=${value}`;
  return Array.from({ length: Math.ceil(value.length / 3180) }, (_, i) => `${name}.${i}=${value.slice(i * 3180, (i + 1) * 3180)}`).join('; ');
}

async function crawl(email, start) {
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await sb.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) {
    console.log(`✗ ${email}: sign-in failed (${error.message})`);
    return 1;
  }
  const cookie = sessionCookie(data.session);
  // The start screen must render for this login. A server on another Supabase project (or a rejected cookie) answers a
  // redirect to sign-in, and a crawl that stops there would otherwise pass with nothing checked.
  const first = await fetch(BASE + start, { headers: { Cookie: cookie }, redirect: 'manual', signal: AbortSignal.timeout(60_000) })
    .catch((e) => ({ status: `no answer (${e.message})` }));
  if (first.status !== 200) {
    console.log(`✗ ${email}: the start screen ${start} answered ${first.status}, not 200 — the session did not take on ${BASE}`);
    return 1;
  }
  const queue = [[start, 0]];
  const seen = new Set([start]);
  const statuses = {};
  let failures = 0, screens = 0;
  while (queue.length && screens < LIMIT) {
    const [p, depth] = queue.shift();
    screens++;
    let res, html = '';
    try {
      res = await fetch(BASE + p, { headers: { Cookie: cookie }, redirect: 'manual', signal: AbortSignal.timeout(60_000) });
      if (res.headers.get('content-type')?.includes('html')) html = await res.text();
    } catch (e) {
      failures++;
      console.log(`  FAIL (no answer: ${e.message}) ${p}`);
      continue;
    }
    statuses[res.status] = (statuses[res.status] || 0) + 1;
    if (res.status >= 500 || RENDER_FAILURE.test(html)) {
      failures++;
      console.log(`  FAIL ${res.status} ${p}`);
    }
    if (depth < 2) {
      for (const m of html.matchAll(/href="(\/[^"#?]+)"/g)) {
        const link = m[1];
        if (SKIP_LINK.test(link) || seen.has(link)) continue;
        seen.add(link);
        queue.push([link, depth + 1]);
      }
    }
  }
  console.log(`${failures ? '✗' : '✓'} ${email}: ${screens} screens from ${start}, statuses ${JSON.stringify(statuses)}, ${failures} failure(s)`);
  return failures;
}

console.log(`Signed-in crawl against ${BASE}`);
let total = 0;
for (const [email, start] of logins) total += await crawl(email, start);
process.exitCode = total ? 1 : 0;
