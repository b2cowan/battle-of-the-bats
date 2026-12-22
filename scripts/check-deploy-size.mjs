/**
 * npm run check:deploy-size — how big is the deployed build, and how much room is left under Amplify's cap?
 *
 * THE ONE HOME FOR THE MEASURING METHOD (docs/projects/active/DEPLOY_SIZE_PLAN.md §12.1). Amplify refuses a build whose
 * SERVER FOLDER is over 230,686,720 bytes (220 MiB), and a bigger build machine does not raise it.
 *
 * WHAT AMPLIFY COUNTS, PROVEN 2026-12-21. Amplify stores the package it builds for every job. Its `compute/default` folder
 * for the refused dev job 430 is 237,404,909 bytes, the figure Amplify printed; the browser files sit beside it in
 * `static/` and are not held to the cap. That folder is the SIZE of `.next/standalone` as this script reads it, plus a
 * fixed amount (AMPLIFY_ADDS_BYTES): within 3 bytes on dev jobs 506 and 507, and to the byte on eight before them. So,
 * where a `.next/standalone` exists (Amplify's build always has one), the first line and `--fail-under` use
 *   - `.next/standalone`, links inside it followed and each real file once, PLUS that fixed amount.
 * `.next/static` and `public/` are printed as not counted. `npm run check:deploy-package` reads the stored package
 * itself, which is the way to check this reading against Amplify's own.
 *
 * ⚠ EQUAL IN SIZE, NOT A COPY. Dev job 508 (2026-12-21) deleted the per-route trace lists from standalone only: this
 * reading fell 49.7 MB and Amplify's package did not change at all. Amplify takes the `.next` part of its server folder
 * from the build's own `.next/server`; standalone's copy only happens to be the same bytes. So this reading is true only
 * while the two match. Nothing may be deleted from one and not the other (amplify.yml carries the same warning).
 *   Deleting the lists from BOTH (dev job 510, 2026-12-21, owner ruling A11) did not keep them matched either: Amplify's
 *   packaging reads the original lists to choose what to ship, so its package lost 184 package files, its copy of
 *   `public/` and 38 traced files besides the lists (130.6 MB), while standalone, already assembled, still held them and
 *   this reading said 140.1 MB. The lists must stay; the line came out the same hour (DEPLOY_SIZE_PLAN.md Stage 6).
 *
 * A plain local build has no `.next/standalone`. There the older estimate is printed instead (`.next` without `trace`,
 * `types` and `dev`, plus every file the trace lists name outside `.next`, plus `public/`): good for comparing two local
 * builds, not a reading of what Amplify ships. Build with NEXT_PRIVATE_STANDALONE=true to read the true rule locally.
 *
 * It reads a finished build and NEVER builds. Run it after a local `next build --webpack`, or as amplify.yml does,
 * after `pnpm prune --prod` and the `rm` lines, so it reads what Amplify is about to package.
 *
 *   node scripts/check-deploy-size.mjs                    print the reading; always exits 0 (report-only)
 *   node scripts/check-deploy-size.mjs --fail-under=10    exit 1 when less than 10 MB would be left (dev's hotfix reserve)
 *   node scripts/check-deploy-size.mjs --root=<dir>       read another checkout's build (default: this repo)
 *
 * MB here is 1,000,000 bytes, as in the plan's tables. The first line always starts "Deployed size:" so the release
 * summary can quote it from the staging build's log (.claude/commands/release.md §1d).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AMPLIFY_CAP_BYTES = 230_686_720;
/**
 * What Amplify adds to the server folder after our build commands (its start script and the parts of `next` and
 * `react-dom` its own server wrapper pulls in). Measured as the stored package's `compute/` minus `.next/standalone` as this
 * script read it in the same build: 4,197,211 bytes on dev jobs 437, 438 and 449, 4,197,209 on 458 and 478, 4,215,411 on
 * 499 and 502 (2026-12-02 to 2026-12-21). It does not grow with the app. If `npm run check:deploy-package` ever disagrees
 * with the first line by more than a few KB, this is the number to re-measure.
 * 829,313 since 2026-12-21: 4,215,411 less Next's documentation (`next/dist/docs`, 475 files, 3,386,098 bytes on dev job
 * 513), which amplify.yml now deletes before Amplify packages (owner ask A12; DEPLOY_SIZE_PLAN.md Stage 8). Keep the two
 * together: restoring the docs without restoring this number makes the reading 3.4 MB short.
 * 738,488 since dev job 515 (2026-12-21): part of what Amplify adds is Next's four server-level trace lists, which
 * standalone does not hold (`.next/next-server.js.nft.json`, `next-minimal-server`, `server/middleware`,
 * `server/instrumentation`). They name Next's store folder, so .npmrc's 60-character cap (owner ask A13) shortened them
 * by 90,801 bytes (job 514 -> 515). A change to how packages are installed can move this number; re-measure it then.
 */
