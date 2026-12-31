import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { freeCoachBarAt } from '../../lib/coach-free-nav';
import { COACHES_HELP_PATH, isCoachPortalShellPath } from '../../lib/coaches-portal-routes';
import { COACH_TEAM_TOOLS } from '../../lib/coach-team-tools';
import { readCode, readSource } from './_source-code';

/**
 * ONE APP C1-C — THE FREE COACH PORTAL TAKES THE PAID PORTAL'S HEADER (owner ruling E1, 2026-12-19: "the free coach portal takes
 * the paid portal's header: the name in the bar, the team under it"; its rows for figures and lists are C5's, not here).
 *
 * At 900px and below `CoachPortalShell`'s old 89px header (eyebrow · title · chip · next event) becomes the shared PageBar: the
 * PAGE'S NAME, the team under it (a 2+ team coach's line is the switch), a 44px arrow one level down (the tournament record, to
 * its team's Tournaments), the Flip at the right end of a public record. The pages' own headings fold under it (`data-bar-named`).
 * A computer is unchanged. The bottom bar keeps its destinations (coach-free-bar-guard.test.ts).
 */

const REPO = path.join(import.meta.dirname, '..', '..');
const SHELL = 'components/coaches/CoachPortalShell.tsx';
const CSS = 'components/coaches/CoachPortalShell.module.css';

/** Every route under app/coaches, as the address a coach types: `[param]` becomes a made-up id. */
function coachRoutes(dir = path.join(REPO, 'app', 'coaches'), at = '/coaches'): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    const seg = /^\[.+\]$/.test(entry) ? 'x1' : entry;
    const route = `${at}/${seg}`;
    if (readdirSync(full).includes('page.tsx')) out.push(route);
    out.push(...coachRoutes(full, route));
  }
  return out;
}

describe('every free portal page names itself in the bar — one map, the pages\' own words', () => {
  const routes = ['/coaches', ...coachRoutes()].filter(r => isCoachPortalShellPath(r));

  it('the map reaches every page the shell frames (a new portal page without a name fails here); Help draws its own page', () => {
    assert.ok(routes.length >= 12, 'the walk found the portal\'s pages');
    for (const r of routes) {
      const bar = freeCoachBarAt(r);
      if (r === COACHES_HELP_PATH) assert.equal(bar, null, 'Help is not this map\'s');
      else assert.ok(bar, `${r} has no bar name — add it to freeCoachBarAt (lib/coach-free-nav.ts)`);
    }
  });

  it('an address the map does not know is null, never a guess', () => {
    for (const r of ['/coaches/team/otters/not-a-section', '/coaches/team/otters/roster/deep', '/coaches/tournaments/reg-1/extra', '/coaches/constructor', '/elsewhere']) {
      assert.equal(freeCoachBarAt(r), null, r);
    }
    assert.equal(freeCoachBarAt('/coaches/team/otters/constructor'), null, 'a section name is looked up as an own key');
  });

  it('the names are the pages\' headings, in their words', () => {
    assert.equal(freeCoachBarAt('/coaches')?.name, 'Your Coaches Portal');
    assert.equal(freeCoachBarAt('/coaches/teams')?.name, 'Team workspaces');
    assert.equal(freeCoachBarAt('/coaches/tournaments')?.name, 'Tournaments');
    assert.equal(freeCoachBarAt('/coaches/notifications')?.name, 'Notifications');
    assert.equal(freeCoachBarAt('/coaches/team/otters')?.name, 'Overview');
    assert.equal(freeCoachBarAt('/coaches/team/otters/tournaments')?.name, 'Tournaments');
    assert.equal(freeCoachBarAt('/coaches/team/otters/chat')?.name, 'Chat');
    assert.equal(freeCoachBarAt('/coaches/team/otters/explore')?.name, 'Explore');
    for (const t of COACH_TEAM_TOOLS) assert.equal(freeCoachBarAt(`/coaches/team/otters/${t.key}/`)?.name, t.label, `${t.key} (a trailing slash too)`);
    // The words each page used to head itself with are the ones the bar now says — read from the pages, so a renamed page fails.
    assert.match(readCode('app/coaches/page.tsx'), />Your Coaches Portal<\/h1>/);
    assert.match(readCode('app/coaches/teams/page.tsx'), />Team workspaces<\/h1>/);
    assert.match(readCode('app/coaches/tournaments/page.tsx'), />Tournaments<\/h1>/);
    assert.match(readCode('app/coaches/team/[basicTeamId]/page.tsx'), />Overview<\/h1>/);
  });

  it('only the record is one level down', () => {
    for (const r of routes) {
      const bar = freeCoachBarAt(r);
      if (!bar) continue;
      assert.equal(Boolean(bar.back), /^\/coaches\/tournaments\/[^/]+$/.test(r), r);
      assert.equal(bar.record, /^\/coaches\/tournaments\/[^/]+$/.test(r), r);
    }
  });
});

