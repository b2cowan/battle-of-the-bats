import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readCode } from './_source-code.ts';
import { CLUB_TRADE_WORDS as W, TRADE_NOTICES, type ClubTradeRow, type TradeNoticeFacts } from '../../lib/club-schedule-trade-words.ts';
import { FACT_LABELS, readNoticeFacts } from '../../lib/notification-facts.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * COACH TRADES — THE CLUB'S SIDE (Club schedules Stage 4, Session 4D; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md,
 * "Session 4D"). The club's one notice and the window's words (pure), and — read as source — the gates, the switch for
 * the whole page, the ended notices, the builders' fallback (a trade only), the traded slot's mark, and the note never read.
 */

const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;
const VOCAB = new Set<string>(Object.values(FACT_LABELS));
/** One function's source, up to the next export (`functionBody` reads on past an async one). */
const span = (src: string, name: string) => {
  const i = src.indexOf(`function ${name}(`);
  assert.ok(i >= 0, name);
  const j = src.indexOf('\nexport ', i + 1);
  return src.slice(i, j < 0 ? undefined : j);
};

const facts = (over: Partial<TradeNoticeFacts> = {}): TradeNoticeFacts => ({
  scheduleName: 'Winter dome 2026–27', offeringTeam: '13U AA', askedTeam: '11U AA', cadence: 'weekly',
  give: { startsAt: at('2027-01-10', '09:00'), endsAt: at('2027-01-10', '10:00'), place: 'Field 2' },
  take: { startsAt: at('2027-01-16', '18:00'), endsAt: at('2027-01-16', '19:00'), place: 'Field 1' },
  giveDays: Array.from({ length: 9 }, (_, i) => `2027-01-${String(10 + i).padStart(2, '0')}`),
  takeDays: Array.from({ length: 9 }, (_, i) => `2027-01-${String(16 + i).padStart(2, '0')}`),
  ...over,
});

describe('the club\'s one notice (drawing tab 5 D; owner 2026-11-29: the shared vocabulary)', () => {
  it('names the two teams, the count and the first day, and says nothing either team owes changes', () => {
    const n = TRADE_NOTICES.club({ ...facts(), offeredBy: 'Dana Reid', acceptedBy: 'Sam Patel', breakLines: [] });
    assert.equal(n.title, '13U AA and 11U AA traded practices');
    assert.equal(n.body, 'Winter dome 2026–27: 9 practices each, from Sun, Jan 10. Nothing either team owes changes.');
  });
  it('one practice says so, and names both days', () => {
    const n = TRADE_NOTICES.club({ ...facts({ cadence: 'one', giveDays: ['2027-01-10'], takeDays: ['2027-01-16'] }), offeredBy: null, acceptedBy: null, breakLines: [] });
    assert.equal(n.body, 'Winter dome 2026–27: one practice each, on Sun, Jan 10 and Sat, Jan 16. Nothing either team owes changes.');
  });
  it('one practice each on the same day names it once', () => {
    const n = TRADE_NOTICES.club({ ...facts({
      cadence: 'one', giveDays: ['2027-01-10'], takeDays: ['2027-01-10'],
      take: { startsAt: at('2027-01-10', '18:00'), endsAt: at('2027-01-10', '19:00'), place: 'Field 1' },
    }), offeredBy: null, acceptedBy: null, breakLines: [] });
    assert.equal(n.body, 'Winter dome 2026–27: one practice each, on Sun, Jan 10. Nothing either team owes changes.');
  });
  it('the earlier day comes first, whichever team gives it', () => {
    const f = facts();
    const n = TRADE_NOTICES.club({ ...f, give: f.take, take: f.give, offeredBy: null, acceptedBy: null, breakLines: [] });
    assert.equal(n.body, 'Winter dome 2026–27: 9 practices each, from Sun, Jan 10. Nothing either team owes changes.');
  });
  it('each team\'s new time and the one it was; who offered and who accepted; every label from the vocabulary', () => {
    const n = TRADE_NOTICES.club({ ...facts(), offeredBy: 'Dana Reid', acceptedBy: 'Sam Patel', breakLines: ['9U AA is no longer at the same time as 13U AA on Sat, Jan 16.'] });
    const read = readNoticeFacts({ facts: n.facts });
    assert.ok(read, 'the stored facts read back whole');
    for (const r of read!.rows) assert.ok(VOCAB.has(r.label), r.label);
    const now = read!.rows.find(r => r.label === FACT_LABELS.now)!;
    assert.deepEqual(now.list!.lines, [
      { text: '13U AA', lead: 'Saturdays, 6:00–7:00 p.m., Field 1', detail: 'Was Sundays at 9:00 a.m.' },
      { text: '11U AA', lead: 'Sundays, 9:00–10:00 a.m., Field 2', detail: 'Was Saturdays at 6:00 p.m.' },
    ]);
    assert.equal(now.list!.stacked, true, 'each team reads as its own block, and the flag survives the read');
    assert.deepEqual(read!.rows.find(r => r.label === FACT_LABELS.from), { label: 'From', value: 'Dana Reid', detail: '13U AA' });
    assert.deepEqual(read!.rows.find(r => r.label === FACT_LABELS.answeredBy), { label: 'Answered by', value: 'Sam Patel', detail: '11U AA' });
    assert.equal(read!.rows.find(r => r.label === FACT_LABELS.breaks)!.list!.lines.length, 1);
  });
  it('"Rules this trade breaks" is left out when nothing breaks', () => {
    const n = TRADE_NOTICES.club({ ...facts(), offeredBy: 'Dana Reid', acceptedBy: 'Sam Patel', breakLines: [] });
    assert.ok(!n.facts!.rows.some(r => r.label === FACT_LABELS.breaks));
  });
  it('a coach with no name on file is never replaced by anything else: the row names the team', () => {
    const n = TRADE_NOTICES.club({ ...facts(), offeredBy: null, acceptedBy: null, breakLines: [] });
    assert.deepEqual(n.facts!.rows.find(r => r.label === FACT_LABELS.from), { label: 'From', value: '13U AA' });
    assert.doesNotMatch(JSON.stringify(n), /@/);
  });
});

