/**
 * npm run check:deploy-package — what did Amplify actually package for a build, and how much room did it leave?
 *
 * Amplify stores the package it builds for every job (the BUILD step's `artifacts.zip`). It holds two folders:
 * `compute/default/`, the server folder Amplify holds to its 230,686,720-byte cap, and `static/`, the browser files, which
 * are not counted (docs/projects/active/DEPLOY_SIZE_PLAN.md §12.1: the refused dev job 430's `compute/` is the figure
 * Amplify printed, to the byte). This reads that package's index and totals it, so the reading amplify.yml prints
 * (scripts/check-deploy-size.mjs) can be checked against Amplify's own package instead of trusted.
 *
 * READ-ONLY. It calls `aws amplify list-jobs` / `get-job` and fetches only the tail of the zip (its index, a few MB), never
 * the package itself. It needs the AWS CLI signed in with read access to the Amplify app; "cannot read" is said plainly.
 *
 *   node scripts/read-amplify-package.mjs                       the newest finished dev job
 *   node scripts/read-amplify-package.mjs --branch=master       the newest finished production job
 *   node scripts/read-amplify-package.mjs --job=502             that dev job
 *   node scripts/read-amplify-package.mjs --job=504 --compare=503   what differs between two jobs' server folders
 *
 * MB here is 1,000,000 bytes, as in the plan's tables and check-deploy-size.mjs.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AMPLIFY_CAP_BYTES } from './check-deploy-size.mjs';

const AMPLIFY = { app: 'd3ld0l2bgmmlga', region: 'us-east-2' };
const SERVER = 'compute/default/';
const mb = (n) => (n / 1e6).toFixed(1);

/**
 * The files in a zip, from its central directory: [{ name, size }] with `size` the uncompressed bytes. `buf` must hold the
 * whole central directory and the end record (the tail of the file is enough); `offset` is where `buf` starts in the file.
 * Folders are left out. Zip64 is not handled (Amplify's packages are far under its limits) and is refused, not misread.
 */
export function readZipIndex(buf, offset = 0) {
  let end = -1;
  for (let i = buf.length - 22; i >= 0; i--) if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('not a zip, or its end record is not in the bytes read');
  const count = buf.readUInt16LE(end + 10), size = buf.readUInt32LE(end + 12), start = buf.readUInt32LE(end + 16);
  if (count === 0xffff || size === 0xffffffff || start === 0xffffffff) throw new Error('a zip64 package: this reader does not handle it');
  if (start < offset) return { need: { start, size } };
  const out = [];
  let pos = start - offset;
  for (let n = 0; n < count; n++) {
    if (pos + 46 > buf.length || buf.readUInt32LE(pos) !== 0x02014b50) throw new Error('the zip index is cut short');
    const uncompressed = buf.readUInt32LE(pos + 24);
    const nameLen = buf.readUInt16LE(pos + 28), extraLen = buf.readUInt16LE(pos + 30), commentLen = buf.readUInt16LE(pos + 32);
    const name = buf.toString('utf8', pos + 46, pos + 46 + nameLen);
    pos += 46 + nameLen + extraLen + commentLen;
    if (!name.endsWith('/')) out.push({ name, size: uncompressed });
  }
  return { entries: out };
}

/** What a file in the server folder is, for the "pieces" lines. `rel` is the path under `compute/default/`. */
export function serverPiece(rel) {
  if (rel.startsWith('node_modules/')) {
    const m = rel.match(/node_modules\/\.pnpm\/([^/]+)/) || rel.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
    const pkg = m ? m[1].replace(/@\d[^_]*(_.*)?$/, '').replace(/^(@[^+/]+)\+/, '$1/') : 'other';
    return ['next', '@img/sharp-libvips-linux-x64', 'libheif-js', 'react-dom'].includes(pkg) ? `package: ${pkg}` : 'packages: all others';
  }
  if (rel.endsWith('.nft.json')) return 'trace lists (*.nft.json)';
  if (rel.startsWith('.next/server/')) {
    if (rel.endsWith('_client-reference-manifest.js')) return 'client lists';
    if (rel.startsWith('.next/server/chunks/')) return 'shared server chunks';
    if (rel.startsWith('.next/server/app/')) {
      if (rel.endsWith('/route.js')) return 'API route bundles (route.js)';
      if (rel.endsWith('/page.js')) return 'screen bundles (page.js)';
      if (/\.(html|rsc|meta|body)$/.test(rel)) return 'prerendered pages';
    }
    return 'other server files';
  }
  if (rel.startsWith('.next/')) return 'other .next files';
  if (rel.startsWith('public/')) return 'public/ (second copy)';
  return 'traced repo files and start-up files';
}

