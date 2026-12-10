import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { STEP_COPY, handoutAsk } from '../../lib/club-setup-words.ts';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * SCHEDULING END TO END, STAGE 7 — THE PATH ON THE SCREEN (rulings S7·1 to S7·10, all A, 2026-12-03).
 *
 * Source-regex guards for the three screens, beside the pure tests (league-path, club-schedule-league-line):
 *   1. the Schedule tab shows the steps for the division picked, reads nothing new, and leaves the toolbar, Tools and the
 *      figures band alone;
 *   2. the club's setup page and the admin's "Still to do" carry three more steps, each with its own "can this person open
 *      that page" rule, and the setup page puts lime on the first open step only;
 *   3. the club schedule's quiet line sits under the fair shares band, never above Needs attention, off a phone.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

const schedule = readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx');
const checklist = readCode('lib/club-checklist.ts');
const setup = readCode('components/admin/kit/club/ClubSetupKit.tsx');
const hub = readCode('components/admin/kit/club/ClubHubKit.tsx');
const stillToDo = readCode('components/admin/kit/club/ClubStillToDo.tsx');
const clubPage = readCode('app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx');
const path = readCode('components/admin/kit/club/league/schedule/SchedulePath.tsx');

describe('the Schedule tab’s steps', () => {
  it('are drawn from the one path function, off values the page already holds (no read of its own)', () => {
    assert.match(schedule, /import \{ divisionPath \} from '@\/lib\/league-path'/);
    assert.match(schedule, /const path = selectedDiv && scheduleRead === 'ok' \? divisionPath\(\{/);
    assert.doesNotMatch(path, /fetch\(/);
  });
  it('sit between the reminder lines and the toolbar, and only while the division has no games (the band takes over)', () => {
    const steps = schedule.indexOf('<SchedulePath');
    assert.ok(steps > schedule.indexOf('<SchedulePublishLine'), 'after the reminder lines');
    assert.ok(steps < schedule.indexOf('<CoachListToolbar\n        actions={<>{exportMenu}'), 'above the toolbar');
    assert.ok(steps < schedule.indexOf('<ScheduleFigures'), 'above the figures band');
    assert.match(readCode('lib/league-path.ts'), /if \(i\.games > 0 \|\| !i\.clubTime \|\| !i\.canRun \|\| !i\.sources\) return null/);
  });
  it('the empty block keeps its first sentence only while the steps show (S7·9), and Add Event is untouched', () => {
    assert.match(schedule, /\{!path && <p>\{divTeams\.length < 2 && canManage/);
    assert.match(schedule, /<strong>\{W\.emptyDivision\(divName\)\}<\/strong>/);
    assert.match(schedule, /const addMenu = canManage && divTeams\.length > 0/);
  });
  it('shows one Generate door on the screen: the steps’ own', () => {
    assert.match(schedule, /canGenerateHere && !path\?\.steps\.some\(s => s\.key === 'games' && s\.door\) &&/);
  });
  it('step one: a league admin’s Ask for time is the shipped control; an owner or an admin’s button opens the form', () => {
    assert.match(schedule, /askControl=\{<AskForTime /);
    assert.match(schedule, /const openGiveTime = \(\) => \{ openLeagueTime\(\); setTimeAdd\(true\); \}/);
    assert.match(schedule, /canGive: !!seasonAccess\?\.giveTime/);
  });
  it('the Tools menu and the toolbar keep their doors', () => {
    for (const door of ['LEAGUE_TIME_WORDS.title', 'PRACTICE_TIME_WORDS.title', 'W.generate']) assert.ok(schedule.includes(door), door);
  });
  it('draws no lime of its own: the toolbar’s Add Event is the page’s one', () => {
    assert.doesNotMatch(path, /btn-lime/);
    assert.match(path, /btn btn-outline/);
  });
});

describe('the setup page and “Still to do” carry three more steps', () => {
  it('the checklist computes the three from counts only, in order, between the coaches and the public page', () => {
    assert.match(checklist, /ChecklistStepKey = 'board' \| 'teams' \| 'coaches' \| 'venues' \| 'permits' \| 'handout' \| 'public' \| 'budget'/);
    const order = ['key: \'coaches\'', 'key: \'venues\'', 'key: \'permits\'', 'key: \'handout\'', 'key: \'public\''].map(k => checklist.indexOf(k));
    assert.deepEqual([...order].sort((a, b) => a - b), order);
    assert.ok(order.every(i => i > 0));
  });
  it('a venue counts when it is active, from the one library table', () => {
    assert.match(checklist, /from\('org_venues'\)\.select\('id', \{ count: 'exact', head: true \}\)\.eq\('org_id', org\.id\)\.eq\('is_active', true\)/);
  });
  it('the permit step also ticks once the club has sent a schedule (S7·3), and no mark is stored', () => {
    assert.match(checklist, /done: \(permitsRes\.count \?\? 0\) > 0 \|\| \(sentRes\.count \?\? 0\) > 0/);
  });
  it('hand-out is done by a SENT schedule that is not a season’s own time', () => {
    assert.match(checklist, /\.not\('sent_at', 'is', null\)\.is\('league_season_id', null\)/);
    assert.match(checklist, /key: 'handout',\s*done: \(sentRes\.count \?\? 0\) > 0/);
  });
  it('the hand-out sentence names only what the club runs', () => {
    // Scheduling simplicity pass 4a: "give" is the club's word for this act (was "hands that time out").
    assert.equal(handoutAsk({ repTeams: true, houseLeague: true }), 'A schedule gives that time to your teams and to house league.');
    assert.equal(handoutAsk({ repTeams: true, houseLeague: false }), 'A schedule gives that time to your teams.');
    assert.equal(handoutAsk({ repTeams: false, houseLeague: true }), 'A schedule gives that time to house league.');
    assert.doesNotMatch(handoutAsk({ repTeams: false, houseLeague: false }), /teams|house league/);
    assert.match(setup, /handoutAsk\(\{ repTeams: step\.detail\.runsRepTeams === true, houseLeague: step\.detail\.runsHouseLeague === true \}\)/);
  });
  it('every step has one name, shared by the setup page and “Still to do”', () => {
    assert.deepEqual(Object.keys(STEP_COPY), ['board', 'teams', 'coaches', 'venues', 'permits', 'handout', 'public', 'budget']);
    assert.match(setup, /from '@\/lib\/club-setup-words'/);
    assert.match(stillToDo, /from '@\/lib\/club-setup-words'/);
  });
  it('each new step has its own “can this person open that page” rule: it never falls into the rep-teams rule', () => {
    assert.match(hub, /key === 'venues' \|\| key === 'permits' \? !!permitsLink/);
    assert.match(hub, /key === 'handout' \? !!schedulesLink/);
  });
  it('lime is on the first open step only (S7·8)', () => {
    assert.match(setup, /const firstOpen = data\?\.steps\.find\(step => !step\.done\)\?\.key/);
    assert.match(setup, /step\.key === firstOpen \? 'btn-lime' : 'btn-outline'/);
    assert.doesNotMatch(setup, /step\.done \? 'btn-outline' : 'btn-lime'/);
  });
  it('the owner’s “Setup: n of m” line and the admin’s count read the list, so they rise by themselves (S7·5)', () => {
    assert.match(hub, /Setup: \{checklist\.doneCount\} of \{checklist\.totalSteps\} steps done/);
    assert.match(stillToDo, /\{checklist\.doneCount\} of \{checklist\.totalSteps\} done/);
  });
});

describe('the club schedule’s quiet line', () => {
  it('sits under the fair shares band, never above Needs attention, and never on a phone', () => {
    const attention = clubPage.indexOf('<ScheduleAttention');
    const band = clubPage.indexOf('<FairSharesBand');
    const line = clubPage.indexOf('<ScheduleLeagueLine');
    assert.ok(attention > 0 && band > attention && line > band);
    assert.match(clubPage, /\{!isPhone && final && !ownSeason && canOpen\('module_house_league'\)/);
  });
  it('is not shown for a season’s own time, only to someone who opens house league, and writes nothing', () => {
    const line = readCode('components/admin/kit/club/schedules/ScheduleLeagueLine.tsx');
    assert.doesNotMatch(line, /fetch\(|method:|onClick/);
    assert.match(clubPage, /leagueLine\(v\.slots, openedAtMs\)/);
  });
});