describe('the window\'s words (tab 5 B and C)', () => {
  it('the Tools hint says where it stands', () => {
    assert.equal(W.hint(true, 1, 1), 'On: 1 made, 1 open offer');
    assert.equal(W.hint(true, 2, 0), 'On: 2 made');
    assert.equal(W.hint(true, 0, 0), 'On');
    assert.equal(W.hint(false, 3, 0), 'Off');
  });
  it('"Turn trades off?" counts the offers it ends', () => {
    assert.equal(W.offBody(1, false), '1 open offer ends, and both teams’ coaches are told. Trades already made stay.');
    assert.equal(W.offBody(2, false), '2 open offers end, and both teams’ coaches are told. Trades already made stay.');
    assert.match(W.offBody(0, false), /Trades already made stay\.$/);
  });
  it('a row says its teams, its practices, and who agreed it', () => {
    const row: ClubTradeRow = {
      tradeId: 't', offeringTeam: '13U AA', askedTeam: '11U AA', cadence: 'weekly', count: 9,
      giveStartsAt: at('2027-01-10', '09:00'), takeStartsAt: at('2027-01-16', '18:00'),
      at: at('2026-11-28', '16:31'), by: 'Sam Patel', lapsesAt: null, kind: 'like',
    };
    assert.equal(W.secondTeam(row, false), 'and 11U AA');
    assert.equal(W.secondTeam(row, true), 'to 11U AA');
    assert.deepEqual(W.practiceLines(row, false), ['9 Sundays at 9:00 a.m.', 'for 9 Saturdays at 6:00 p.m.']);
    assert.deepEqual(W.practiceLines({ ...row, cadence: 'one', count: 1 }, false), ['Sun, Jan 10', 'for Sat, Jan 16']);
    assert.equal(W.cardPractices({ ...row, cadence: 'one', count: 1 }, false), 'Sun, Jan 10 for Sat, Jan 16');
    assert.equal(W.cardAgreed(row), 'Agreed Nov 28 by Sam Patel');
    assert.equal(W.cardAgreed({ ...row, by: null }), 'Agreed Nov 28');
    assert.equal(W.cardEnds(at('2027-01-19', '19:00')), 'Ends Tue, Jan 19, 7:00 p.m.');
  });
  it('the traded slot\'s line', () => {
    assert.equal(W.slotLine('11U AA', at('2026-11-28', '16:31')), 'Traded with 11U AA on Nov 28; it was 11U AA’s.');
  });
});