/** Totals of a package's index: the server folder (what the cap counts), the static folder, and the server's pieces. */
export function summarizePackage(entries) {
  let server = 0, staticBytes = 0, other = 0, serverFiles = 0;
  const pieces = new Map(), counts = new Map();
  for (const { name, size } of entries) {
    if (name.startsWith('compute/')) {
      server += size; serverFiles++;
      const k = name.startsWith(SERVER) ? serverPiece(name.slice(SERVER.length)) : 'other compute files';
      pieces.set(k, (pieces.get(k) || 0) + size); counts.set(k, (counts.get(k) || 0) + 1);
    } else if (name.startsWith('static/')) staticBytes += size;
    else other += size;
  }
  return {
    server, staticBytes, other, serverFiles, cap: AMPLIFY_CAP_BYTES, spare: AMPLIFY_CAP_BYTES - server,
    pieces: [...pieces.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, n, counts.get(k)]),
  };
}

/**
 * What differs between two packages' server folders (`a` the newer job, `b` the one it is compared with), by file name
 * and size. Trace lists are reported apart, because removing them is the one difference a size cut is meant to make.
 */
export function comparePackages(a, b) {
  const index = (entries) => new Map(entries.filter((e) => e.name.startsWith(SERVER)).map((e) => [e.name.slice(SERVER.length), e.size]));
  const A = index(a), B = index(b);
  const isList = (f) => f.endsWith('.nft.json');
  const out = {
    listsRemoved: 0, listsRemovedBytes: 0, listsAdded: 0, listsKept: 0, listsNet: 0,
    removed: [], added: [], resized: [], resizedNet: 0,
    packages: { same: 0, removed: 0, added: 0, resized: 0, bytesA: 0, bytesB: 0 },
  };
  for (const [f, size] of B) {
    const pkg = f.startsWith('node_modules/');
    if (pkg) out.packages.bytesB += size;
    if (!A.has(f)) {
      if (isList(f)) { out.listsRemoved++; out.listsRemovedBytes += size; } else { out.removed.push([f, size]); if (pkg) out.packages.removed++; }
    } else if (A.get(f) !== size) {
      if (isList(f)) out.listsNet += A.get(f) - size;
      else { out.resized.push([f, size, A.get(f)]); out.resizedNet += A.get(f) - size; if (pkg) out.packages.resized++; }
    } else if (pkg) out.packages.same++;
    if (isList(f) && A.has(f)) out.listsKept++;
  }
  for (const [f, size] of A) {
    if (f.startsWith('node_modules/')) out.packages.bytesA += size;
    if (!B.has(f)) { if (isList(f)) out.listsAdded++; else { out.added.push([f, size]); if (f.startsWith('node_modules/')) out.packages.added++; } }
  }
  return out;
}

/** Parses `--branch=`, `--job=` and `--compare=`. */
export function parseArgs(argv) {
  const out = { branch: 'dev', job: null, compare: null };
  for (const a of argv) {
    const m = a.match(/^--(branch|job|compare)=(.+)$/);
    if (!m) throw new Error(`unknown argument "${a}"`);
    if (m[1] === 'branch') { if (!/^[\w.-]+$/.test(m[2])) throw new Error('--branch needs a branch name'); out.branch = m[2]; } else {
      const n = Number(m[2]);
      if (!Number.isInteger(n) || n < 1) throw new Error(`--${m[1]} needs a job number, got "${m[2]}"`);
      out[m[1]] = n;
    }
  }
  return out;
}

