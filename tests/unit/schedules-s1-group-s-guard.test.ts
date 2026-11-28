/**
 * Scheduling end to end, Stage 1, Group S (owner rulings 2026-11-27, S1·3 · S1·5 · S1·6): the Schedules list says what a schedule
 * is for the club it reads to; "Give house league time" opens New schedule with House league ticked; the family sentences are gone
 * from the coach's words and mail.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SCHEDULE_SCREEN_WORDS as W, SCHEDULE_REFUSALS as R, SCHEDULE_WORDS, teamEmail, changesEmail } from '../../lib/club-schedule-words.ts';
import { HAND_BACK_WORDS as H } from '../../lib/club-hand-back-words.ts';
import { NEW_SCHEDULE_ON_A_COMPUTER, PERMITS_FOR_LEAGUE_WHY, giveHouseLeagueTimeHref, giveTimeHref, timeAskDoor, timeAskHref } from '../../lib/league-time-handoff.ts';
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
    assert.equal(giveHouseLeagueTimeHref('milton'), '/milton/admin/schedules?new=1&league=1');
    assert.deepEqual(timeAskDoor({ permitIds: [], schedules: 0 }), { kind: 'permits' });
    assert.deepEqual(timeAskDoor({ permitIds: ['a'], schedules: 0 }), { kind: 'new', permitId: 'a' });
    assert.deepEqual(timeAskDoor({ permitIds: ['a'], schedules: 3 }), { kind: 'new', permitId: null });
    assert.equal(timeAskHref('/m/admin', { kind: 'new', permitId: null }), '/m/admin/schedules?new=1&league=1');
  });
  it('Give house league time is decided before the click: the season reads carry the door, and Permits says why (owner 2026-11-27)', () => {
    assert.equal(giveTimeHref('m', { kind: 'permits' }), '/m/admin/permits?for=league');
    assert.equal(giveTimeHref('m', { kind: 'new', permitId: 'p1' }), '/m/admin/schedules?new=1&league=1&permit=p1');
    assert.equal(giveTimeHref('m', null), '/m/admin/schedules?new=1&league=1', 'no door read: the one address, where Schedules picks');
    // Only whoever builds schedules is told the door: a registrar is kept out of Permits (/review).
    // Both routes ask the one gate field (`giveTime`): a house-league route never reads a role itself (house-league-gate-guard).
    assert.match(readCode('app/api/admin/house-league/seasons/[seasonId]/route.ts'), /canHouseLeague\(ctx!, ctx!\.org, 'giveTime'\) \? readTimeAskDoor\(ctx!\.org\.id\)\.catch\(\(\) => null\) : null/);
    const time = readCode('app/api/admin/house-league/seasons/[seasonId]/time/route.ts');
    assert.match(time, /const givesTime = canHouseLeague\(ctx, ctx\.org, 'giveTime'\);/);
    const org = (planId: string) => ({ id: 'o', planId, moduleEntitlements: null }) as never;
    const who = (role: string) => ({ role, capabilities: null, repGroupIds: null }) as never;
    for (const r of ['owner', 'admin']) assert.equal(houseLeagueAccess(who(r), org('club'), null).giveTime, true, r);
    for (const r of ['league_admin', 'league_registrar', 'treasurer']) assert.equal(houseLeagueAccess(who(r), org('club'), null).giveTime, false, r);
    assert.match(time, /givesTime \? readTimeAskDoor\(ctx\.org\.id\)\.catch\(\(\) => null\) : null/);
    assert.match(readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx'), /<Link href=\{giveTimeHref\(orgSlug, clubTime\?\.door\)\}/);
    const tab = readCode('app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx');
    assert.doesNotMatch(tab, /giveHouseLeagueTimeHref\(/, 'every door on the tab uses the decided door');
    assert.equal(tab.match(/schedulesHref=\{buildsSchedules \? giveTimeHref\(orgSlug, leagueTime\?\.door\) : null\}/g)?.length, 2);
    const permits = readCode('app/[orgSlug]/admin/permits/page.tsx');
    // Only to someone who can add the permit it asks for: a typed `?for=league` never tells a reader to add one (/review).
    assert.match(permits, /\{search\.get\('for'\) === 'league' && permits\.year\.current && permits\.canSave && <Callout role="note">\{PERMITS_FOR_LEAGUE_WHY\}<\/Callout>\}/);
    assert.doesNotMatch(PERMITS_FOR_LEAGUE_WHY, /has none/, 'the page reads one fiscal year: never claim the club holds no permit');
  });
  it('the page applies the door once the list is known, and New schedule opens with only House league ticked', () => {
    const page = readCode('app/[orgSlug]/admin/schedules/page.tsx');
    assert.match(page, /timeAskDoor\(\{ permitIds: r\.data\.permits\.map\(p => p\.id\), schedules: rows\.length \}\)/);
    // The fallback for a typed address: Permits, told why; and a door still being picked reads as loading, never the list.
    assert.match(page, /if \(door\.kind === 'permits'\) \{ router\.replace\(timeAskHref\(`\/\$\{slug\}\/admin`, door\)\); return; \}/);
    assert.match(page, /\(pickingDoor && !failed\)\) return <PageLoading/);
    assert.match(page, /startHouseLeague=\{leagueStart\}/);
    const win = readCode('components/admin/kit/club/schedules/NewScheduleWindow.tsx');
    assert.match(win, /startHouseLeague && leagueNow\.length \? leagueNow/);
  });
  it('the season Overview gives an owner or an admin the door; a phone gets the sentence and no button', () => {
    assert.equal(SF.noTimeOwner, 'This season has no time yet. Games and practices can be made once you give house league some of the club’s time.');
    assert.equal(SF.noTimePhone, 'This season has no time yet. New schedule opens on a computer.');
    assert.equal(SF.giveTimeDoor, 'Give house league time');
  });
  it('the time window draws no lime on a phone, and a sentence in its place', () => {
    const win = readCode('components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx');
    assert.match(win, /\{schedulesHref && !isPhone && <Link href=\{schedulesHref\} className="btn btn-lime">/);
    assert.match(win, /NEW_SCHEDULE_ON_A_COMPUTER/);
    assert.match(win, /\{!isPhone && <RecordAction/);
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
    assert.equal(H.takeBackLead, 'They come back to your schedule. The club’s schedulers are told.');
    assert.equal(H.takenBackNotice(1), 'The practice is back on your schedule.');
    assert.equal(H.takenBackNotice(3), '3 practices are back on your schedule.');
  });
  it('the review email and notice keep “slots” (S1·7)', () => {
    const review = teamEmail({ kind: 'review', orgName: 'M', scheduleName: 'W', teamName: '11U', venueName: 'D', recipientNames: [], slotCount: 2, firstDay: '2026-10-04', lastDay: '2026-10-11', patterns: [], bill: null, replyBy: null, link: '/x' });
    assert.equal(review.subject, 'W: 11U’s slots, for review');
    assert.match(review.paragraphs[0], /proposes 2 slots for 11U/);
  });
});