export const AMPLIFY_ADDS_BYTES = 738_488;
const EXCLUDED_TOP = new Set(['trace', 'types', 'dev']);

const mb = (n) => (n / 1e6).toFixed(1);

/**
 * Every file under `dir`, as [absolute path, bytes]. A link is measured as what it points at (a linked folder by its
 * contents), since the packaged copy holds the real bytes. `visited` holds real folders already walked, so a link
 * loop or two links to one folder are walked once.
 */
function* filesUnder(dir, skipTop = null, visited = new Set()) {
  let real;
  try { real = fs.realpathSync(dir); } catch { return; }
  if (visited.has(real)) return;
  visited.add(real);
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (skipTop && skipTop.has(e.name)) continue;
    const p = path.join(dir, e.name);
    let st;
    try { st = e.isSymbolicLink() ? fs.statSync(p) : e; } catch { continue; } // a dangling link ships nothing
    if (st.isDirectory()) yield* filesUnder(p, null, visited);
    else if (st.isFile()) yield [p, e.isSymbolicLink() ? st.size : fs.statSync(p).size];
  }
}

/** What a `.next` file is, for the "top pieces" lines. */
function nextPiece(rel) {
  if (rel.startsWith('server/app/')) {
    if (rel.endsWith('_client-reference-manifest.js')) return 'client lists (page_client-reference-manifest.js)';
    if (rel.endsWith('.nft.json')) return 'trace lists (*.nft.json)';
    if (/\/page\.js$/.test(rel)) return 'screen bundles (page.js)';
    if (/\/route\.js$/.test(rel)) return 'API route bundles (route.js)';
    return 'other server/app files';
  }
  if (rel.endsWith('.nft.json')) return 'trace lists (*.nft.json)';
  if (rel.startsWith('server/chunks/')) return 'shared server chunks';
  if (rel.startsWith('server/')) return 'other server files';
  if (rel.startsWith('static/chunks/')) return 'browser JavaScript (static/chunks)';
  if (rel.startsWith('static/')) return 'other static files';
  if (rel.startsWith('cache/')) return 'build cache';
  return 'other .next files';
}

/** The package a traced node_modules file belongs to (pnpm store folder or plain layout). */
function tracedPackage(rel) {
  const m = rel.match(/node_modules\/\.pnpm\/([^/]+)/) || rel.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
  if (!m) return 'node_modules (other)';
  // `next@16.4.6_@babel+core@…` → `next`; `@img+sharp-win32-x64@0.34.5` → `@img/sharp-win32-x64`.
  return m[1].replace(/@\d[^_]*(_.*)?$/, '').replace(/^(@[^+/]+)\+/, '$1/');
}

/**
 * Measures the deployed size of the build in `root`.
 * @returns {{ total: number, cap: number, spare: number, dotNext: number, traced: number, tracedMissing: number,
 *   publicBytes: number, pieces: [string, number][], packages: [string, number][], folders: [string, number][] }}
 */
