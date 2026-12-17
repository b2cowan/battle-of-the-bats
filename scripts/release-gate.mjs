/**
 * THE RELEASE GATE — `npm run release:gate` (Release process hardening, Stage 1B, 2026-12-01).
 *
 * One command, one table, both routes to production (`/release master` and `/release promote`). Until now the checks
 * between `dev` and production were prose an agent had to remember: the promote route skipped the type check while the
 * build has its own switched off (next.config.ts), releases shipped with failing unit tests, and nothing scanned for a
 * vulnerable package or a key committed by accident.
 *
 *   npm run release:gate                                  promote: gate origin/dev against origin/master
 *   npm run release:gate -- --route=master                 the master route: local HEAD must equal origin/dev
 *   npm run release:gate -- --skip=audit --reason="…"      a WAIVER: recorded in the table, the summary and gate.json
 *   npm run release:gate -- --sweep=<warm.json>            read a sweep result other than the newest .probe/release-*
 *   npm run release:gate -- --keep-tree                    leave the clean copy behind to look at a failure
 *   npm run release:gate -- --ref=<commit>                 gate another commit than origin/dev (acceptance plants only)
 *
 * Steps, serial, every one runs even after a failure (one run = the whole table):
 *   scope · staging-build · typecheck · tests · pdf · restore-point · migrations · manual-steps · access-rules · audit ·
 *   secrets · sweep
 *
 * ⚠ IT GATES THE COMMIT, NOT THE SHARED WORKING TREE. Several sessions share this checkout, and their unfinished files
 * made the unit tests and the type check fail on 2026-12-01 for work that is not in the release at all. So the gate
 * checks out `origin/dev` into a clean, detached copy (no branch is made) and runs the type check, the unit tests, the
 * document check and both database checks THERE; the copy is removed afterwards. The sweep result is read from this
 * checkout's `.probe/`, where the sweep writes it.
 * ⚠ "CANNOT VERIFY" IS A FAILURE. No AWS CLI, no network for the audit, no sweep result: each fails, never passes.
 * ⚠ THE TYPE CHECK GETS A BIGGER HEAP. A cold run needs more than Node's default (about 4 GB) and runs out of memory
 * without it (measured 2026-12-01: 52 s to the crash; 122 s to a clean pass at 8 GB).
 * ⚠ NEVER ALONGSIDE A LAYOUT SWEEP: the type check takes several GB and the sweep's browsers share the PC's memory. The
 * scope step fails if a sweep is running.
 *
 * Every decision is a pure function in scripts/lib/release-gate-core.mjs (unit-tested); this file owns the commands.
 * The record is `.probe/release-<date>/gate.json`.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmdirSync, rmSync, statSync, symlinkSync, writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildIdFromHtml, evaluateAudit, evaluateSweep, parseAudit, parseWaivers, renderTable, runSteps, STEP_IDS, summarize, sweepCarries,
  sweptJob,
} from './lib/release-gate-core.mjs';
import { evaluateRestorePoint } from './lib/restore-point-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const AMPLIFY = { app: 'd3ld0l2bgmmlga', region: 'us-east-2' };
/** The staging site: the build a sweep must have measured (release.md §1d-5 sweeps this address). */
const STAGING_URL = 'https://dev.fieldlogichq.ca';
const argv = process.argv.slice(2);

if (argv.includes('--help')) {
  console.log(`release:gate — steps: ${STEP_IDS.join(', ')}\n  --route=promote|master  --skip=<step> --reason="…" (repeatable)  --sweep=<warm.json>  --keep-tree`);
  process.exit(0);
}
const known = ['--route=', '--skip=', '--reason=', '--sweep=', '--ref=', '--keep-tree'];
const unknown = argv.filter((a) => !known.some((k) => a === k || a.startsWith(k)));
if (unknown.length) { console.error(`✗ Unknown flag(s): ${unknown.join(' ')} — nothing was run. (--help lists them.)`); process.exit(2); }
const { waivers, errors } = parseWaivers(argv);
if (errors.length) { console.error(`✗ ${errors.join('\n✗ ')}\n  Nothing was run.`); process.exit(2); }
const route = argv.find((a) => a.startsWith('--route='))?.slice(8) ?? 'promote';
if (!['promote', 'master'].includes(route)) { console.error(`✗ --route must be promote or master, not "${route}".`); process.exit(2); }
const sweepArg = argv.find((a) => a.startsWith('--sweep='))?.slice(8);
/** The commit to gate: origin/dev, unless told otherwise (the acceptance plants aim it at a throwaway local commit). */
const refArg = argv.find((a) => a.startsWith('--ref='))?.slice(6) ?? 'origin/dev';
const keepTree = argv.includes('--keep-tree');