describe('the code (read as source)', () => {
  const route = readCode('app/api/admin/schedules/[scheduleId]/trades/route.ts');
  const coach = readCode('lib/club-schedule-trade-coach.ts');
  it('the club\'s route: the scheduler\'s gate (plan + owner or admin) and the Rep Teams door, for the read and the switch', () => {
    assert.match(route, /GET = withObservability[\s\S]*resolveScheduler\(req\)/);
    assert.match(route, /PATCH = withObservability[\s\S]*resolveScheduler\(req, \{ write: true \}\)/);
    assert.match(span(route, 'familyOf'), /familyRepTeamsRefusal\(r, loaded, ids\.slice\(1\)\)/);
    assert.doesNotMatch(route, /year/i, 'no route learns to read a year');
  });
  it('the Rep Teams door is asked of every added part too, and the Tools item is left off where it refuses', () => {
    const door = span(readCode('lib/club-schedule-server.ts'), 'familyRepTeamsRefusal');
    assert.match(door, /partIds\.map\(id => loadSchedule\(s\.ctx\.org\.id, id\)\)/);
    assert.match(door, /for \(const x of \[parent, \.\.\.parts\]\)[\s\S]*repTeamsRefusal\(s, x\)/);
    assert.match(readCode('app/api/admin/schedules/[scheduleId]/route.ts'), /if \(await familyRepTeamsRefusal\(r, loaded, ids\.slice\(1\)\)\) return false as const;\s*const hint = await tradeHint/);
    assert.match(readCode('app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx'), /canChange && read\?\.coachTrades !== false && <CoachToolbarMenuItem label=\{CT\.tool\}/);
  });
  it('the read sweeps first, so a stale offer is ended and told before it is listed', () => {
    assert.match(route, /sweepAndTell\(\{ orgId: r\.ctx\.org\.id, scheduleId: id \}\)[\s\S]*clubTradesView/);
  });
  it('the Tools hint counts an open offer only once it still stands: swept when there is one, then counted again (/review 4E)', () => {
    assert.match(readCode('app/api/admin/schedules/[scheduleId]/route.ts'),
      /if \(!hint\.open\) return hint;\s*await Promise\.all\(ids\.map\(id => sweepAndTell\(\{ orgId: r\.ctx\.org\.id, scheduleId: id \}\)\)\);\s*return tradeHint\(r\.ctx\.org\.id, ids\);/);
  });
  it('one switch for the page: every row of the family, and both teams told, never the person who switched', () => {
    const body = span(coach, 'setScheduleTrades');
    assert.match(body, /for \(const \[i, scheduleId\] of p\.ids\.entries\(\)\)/);
    assert.match(body, /tellEnded\(ended, \[p\.actorUserId\]\)/);
    assert.match(span(coach, 'familyScheduleIds'), /part_of_schedule_id/);
    assert.match(readCode('app/api/admin/schedules/route.ts'), /inheritCoachTrades\(\{ orgId, parentId: part\.parent\.row\.id, partId: saved\.id, actorUserId: r\.ctx\.user\.id \}\)/,
      'time added later takes the schedule\'s setting');
    // Stage 5, Session 5D: both switches taken from the schedule, trades first.
    assert.match(span(coach, 'inheritCoachTrades'), /const on = await coachTradesOn\(p\.orgId, \[p\.parentId\]\);[\s\S]*\[\[on\.trades, setCoachTrades\], \[on\.gives, setCoachGives\]\][\s\S]*scheduleId: p\.partId[^}]*on: true/);
  });
  it('the page reads On when any of its rows is on, so turning it off repairs a part that differs', () => {
    for (const fn of ['tradeHint', 'clubTradesView']) assert.match(span(coach, fn), /coachTradesOn\(orgId, ids\)/, fn);
  });
  it('the second switch is an add-on everywhere it is read, set and drawn (owner 2026-12-01)', () => {
    assert.match(span(coach, 'coachTradesOn'), /rows\.map\(readTradeSwitches\)/);
    assert.match(span(readCode('lib/club-schedule-trade.ts'), 'readTradeWorld'), /readTradeSwitches\(/);
    assert.match(span(coach, 'setScheduleTrades'), /tradeSwitchSteps\([\s\S]*if \(!steps\) return \{ ok: false, code: 'switched_off' \}/);
    assert.match(route, /out\.code === 'switched_off' \? CLUB_TRADE_WORDS\.givesNeeds/);
    const win = readCode('components/admin/kit/club/schedules/CoachTradesWindow.tsx');
    assert.match(win, /hint=\{view\.on \? W\.givesHint : W\.givesNeeds\}[\s\S]{0,80}disabled=\{saving \|\| !view\.on\}/);
    assert.match(win, /gives \? view\.open\.filter\(r => r\.kind !== 'like'\)\.length : view\.open\.length/);
    assert.match(win, /W\.offBody\(open, view\.gives\)/);
  });
  it('a switch that fails partway still tells the coaches of every offer it ended', () => {
    assert.match(span(coach, 'setScheduleTrades'), /try \{[\s\S]*\} finally \{[\s\S]*tellEnded\(ended, \[p\.actorUserId\]\)/);
  });
  it('the coaches\' note is never read on the club\'s side', () => {
    for (const fn of ['clubTradesView', 'tradeHint', 'tellClubOfTrade']) assert.doesNotMatch(span(coach, fn), /\bnote\b/, fn);
    assert.doesNotMatch(route.replace(/\/\/.*$/gm, ''), /\bnote\b/);
  });
  it('the accept tells the club after the coaches and the families, best-effort, with the rules it breaks', () => {
    const accept = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts');
    assert.match(accept, /await tellAccepted\([^)]*\);\s*[\s\S]{0,400}await tellClubOfTrade\(\{ org: r\.ctx\.org, tradeId, actorUserId: r\.ctx\.user\.id, breaks: out\.breaks, money: out\.money \}\)/);
    const tell = span(coach, 'tellClubOfTrade');
    assert.match(tell, /try \{[\s\S]*\} catch \(e\)/);
    assert.match(tell, /eventType: 'club_schedule_traded'/);
    assert.match(tell, /everyAdminIfNone: true/);
    assert.match(tell, /coachNames\(/, 'names only, never the email the shared namer falls back to');
  });
  it('the builders\' fallback to every owner and admin is asked for by the trade alone', () => {
    const lib = ['lib/club-hand-back.ts', 'lib/club-schedule-coach.ts', 'lib/club-schedule-send.ts', 'lib/club-schedule-trade-coach.ts'].map(readCode).join('\n');
    assert.equal((lib.match(/everyAdminIfNone: true/g) ?? []).length, 1);
    const send = span(readCode('lib/club-schedule-send.ts'), 'tellBuilders');
    // Club seats Stage 3, ruling 13: the read widens to the Fields and permits holders; the fallback stays owners and admins.
    assert.match(send, /\.eq\('status', 'active'\)\.or\('role\.in\.\(owner,admin\),capabilities->>fields_permits\.eq\.true'\)[\s\S]*builders\.length \|\| !p\.everyAdminIfNone \? builders : admins\.filter\(m => m\.role === 'owner' \|\| m\.role === 'admin'\)/);
    // Whoever acted is never told, so they can't be the one builder that stops the fallback.
    assert.match(send, /const builders = admins\.filter\(m => named\.has\(m\.user_id\) && !\(p\.everyAdminIfNone && m\.user_id === p\.actorUserId\)\);/);
  });
  it('the trade\'s notice reaches only someone who can open Rep Teams (/ux: the page refuses anyone else)', () => {
    assert.match(span(readCode('lib/club-schedule-send.ts'), 'tellBuilders'), /!p\.opensRepTeams \|\| holdsFieldsByGrant\(m\) \|\| hasCapability\(m\.role, m\.capabilities, 'module_rep_teams'\)/);
    assert.match(span(readCode('lib/club-schedule-trade-coach.ts'), 'tellClubOfTrade'), /opensRepTeams: true/);
  });
  it('the window: its own notice, a re-read after a failed save, and a level for each of its two faces', () => {
    const win = readCode('components/admin/kit/club/schedules/CoachTradesWindow.tsx');
    assert.match(win, /status=\{said \? <PageNotice notice=\{said\}/);
    assert.match(win, /if \(!r\?\.ok\) \{[^}]*void load\(\); return; \}/);
    assert.match(win, /kind="question" levelKey="off"/);
    assert.match(win, /kind="form" levelKey="switch"/);
  });
  it('the window says when the switch is on before the schedule is final', () => {
    assert.match(readCode('components/admin/kit/club/schedules/CoachTradesWindow.tsx'), /view\.on && !final && <p className=\{ck\.hint\}>\{W\.notFinal\}<\/p>/);
  });
  it('the traded slot\'s mark: an accepted trade, and the team it went to still holds the slot', () => {
    const read = span(readCode('lib/club-schedule-server.ts'), 'tradedSlots');
    assert.match(read, /\.eq\('club_schedule_trades\.state', 'accepted'\)/);
    assert.match(read, /if \(!holders\.get\(r\.slot_id\)\?\.includes\(to\)\) continue;/);
  });
});