// ── the AWS side (not unit-tested: it is two read-only CLI calls and a ranged fetch) ─────────────────────────────────────

// `env` lets a caller choose the AWS sign-in: the health check passes one without .env.local's AWS_PROFILE.
const aws = (args, env = process.env) => JSON.parse(execFileSync('aws', [...args, '--region', AMPLIFY.region, '--output', 'json'], {
  encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000, env,
}));

/** The newest job on the branch whose build finished (so a package exists). Only ids and statuses are asked for. */
export function newestFinishedJob(branch, env) {
  const jobs = aws(['amplify', 'list-jobs', '--app-id', AMPLIFY.app, '--branch-name', branch, '--max-results', '25',
    '--query', 'jobSummaries[].{id:jobId,status:status}'], env);
  const ok = jobs.find((j) => j.status === 'SUCCEED');
  if (!ok) throw new Error(`no finished job among the last ${jobs.length} on ${branch}`);
  return Number(ok.id);
}

/** A job's facts and the link to its stored package. The commit message is never asked for (it can hold any character). */
function jobFacts(branch, job, env) {
  return aws(['amplify', 'get-job', '--app-id', AMPLIFY.app, '--branch-name', branch, '--job-id', String(job),
    '--query', "job.{status:summary.status,commit:summary.commitId,start:summary.startTime,url:steps[?stepName=='BUILD'].artifactsUrl|[0]}"], env);
}

async function ranged(url, range) {
  // A stalled download must not hang the caller: the 7:30 a.m. health check awaits this before it records or alerts.
  const r = await fetch(url, { headers: { Range: range }, signal: AbortSignal.timeout(90_000) });
  if (r.status !== 206 && r.status !== 200) throw new Error(`the stored package answered ${r.status} (a failed build keeps none)`);
  const total = Number((r.headers.get('content-range') || '').split('/')[1]);
  return { buf: Buffer.from(await r.arrayBuffer()), total };
}

/** The index of a job's stored package. */
export async function packageIndex(branch, job, env) {
  const facts = jobFacts(branch, job, env);
  if (!facts.url) throw new Error(`job ${job} on ${branch} has no stored package`);
  const tail = await ranged(facts.url, 'bytes=-4000000');
  const offset = Number.isFinite(tail.total) ? tail.total - tail.buf.length : 0;
  let read = readZipIndex(tail.buf, offset);
  if (read.need) {
    const whole = await ranged(facts.url, `bytes=${read.need.start}-${tail.total - 1}`);
    read = readZipIndex(whole.buf, read.need.start);
  }
  return { facts, entries: read.entries, zipBytes: tail.total };
}

// ── the room and its growth (the daily health check's "Deploy room", DEPLOY_SIZE_PLAN.md Stage 11, A26) ────────────────

/** The branch's recent jobs, newest first: [{ id, status, start }]. --max-items caps the CLI's paging (about 5 weeks of dev). */
export function recentJobs(branch, env, items = 150) {
  return aws(['amplify', 'list-jobs', '--app-id', AMPLIFY.app, '--branch-name', branch, '--max-items', String(items),
    '--query', 'jobSummaries[].{id:jobId,status:status,start:startTime}'], env)
    .map((j) => ({ id: Number(j.id), status: j.status, start: j.start }));
}

/**
 * The job to measure growth against: the newest finished job started at least `days` before `now`; failing that, the
 * oldest finished job in the list. `jobs` newest first, as recentJobs gives them. Null when none finished.
 */
export function jobToCompare(jobs, days, now = Date.now()) {
  const done = jobs.filter((j) => j.status === 'SUCCEED' && Number.isFinite(Date.parse(j.start)));
  const cutoff = now - days * 86_400_000;
  return done.find((j) => Date.parse(j.start) <= cutoff) ?? done.at(-1) ?? null;
}

/**
 * The jobs to sample for growth: the newest finished job at `from` (the newest job's start), then the newest finished job
 * at or before each `stepDays` mark back over `days`. The marks sit on fixed calendar boundaries (whole multiples of
 * `stepDays` since 1970, UTC), not on distances from `from`, so tomorrow's marks are today's marks less the oldest: the
 * same jobs are sampled day after day and a size cache hits on all but the new ones. Distinct, newest first.
 */
