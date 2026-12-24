import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FIND_TEAM_TO_FOLLOW } from '../../lib/find-team.ts';
import { SCHEDULE_WORDS } from '../../lib/my-schedule-view.ts';
import { readSource } from './_source-code';

/**
 * ⚖ ONE APP TRACK C, SESSION C3-A — ONE WORDING FOR THE NEXT STEP (owner ruling 7, 2026-12-23; brief
 * docs/projects/active/ONE_APP_C3_BUILD_PROMPT.md). Wherever there is nothing yet, the app's one next step is "Find a team
 * to follow": one ink button with the search icon, opening Discover. It replaced four wordings ("Find a team", "Browse
 * tournaments", "Browse tournaments →" and signed-out Scores' second button, Sign in, which the bottom bar already carries).
 *
 * Discover's own empty line takes no button (a door to Discover on Discover; the search box is above it), and the signed-out
 * Notification settings keeps Sign in as its one ink button with the shared words on its outlined second door (ruling 13:
 * one ink button on that page). Both are owner calls in the C3-A walk.
 */

const BUTTON_PAGES = [
  'components/consumer/TodayClient.tsx',
  'components/consumer/ScheduleClient.tsx',
  'components/consumer/ScoresClient.tsx',
  'components/consumer/FollowingList.tsx',
] as const;

describe('C3-A · "Find a team to follow", one constant and one button (ruling 7)', () => {
  it('the words and the door live in one place', () => {
    assert.equal(FIND_TEAM_TO_FOLLOW.label, 'Find a team to follow');
    assert.equal(FIND_TEAM_TO_FOLLOW.href, '/discover');
  });

  it('the button is the ink chip with the search icon, at the 44px floor', () => {
    const tsx = readSource('components/consumer/FindTeamButton.tsx');
    assert.match(tsx, /<Search size=\{16\} aria-hidden \/> \{FIND_TEAM_TO_FOLLOW\.label\}/);
    assert.match(tsx, /href=\{FIND_TEAM_TO_FOLLOW\.href\}/);
    const css = readSource('components/consumer/FindTeamButton.module.css');
    assert.match(css, /background: var\(--home-ink\);/, 'ink, never olive or lime (owner 2026-07-30)');
    assert.match(css, /color: var\(--home-paper\);/);
    assert.match(css, /min-height: var\(--tap-min, 44px\);/);
  });

  for (const file of BUTTON_PAGES) {
    it(`${file} draws the shared button and none of the old wordings`, () => {
      const src = readSource(file);
      assert.match(src, /<FindTeamButton \/>/);
      assert.doesNotMatch(src, /Browse tournaments/);
      assert.doesNotMatch(src, />Find a team</, 'the Schedule\'s short "Find a team"');
    });
  }

  it('the Schedule\'s short "Find a team" word is gone from its word list', () => {
    assert.equal((SCHEDULE_WORDS as Record<string, unknown>).findTeam, undefined);
  });

  it('signed-out Scores has one door: no Sign in button beside it (the bottom bar carries Sign in)', () => {
    const src = readSource('components/consumer/ScoresClient.tsx');
    assert.doesNotMatch(src, /\/auth\/login\?next=%2Fscores/);
    assert.doesNotMatch(src, /nudgeGhost|nudgePrimary|nudgeBtn/);
  });

  it('signed-out Notification settings: Sign in is its one ink button, the shared words on the outlined door', () => {
    const src = readSource('app/(consumer)/account/notifications/page.tsx');
    assert.match(src, /className=\{`\$\{accountStyles\.ctaPrimary\} \$\{styles\.signInInk\}`\}>Sign in</);
    assert.match(src, /<FindTeamButton className=\{accountStyles\.ctaGhost\} \/>/);
    assert.doesNotMatch(src, /Browse tournaments/);
  });

  it('Discover\'s own empty line keeps its sentence and takes no door to Discover', () => {
    const src = readSource('components/consumer/HomePersonalization.tsx');
    assert.doesNotMatch(src, /FindTeamButton|FIND_TEAM_TO_FOLLOW/);
  });
});