/** Everything a step's commands printed, kept so a red step can be read afterwards without re-running it. */
const outs = [];
const run = (cmd, { cwd = ROOT, env = {}, timeout = 25 * 60_000 } = {}) => {
  const r = spawnSync(cmd, { cwd, shell: true, encoding: 'utf8', maxBuffer: 1 << 28, timeout, env: { ...process.env, ...env } });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  outs.push(`$ ${cmd}   (in ${cwd}, exit ${r.status})\n${out}`);
  return { code: r.status ?? 1, out, timedOut: r.error?.code === 'ETIMEDOUT' };
};
const git = (args, cwd = ROOT) => run(`git ${args}`, { cwd }).out.trim();
const NOISE = /trace-warnings|npm warn|Warning:|Reparsing|eliminate this warning|^\s*>|^\s*$/;
const lastLine = (s) => s.trim().split('\n').filter((l) => !NOISE.test(l)).pop()?.trim().slice(0, 160) ?? '';
/** The line that STATES the result: a failing run's first ✖/✗ line, a passing run's last ✓/✔ line; else the last real line. */
const verdictLine = (out, ok) => {
  const lines = out.split('\n').map((l) => l.trim()).filter((l) => !NOISE.test(l));
  const pick = ok ? [...lines].reverse().find((l) => /^[✓✔]/.test(l)) : lines.find((l) => /^[✖✗✘]/.test(l));
  return (pick ?? lines.pop() ?? '').slice(0, 170);
};

const ctx = { sha: null, builtAt: null, tree: null, jobs: null };
const TREE = path.join(os.tmpdir(), 'flhq-release-gate');

/** Remove the clean copy. The junction goes FIRST, on its own: a recursive delete must never follow it into node_modules. */
function removeTree() {
  const nm = path.join(TREE, 'node_modules');
  try { if (existsSync(nm)) rmdirSync(nm); } catch { /* a real directory would refuse */ }
  // If the link is still there, deleting the copy could follow it into the real node_modules: stop, and say so.
  if (existsSync(nm)) { console.error(`✗ Could not detach node_modules from the clean copy; left it at ${TREE} for you to remove by hand.`); return; }
  run(`git worktree remove --force "${TREE}"`);
  if (existsSync(TREE)) rmSync(TREE, { recursive: true, force: true });
  run('git worktree prune');
}

/** The clean, detached copy of the commit, with this checkout's node_modules and .env.local. Built once. */
function cleanTree() {
  if (ctx.tree) return ctx.tree;
  if (!ctx.sha) throw new Error('no commit to check out (is `git fetch origin` failing?)');
  if (existsSync(TREE)) removeTree();
  const add = run(`git worktree add --detach "${TREE}" ${ctx.sha}`);
  if (add.code !== 0) throw new Error(`could not make the clean copy: ${lastLine(add.out)}`);
  symlinkSync(path.join(ROOT, 'node_modules'), path.join(TREE, 'node_modules'), 'junction');
  if (existsSync(path.join(ROOT, '.env.local'))) cpSync(path.join(ROOT, '.env.local'), path.join(TREE, '.env.local'));
  ctx.tree = TREE;
  return TREE;
}

const sweepRunning = () => {
  const r = run(`powershell -NoProfile -Command "@(Get-CimInstance Win32_Process -Filter \\"Name='node.exe'\\" | Where-Object { $_.CommandLine -match 'check-layout-invariants' }).Count"`, { timeout: 30_000 });
  return Number(r.out.trim().split('\n').pop()) > 0;
};

