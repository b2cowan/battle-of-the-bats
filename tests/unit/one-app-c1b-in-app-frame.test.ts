import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode, readSource } from './_source-code.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * ONE APP C1-B — TOURNAMENT AND CLUB PAGES INSIDE THE APP (owner rulings P3 and P4, and the session's asks 1–4, all
 * 2026-12-19; docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md).
 *
 * THE CHECK THIS SESSION ADDS (the brief: "a screen shown inside the app … shows no website footer"): a guard test, not a
 * layout-sweep pass — the sweep has no in-app pass, and the rule is one attribute and one stylesheet rule, which a source
 * scan pins exactly. It holds:
 *   1. Every website footer carries `data-web-footer`, and inside the app (the store app's attribute AND the installed web
 *      app's display mode, ask 4) that marker is not drawn. A browser keeps the footer.
 *   2. Every door only a footer carried has a place the app still shows (the brief: "list every door … give each a place"):
 *      the club's address, socials and "Contacts and documents" are its Home's last rows; the tournament's address and its
 *      host are its Overview's last rows; the host is a game's last row (P3). The page list repeats the tabs, and the credit
 *      is not shown in the app (P3), so neither needs a row. Neither footer carried a policy link (/legal, 2026-12-19).
 *   3. Those rows are drawn in the app only, so a browser never sees a door twice.
 * The club's bar inside the app (P4) and its browser half are pinned in club-frame-guard.test.ts section 2.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const FOOTERS = ['components/public/TournamentFooter.tsx', 'components/public/ClubFooter.tsx'];
const ROWS = 'components/public/InAppFootRows.tsx';

describe('1 · inside the app no website footer is drawn; a browser keeps it', () => {
  it('every website footer carries the marker on each <footer> it draws, except in the editor\'s preview (review 2026-12-19)', () => {
    for (const f of FOOTERS) {
      const code = readCode(f);
      const footers = code.match(/<footer\b[^>]*>/g) ?? [];
      assert.ok(footers.length > 0, `${f} draws a footer`);
      for (const tag of footers) assert.match(tag, /data-web-footer=\{(preview|basePath) \? undefined : ''\}/, `${f}: ${tag}`);
    }
  });
  it('the one rule hides it in the store app and the installed web app, and nothing else', () => {
    const css = readSource('app/globals.css');
    assert.match(css, /html\[data-app-shell\] \[data-web-footer\] \{ display: none; \}/);
    assert.match(css, /@media \(display-mode: standalone\) \{\s*\[data-web-footer\] \{ display: none; \}/);
    // Only these two rules name the marker: no width query, so a phone browser keeps the footer (P3/P4: "in a browser
    // nothing changes").
    assert.equal((css.match(/\[data-web-footer\]/g) ?? []).length, 2);
  });
  it('the tournament layout still mounts one footer on every page (public-tournament-stage1-frame-guard holds the rest)', () => {
    assert.equal((readCode('app/[orgSlug]/[tournamentSlug]/layout.tsx').match(/<TournamentFooter\b/g) ?? []).length, 1);
  });
});

describe('2 · every door only a footer carried has a place the app still shows', () => {
  const rows = readCode(ROWS);
  it('the rows piece draws the address with Copy, the host, page doors and the social tiles', () => {
    assert.match(rows, /<ContactCopyRow email=\{email\.address\}/, 'the shared address-and-Copy, not a third copy');
    assert.match(rows, /label=\{`Hosted by \$\{host\.name\}`\}/);
    assert.match(rows, /label=\{`Run by \$\{host\.name\}`\}/);
    assert.match(rows, /CLUB_SOCIAL\[kind\]\.name\(clubName\)/, 'the footer\'s own names for the tiles (lib/club-site.ts)');
    assert.match(readCode('components/public/ClubFooter.tsx'), /CLUB_SOCIAL as SOCIAL/, 'one home for the tile names');
  });
  it('a club\'s Home ends with its address, socials and "Contacts and documents" (ruled place)', () => {
    const frame = readCode('components/public/ClubFrame.tsx');
    assert.match(frame, /export function ClubHomeFootRows\(/);
    assert.match(frame, /email=\{club\.contactEmail \? \{ whose: 'club', address: club\.contactEmail \} : null\}/);
    assert.match(frame, /label: 'Contacts and documents'/);
    assert.match(frame, /socials=\{club\.socials\}/);
    const home = readCode('components/public/ClubSiteHome.tsx');
    // Last: after the sponsors, the home's last thing in a browser (where the footer follows it).
    const sponsors = home.indexOf('<ClubSponsorStrip'), foot = home.indexOf('<ClubHomeFootRows');
    assert.ok(sponsors > 0 && foot > sponsors, 'the rows follow the sponsors');
  });
  it('a tournament\'s Overview ends with its address and its host (ask 1 and ask 2)', () => {
    const content = readCode('components/public/TournamentHomeContent.tsx');
    assert.match(content, /publicTournamentContactEmail\(tournament\.id, org\.contactEmail \?\? null\)/, 'the footer\'s own address');
    assert.match(content, /const inAppFoot = isPreview \? null :/, 'never in the organizer\'s preview');
    const overview = readCode('components/public/TournamentOverview.tsx');
    const sponsors = overview.indexOf('<ClubSponsorStrip'), foot = overview.indexOf('<InAppFootRows');
    assert.ok(sponsors > 0 && foot > sponsors, 'the rows follow the sponsors');
    assert.match(overview, /whose: 'tournament'/);
  });
  it('a game\'s page ends with its host (P3)', () => {
    const page = readCode('app/[orgSlug]/[tournamentSlug]/schedule/[gameId]/page.tsx');
    assert.match(page, /publicFrameHost\(data\.organization\.name, data\.tournament\.name,/, 'the layout\'s one host rule');
    // The layout's own cached read of the club, started beside the page's reads, not after them (review 2026-12-19).
    assert.match(page, /const orgHomeHref = getOrganizationBySlug\(orgSlug\)\s*\.then\(org => \(org \? resolveOrgHomeHref\(org\) : null\)\)\s*\.catch\(\(\) => null\);/);
    assert.ok(page.indexOf('const orgHomeHref') < page.lastIndexOf('getPublicTournamentPageData('), 'started before the page data');
    assert.match(page, /await orgHomeHref\)/);
    assert.match(readCode('components/public/PublicGameDetails.tsx'), /<InAppFootRows label=\{`Who runs \$\{tournament\.name\}`\} host=\{host\} \/>/);
  });
});

describe('3 · the rows draw in the app only', () => {
  it('the rows wear the app-only class, decided as the page first draws', () => {
    assert.match(readCode(ROWS), /className=\{`\$\{parts\.appOnly\} \$\{styles\.foot\}`\}/);
    const parts = readSource('components/public/PublicParts.module.css');
    assert.match(parts, /\.appOnly \{ display: none; \}/);
    assert.match(parts, /:global\(html\[data-app-shell\]\) \.appOnly \{ display: block; \}/);
  });
});
