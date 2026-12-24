import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

/**
 * The button and colour standard (docs/agents/design/BUTTON_AND_COLOUR_STANDARD.md), owner 2026-12-24: the main button is
 * lime with dark words in every part of the product (A1, A3); what is chosen is pale olive (A2). Each file here drew
 * something else before that ruling.
 */
const read = (file: string) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
/** Every declaration block whose selector list names `selector` exactly. */
function blocks(css: string, selector: string): string[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].split(',').some((s) => s.trim() === selector))
    .map((m) => m[2]);
}
const COACHES = 'app/[orgSlug]/coaches/coaches.module.css';

describe('the main button is lime with dark words (A1, A3)', () => {
  const MAIN: [string, string][] = [
    ['components/consumer/FindTeamButton.module.css', '.button'],
    ['components/consumer/FollowingList.module.css', '.btnPrimary'],
    ['components/consumer/TodayClient.module.css', '.actionPrimary'],
    ['components/consumer/ScheduleClient.module.css', '.door'],
    ['components/home/PendingInvitationsCard.module.css', '.accept'],
    ['components/family/PlayerRecapView.module.css', '.keepsakeBtn'],
    ['app/(consumer)/family/family.module.css', '.chip'],
    ['app/(consumer)/family/teams/[teamId]/FamilyAnswers.module.css', '.pillAsk'],
    ['app/(consumer)/start/start.module.css', '.ctaPrimary'],
    [COACHES, '.ppRunPrimary'],
    [COACHES, '.ppRunEnd[data-ink]'],
  ];
  for (const [file, selector] of MAIN) {
    it(`${file} ${selector}`, () => {
      const css = blocks(read(file), selector).join('\n');
      assert.match(css, /background: var\(--home-lime[,)]/);
      assert.match(css, /(^|[\s;])color: var\(--home-lime-ink[,)]/, 'never --home-ink, which turns white in Dark');
      assert.doesNotMatch(css, /background: var\(--home-(ink|olive)[,)]/);
    });
  }
  it('the practice run screen keeps an edge that shows the button in sunlight', () => {
    assert.match(blocks(read(COACHES), '.ppRunPrimary').join('\n'), /border: 2px solid var\(--home-olive/);
  });
  it('the shared main button is lime in Dark as well as Warm', () => {
    assert.match(read('app/globals.css'), /html\[data-user-theme\] \[data-coach-warm-enabled\] \.btn-primary:where\([^{]*\{\s*background: var\(--home-lime\);/);
  });
});

describe('what is chosen is pale olive (A2)', () => {
  const CHOSEN: [string, string][] = [
    [COACHES, '.segBtnActive'],
    [COACHES, ".ppQuickChip[data-on='on']"],
    [COACHES, '.managerChipOn'],
    ['components/coaches/FeeEditor.module.css', ".segmentBtn[data-active='true']"],
    ['components/coaches/ScheduleEditor.module.css', ".segmentBtn[data-active='true']"],
    ['components/coaches/CoachStaffPanel.module.css', '.segBtnOn'],
    ['components/rep-teams/TryoutRubricCard.module.css', '.segOn'],
    ['components/rep-teams/TryoutFlowHeader.module.css', '.faceOn'],
    ['components/consumer/ScoresClient.module.css', '.filterPillActive'],
    ['app/(consumer)/discover/page.module.css', '.filterActive'],
  ];
  for (const [file, selector] of CHOSEN) {
    it(`${file} ${selector}`, () => {
      const css = blocks(read(file), selector).join('\n');
      assert.match(css, /background: rgba\(var\(--(logic-lime|home-olive)-rgb\), 0\.16\)/);
      assert.match(css, /(^|[\s;])color: var\(--home-olive/);
    });
  }
});

describe('an on/off switch that is on is olive (owner 2026-12-24)', () => {
  const SWITCHES: [string, string][] = [
    ['components/admin/kit/club/ClubKit.module.css', ".switch[aria-checked='true']::before"],
    ['components/admin/tournament/SwitchRows.module.css', ".row[aria-checked='true'] .switch::before"],
    ['components/notifications/PreferencesTable.module.css', '.toggleOn'],
    ['app/(consumer)/account/notifications/AccountNotifications.module.css', '.pauseMain[aria-checked="true"] .pauseToggle'],
    ['components/rep-teams/TryoutRubricCard.module.css', '.trackOn'],
    ['components/coaches/CoachPublicPageDoor.module.css', '.switchOn .track'],
  ];
  for (const [file, selector] of SWITCHES) {
    it(`${file} ${selector}`, () => {
      const css = blocks(read(file), selector).join('\n');
      assert.match(css, /background: var\(--home-olive[,)]/);
      assert.doesNotMatch(css, /background: var\(--(home-ink|home-lime|logic-lime)[,)]/);
    });
  }
});

describe('a public page\'s button can always be read', () => {
  it('the follow prompt and the shared lime button take the club\'s fill and the ink made for it', () => {
    const follow = blocks(read('components/public/FollowDeepLinkPrompt.module.css'), '.confirm').join('\n');
    assert.match(follow, /background: var\(--primary\);/);
    assert.match(follow, /color: var\(--on-primary\);/);
    const lime = blocks(read('components/public/ClubFrame.module.css'), '.tokens :global(.btn-lime)').join('\n');
    assert.match(lime, /background: var\(--club-fill\);/);
    assert.match(lime, /color: var\(--club-on-fill\);/);
  });
});
