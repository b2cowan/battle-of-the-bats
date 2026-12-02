/**
 * THE DEPLOYED-SIZE READING (DEPLOY_SIZE_PLAN.md Stage 0). scripts/check-deploy-size.mjs is the one home for the method
 * the plan calibrated against Amplify's own figure, and amplify.yml runs it on every build: on dev it stops a build that
 * would leave less than the 10 MB hotfix reserve, on master it only reports. This pins the method on a small fixture
 * tree (what is counted, what is not, links followed and counted once) and the exit codes each branch relies on.
 */
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { measureDeploySize, formatReading, parseArgs, AMPLIFY_CAP_BYTES } from '../../scripts/check-deploy-size.mjs';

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
    const r = run(`--root=${tmp}`, '--fail-under=231');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /hotfix reserve/);
  });

  it('a reading that cannot be taken never fails a report-only build, and does fail a guarded one', () => {
    const missing = path.join(tmp, 'no-such-checkout');
    assert.equal(run(`--root=${missing}`).status, 0);
    assert.equal(run(`--root=${missing}`, '--fail-under=10').status, 2);
  });
});