describe('the tournament record: an arrow to the team\'s Tournaments, never "Back to…" words', () => {
  it('the arrow leads to the entry\'s own team\'s Tournaments; an entry with no free team leads to the account-wide list', () => {
    assert.deepEqual(freeCoachBarAt('/coaches/tournaments/reg-1', 'otters')?.back, { href: '/coaches/team/otters/tournaments', label: 'Tournaments' });
    assert.deepEqual(freeCoachBarAt('/coaches/tournaments/reg-1')?.back, { href: '/coaches/tournaments', label: 'Tournaments' });
    assert.deepEqual(freeCoachBarAt('/coaches/tournaments/reg-1/')?.back, { href: '/coaches/tournaments', label: 'Tournaments' });
  });

  it('the shared bar draws it as a 44px arrow with the hairline, the label its spoken name', () => {
    const bar = readCode('components/shared/PageBar.tsx');
    const css = readCode('components/shared/PageBar.module.css');
    assert.ok(bar.includes('aria-label={`Back to ${back.label}`}'));
    assert.match(css, /\.back,\s*\.action \{[^}]*width: var\(--tap-min, 44px\);[^}]*height: var\(--tap-min, 44px\);/);
    assert.ok(bar.includes('styles.backRule'));
  });

  it('the shell hands the arrow the team the entry belongs to (not just the one team a one-team coach has)', () => {
    const shell = readCode(SHELL);
    assert.ok(shell.includes('teamContexts.find(t => t.registrationIds.includes(regMatchId))'));
    // Moved for One app C2-A (owner ruling 1, 2026-12-21): a tapped tab is asked about by its own address, with no record team.
    assert.ok(shell.includes('freeCoachBarAt(tap?.path ?? pathname, tap ? null : recordTeam?.id ?? null)'));
    assert.ok(shell.includes('back={phoneBarAt?.back ?? (toToday ? TODAY_BACK : null)}'), 'the record\'s own arrow wins over a trip from Today (C1-C, A2)');
  });

  it('the record\'s own "← Tournaments" folds under the bar on a phone, a computer keeps it; no nav text starts "Back to"', () => {
    const rec = readCode('components/coaches/CoachTournamentRecord.tsx');
    assert.match(rec, /<Link href=\{backHref\} className=\{styles\.backLink\} data-bar-named="">/);
    assert.doesNotMatch(readCode(SHELL), />\s*Back to|label: ['"]Back to/);
  });

  it('a tournament\'s name WRAPS in the bar, never cut (the paid bar\'s rule); a page\'s name stays one line', () => {
    const shell = readCode(SHELL);
    assert.ok(shell.includes('nameWraps={phoneNameWraps}'));
    // Moved for One app C2-A (owner ruling 1, 2026-12-21): a tapped tab's own name comes first while its screen is on its way.
    assert.match(shell, /const phoneName = \(tap \? null : currentReg\?\.tournamentName\) \?\? phoneBarAt\?\.name/);
    assert.match(readCode('components/shared/PageBar.module.css'), /\.nameWraps \{ white-space: normal; overflow: visible;[^}]*overflow-wrap: anywhere; \}/);
  });
});