export function sampleJobs(jobs, from, days = 30, stepDays = 7) {
  const DAY = 86_400_000, step = stepDays * DAY;
  const done = jobs.filter((j) => j.status === 'SUCCEED' && Number.isFinite(Date.parse(j.start)));
  const marks = [from];
  for (let t = Math.floor(from / step) * step; t > from - days * DAY; t -= step) if (t < from) marks.push(t);
  const picked = [];
  for (const t of marks) {
    const j = done.find((x) => Date.parse(x.start) <= t);
    if (j && !picked.some((p) => p.id === j.id)) picked.push(j);
  }
  return picked;
}

/**
 * How fast the server folder is GROWING across samples [{ server, start }] (newest first): the changes between
 * neighbouring samples, added up, except a drop of `cutBytes` or more, which is a size cut (Stages 1–2 took 58 MB out
 * between two builds) and is left out, because a plain first-to-last difference with a cut inside it reads as shrinking.
 * Smaller drops are build-to-build wobble and count against the growth, so wobble does not ratchet the pace up. Returns
 * the bytes (never below 0) and the days they span, and the net change for the report.
 */
export function grossGrowth(samples, cutBytes = 2e6) {
  let grew = 0;
  for (let i = 0; i < samples.length - 1; i++) {
    const d = samples[i].server - samples[i + 1].server;
    if (d > -cutBytes) grew += d;
  }
  grew = Math.max(0, grew);
  const overDays = samples.length > 1 ? (Date.parse(samples[0].start) - Date.parse(samples.at(-1).start)) / 86_400_000 : 0;
  const net = samples.length > 1 ? samples[0].server - samples.at(-1).server : 0;
  return { grew, overDays, net };
}

/**
 * The verdict on the room (`spare`, bytes under the cap) given how much the server folder grew (`grewBytes`) over
 * `overDays`. Thresholds in MB come from the caller (stack-health.mjs LIMITS). Growth over fewer than `minDays` is not
 * trusted and counts as unknown. The tripwire (HOSTING_CONTAINER_MOVE_PLAN.md §2): room under `tripwireMB` while
 * growth is above `growthMBPerMonth`, or under `floorMB` at any pace. Amber: under `tripwireMB` at a slower or
 * unknown pace, or the tripwire due within `warnDays` at today's pace.
 */
export function roomVerdict({ spare, grewBytes, overDays }, { tripwireMB, growthMBPerMonth, floorMB, warnDays, minDays }) {
  const MB = 1e6;
  const perMonth = Number.isFinite(grewBytes) && overDays >= minDays ? (grewBytes / overDays) * 30 : null;
  const fast = perMonth != null && perMonth > growthMBPerMonth * MB;
  const line = (fast ? tripwireMB : floorMB) * MB;
  // Beyond ten years is "not due": a near-zero pace would otherwise give a date past what a Date can hold.
  const within = (days) => (days <= 3650 ? days : null);
  const daysToTripwire = perMonth > 0 ? within(Math.max(0, (spare - line) / (perMonth / 30))) : null;
  const daysToFull = perMonth > 0 ? within(Math.max(0, spare / (perMonth / 30))) : null;
  const fired = spare < floorMB * MB || (spare < tripwireMB * MB && fast);
  const status = fired ? 'red'
    : spare < tripwireMB * MB || (daysToTripwire != null && daysToTripwire <= warnDays) ? 'amber'
      : 'green';
  return { status, fired, perMonth, daysToTripwire, daysToFull };
}

