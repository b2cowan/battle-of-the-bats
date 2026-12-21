/**
 * THE STORED-PACKAGE READER (DEPLOY_SIZE_PLAN.md Stage 5). scripts/read-amplify-package.mjs reads the index of the package
 * Amplify stored for a build and totals its server folder, the one figure Amplify holds to its cap. `/release` quotes it,
 * and Stage 6 uses its comparison to prove a size cut removed only what it meant to. The AWS calls are not tested here;
 * this pins the parts that turn bytes into the figures: the zip index, what counts as the server folder, the pieces, and
 * the two-package comparison.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  readZipIndex, serverPiece, summarizePackage, comparePackages, pieceChanges, parseArgs,
} from '../../scripts/read-amplify-package.mjs';
import { AMPLIFY_CAP_BYTES } from '../../scripts/check-deploy-size.mjs';

/** A zip's central directory and end record for the given files, after `lead` bytes standing in for the file data. */
function zipIndex(files: Array<[string, number]>, lead = 0): Buffer {
  const records = files.map(([name, size]) => {
    const n = Buffer.from(name, 'utf8');
    const h = Buffer.alloc(46);
    h.writeUInt32LE(0x02014b50, 0);
    h.writeUInt32LE(Math.floor(size / 3), 20); // compressed size: deliberately not the figure that is read
    h.writeUInt32LE(size, 24);
    h.writeUInt16LE(n.length, 28);
    return Buffer.concat([h, n]);
  });
  const dir = Buffer.concat(records);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(lead, 16);
  return Buffer.concat([Buffer.alloc(lead, 1), dir, end]);
}

const S = 'compute/default/';

describe('readZipIndex', () => {
  const files: Array<[string, number]> = [
    [`${S}server.js`, 700], [`${S}.next/`, 0], [`${S}.next/server/app/page.js`, 1200], ['static/_next/static/a.js', 5000],
  ];

  it('reads each file with its uncompressed size and leaves folders out', () => {
    const { entries } = readZipIndex(zipIndex(files, 64));
    assert.deepEqual(entries, [
      { name: `${S}server.js`, size: 700 }, { name: `${S}.next/server/app/page.js`, size: 1200 }, { name: 'static/_next/static/a.js', size: 5000 },
    ]);
  });

  it('reads the same index from only the tail of the file', () => {
    const whole = zipIndex(files, 5000);
    const tail = whole.subarray(4000);
    assert.deepEqual(readZipIndex(tail, 4000).entries, readZipIndex(whole).entries);
  });

  it('says which bytes it needs when the index starts before the tail it was given', () => {
    const whole = zipIndex(files, 5000);
    const read = readZipIndex(whole.subarray(whole.length - 40), whole.length - 40);
    assert.equal(read.entries, undefined);
    assert.equal(read.need!.start, 5000);
  });

  it('refuses bytes that are not a zip, and a zip64 package, instead of misreading them', () => {
    assert.throws(() => readZipIndex(Buffer.alloc(200, 7)), /not a zip/);
    const z = zipIndex(files);
    z.writeUInt16LE(0xffff, z.length - 22 + 10);
    assert.throws(() => readZipIndex(z), /zip64/);
  });
});

describe('summarizePackage', () => {
  const entries = [
    { name: `${S}server.js`, size: 700 },
    { name: `${S}.next/server/app/a/page.js`, size: 1000 },
    { name: `${S}.next/server/app/a/page.js.nft.json`, size: 400 },
    { name: `${S}.next/server/app/a/page_client-reference-manifest.js`, size: 300 },
    { name: `${S}.next/server/app/api/x/route.js`, size: 250 },
    { name: `${S}.next/server/chunks/1.js`, size: 150 },
    { name: `${S}node_modules/.pnpm/next@16.4.6_react@19/node_modules/next/dist/x.js`, size: 2000 },
    { name: `${S}node_modules/.pnpm/@img+sharp-libvips-linux-x64@1.2.4/node_modules/@img/sharp-libvips-linux-x64/lib/a.so`, size: 3000 },
    { name: `${S}node_modules/.pnpm/zod@4.1.0/node_modules/zod/index.js`, size: 100 },
    { name: `${S}public/logo.png`, size: 50 },
    { name: 'compute/deploy-manifest-extra.json', size: 10 },
    { name: 'static/_next/static/chunks/a.js', size: 9000 },
    { name: 'deploy-manifest.json', size: 20 },
  ];
  const s = summarizePackage(entries);

  it('counts everything under compute/ as the server folder and nothing else', () => {
    assert.equal(s.server, 700 + 1000 + 400 + 300 + 250 + 150 + 2000 + 3000 + 100 + 50 + 10);
    assert.equal(s.staticBytes, 9000);
    assert.equal(s.other, 20);
    assert.equal(s.serverFiles, 11);
    assert.equal(s.cap, AMPLIFY_CAP_BYTES);
    assert.equal(s.spare, AMPLIFY_CAP_BYTES - s.server);
  });

  it('names the pieces, largest first, and they add up to the server folder', () => {
    const byName = new Map(s.pieces.map(([k, n, c]) => [k, [n, c]]));
    assert.deepEqual(byName.get('trace lists (*.nft.json)'), [400, 1]);
    assert.deepEqual(byName.get('package: next'), [2000, 1]);
    assert.deepEqual(byName.get('package: @img/sharp-libvips-linux-x64'), [3000, 1]);
    assert.deepEqual(byName.get('packages: all others'), [100, 1]);
    assert.deepEqual(byName.get('client lists'), [300, 1]);
    assert.deepEqual(byName.get('API route bundles (route.js)'), [250, 1]);
    assert.deepEqual(byName.get('screen bundles (page.js)'), [1000, 1]);
    assert.deepEqual(byName.get('shared server chunks'), [150, 1]);
    assert.deepEqual(byName.get('public/ (second copy)'), [50, 1]);
    assert.equal(s.pieces[0][0], 'package: @img/sharp-libvips-linux-x64');
    assert.equal(s.pieces.reduce((t, p) => t + p[1], 0), s.server);
  });

  it('files a trace list as a trace list wherever it sits, and a package file as its package', () => {
    assert.equal(serverPiece('.next/server/chunks/x.js.nft.json'), 'trace lists (*.nft.json)');
    assert.equal(serverPiece('.next/next-server.js.nft.json'), 'trace lists (*.nft.json)');
    assert.equal(serverPiece('node_modules/next/dist/a.js'), 'package: next');
    assert.equal(serverPiece('node_modules/.pnpm/react-dom@19.2.0_react@19.2.0/node_modules/react-dom/index.js'), 'package: react-dom');
    assert.equal(serverPiece('lib/legal-documents/privacy/2026-12-21.md'), 'traced repo files and start-up files');
  });
});

