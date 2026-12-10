/**
 * Scheduling end to end, Stage 1, Group S (owner rulings 2026-11-27, S1·3 · S1·5 · S1·6): the Schedules list says what a schedule
 * is for the club it reads to; "Give house league time" opens New schedule with House league ticked; the family sentences are gone
 * from the coach's words and mail.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SCHEDULE_SCREEN_WORDS as W, SCHEDULE_REFUSALS as R, SCHEDULE_WORDS, teamEmail, changesEmail } from '../../lib/club-schedule-words.ts';
import { HAND_BACK_WORDS as H } from '../../lib/club-hand-back-words.ts';
import { CLUB_TIME_WORDS } from '../../lib/club-time-coach-words.ts';
import * as handoff from '../../lib/league-time-handoff.ts';
import { NEW_SCHEDULE_ON_A_COMPUTER, timeAskDoor, timeAskHref } from '../../lib/league-time-handoff.ts';
import { START_FROM_WORDS as SF } from '../../lib/house-league-start-from.ts';
import { houseLeagueAccess } from '../../lib/house-league-access.ts';
import { readCode } from './_source-code.ts';

describe('the Schedules list says what a schedule is, by what the club has (W14, W14b, W15, W16, W17)', () => {
  it('three bodies, each ending where the door is', () => {
    assert.match(W.emptyBody.both, /^A schedule hands the club’s time to its rep teams and to house league\. It starts from a permit, or from time you type in\. You choose from three drafts, and nothing reaches a team until you send it\.$/);
    assert.match(W.emptyBody.repOnly, /^A schedule hands the club’s time to its rep teams\. It starts from a permit/);
    assert.equal(W.emptyBody.leagueOnly, 'A schedule gives house league the club’s time. It starts from a permit, or from time you type in. Once you give house league its time, its league admins divide it into games and practices.');
    assert.equal(W.startOne, 'Start one with New schedule.');
    assert.equal(NEW_SCHEDULE_ON_A_COMPUTER, 'New schedule opens on a computer.');
    assert.equal(W.ledeLeagueOnly, 'The club’s time, handed out to house league. Each schedule is kept, to change it or to start next year’s from it.');
  });
  it('the page picks by plan and rep teams, and says the door on a phone as the sentence', () => {
    const page = readCode('app/[orgSlug]/admin/schedules/page.tsx');
    assert.match(page, /read\?\.leaguePlan && !read\.repTeams \? W\.ledeLeagueOnly : W\.lede/);
    assert.match(page, /read\?\.leaguePlan \? \(read\.repTeams \? W\.emptyBody\.both : W\.emptyBody\.leagueOnly\) : W\.emptyBody\.repOnly/);
    assert.match(page, /isPhone \? NEW_SCHEDULE_ON_A_COMPUTER : W\.startOne/);
    assert.match(page, /read\?\.leaguePlan \? R\.nothingToScheduleLeague : R\.nothingToSchedule/);
  });
  it('the nothing-to-schedule sentence names house league wherever the plan has it (W18)', () => {
    const server = readCode('lib/club-schedule-server.ts');
    assert.equal((server.match(/opts\.leaguePlan \? R\.nothingToScheduleLeague : R\.nothingToSchedule/g) ?? []).length, 2);
    assert.match(readCode('components/admin/kit/club/schedules/NewScheduleWindow.tsx'), /inputs\.leaguePlan \? R\.nothingToScheduleLeague : R\.nothingToSchedule/);
    assert.equal(R.nothingToScheduleLeague, 'There are no rep teams or house-league seasons running to hand time to yet.');
  });
});

describe('Give house league time (S1·3)', () => {
  it('one address; the door never lands on the Schedules list', () => {
    // Simplicity pass stage 5 (P4, 2026-12-09): no permit is New schedule too — the time can be typed there.
    assert.deepEqual(timeAskDoor({ permitIds: [], schedules: 0 }), { kind: 'new', permitId: null });
    assert.deepEqual(timeAskDoor({ permitIds: ['a'], schedules: 0 }), { kind: 'new', permitId: 'a' });
    assert.deepEqual(timeAskDoor({ permitIds: ['a'], schedules: 3 }), { kind: 'new', permitId: null });
    assert.equal(timeAskHref('/m/admin', { kind: 'new', permitId: null }), '/m/admin/schedules?new=1&league=1');
  });
  it('Give house league time opens the season’s own form, and Permits says why (owner 2026-11-27; Stage 6, S6·9)', () => {
    // Stage 6 (/simplify 2026-11-30): no house-league door goes to Schedules, so the season reads no longer carry the club's
    // door (two reads a load) and its link builders are gone. The This morning card and the ask still use `readTimeAskDoor`.
    assert.equal((handoff as Record<string, unknown>).giveTimeHref, undefined);
    assert.equal((handoff as Record<string, unknown>).giveHouseLeagueTimeHref, undefined);
    assert.doesNotMatch(readCode('app/api/admin/house-league/seasons/[seasonId]/route.ts'), /readTimeAskDoor/);
    assert.doesNotMatch(readCode('app/api/admin/house-league/seasons/[seasonId]/time/route.ts'), /readTimeAskDoor/);
    const org = (planId: string) => ({ id: 'o', planId, moduleEntitlements: null }) as never;
    const who = (role: string) => ({ role, capabilities: null, repGroupIds: null }) as never;
    for (const r of ['owner', 'admin']) assert.equal(houseLeagueAccess(who(r), org('club'), null).giveTime, true, r);
    for (const r of ['league_admin', 'league_registrar', 'treasurer']) assert.equal(houseLeagueAccess(who(r), org('club'), null).giveTime, false, r);
    // Stage 6 (ruling 12, S6·9): the Overview's owner door opens the season's House league's time on its short form instead.
    assert.match(readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx'), /<Link href=\{`\/\$\{orgSlug\}\/admin\/house-league\/seasons\/\$\{seasonId\}\/schedule\?time=1&add=1`\}/);
    const tab = readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx');
    assert.doesNotMatch(tab, /giveHouseLeagueTimeHref\(/, 'every door on the tab uses the decided door');
    // Stage 6 (S6·9; owner 2026-11-30 for Generate games): no door on the tab goes to Schedules any more — House league's
    // time's foot and Generate games' nothing-to-give door both open the season's form, for whoever runs the season.
    assert.doesNotMatch(tab, /giveTimeHref\(|schedulesHref=/);
    assert.match(tab, /const canAddOwn = canManage && !!currentOrg && clubSchedulerOn\(currentOrg\.planId\);/);
    assert.match(tab, /canAddOwn=\{canAddOwn\} givesTime=\{buildsSchedules\}/);
    assert.match(tab, /onAddTime=\{canAddOwn \? \(divisionId, choice\) => \{[\s\S]{0,200}setBackToGenerate\(\{ divisionId, choice \}\);[\s\S]{0,80}setTimeAdd\(true\);/);
    const gen = readCode('components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx');
    assert.doesNotMatch(gen, /schedulesHref|NEW_SCHEDULE_ON_A_COMPUTER|<Link/, 'Generate games’ door is the form, on a phone too');
    assert.match(gen, /onClick=\{\(\) => onAddTime\(division\.id, choice\)\}>\{addDoor\}<\/button>/);
    const permits = readCode('app/[orgSlug]/admin/permits/page.tsx');
    // Only to someone who can save there: a typed `?for=league` never tells a reader to act (/review). Stage 5 (P4): an older
    // bell's `?for=league` now points on to New schedule, where house league's time can be typed.
    assert.match(permits, /\{search\.get\('for'\) === 'league' && permits\.year\.current && permits\.canSave && \(\s+<Callout role="note"><b>\{CSW\.noPermit\.giveLeague\}<\/b>\{' '\}\{isPhone \? NEW_SCHEDULE_ON_A_COMPUTER : <Link href=\{timeAskHref\(`\/\$\{slug\}\/admin`, \{ kind: 'new', permitId: null \}\)\}>\{CSW\.noPermit\.newSchedule\} ›<\/Link>\}<\/Callout>/);
  });
  it('the page applies the door once the list is known, and New schedule opens with only House league ticked', () => {
    const page = readCode('app/[orgSlug]/admin/schedules/page.tsx');
    // A season's own time is not the club's schedule (Stage 6, /review 2026-11-30): it never stops the one permit being chosen.
    assert.match(page, /const clubSchedules = rows\.filter\(row => !row\.leagueSeason\)\.length;/);
    assert.match(page, /timeAskDoor\(\{ permitIds: r\.data\.permits\.map\(p => p\.id\), schedules: clubSchedules \}\)/);
    assert.match(readCode('lib/league-time-handoff-server.ts'), /from\('club_schedules'\)\.select\('id', \{ count: 'exact', head: true \}\)\.eq\('org_id', orgId\)\.is\('league_season_id', null\)/);
    // No door goes to Permits any more (stage 5, P4); a door still being picked reads as loading, never the list.
    assert.doesNotMatch(page, /kind === 'permits'|router\.replace\(timeAskHref/);
    assert.match(page, /\(pickingDoor && !failed\)\) return <PageLoading/);
    assert.match(page, /startHouseLeague=\{leagueStart\}/);
    const win = readCode('components/admin/kit/club/schedules/NewScheduleWindow.tsx');
    assert.match(win, /startHouseLeague && leagueNow\.length \? leagueNow/);
  });
  it('the season Overview gives an owner or an admin the door, on a phone too (Stage 6, ruling 12)', () => {
    assert.equal(SF.noTimeOwner, 'This season has no time yet. Give it time from the club’s permits, or add time at a place the club holds no permit for.');
    assert.equal(SF.giveTimeDoor, 'Give this season time');
    assert.equal((SF as Record<string, unknown>).noTimePhone, undefined, 'the phone sentence went with the trip to New schedule');
    assert.doesNotMatch(readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx'), /isPhone/);
  });
  it('the time window has one door that ends its body, and no trip to Schedules (Stage 6, S6·9)', () => {
    const win = readCode('components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx');
    assert.doesNotMatch(win, /schedulesHref|NEW_SCHEDULE_ON_A_COMPUTER|router\.push/);
    assert.match(win, /\{givesTime \? OWN_TIME_WORDS\.doorGives : OWN_TIME_WORDS\.door\}/);
  });
});

describe('no sentence says what families see (S1·6)', () => {
  const email = teamEmail({
    kind: 'final', orgName: 'Milton', scheduleName: 'Winter', teamName: '11U', venueName: 'Dome', recipientNames: ['Sam'],
    slotCount: 1, firstDay: '2026-10-04', lastDay: '2026-10-04', patterns: [], bill: null, replyBy: null, link: '/x',
  });
  it('the coach’s mail says practices, and not what a family sees', () => {
    assert.equal(email.subject, 'Winter: 11U’s practices');
    assert.equal(email.paragraphs[0], 'Milton has given 11U 1 practice at Dome, from Sun, Oct 4 to Sun, Oct 4, 2026:');
    assert.equal(email.outro, 'They’re on 11U’s schedule now. If you won’t use a practice, hand it back from your schedule, and the club can give the time to another team.');
    const billed = teamEmail({ ...{ kind: 'final' as const, orgName: 'M', scheduleName: 'W', teamName: '11U', venueName: 'D', recipientNames: [], slotCount: 2, firstDay: '2026-10-04', lastDay: '2026-10-11', patterns: [], replyBy: null, link: '/x' }, bill: { cents: 100, installments: [] } });
    assert.match(billed.outro ?? '', /^They’re on 11U’s schedule now\. The bill is on your Money › Club tab\. If you won’t use a practice/);
    const changed = changesEmail({ orgName: 'M', scheduleName: 'W', teamName: '11U', recipientNames: [], lines: ['x'], billedCents: null, lost: null, link: '/x' });
    assert.equal(changed.subject, 'W: 11U’s practices changed');
    assert.equal(changed.paragraphs[0], 'M changed 11U’s practices on W:');
  });
  it('the coach’s screens never say a family sees it', () => {
    assert.equal(SCHEDULE_WORDS.handBackWhat, 'The club can give the time to another team. Until the club gives it away, you can take it back.');
    assert.doesNotMatch(SCHEDULE_WORDS.finalStatement(25, 2), /Families see/);
    assert.doesNotMatch(CLUB_TIME_WORDS.takeBackLead({ reached: 12, told: 2 }), /Families see/);
    assert.equal(H.takenBackNotice(1), 'The practice is back on your schedule.');
    assert.equal(H.takenBackNotice(3), '3 practices are back on your schedule.');
  });
  it('the review email and notice keep “slots” (S1·7)', () => {
    const review = teamEmail({ kind: 'review', orgName: 'M', scheduleName: 'W', teamName: '11U', venueName: 'D', recipientNames: [], slotCount: 2, firstDay: '2026-10-04', lastDay: '2026-10-11', patterns: [], bill: null, replyBy: null, link: '/x' });
    assert.equal(review.subject, 'W: 11U’s slots, for review');
    assert.match(review.paragraphs[0], /proposes 2 slots for 11U/);
  });
});
