import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filesUnder, readCodeOnly } from './_source-code';
import { safeFileName } from '../../lib/export/deliver-file.ts';

/**
 * ⚖ A FILE THE PAGE MAKES REACHES THE PERSON IN THE STORE APP TOO (One app, Android session 3, 2026-12-16; plan
 * docs/projects/active/ONE_APP_PLAN.md §9, A1 test F: "a tap does nothing"). Android's web view has no downloads of its
 * own, so a blob address clicked through a `download` link, and jsPDF's own `.save()`, do nothing there.
 * lib/export/deliver-file.ts is the one door: the download in a browser, the share sheet in the app.
 *
 * So no client file outside deliver-file.ts makes a blob download (`URL.createObjectURL` beside a `download` link), and
 * nothing calls jsPDF's `.save(` except savePdf's browser branch. A new export goes through deliverFile, savePdf (lib/export/pdf.ts), or one of the four
 * helpers built on them (downloadCSVBlob, downloadXLSX, downloadPDF, the calendar downloads).
 *
 * Out of the scan, with the reason: app/api (server answers); a `download` link to a server or storage address (not a
 * blob): the shell's download handler takes our own attachment answers, and a storage address opens in the phone's browser.
 */

const DOOR = 'lib/export/deliver-file.ts';

function clientFiles(): string[] {
  return ['app', 'components', 'lib']
    .flatMap(dir => [...filesUnder(dir, '.tsx'), ...filesUnder(dir, '.ts')])
    .filter(f => !f.startsWith('app/api/') && f !== DOOR && !f.endsWith('.test.ts'));
}

describe('files reach the person through lib/export/deliver-file.ts (One app, Android session 3)', () => {
  it('no blob download outside the door', () => {
    const hits = clientFiles().filter(f => {
      const code = readCodeOnly(f);
      return /URL\.createObjectURL\(/.test(code) && /\.download\s*=|\bdownload:\s*[\w'"`]/.test(code);
    });
    assert.deepEqual(hits, [], 'make the file with deliverFile (lib/export/deliver-file.ts), which also serves the store app');
  });

  it('no jsPDF .save( anywhere but savePdf\'s own browser branch', () => {
    // savePdf keeps jsPDF's save for a browser (the rendered document check catches that call); its body is the one
    // allowed place, so it is cut out before the scan and its shape is held below.
    const SAVE_PDF = /export function savePdf\([^)]*\)[^{]*\{[^}]*\}/;
    const SAVE = /\b(?:doc|pdf)\.save\(|\)\.save\((?:filename|`|')/;
    const hits = clientFiles().filter(f => {
      const code = readCodeOnly(f);
      return SAVE.test(f === 'lib/export/pdf.ts' ? code.replace(SAVE_PDF, '') : code);
    });
    assert.deepEqual(hits, [], 'use savePdf(doc, filename) from lib/export/pdf.ts');
    const body = readCodeOnly('lib/export/pdf.ts').match(SAVE_PDF)?.[0] ?? '';
    assert.match(body, /if \(canDeliverFilesInApp\(\)\) void deliverFile\(doc\.output\('blob'\), filename\);\s*else doc\.save\(filename\);/,
      'savePdf: the share sheet in the store app, jsPDF\'s own save in a browser');
  });

  it('the four export helpers and the share card end in the door', () => {
    for (const [file, re] of [
      ['lib/export/csv.ts', /deliverFile\(/],
      ['lib/export/xlsx.ts', /deliverFile\(/],
      ['lib/export/ics.ts', /deliverFile\(/],
      ['lib/export/pdf.ts', /export function savePdf\([\s\S]{0,200}deliverFile\(doc\.output\('blob'\)/],
      ['lib/share-card.ts', /shareLinkInApp\(/],
    ] as const) {
      assert.match(readCodeOnly(file), re, `${file} must hand its file to lib/export/deliver-file.ts`);
    }
  });

  it('the door reaches the shell only inside the app, and writes only to the app\'s own cache', () => {
    const code = readCodeOnly(DOOR);
    assert.match(code, /isAppShell\(\)/);
    assert.match(code, /directory: 'CACHE'/, 'the app writes only to its own cache (no storage permission)');
  });

  it('a file name the phone accepts', () => {
    assert.equal(safeFileName('a/b\\c:d*e?.pdf'), 'a-b-c-d-e-.pdf');
    assert.equal(safeFileName('..hidden.csv'), 'hidden.csv');
    assert.equal(safeFileName('   '), 'file');
    assert.equal(safeFileName('x'.repeat(200)).length, 120);
  });
});