function printSummary(branch, job, { facts, entries }) {
  const s = summarizePackage(entries);
  console.log(
    `Amplify's package for ${branch} job ${job} (${String(facts.commit).slice(0, 9)}, ${facts.status}): server folder ${mb(s.server)} MB of `
    + `the ${mb(s.cap)} MB cap, ${mb(s.spare)} MB to spare (${s.server.toLocaleString('en-CA')} of ${s.cap.toLocaleString('en-CA')} bytes)`,
  );
  console.log(`  Not counted: static ${mb(s.staticBytes)} MB (${s.staticBytes.toLocaleString('en-CA')} bytes)${s.other ? ` · other ${mb(s.other)} MB` : ''} · server files: ${s.serverFiles.toLocaleString('en-CA')}`);
  console.log('  Pieces of the server folder (MB, files):');
  for (const [k, n, c] of s.pieces) console.log(`    ${mb(n).padStart(6)}  ${String(c).padStart(5)}  ${k}`);
  return s;
}

/** How much each piece of the server folder changed between two summaries (`a` the newer), largest change first. */
export function pieceChanges(a, b) {
  const was = new Map(b.pieces.map(([k, n]) => [k, n]));
  const now = new Map(a.pieces.map(([k, n]) => [k, n]));
  return [...new Set([...was.keys(), ...now.keys()])]
    .map((k) => [k, (now.get(k) || 0) - (was.get(k) || 0)])
    .filter(([, d]) => d !== 0)
    .sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
}

function printComparison(job, other, c, sA, sB) {
  const top = (rows, n = 8) => rows.sort((x, y) => y[1] - x[1]).slice(0, n);
  const sum = (rows) => rows.reduce((t, r) => t + r[1], 0);
  console.log(`\nServer folder, job ${job} against job ${other}:`);
  const signed = (n) => `${n < 0 ? '-' : '+'}${mb(Math.abs(n))} MB`;
  console.log(`  Trace lists: ${c.listsRemoved} gone (${mb(c.listsRemovedBytes)} MB), ${c.listsKept} still there (${signed(c.listsNet)} between them), ${c.listsAdded} new.`);
  console.log(`  Packages (node_modules): ${c.packages.same} files the same, ${c.packages.removed} gone, ${c.packages.added} new, `
    + `${c.packages.resized} a different size; ${mb(c.packages.bytesA)} MB against ${mb(c.packages.bytesB)} MB.`);
  console.log(`  Other files: ${c.removed.length} gone (${mb(sum(c.removed))} MB), ${c.added.length} new (${mb(sum(c.added))} MB), ${c.resized.length} a different size (${signed(c.resizedNet)} between them).`);
  for (const [label, rows] of [['gone', c.removed], ['new', c.added]]) {
    if (rows.length) { console.log(`  Largest ${label}:`); for (const [f, n] of top([...rows])) console.log(`    ${mb(n).padStart(6)}  ${f.slice(0, 150)}`); }
  }
  console.log(`  Change by piece (${signed(sA.server - sB.server)} in all):`);
  for (const [k, d] of pieceChanges(sA, sB)) if (Math.abs(d) >= 50_000) console.log(`    ${signed(d).padStart(10)}  ${k}`);
  const clean = c.packages.removed === 0 && c.packages.added === 0 && c.packages.resized === 0;
  console.log(clean
    ? '  ✓ The packages are identical, file for file.'
    : '  ✗ The packages differ: read the lines above before trusting this build.');
}

async function main() {
  let args;
  try { args = parseArgs(process.argv.slice(2)); } catch (e) { console.error(`read-amplify-package: ${e.message}`); process.exit(2); }
  try {
    const job = args.job ?? newestFinishedJob(args.branch);
    const mine = await packageIndex(args.branch, job);
    const sA = printSummary(args.branch, job, mine);
    if (args.compare) {
      const theirs = await packageIndex(args.branch, args.compare);
      const sB = printSummary(args.branch, args.compare, theirs);
      printComparison(job, args.compare, comparePackages(mine.entries, theirs.entries), sA, sB);
    }
  } catch (e) {
    console.error(`Cannot read Amplify's package: ${String(e.stderr || e.message || e).trim().split('\n').pop()}`);
    process.exit(1);
  }
}

const realOrSelf = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const invoked = !!process.argv[1]
  && realOrSelf(process.argv[1]).toLowerCase() === realOrSelf(fileURLToPath(import.meta.url)).toLowerCase();
if (invoked) await main();