const steps = [
  { id: 'scope', title: 'what is being promoted', run: async () => {
    const f = run('git fetch origin --quiet');
    if (f.code !== 0) return { ok: false, detail: `git fetch failed: ${lastLine(f.out)}` };
    ctx.sha = git(`rev-parse ${refArg}`);
    if (!/^[0-9a-f]{40}$/.test(ctx.sha)) return { ok: false, detail: `--ref=${refArg} is not a commit` };
    const n = Number(git(`rev-list --count origin/master..${ctx.sha}`));
    const head = git('rev-parse HEAD');
    const same = head === ctx.sha;
    const short = ctx.sha.slice(0, 9);
    if (sweepRunning()) return { ok: false, detail: 'a layout sweep is running: the type check must not run beside it' };
    if (!n) return { ok: false, detail: 'origin/dev and origin/master are in sync: nothing to promote' };
    if (route === 'master' && !same) return { ok: false, detail: `the master route needs local HEAD = origin/dev (HEAD ${head.slice(0, 9)}, origin/dev ${short}): push dev first` };
    return { ok: true, detail: `${n} commit(s) at ${short}; local HEAD ${same ? '= origin/dev' : 'differs (the gate reads origin/dev)'}` };
  } },
  { id: 'staging-build', title: 'staging built this exact commit', run: async () => {
    if (!ctx.sha) return { ok: false, detail: 'no commit known (scope failed)' };
    const r = run(`aws amplify list-jobs --app-id ${AMPLIFY.app} --branch-name dev --max-results 25 --region ${AMPLIFY.region} --output json`, { timeout: 90_000 });
    if (r.code !== 0) return { ok: false, detail: `cannot verify: the AWS CLI said: ${lastLine(r.out)}` };
    let jobs;
    try { jobs = JSON.parse(r.out).jobSummaries ?? []; } catch { return { ok: false, detail: 'cannot verify: unreadable AWS answer' }; }
    ctx.jobs = jobs;
    const mine = jobs.filter((j) => j.commitId === ctx.sha);
    if (!mine.length) return { ok: false, detail: `no staging build found for ${ctx.sha.slice(0, 9)} in the last ${jobs.length} jobs` };
    const ok = mine.find((j) => j.status === 'SUCCEED');
    if (!ok) return { ok: false, detail: `staging build of ${ctx.sha.slice(0, 9)} is ${mine[0].status}, not SUCCEED` };
    const end = typeof ok.endTime === 'number' ? ok.endTime * 1000 : Date.parse(ok.endTime);
    ctx.builtAt = Number.isFinite(end) ? end : null;
    return { ok: true, detail: `job ${ok.jobId} SUCCEED${ctx.builtAt ? ` at ${new Date(ctx.builtAt).toISOString()}` : ''}` };
  } },
  { id: 'typecheck', title: 'type check (clean copy, 8 GB heap)', run: async () => {
    const env = { NODE_OPTIONS: [process.env.NODE_OPTIONS, '--max-old-space-size=8192'].filter(Boolean).join(' ') };
    const r = run('npx tsc --noEmit --skipLibCheck', { cwd: cleanTree(), env });
    const n = (r.out.match(/error TS\d+/g) ?? []).length;
    return r.code === 0 ? { ok: true, detail: 'clean' } : { ok: false, detail: n ? `${n} type error(s)` : `tsc exited ${r.code}: ${lastLine(r.out)}` };
  } },
  { id: 'tests', title: 'unit tests (clean copy)', run: async () => {
    const r = run('npm test', { cwd: cleanTree() });
    const num = (k) => Number(new RegExp(`^ℹ ${k} (\\d+)`, 'm').exec(r.out)?.[1] ?? NaN);
    const [t, p, f] = [num('tests'), num('pass'), num('fail')];
    const sk = num('skipped');
    const d = Number.isFinite(t) ? `${p} of ${t} pass${f ? `, ${f} fail` : ''}${sk ? `, ${sk} skipped by design` : ''}` : lastLine(r.out);
    return { ok: r.code === 0 && f === 0, detail: d };
  } },
  { id: 'pdf', title: 'documents a customer prints', run: async () => {
    const r = run('npm run check:pdf', { cwd: cleanTree() });
    return { ok: r.code === 0, detail: verdictLine(r.out, r.code === 0) };
  } },
  // A way back before any production database change (Stage 3, owner yes 2026-12-16): `npm run release:restore-point`,
  // run before the first production change, recorded a finished, recent backup and the way back for every migration
  // this release adds. No migration in the release: nothing to record.
  { id: 'restore-point', title: 'database: restore point and way back', run: async () => {
    if (!ctx.sha) return { ok: false, detail: 'no commit known (scope failed)' };
    // --no-renames: a renumbered migration is still a change this release adds (review 2026-12-17).
    const d = run(`git diff --no-renames --diff-filter=A --name-only origin/master..${ctx.sha} -- "supabase/migrations/*.sql"`);
    if (d.code !== 0) return { ok: false, detail: `cannot verify: ${lastLine(d.out)}` };
    const migrations = d.out.split('\n').map((l) => l.trim()).filter(Boolean).map((f) => path.basename(f));
    const probe = path.join(ROOT, '.probe');
    const recs = existsSync(probe)
      ? readdirSync(probe).filter((x) => x.startsWith('release-')).map((x) => path.join(probe, x, 'restore-point.json')).filter((f) => existsSync(f))
      : [];
    const newest = recs.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
    const record = newest ? JSON.parse(readFileSync(newest, 'utf8')) : null;
    // The record must be THIS release's: it starts from what production holds now (review 2026-12-17). A record of an
    // earlier release, or one written before a promote moved production, does not count however well it covers names.
    const prodNow = git('rev-parse origin/master');
    if (migrations.length && record && record.range?.from !== prodNow) {
      return { ok: false, detail: `the restore-point record starts from ${String(record.range?.from ?? '?').slice(0, 9)}, but production holds ${prodNow.slice(0, 9)}: run npm run release:restore-point again [${path.relative(ROOT, newest)}]` };
    }
    const v = evaluateRestorePoint({ record, migrations, nowMs: Date.now() });
    return { ok: v.ok, detail: `${v.detail}${newest && migrations.length ? ` [${path.relative(ROOT, newest)}]` : ''}` };
  } },
  { id: 'migrations', title: 'database: prod not behind dev', run: async () => {
    const r = run('npm run check:migrations', { cwd: cleanTree() });
    return { ok: r.code === 0, detail: verdictLine(r.out, r.code === 0) };
  } },
  { id: 'manual-steps', title: 'database: manual prod steps', run: async () => {
    const r = run('node scripts/check-manual-prod-migrations.mjs --promote', { cwd: cleanTree() });
    return { ok: r.code === 0, detail: verdictLine(r.out, r.code === 0) };
  } },
  // Production itself, held to the accepted list in the commit being promoted: every table switched on, no rule added,
  // removed or changed that the commit did not accept (Stage 3, owner ruling 2026-12-16). Schema only, never a row.
  { id: 'access-rules', title: 'database: access rules on production', run: async () => {
    const r = run('node scripts/check-access-rules.mjs --live=prod', { cwd: cleanTree(), timeout: 180_000 });
    return { ok: r.code === 0, detail: verdictLine(r.out, r.code === 0) };
  } },
  { id: 'audit', title: 'dependency audit (high and critical)', run: async () => {
    const r = run('pnpm audit --prod --json', { cwd: cleanTree(), timeout: 120_000 });
    const parsed = parseAudit(r.out);
    if (parsed.error) return { ok: false, detail: `cannot verify: ${parsed.error} (${lastLine(r.out)})` };
    const { advisories } = parsed;
    const file = path.join(cleanTree(), 'scripts/release-audit-accepted.json');
    const accepted = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).accepted ?? [] : [];
    const v = evaluateAudit(advisories, accepted);
    return { ok: v.ok, detail: v.detail };
  } },
  { id: 'secrets', title: 'secret scan over the added lines', run: async () => {
    const r = run(`node scripts/check-secrets.mjs --range=origin/master..${ctx.sha}`);
    return { ok: r.code === 0, detail: r.code === 0 ? 'no secret on an added line' : lastLine(r.out.split('\n').filter((l) => l.startsWith('✗')).join('\n')) || lastLine(r.out) };
  } },
  { id: 'sweep', title: 'the layout sweep for this commit', run: async () => {
    let file = sweepArg ? path.resolve(sweepArg) : null;
    if (!file) {
      const probe = path.join(ROOT, '.probe');
      const dirs = existsSync(probe) ? readdirSync(probe).filter((d) => d.startsWith('release-') && existsSync(path.join(probe, d, 'warm.json'))) : [];
      file = dirs.map((d) => path.join(probe, d, 'warm.json')).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ?? null;
    }
    const read = (f) => (f && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);
    const warm = read(file);
    const dark = read(file?.replace(/\.json$/, '.dark.json'));
    const tree = cleanTree();
    const baseline = read(path.join(tree, 'scripts/.layout-baseline.json'))?.entries ?? {};
    const darkBaseline = read(path.join(tree, 'scripts/.layout-baseline-dark.json'))?.entries ?? {};
    // Which build staging serves right now; unreadable stays null, and the verdict then says "sweep owed".
    const stagingBuild = await fetch(STAGING_URL, { signal: AbortSignal.timeout(20_000) }).then((r) => r.text()).then(buildIdFromHtml).catch(() => null);
    let v = evaluateSweep({ warm, dark, baseline, darkBaseline, builtAt: ctx.builtAt, stagingBuild });
    // A sweep of an EARLIER staging build carries to this commit when every commit since touches no screen (records, docs,
    // the checks' accepted lists: NO_SCREEN_PATHS). The swept build is told from the staging jobs' end times; a build that
    // finished while the sweep ran makes it untellable, and then the sweep is owed as before (owner 2026-12-09).
    if (!v.ok && warm && ctx.jobs && ctx.sha) {
      const job = sweptJob({ jobs: ctx.jobs, sweepEndMs: Date.parse(warm.generated), wallMs: warm.timing?.wallMs });
      if (job && job.commitId !== ctx.sha) {
        const diff = run(`git diff --name-only ${job.commitId}..${ctx.sha}`);
        if (diff.code === 0) {
          const { carries, screens } = sweepCarries(diff.out.split('\n').map((l) => l.trim()).filter(Boolean));
          if (carries) {
            const end = typeof job.endTime === 'number' ? job.endTime * 1000 : Date.parse(job.endTime);
            const c = evaluateSweep({ warm, dark, baseline, darkBaseline, builtAt: end, stagingBuild: String(warm.commit ?? '').replace(/^build /, '') });
            if (c.ok) v = { ok: true, detail: `carried from staging job ${job.jobId} (${job.commitId.slice(0, 9)}): every commit since touches no screen · ${c.detail}` };
          } else {
            v = { ok: false, detail: `${v.detail} · not carried: ${screens.length} file(s) since the swept build can change a screen (${screens.slice(0, 3).join(', ')}${screens.length > 3 ? ', …' : ''})` };
          }
        }
      }
    }
    return { ok: v.ok, detail: `${v.detail}${file ? ` [${path.relative(ROOT, file)}]` : ''}` };
  } },
];