export function measureDeploySize(root) {
  const nextDir = path.join(root, '.next');
  if (!fs.existsSync(nextDir)) throw new Error(`no build to read: ${nextDir} does not exist (this script never builds)`);
  const realNext = fs.realpathSync(nextDir);

  const pieces = new Map();
  const add = (map, k, n) => map.set(k, (map.get(k) || 0) + n);
  let dotNext = 0;
  const traceLists = [];
  // By top-level entry, and one level into cache/: what is actually on the machine (calibration, plan §8).
  const folders = new Map();
  for (const [file, size] of filesUnder(nextDir, EXCLUDED_TOP)) {
    dotNext += size;
    const rel = path.relative(nextDir, file).split(path.sep).join('/');
    add(pieces, nextPiece(rel), size);
    const parts = rel.split('/');
    add(folders, parts[0] === 'cache' && parts.length > 2 ? `cache/${parts[1]}` : parts.length > 1 ? `${parts[0]}/` : parts[0], size);
    if (rel.endsWith('.nft.json')) traceLists.push(file);
  }

  // Traced files outside .next, each real file once.
  const seen = new Set();
  const packages = new Map();
  let traced = 0, tracedMissing = 0;
  for (const list of traceLists) {
    let files;
    try { files = JSON.parse(fs.readFileSync(list, 'utf8')).files || []; } catch { continue; }
    for (const f of files) {
      const abs = path.resolve(path.dirname(list), f);
      let real;
      try { real = fs.realpathSync(abs); } catch { tracedMissing++; continue; }
      if (seen.has(real)) continue;
      seen.add(real);
      if (real === realNext || real.startsWith(realNext + path.sep)) continue; // already counted above
      let st;
      try { st = fs.statSync(real); } catch { tracedMissing++; continue; }
      if (!st.isFile()) continue;
      traced += st.size;
      const rel = path.relative(root, real).split(path.sep).join('/');
      if (rel.includes('node_modules/')) {
        add(pieces, 'traced packages (node_modules)', st.size);
        add(packages, tracedPackage(rel), st.size);
      } else {
        add(pieces, 'traced repo files', st.size);
      }
    }
  }

  let publicBytes = 0;
  for (const [, size] of filesUnder(path.join(root, 'public'))) publicBytes += size;
  if (publicBytes) add(pieces, 'public/', publicBytes);

  const total = dotNext + traced + publicBytes;
  const byBytes = (m) => [...m.entries()].sort((a, b) => b[1] - a[1]);
  return {
    total, cap: AMPLIFY_CAP_BYTES, spare: AMPLIFY_CAP_BYTES - total, dotNext, traced, tracedMissing, publicBytes,
    pieces: byBytes(pieces), packages: byBytes(packages), folders: byBytes(folders),
    serverFolder: measureServerFolder(root),
  };
}

/**
 * The piece of `.next/standalone` a file belongs to, for the "inside standalone/" lines: a package in its node_modules,
 * a sub-folder of its `.next/server`, or the top-level entry.
 */
function standalonePiece(rel) {
  if (rel.includes('node_modules/')) return `node_modules: ${tracedPackage(rel)}`;
  const dirs = rel.split('/').slice(0, -1);
  if (!dirs.length) return rel; // a file at the top, such as server.js
  // Two levels into the screens and API routes (`.next/server/app/api/admin/`), one into the rest of `.next`.
  const depth = rel.startsWith('.next/server/app/') ? 5 : rel.startsWith('.next/') ? 3 : 1;
  return `${dirs.slice(0, depth).join('/')}/`;
}

/**
 * THE SERVER FOLDER AMPLIFY HOLDS TO THE CAP (plan §12.1, proven on the stored packages). Amplify's Next.js support builds
 * with `.next/standalone` (Next's `NEXT_PRIVATE_STANDALONE` switch), which holds the server, its copy of the traced
 * packages and the trace-listed files; Amplify's `compute/default` is that folder's size plus AMPLIFY_ADDS_BYTES (the same
 * size, not a copy of it: see the warning at the top of this file). Counted with
 * links inside standalone/ followed and each real file once; links that leave standalone/ are reported, not counted (see
 * `walk`). `.next/static` and `public/` are measured too, because they ship beside it, but they are NOT part of the
 * figure. Null when there is no `.next/standalone` (a plain local build does not write one: build with
 * `NEXT_PRIVATE_STANDALONE=true` to read the same rule here).
 */
