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

  // The platform admin's guide topics show the SAME guide text as the club and coach guides. Drawn one way on the server
  // and the other way here, each guide was built twice into the deployed server (about 3.6 MB; DEPLOY_SIZE_PLAN.md
  // Stage 8 A2). Drawn the same way, a guide is one shared copy. Its hub page draws on the server and is not a topic.
  it('the platform admin guide topics draw the same way, so each guide is built once', () => {
    const topics = pagesUnder('app/platform-admin/help').filter(page => page !== 'app/platform-admin/help/page.tsx');
    assert.ok(topics.length >= 11, `expected the platform admin's guide topics, found ${topics.length}`);
    for (const page of topics) {
      assert.match(readFileSync(page, 'utf8'), /^'use client';/, `${page} must start with 'use client'`);
    }
  });
});