describe('comparePackages', () => {
  const before = [
    { name: `${S}.next/server/app/a/page.js`, size: 1000 },
    { name: `${S}.next/server/app/a/page.js.nft.json`, size: 400 },
    { name: `${S}.next/server/app/b/route.js.nft.json`, size: 600 },
    { name: `${S}node_modules/next/dist/x.js`, size: 2000 },
    { name: `${S}node_modules/sharp/lib/a.node`, size: 3000 },
    { name: 'static/_next/static/chunks/a.js', size: 9000 },
  ];

  it('a cut that removed only the trace lists: lists gone, packages identical, nothing else touched', () => {
    const after = before.filter((e) => !e.name.endsWith('.nft.json'));
    const c = comparePackages(after, before);
    assert.equal(c.listsRemoved, 2);
    assert.equal(c.listsRemovedBytes, 1000);
    assert.equal(c.listsKept, 0);
    assert.deepEqual(c.removed, []);
    assert.deepEqual(c.added, []);
    assert.deepEqual(c.resized, []);
    assert.deepEqual(c.packages, { same: 2, removed: 0, added: 0, resized: 0, bytesA: 5000, bytesB: 5000 });
    assert.deepEqual(pieceChanges(summarizePackage(after), summarizePackage(before)), [['trace lists (*.nft.json)', -1000]]);
  });

  it('a cut the packaging ignored: every list is still there', () => {
    const c = comparePackages(before, before);
    assert.equal(c.listsRemoved, 0);
    assert.equal(c.listsKept, 2);
  });

  it('a package file that went missing or changed size is reported, never folded into the lists', () => {
    const after = [
      { name: `${S}.next/server/app/a/page.js`, size: 1100 },
      { name: `${S}node_modules/next/dist/x.js`, size: 1999 },
      { name: `${S}node_modules/next/dist/new.js`, size: 5 },
    ];
    const c = comparePackages(after, before);
    assert.equal(c.listsRemoved, 2);
    assert.deepEqual(c.removed, [['node_modules/sharp/lib/a.node', 3000]]);
    assert.deepEqual(c.added, [['node_modules/next/dist/new.js', 5]]);
    assert.deepEqual(c.resized, [['.next/server/app/a/page.js', 1000, 1100], ['node_modules/next/dist/x.js', 2000, 1999]]);
    assert.equal(c.packages.removed, 1);
    assert.equal(c.packages.added, 1);
    assert.equal(c.packages.resized, 1);
    assert.equal(c.packages.same, 0);
    assert.equal(c.resizedNet, 100 - 1);
  });

  it('lists that grew or shrank between two builds are a net figure of their own', () => {
    const after = before.map((e) => (e.name.endsWith('a/page.js.nft.json') ? { ...e, size: 450 } : e));
    const c = comparePackages(after, before);
    assert.equal(c.listsNet, 50);
    assert.equal(c.listsKept, 2);
    assert.deepEqual(c.resized, []);
    assert.deepEqual(pieceChanges(summarizePackage(after), summarizePackage(before)), [['trace lists (*.nft.json)', 50]]);
  });

  it('ignores the static folder: it is not part of what the cap counts', () => {
    const after = before.filter((e) => !e.name.startsWith('static/'));
    const c = comparePackages(after, before);
    assert.deepEqual([c.removed, c.added, c.resized, c.listsRemoved], [[], [], [], 0]);
  });
});

describe('parseArgs', () => {
  it('defaults to the newest dev job', () => {
    assert.deepEqual(parseArgs([]), { branch: 'dev', job: null, compare: null });
  });
  it('reads a branch, a job and a job to compare with', () => {
    assert.deepEqual(parseArgs(['--branch=master', '--job=306', '--compare=305']), { branch: 'master', job: 306, compare: 305 });
  });
  it('refuses what it does not understand', () => {
    assert.throws(() => parseArgs(['--job=abc']), /job number/);
    assert.throws(() => parseArgs(['--branch=a b']), /branch name/);
    assert.throws(() => parseArgs(['--fail-under=10']), /unknown argument/);
  });
});
