/**
 * OPENING HELP ANSWERS THE TAP (owner 2026-12-21: More → Help closed the menu, then sat on the old screen for seconds).
 * Two things make the loading line show, and both are needed:
 *   1. each workspace's guide has a `loading.tsx`;
 *   2. every guide page is drawn in the BROWSER. Drawn by the server, the whole guide rides in the reply, the loading line
 *      waits inside that same reply, and the screen does not change until all of it has arrived (measured: 6 s, no line).
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const GUIDE_ROOTS = ['app/coaches/help', 'app/[orgSlug]/coaches/help', 'app/[orgSlug]/admin/help'];

const pagesUnder = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? pagesUnder(`${dir}/${entry.name}`) : entry.name === 'page.tsx' ? [`${dir}/${entry.name}`] : []);

describe('opening Help answers the tap', () => {
  it('each guide has a loading line', () => {
    for (const root of GUIDE_ROOTS) assert.ok(existsSync(`${root}/loading.tsx`), `${root} has no loading.tsx`);
  });

  it('every guide page is drawn in the browser', () => {
    const pages = GUIDE_ROOTS.flatMap(pagesUnder);
    assert.ok(pages.length >= 13, `expected the three guides and the admin topics, found ${pages.length}`);
    for (const page of pages) {
      assert.match(readFileSync(page, 'utf8'), /^'use client';/, `${page} must start with 'use client'`);
    }
  });
});
