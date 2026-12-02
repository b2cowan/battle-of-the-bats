/**
 * npm run check:client-lists — does each screen's client list still name only its own components?
 *
 * Builds the two-screen repro (tests/fixtures/client-lists-repro) with Next's webpack production build twice:
 *  1. WITH our correction (lib/build/client-list-fix.js, the one next.config.ts applies). Must give
 *     a: CA, CLA · b: CB · c/d: CD. Anything else fails this check: the correction no longer works on this Next.
 *  2. WITHOUT it — informational only. If those lists are already per-screen, Next has fixed the defect upstream and the
 *     correction can be removed (plan Stage 1's last box). If every screen lists all four, the defect is still there.
 *
 * Heavy (two real Next builds, about a minute), so it is not part of `npm test`. The Next upgrade ladder runs it
 * (NEXTJS_UPGRADE_PLAN.md). Builds go to .probe/check-client-lists/ (gitignored) so Node resolves next and react from
 * this repo's node_modules; nothing else in the repo is touched. Plan: docs/projects/active/DEPLOY_SIZE_PLAN.md §3.3.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// A lower-case drive letter makes Next's build see two casings of one path (reference_prodbuild_drive_letter_case).
const ROOT = /^[a-z]:/.test(here) ? here[0].toUpperCase() + here.slice(1) : here;
const FIXTURE = path.join(ROOT, 'tests', 'fixtures', 'client-lists-repro');
const WORK = path.join(ROOT, '.probe', 'check-client-lists');
const FIX_MODULE = path.join(ROOT, 'lib', 'build', 'client-list-fix.js');
const NEXT_BIN = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
const EXPECTED = { a: ['CA', 'CLA'], b: ['CB'], 'c/d': ['CD'] };

function stage(name, withFix) {
  const dir = path.join(WORK, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  fs.cpSync(path.join(FIXTURE, 'app'), path.join(dir, 'app'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'package.json'), '{"name":"client-lists-repro","private":true}\n');
  fs.writeFileSync(
    path.join(dir, 'next.config.js'),
    withFix
      ? `const { applyClientListFix } = require(${JSON.stringify(FIX_MODULE)});\n`
        + 'module.exports = { webpack(config, { dev, isServer }) { return applyClientListFix(config, { dev, isServer }); } };\n'
      : 'module.exports = {};\n',
  );
  return dir;
}

function build(dir) {
  const r = spawnSync(process.execPath, [NEXT_BIN, 'build', '--webpack'], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
  });
  return { ok: r.status === 0, log: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

/** The app's own client components each screen's list names, by screen. */
function readLists(dir) {
  const out = {};
  for (const screen of Object.keys(EXPECTED)) {
    const file = path.join(dir, '.next', 'server', 'app', ...screen.split('/'), 'page_client-reference-manifest.js');
    if (!fs.existsSync(file)) { out[screen] = null; continue; }
    const scope = {};
    new Function('globalThis', fs.readFileSync(file, 'utf8'))(scope);
    const manifest = Object.values(scope.__RSC_MANIFEST)[0];
    out[screen] = Object.keys(manifest.clientModules)
      .filter((k) => !/[\\/]node_modules[\\/]/.test(k))
      .map((k) => path.basename(k).replace(/\.[jt]sx?$/, ''))
      .sort();
  }
  return out;
}

const show = (lists) => Object.entries(lists).map(([s, l]) => `${s}: ${l ? l.join(', ') || '(none)' : 'NO LIST'}`).join(' · ');
const same = (a, b) => !!a && a.length === b.length && a.every((x, i) => x === b[i]);

let failed = false;

console.log('Building the two-screen repro WITH the correction…');
const fixedDir = stage('corrected', true);
const fixed = build(fixedDir);
if (!fixed.ok) {
  console.error(fixed.log);
  console.error('✗ The repro did not build with the correction (log above). If the message names client-list-fix, Next\'s internals moved.');
  failed = true;
} else {
  const lists = readLists(fixedDir);
  const wrong = Object.keys(EXPECTED).filter((s) => !same(lists[s], EXPECTED[s]));
  console.log(`  ${show(lists)}`);
  if (wrong.length) {
    console.error(`✗ Corrected lists are wrong for ${wrong.join(', ')}. Expected ${show(EXPECTED)}.`);
    failed = true;
  } else {
    console.log('✓ Each screen lists only its own components.');
  }
}

console.log('\nBuilding the repro WITHOUT the correction (upstream Next, informational)…');
const plainDir = stage('upstream', false);
const plain = build(plainDir);
if (!plain.ok) {
  console.log(plain.log);
  console.log('? The uncorrected repro did not build, so whether Next still has the defect is unknown.');
} else {
  const lists = readLists(plainDir);
  console.log(`  ${show(lists)}`);
  const perScreen = Object.keys(EXPECTED).every((s) => same(lists[s], EXPECTED[s]));
  console.log(perScreen
    ? '! Next now writes per-screen lists by itself: the defect looks FIXED upstream. The correction can be removed (DEPLOY_SIZE_PLAN.md Stage 1).'
    : '· The defect is still in this Next: the correction is still needed.');
}

process.exit(failed ? 1 : 0);