export function measureServerFolder(root) {
  const nextDir = path.join(root, '.next');
  const standaloneDir = path.join(nextDir, 'standalone');
  if (!fs.existsSync(standaloneDir)) return null;
  const realStandalone = fs.realpathSync(standaloneDir);
  const visited = new Set();
  const inside = new Map();
  let standalone = 0, staticBytes = 0, publicBytes = 0, outsideLinked = 0, traceListBytes = 0, traceListFiles = 0;
  // Links inside standalone/ (pnpm's layout) are followed, each real file once. A link that leaves standalone/ is NOT
  // counted: what is shipped is the folder's own contents. Next on Windows links its top-level packages to the build's
  // full copies (`next` alone is 220 MB there) where Linux keeps them inside; it is reported below so a build that does it
  // is visible instead of silently adding or hiding megabytes.
  const walk = (dir) => {
    let real;
    try { real = fs.realpathSync(dir); } catch { return; }
    if (visited.has(real)) return;
    visited.add(real);
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      let st;
      try { st = e.isSymbolicLink() ? fs.statSync(p) : e; } catch { continue; }
      if (e.isSymbolicLink()) {
        let target;
        try { target = fs.realpathSync(p); } catch { continue; }
        if (target !== realStandalone && !target.startsWith(realStandalone + path.sep)) {
          if (st.isDirectory()) { for (const [, n] of filesUnder(p, null, visited)) outsideLinked += n; } else outsideLinked += st.size;
          continue;
        }
      }
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) {
        const size = e.isSymbolicLink() ? st.size : fs.statSync(p).size;
        standalone += size;
        const rel = path.relative(standaloneDir, p).split(path.sep).join('/');
        // The per-route trace lists: packing instructions the running server never opens (plan §12.8).
        if (rel.endsWith('.nft.json')) { traceListBytes += size; traceListFiles++; }
        const k = standalonePiece(rel);
        inside.set(k, (inside.get(k) || 0) + size);
      }
    }
  };
  walk(standaloneDir);
  for (const [, size] of filesUnder(path.join(nextDir, 'static'), null, visited)) staticBytes += size;
  for (const [, size] of filesUnder(path.join(root, 'public'), null, visited)) publicBytes += size;
  const total = standalone + AMPLIFY_ADDS_BYTES;
  return {
    total, cap: AMPLIFY_CAP_BYTES, spare: AMPLIFY_CAP_BYTES - total, standalone, added: AMPLIFY_ADDS_BYTES,
    staticBytes, publicBytes, outsideLinked, traceListBytes, traceListFiles,
    inside: [...inside.entries()].sort((a, b) => b[1] - a[1]),
  };
}

/**
 * The figure the first line (and `--fail-under`) uses. Where a `.next/standalone` exists (Amplify's build always has one) it is
 * the server folder Amplify holds to the cap; otherwise the older estimate. The first line names which.
 */
export function headline(r) {
  const s = r.serverFolder;
  return s
    ? { total: s.total, spare: s.spare, rule: 'server folder: .next/standalone + what Amplify adds; browser files are not counted' }
    : { total: r.total, spare: r.spare, rule: '.next + traced files + public; a plain local build, not the layout Amplify packages' };
}

