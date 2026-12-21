/**
 * THE DEPLOYED-SIZE READING (DEPLOY_SIZE_PLAN.md Stages 0 and 5). scripts/check-deploy-size.mjs is the one home for the
 * method, and amplify.yml runs it on every build: on dev it stops a build that would leave less than the 10 MB hotfix
 * reserve, on master it only reports. The figure is the SERVER FOLDER Amplify holds to its cap (`.next/standalone` plus
 * the fixed amount Amplify adds), proven against Amplify's stored packages 2026-12-21; the browser files are not counted.
 * This pins the method on a small fixture tree (what is counted, what is not, links followed and counted once) and the
 * exit codes each branch relies on.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  measureDeploySize, measureServerFolder, headline, formatReading, parseArgs, AMPLIFY_CAP_BYTES, AMPLIFY_ADDS_BYTES,
} from '../../scripts/check-deploy-size.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SCRIPT = path.join(ROOT, 'scripts', 'check-deploy-size.mjs');

let tmp = '';
const put = (rel: string, bytes: number | string) => {
  const p = path.join(tmp, ...rel.split('/'));
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, typeof bytes === 'string' ? bytes : 'x'.repeat(bytes));
  return p;
};
const size = (rel: string) => fs.statSync(path.join(tmp, ...rel.split('/'))).size;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-'));
  put('.next/server/app/a/page.js', 100);
  put('.next/server/app/a/page_client-reference-manifest.js', 70);
  put('.next/server/chunks/x.js', 50);
  put('.next/cache/fetch', 10);
  put('.next/trace', 1000); // removed by amplify.yml
  put('.next/types/routes.d.ts', 500); // removed by amplify.yml
  put('.next/dev/cache', 500); // only `next dev` writes it
  put('node_modules/.pnpm/pkg@1.0.0/node_modules/pkg/index.js', 200);
  // pnpm's layout: node_modules/pkg is a link into the store. A junction needs no rights on Windows.
  fs.symlinkSync(path.join(tmp, 'node_modules/.pnpm/pkg@1.0.0/node_modules/pkg'), path.join(tmp, 'node_modules/pkg'), 'junction');
  put('lib/data.md', 30);
  put('public/icon.png', 40);
  // A linked folder ships its contents: counted by what it points at, once.
  put('assets/logo.png', 25);
  fs.symlinkSync(path.join(tmp, 'assets'), path.join(tmp, 'public/linked'), 'junction');
  put('.next/server/app/a/page.js.nft.json', JSON.stringify({
    version: 1,
    files: ['../../../../node_modules/pkg/index.js', '../../../../lib/data.md', '../../chunks/x.js', '../../../../node_modules/gone.js'],
  }));
  // The same package reached through the store path: one real file, counted once.
  put('.next/server/app/b/page.js.nft.json', JSON.stringify({
    version: 1, files: ['../../../../node_modules/.pnpm/pkg@1.0.0/node_modules/pkg/index.js'],
  }));
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('measureDeploySize', () => {
  it('counts .next without trace, types and dev, the traced files outside .next once each, and public/ (links followed)', () => {
    const r = measureDeploySize(tmp);
    const dotNext = 100 + 70 + 50 + 10 + size('.next/server/app/a/page.js.nft.json') + size('.next/server/app/b/page.js.nft.json');
    assert.equal(r.dotNext, dotNext);
    assert.equal(r.traced, 200 + 30, 'the package once (two paths, one real file) and the repo file; x.js is already in .next');
    assert.equal(r.tracedMissing, 1);
    assert.equal(r.publicBytes, 40 + 25, 'the linked folder counted by its contents');
    assert.equal(r.total, dotNext + 230 + 65);
    assert.equal(r.spare, AMPLIFY_CAP_BYTES - r.total);
    assert.deepEqual(r.packages, [['pkg', 200]]);
    const pieces = Object.fromEntries(r.pieces);
    assert.equal(pieces['client lists (page_client-reference-manifest.js)'], 70);
    assert.equal(pieces['traced packages (node_modules)'], 200);
    assert.equal(pieces['traced repo files'], 30);
    const folders = Object.fromEntries(r.folders);
    assert.equal(folders['cache/'], 10, 'a file directly in cache/ counts under cache/');
    assert.equal(folders['server/'], 100 + 70 + 50 + size('.next/server/app/a/page.js.nft.json') + size('.next/server/app/b/page.js.nft.json'));
  });

  it('refuses when there is no build to read (it never builds)', () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-empty-'));
    try { assert.throws(() => measureDeploySize(empty), /never builds/); } finally { fs.rmSync(empty, { recursive: true }); }
  });

  it('starts its output with the line the release summary quotes', () => {
    const out = formatReading(measureDeploySize(tmp));
    assert.match(out.split('\n')[0], /^Deployed size: 0\.0 MB of Amplify's 230\.7 MB cap, 230\.7 MB to spare \(/);
  });
});

describe('the server folder Amplify holds to the cap (standalone/ + what Amplify adds)', () => {
  let sa = '';
  const putSa = (rel: string, bytes: number) => {
    const p = path.join(sa, ...rel.split('/'));
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, 'x'.repeat(bytes));
  };
  before(() => {
    sa = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-sa-'));
    putSa('.next/standalone/server.js', 10);
    putSa('.next/standalone/.next/server/app/api/admin/route.js', 20);
    putSa('.next/standalone/.next/server/chunks/c.js', 30);
    putSa('.next/standalone/.next/server/app/api/admin/route.js.nft.json', 15); // a trace list: shipped, never opened
    putSa('.next/standalone/node_modules/.pnpm/pkg@1.0.0/node_modules/pkg/index.js', 200);
    // pnpm's layout inside standalone too: a link to the store folder, one real file.
    fs.symlinkSync(
      path.join(sa, '.next/standalone/node_modules/.pnpm/pkg@1.0.0/node_modules/pkg'),
      path.join(sa, '.next/standalone/node_modules/pkg'), 'junction',
    );
    putSa('.next/static/chunks/b.js', 40);
    putSa('.next/cache/webpack/huge', 5000); // restored by cache.paths, not shipped
    putSa('.next/server/app/a/page.js', 60); // the plain output beside standalone: not part of this rule
    putSa('public/icon.png', 7);
  });
  after(() => fs.rmSync(sa, { recursive: true, force: true }));

  it('counts standalone (each real file once) plus what Amplify adds, and NOT the browser files beside it', () => {
    const s = measureServerFolder(sa)!;
    assert.equal(s.standalone, 10 + 20 + 30 + 15 + 200);
    assert.equal(s.added, AMPLIFY_ADDS_BYTES);
    assert.equal(s.total, 275 + AMPLIFY_ADDS_BYTES, 'static and public ship beside the server folder and are not held to the cap');
    assert.equal(s.spare, AMPLIFY_CAP_BYTES - s.total);
    assert.equal(s.staticBytes, 40, 'still measured, to be printed as not counted');
    assert.equal(s.publicBytes, 7);
  });

  it('says how much of the folder is trace lists', () => {
    const s = measureServerFolder(sa)!;
    assert.equal(s.traceListBytes, 15);
    assert.equal(s.traceListFiles, 1);
    assert.match(formatReading(measureDeploySize(sa)), /of which trace lists \(\*\.nft\.json\) 0\.0 MB in 1 files/);
  });

  it('names the biggest pieces inside standalone/: packages, and sub-folders of the server', () => {
    const inside = Object.fromEntries(measureServerFolder(sa)!.inside);
    assert.equal(inside['node_modules: pkg'], 200);
    assert.equal(inside['.next/server/chunks/'], 30);
    assert.equal(inside['.next/server/app/api/admin/'], 20 + 15);
    assert.equal(inside['server.js'], 10);
  });

  it('the first line and --fail-under follow this rule where standalone/ exists, the older method where it does not', () => {
    const withSa = measureDeploySize(sa);
    assert.equal(headline(withSa).total, 275 + AMPLIFY_ADDS_BYTES);
    assert.match(formatReading(withSa).split('\n')[0], /^Deployed size: 4\.2 MB .* bytes\) \[server folder: \.next\/standalone \+ what Amplify adds; browser files are not counted\]$/);
    assert.equal(headline(measureDeploySize(tmp)).total, measureDeploySize(tmp).total);
    assert.match(formatReading(measureDeploySize(tmp)).split('\n')[0], /\[\.next \+ traced files \+ public;/);
  });

  it('does not count what a link leaves standalone/ to reach (Windows links its packages to the full copies), but says so', () => {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-out-'));
    try {
      const big = path.join(out, 'full-pkg');
      fs.mkdirSync(big);
      fs.writeFileSync(path.join(big, 'huge.js'), 'x'.repeat(5000));
      fs.mkdirSync(path.join(out, '.next/standalone/node_modules'), { recursive: true });
      fs.writeFileSync(path.join(out, '.next/standalone/server.js'), 'x'.repeat(10));
      fs.symlinkSync(big, path.join(out, '.next/standalone/node_modules/pkg'), 'junction');
      const s = measureServerFolder(out)!;
      assert.equal(s.standalone, 10);
      assert.equal(s.outsideLinked, 5000);
      assert.match(formatReading(measureDeploySize(out)), /NOT counted: 0\.0 MB reached through links that leave standalone\//);
    } finally { fs.rmSync(out, { recursive: true, force: true }); }
  });

  it('prints what is counted and what is not, and says how to get it when there is no standalone/', () => {
    const out = formatReading(measureDeploySize(sa));
    assert.match(out, /standalone 0\.0 · Amplify adds 4\.2 /);
    assert.match(out, /Not counted, shipped beside it: static 0\.0 · public 0\.0 MB/);
    assert.match(out, /Top pieces inside standalone\/ \(MB\):/);
    assert.doesNotMatch(out, /Top traced packages/, 'the older estimate is not printed beside the true figure');
    assert.equal(measureServerFolder(tmp), null);
    const plain = formatReading(measureDeploySize(tmp));
    assert.match(plain, /No \.next\/standalone here, so this is the older estimate.*NEXT_PRIVATE_STANDALONE=true/);
    assert.match(plain, /Top pieces \(MB\):/);
  });
});

describe('arguments', () => {
  it('reads --fail-under and --root, and refuses anything else', () => {
    assert.deepEqual(parseArgs(['--fail-under=10', '--root=/x']), { failUnderMb: 10, root: '/x' });
    assert.throws(() => parseArgs(['--fail-under=ten']), /needs a number/);
    assert.throws(() => parseArgs(['--fail-undr=10']), /unknown argument/);
  });
});

describe('exit codes (what amplify.yml relies on)', () => {
  const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

  it('report-only exits 0 and prints the reading', () => {
    const r = run(`--root=${tmp}`);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^Deployed size: /);
  });

  it('--fail-under stops the build only when the room left is under the line', () => {
    assert.equal(run(`--root=${tmp}`, '--fail-under=10').status, 0);
    // The line is measured on the server folder: 230.7 MB cap less the 4.2 MB Amplify adds leaves about 226.5.
    const big = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-big-'));
    try {
      fs.mkdirSync(path.join(big, '.next/standalone'), { recursive: true });
      fs.writeFileSync(path.join(big, '.next/standalone/server.js'), 'x'.repeat(10));
      fs.mkdirSync(path.join(big, '.next/static'), { recursive: true });
      fs.writeFileSync(path.join(big, '.next/static/huge.js'), 'x'.repeat(3_000_000)); // browser files never trip the stop
      assert.equal(run(`--root=${big}`, '--fail-under=226').status, 0);
      assert.equal(run(`--root=${big}`, '--fail-under=227').status, 1);
    } finally { fs.rmSync(big, { recursive: true, force: true }); }
    const r = run(`--root=${tmp}`, '--fail-under=231');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /hotfix reserve/);
  });

  it('a reading that cannot be taken never fails a report-only build, and does fail a guarded one', () => {
    const missing = path.join(tmp, 'no-such-checkout');
    assert.equal(run(`--root=${missing}`).status, 0);
    assert.equal(run(`--root=${missing}`, '--fail-under=10').status, 2);
  });

  it('a build with no trace lists anywhere still gives a reading, and the guarded build passes (Stage 6, A11)', () => {
    // amplify.yml may delete every per-route *.nft.json from both copies before the reading. Nothing in the reading
    // may depend on a list existing: a reading that cannot be taken fails a dev build under --fail-under.
    const bare = fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-size-bare-'));
    try {
      const w = (rel: string, bytes: number) => {
        const p = path.join(bare, ...rel.split('/'));
        fs.mkdirSync(path.dirname(p), { recursive: true });
        fs.writeFileSync(p, 'x'.repeat(bytes));
      };
      w('.next/standalone/server.js', 10);
      w('.next/standalone/.next/server/app/a/page.js', 20);
      w('.next/standalone/node_modules/pkg/index.js', 30);
      w('.next/server/app/a/page.js', 20);
      w('.next/static/chunks/b.js', 40);
      const s = measureServerFolder(bare)!;
      assert.equal(s.traceListFiles, 0);
      assert.equal(s.traceListBytes, 0);
      assert.equal(s.standalone, 60);
      const r = run(`--root=${bare}`, '--fail-under=10');
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /^Deployed size: /);
      assert.match(r.stdout, /of which trace lists \(\*\.nft\.json\) 0\.0 MB in 0 files/);
    } finally { fs.rmSync(bare, { recursive: true, force: true }); }
  });
});
