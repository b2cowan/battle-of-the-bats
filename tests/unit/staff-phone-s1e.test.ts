/**
 * STAFF ON A PHONE, SESSION S1-E — one build of the phone's top bar (finding G-1; owner 2026-12-30). The Premium team bar and the
 * club's and the tournament's bar drew their own copies of the shared recipe; now every workspace draws `PageBar`. Two rulings with
 * it: the free coach's "?" is the bar's last control on every page, and the back arrow stands where the coach portal's does.
 *
 * The trap this file holds: a second copy grows back one rule at a time. The layout sweep's `one-top-bar` rule holds the other half
 * on screen (every staff screen has the bar, once).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FREE_PAGE_HELP, freeCoachBarAt, freeCoachHelpAt } from '../../lib/coach-free-nav.ts';
import { COACHES_HOME_PATH, COACHES_TEAMS_PATH, COACHES_TOURNAMENTS_PATH } from '../../lib/coaches-portal-routes.ts';
import { readCode, readSource } from './_source-code.ts';

const HOSTS = [
  'components/coaches/CoachTeamHeader.tsx',
  'components/coaches/CoachOffTeamBar.tsx',
  'components/coaches/CoachPortalShell.tsx',
  'components/admin/AdminEventHeader.tsx',
  'components/volunteer/DayOfPageBar.tsx',
  'components/shared/FocusedPageBar.tsx',
  'components/consumer/ConsumerPageBar.tsx',
];

describe('one part draws the phone\'s top bar in every workspace', () => {
  it('each host draws it once and draws no arrow of its own', () => {
    for (const f of HOSTS) {
      const code = readCode(f);
      assert.equal((code.match(/<PageBar\s/g) ?? []).length, 1, f);
      assert.doesNotMatch(code, /ArrowLeft|aria-label=\{`Back to/, `${f}: the arrow is the shared bar's`);
    }
  });

  it('no portal stylesheet keeps a copy of the row: no arrow, no hairline, no door, no "?" box', () => {
    const coach = readCode('app/[orgSlug]/coaches/coaches.module.css');
    const admin = readCode('components/admin/kit/AdminKitEventHeader.module.css');
    assert.doesNotMatch(coach, /\.(teamHeaderRow|teamBarBack|teamBarBackRule|teamBarName|teamHeaderSwitch|teamHeaderHelp|offTeamBar)\b[^\n]*\{/);
    assert.doesNotMatch(admin, /\.(back|backRule|backLabel|identity|name|eventDoor|doorChevron|help|helpSpacer) \{/);
    assert.doesNotMatch(readCode('components/coaches/CoachPortalShell.module.css'), /\.bar(Help|Flip|Switch)\b|--page-bar-ink:/);
    assert.doesNotMatch(readCode('components/shared/FocusedPageBar.module.css'), /--page-bar-ink:/);
    assert.match(readCode('components/shared/PageBar.module.css'), /\.back \{ margin: -4px 0 -4px -0\.75rem; \}/, 'the coach portal\'s spacing, in every workspace');
  });

  it('one padding round the row, the phone\'s safe areas in it, in every workspace', () => {
    assert.match(readCode('app/globals.css'), /--page-bar-pad: calc\(0\.45rem \+ env\(safe-area-inset-top, 0px\)\)/);
    for (const f of ['app/[orgSlug]/coaches/coaches.module.css', 'components/admin/kit/AdminKitEventHeader.module.css', 'components/coaches/CoachPortalShell.module.css', 'components/shared/FocusedPageBar.module.css', 'components/volunteer/DayOfShell.module.css']) {
      assert.match(readCode(f), /padding: var\(--page-bar-pad\);/, f);
    }
  });

  it('the free Chat page\'s own "?" folds under the bar\'s once a room is open', () => {
    assert.match(readCode('components/chat/CoachChatView.tsx'), /<span data-bar-named="" style=\{\{ display: 'contents' \}\}><HelpButton/);
  });

  it('on a screen the sweep holds it: exactly one, on every staff address, its exclusions named', () => {
    const sweep = readSource('scripts/check-layout-invariants.mjs');
    assert.match(sweep, /if \(wanted\('one-top-bar'\) && window\.innerWidth <= 900\) \{/);
    assert.match(sweep, /if \(bars > 1 \|\| \(bars === 0 && !outside\)\) add\('one-top-bar'/);
    assert.match(sweep, /components\\\/shared\\\/PageBar\\\./, 'a change to the shared bar sweeps every screen');
  });
});

describe('the free coach\'s "?" is the bar\'s last control on every page', () => {
  const guide = readSource('lib/help-content/coaches.tsx');
  const pages = [
    COACHES_HOME_PATH, COACHES_TEAMS_PATH, COACHES_TOURNAMENTS_PATH, '/coaches/notifications', '/coaches/tournaments/reg-1',
    ...['', '/tournaments', '/chat', '/explore', '/roster', '/schedule', '/fees', '/announcements'].map(p => `/coaches/team/otters${p}`),
  ];

  it('every page the bar names has a topic, and the topic is in the guide', () => {
    for (const p of pages) {
      const help = freeCoachHelpAt(p);
      assert.ok(help, p);
      assert.ok(help.label, p);
      for (const id of [...help.sectionIds, ...(help.subtopicId ? [help.subtopicId] : []), help.fullGuideHref!.split('#')[1]]) {
        assert.match(guide, new RegExp(`\\bid: '${id}'`), `${p}: the guide has "${id}"`);
      }
    }
    assert.equal(freeCoachHelpAt('/coaches/team/otters/roster/')?.label, freeCoachBarAt('/coaches/team/otters/roster')?.name);
    assert.equal(freeCoachHelpAt('/coaches/help'), null, 'the guide itself has none');
  });

  it('a computer\'s "?" reads the same table, and folds under the bar on a phone', () => {
    for (const k of ['announcements', 'chat', 'fees', 'roster', 'schedule', 'tournaments'] as const) {
      assert.ok(readCode(`app/coaches/team/[basicTeamId]/${k}/page.tsx`).includes(`help={FREE_PAGE_HELP.${k}}`), k);
      assert.ok(FREE_PAGE_HELP[k]);
    }
    const section = readCode('components/coaches/TeamSectionShell.tsx');
    assert.match(section, /<span className=\{styles\.sectionHelp\} data-bar-named="">/);
    assert.match(section, /className=\{shared\.sectionHeader\} data-bar-named=\{meta \? undefined : ''\}/, 'an empty row folds with them');
    assert.match(readCode('app/coaches/team/[basicTeamId]/page.tsx'), /<div className=\{shared\.sectionHeader\} data-bar-named="">/);
    assert.match(readCode('components/coaches/CoachTournamentRecord.tsx'), /<span className=\{styles\.helpDoor\} data-bar-named="">/);
  });
});