/** The printed reading. The first line is the one the release summary quotes. */
export function formatReading(r, { top = 8, insideTop = 15 } = {}) {
  const h = headline(r);
  const lines = [
    `Deployed size: ${mb(h.total)} MB of Amplify's ${mb(r.cap)} MB cap, ${mb(h.spare)} MB to spare `
      + `(${h.total.toLocaleString('en-CA')} of ${r.cap.toLocaleString('en-CA')} bytes) [${h.rule}]`,
  ];
  const s = r.serverFolder;
  if (s) {
    lines.push(
      `  standalone ${mb(s.standalone)} · Amplify adds ${mb(s.added)} · of which trace lists (*.nft.json) ${mb(s.traceListBytes)} MB `
        + `in ${s.traceListFiles.toLocaleString('en-CA')} files`
        + (s.outsideLinked ? ` · NOT counted: ${mb(s.outsideLinked)} MB reached through links that leave standalone/` : ''),
      `  Not counted, shipped beside it: static ${mb(s.staticBytes)} · public ${mb(s.publicBytes)} MB`,
      '  Top pieces inside standalone/ (MB):',
      ...s.inside.slice(0, insideTop).map(([k, n]) => `    ${mb(n).padStart(6)}  ${k}`),
    );
  } else {
    lines.push(
      `  .next ${mb(r.dotNext)} · traced files ${mb(r.traced)} · public ${mb(r.publicBytes)} MB`
        + (r.tracedMissing ? ` · ${r.tracedMissing} traced path(s) not on disk, not counted` : ''),
      '  Top pieces (MB):',
      ...r.pieces.slice(0, top).map(([k, n]) => `    ${mb(n).padStart(6)}  ${k}`),
    );
    if (r.packages.length) {
      lines.push(`  Top traced packages (MB): ${r.packages.slice(0, 5).map(([k, n]) => `${k} ${mb(n)}`).join(' · ')}`);
    }
    lines.push(
      '  No .next/standalone here, so this is the older estimate. Amplify builds with it; a plain local build does not '
        + '(build with NEXT_PRIVATE_STANDALONE=true to read what Amplify counts).',
    );
  }
  if (r.folders?.length) {
    lines.push(`  .next by folder (MB): ${r.folders.slice(0, 12).map(([k, n]) => `${k} ${mb(n)}`).join(' · ')}`);
  }
  return lines.join('\n');
}

/** Parses `--fail-under=<MB>` and `--root=<dir>`. */
export function parseArgs(argv) {
  const out = { failUnderMb: null, root: null };
  for (const a of argv) {
    const fu = a.match(/^--fail-under=(.+)$/);
    if (fu) {
      const n = Number(fu[1]);
      if (!Number.isFinite(n) || n < 0) throw new Error(`--fail-under needs a number of MB, got "${fu[1]}"`);
      out.failUnderMb = n;
      continue;
    }
    const rt = a.match(/^--root=(.+)$/);
    if (rt) { out.root = rt[1]; continue; }
    throw new Error(`unknown argument "${a}"`);
  }
  return out;
}

function main() {
  let args;
  try { args = parseArgs(process.argv.slice(2)); } catch (e) {
    console.error(`check-deploy-size: ${e.message}`);
    process.exit(2);
  }
  const root = path.resolve(args.root || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  let reading;
  try {
    reading = measureDeploySize(root);
  } catch (e) {
    // Report-only must never fail a build (master): only the --fail-under form turns an error into a stop.
    console.error(`Deployed size: could not be measured: ${e.message}`);
    process.exit(args.failUnderMb === null ? 0 : 2);
  }
  console.log(formatReading(reading));
  if (args.failUnderMb !== null && headline(reading).spare < args.failUnderMb * 1e6) {
    console.error(
      `✗ Less than ${args.failUnderMb} MB would be left under Amplify's cap (${mb(headline(reading).spare)} MB). This is the hotfix `
      + 'reserve: a dev build this full would hand master a release with no room for a hotfix. Shrink the build first '
      + '(docs/projects/active/DEPLOY_SIZE_PLAN.md §12.3 lists the cuts).',
    );
    process.exit(1);
  }
}

// Run as a script, not when a test imports it. Node gives this module its REAL path while argv keeps the path as typed,
// so both are resolved through links (a linked checkout folder would otherwise skip main() and print nothing: the dev
// stop silently off). Compared case-blind: Windows may spell the drive letter either way.
const realOrSelf = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const invoked = !!process.argv[1]
  && realOrSelf(process.argv[1]).toLowerCase() === realOrSelf(fileURLToPath(import.meta.url)).toLowerCase();
if (invoked) main();