const t0 = Date.now();
const dir = path.join(ROOT, '.probe', `release-${new Date().toLocaleDateString('en-CA')}`);
mkdirSync(dir, { recursive: true });
console.log(`Release gate · route ${route} · ${waivers.length ? `${waivers.length} waiver(s)` : 'no waivers'} · steps run one at a time, each in a clean copy of the commit\n`);
let results = [];
try {
  results = await runSteps(steps, {
    waivers,
    onStep: (r) => {
      console.log(`  ${r.status.toUpperCase().padEnd(6)} ${r.id.padEnd(13)} ${r.detail}`);
      if (outs.length) writeFileSync(path.join(dir, `gate-${r.id}.log`), outs.join('\n\n'));
      outs.length = 0;
    },
  });
} finally {
  if (!keepTree && ctx.tree) removeTree();
  if (!existsSync(path.join(ROOT, 'node_modules'))) console.error('✗✗ node_modules is missing from this checkout: tell the owner at once (the clean copy must never have followed its link).');
}

const summary = summarize(results);
console.log(`\n${renderTable(results)}\n`);
writeFileSync(path.join(dir, 'gate.json'), JSON.stringify({
  generated: new Date().toISOString(), route, commit: ctx.sha, wallMs: Date.now() - t0, summary, waivers, steps: results,
}, null, 2) + '\n');
console.log(`Record: ${path.relative(ROOT, path.join(dir, 'gate.json'))} (each step's full output beside it: gate-<step>.log) · ${Math.round((Date.now() - t0) / 1000)} s`);
process.exit(summary.ok ? 0 : 1);