describe('the shell draws the shared bar at 900px and below', () => {
  const shell = readCode(SHELL);
  const css = readCode(CSS);

  it('<PageBar> with the page\'s name, the team under it, the Flip as its right-end action', () => {
    assert.match(shell, /import PageBar, \{[^}]*\} from '@\/components\/shared\/PageBar';/);
    assert.ok(shell.includes('<PageBar'));
    assert.match(shell, /<PageBar[\s\S]*?name=\{phoneName\}/);
    assert.match(shell, /<PageBar[\s\S]*?line=\{phoneLine\}/);
    // MOVED BY STAFF ON A PHONE S1-E (owner 2026-12-30): the page's "?" is the last control on EVERY free page (it was in the page, but for Notifications),
    // a public record's Flip before it.
    assert.match(shell, /\{flip && <FlipPill resolution=\{flip\} className=\{PAGE_BAR_CONTROL\} \/>\}\s*<PageHelpDoor help=\{freeCoachHelpAt\(tap\?\.path \?\? pathname\)\} \{\.\.\.PAGE_BAR_HELP\} \/>/);
  });

  it('a 2+ team coach\'s small line IS the switch: one 44px button opening the same menu; the record has none', () => {
    assert.ok(shell.includes('const canSwitchOnPhone = Boolean(currentTeam && multiTeam && !currentReg);'));
    // MOVED BY STAFF ON A PHONE S1-E (2026-12-30): the button is the shared bar's door, its chevron still beside the team's name.
    assert.match(shell, /<PageBarDoor\s+chevron="beside"\s+ref=\{switchBtnPhoneRef\}/);
    assert.equal((shell.match(/\{switchMenu\}/g) ?? []).length, 2, 'ONE menu element, drawn under the computer\'s title and the phone\'s line');
    assert.match(readSource('components/shared/PageBar.module.css'), /\.door \{[^}]*margin: calc\(0\.12rem - 1\.65rem\) 0 -4px;[^\n]*/, 'the 44px overhang');
  });

  it('the "Get started" row for a coach with no team is still the one tab row', () => {
    assert.equal((shell.match(/className=\{styles\.tabRow\}/g) ?? []).length, 1);
  });

  it('--coach-mhead-h is still measured from the header that shows (chat and the record\'s quick-jump row read it); 53px floor', () => {
    assert.ok(shell.includes("root.style.setProperty('--coach-mhead-h', `${el.offsetHeight}px`)"));
    assert.ok(shell.includes('new ResizeObserver(set)'));
    assert.match(css, /@media \(max-width: 900px\) \{\s*\.mhTop \{ display: none; \}\s*\.mhead \{\s*min-height: 53px;/);
  });

  it('the paid bar\'s colours: the coach tokens, through the shared bar\'s five properties', () => {
    // MOVED BY STAFF ON A PHONE S1-E (owner 2026-12-30): the portals' inks are declared once, on the shared bar (`tone`).
    assert.match(shell, /<PageBar\s+tone="workspace"/);
    const sharedCss = readCode('components/shared/PageBar.module.css');
    for (const v of ['--page-bar-ink: var(--text-primary)', '--page-bar-dim: var(--text-secondary)', '--page-bar-faint: var(--text-tertiary)',
      '--page-bar-rule: var(--home-line-strong', '--page-bar-soft: var(--home-olive-soft)', '--page-bar-focus: var(--home-olive']) {
      assert.ok(sharedCss.includes(v), v);
    }
    assert.match(css, /background-color: var\(--pitch-black\);\s*background-image: linear-gradient\(var\(--card-bg\), var\(--card-bg\)\);/);
  });

  it('every page heading the bar replaces folds away on a phone — and only inside the free shell\'s phone rule', () => {
    assert.match(css, /@media \(max-width: 900px\) \{[\s\S]*\.shell \[data-bar-named\] \{ display: none !important; \}/);
    for (const [file, n] of [
      ['app/coaches/page.tsx', 1],
      ['app/coaches/teams/page.tsx', 1],
      ['app/coaches/tournaments/page.tsx', 3], // the error, empty and full states
      ['app/coaches/team/[basicTeamId]/page.tsx', 1],
      ['components/coaches/TeamSectionShell.tsx', 1], // Roster, Schedule, Fees, Announcements, Tournaments, Explore, Chat
    ] as const) {
      assert.equal((readCode(file).match(/<h1 [^>]*data-bar-named=""/g) ?? []).length, n, file);
      assert.doesNotMatch(readCode(file), /<h1 (?![^>]*data-bar-named)/, `${file}: an <h1> that would stack under the bar`);
    }
  });
});

describe('a computer is unchanged', () => {
  const css = readSource(CSS);
  const shell = readCode(SHELL);

  it('every phone rule sits inside ONE max-width 900 block; above 900 the bar draws nothing', () => {
    const tail = css.slice(css.indexOf("THE PHONE'S BAR"));
    const rules = tail.slice(tail.indexOf('*/') + 2).trim();
    assert.ok(rules.startsWith('.phoneBar { display: none; }\n\n@media (max-width: 900px) {'), 'the bar is display:none by default; every other rule is in the phone block');
    assert.equal((rules.match(/@media \(min-width/g) ?? []).length, 0, 'no desktop rule added');
    // The block closes at the end of the file: its braces balance with nothing left over.
    let depth = 0;
    for (const ch of rules.slice(rules.indexOf('@media'))) { if (ch === '{') depth++; if (ch === '}') depth--; }
    assert.equal(depth, 0);
  });

  it('the computer\'s header is as it was: eyebrow, title, chip, the team-only band hidden until the rail folds, the Flip', () => {
    assert.ok(shell.includes('<p className={styles.mhEyebrow}>{eyebrow}</p>'));
    assert.ok(shell.includes('<div className={styles.mhTitle}>{titleNode}</div>'));
    assert.match(css, /\.mhTop \{\s*display: flex;/);
    assert.match(css, /@media \(min-width: 901px\) \{\s*\.mhead \{\s*top: var\(--coach-top-strip\);\s*margin-left: var\(--coach-rail-w\);\s*\}[\s\S]*?\.mheadTeamOnly \{\s*display: none;/);
    assert.ok(shell.includes('<div className={styles.mhFlip}>'));
    assert.ok(shell.includes('<CoachTopStrip free />'));
  });
});
