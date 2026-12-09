import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { between, functionBody, readCode } from './_source-code.ts';
import { pairRefusal, pairWhy, skippedDays, tradeDoor, type TradePractice, type TradeSlot, type TradeWorld } from '../../lib/club-schedule-trade-rules.ts';
import { TRADE_NOTICES, TRADE_WORDS, tradeRefusalWords, tradeUntil, type TradeOpenMark } from '../../lib/club-schedule-trade-words.ts';
import { SETTLED_WORDS } from '../../lib/needs-attention-words.ts';
import { SECURITY_ROLES_ROWS } from '../../lib/security-page-words.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * COACH TRADES — THE COACH'S SIDE (Club schedules Stage 4, Session 4C; plan SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md,
 * "Session 4C"). The words (pure), the refusal's who-and-when, and — read as source — the gates, the sweep after every
 * club writer and on every coach read, the daily job, the hand-back refusals, Ask 13 A and the families' one bell.
 */

const at = (day: string, clock: string) => zonedWallClockToUtc(day, clock)!;

describe('the words (working words until the /marketing pass)', () => {
  const open: TradeOpenMark = {
    tradeId: 't', side: 'asked', otherTeam: '13U AA', cadence: 'weekly',
    mine: { startsAt: at('2027-01-16', '18:00'), endsAt: at('2027-01-16', '19:00'), place: 'Field 1' },
    theirs: { startsAt: at('2027-01-10', '09:00'), endsAt: at('2027-01-10', '10:00'), place: 'Field 2' },
    myDays: ['2027-01-16', '2027-01-23', '2027-03-20'], theirDays: ['2027-01-10', '2027-01-17', '2027-03-14'], notDays: ['2027-02-13'], theirNotDays: ['2027-02-07'],
    offeredAt: at('2026-11-28', '16:12'), offeredBy: 'Dana Reid', byMe: false, lapsesAt: at('2027-01-10', '09:00'), note: 'Band practice.',
  };
  it('the offer callout says what is offered, the weeks and the week left out', () => {
    assert.equal(TRADE_WORDS.offerCallout(open), '13U AA offers their Sundays, 9:00–10:00 a.m. on Field 2, for your Saturdays. 3 weeks, Jan 16 – Mar 20, but not Feb 13.');
    assert.equal(TRADE_WORDS.calloutSub(open), 'Offered Nov 28 by Dana Reid. Nothing either team owes changes. It ends on Sun, Jan 10, 9:00 a.m. if it isn’t answered.');
  });
  it('a sentence ending in a time keeps one period', () => {
    assert.equal(TRADE_WORDS.acceptedNotice(open), 'Traded. Your practices are now Sundays at 9:00 a.m. 13U AA and the club are told.');
  });
  it('the waiting sentence names who offered', () => {
    assert.equal(TRADE_WORDS.waitingSentence({ ...open, side: 'offered', byMe: true }),
      'On Nov 28, you offered 13U AA these Saturdays for their Sundays at 9:00 a.m. They haven’t answered yet. The offer ends on Sun, Jan 10, 9:00 a.m.');
  });
  it('the "Traded with" line says where the practice came from', () => {
    assert.equal(TRADE_WORDS.tradedLine({ otherTeam: '13U AA', at: at('2026-11-28', '17:00'), wasStartsAt: at('2027-01-16', '18:00') }),
      'Traded with 13U AA on Nov 28; it was Sat, Jan 16, 6:00 p.m.');
  });
  it('a weekly trade’s left-out weeks are one sentence per reason', () => {
    assert.deepEqual(TRADE_WORDS.leftOutLines([{ day: '2027-02-13', reason: 'missing' }, { day: '2027-02-20', reason: 'busy' }, { day: '2027-02-27', reason: 'missing' }]), [
      'Not Feb 13 and Feb 27: one of the teams has no practice that week.', 'Not Feb 20: your team has something else then.',
    ]);
  });
  it('the Accept window names the weeks that don’t move, on the days the coach would move to', () => {
    assert.equal(TRADE_WORDS.acceptYoursDetail(open), 'Field 2, Jan 10 – Mar 14, but not Feb 7');
  });
  it('the families’ "every week after" never claims a week left out, or one place when the run moves around', () => {
    assert.equal(tradeUntil(at('2027-03-14', '09:00')), 'Mar 14');
    assert.equal(tradeUntil(at('2027-03-14', '09:00'), { exceptDays: ['2027-02-14'], otherPlaces: true }),
      'Mar 14, except Feb 14; some weeks are at a different place, so check the schedule');
    assert.deepEqual(skippedDays('2027-01-10', [0, 1, 3, 5]), ['2027-01-24', '2027-02-07']);
    assert.deepEqual(skippedDays('2027-01-10', [0]), []);
  });
  it('a one-practice trade’s accepted notice names its day once', () => {
    const f = { scheduleName: 'Winter dome', offeringTeam: '13U AA', askedTeam: '11U AA', cadence: 'one' as const,
      give: { startsAt: at('2027-01-10', '09:00'), endsAt: at('2027-01-10', '10:00'), place: 'Field 2' },
      take: { startsAt: at('2027-01-16', '18:00'), endsAt: at('2027-01-16', '19:00'), place: 'Field 1' }, giveDays: ['2027-01-10'], takeDays: ['2027-01-16'] };
    assert.equal(TRADE_NOTICES.acceptedToOffering(f).body, 'Your practice is now Sat, Jan 16 at 6:00 p.m.');
  });
  it('a refusal while the offer is still being made never says an offer ended', () => {
    for (const code of ['practice_changed', 'not_as_sent', 'started', 'not_found', 'not_a_practice']) {
      assert.doesNotMatch(tradeRefusalWords(code, { making: true }), /offer has ended|no longer open/, code);
    }
  });
  it('the pick list caption says price only where the schedule has a bill', () => {
    // Session 4E words pass: the rule is the same SHARE of a field, never the same field; the count is practices.
    assert.match(TRADE_WORDS.pickCaption('13U AA', false, 0), /same length, on the same share of a field and shared by as many teams, at a time/);
    assert.match(TRADE_WORDS.pickCaption('13U AA', true, 41), /shared by as many teams, at the same price, .* Not listed: 41 other practices still to come on this schedule, which can’t trade for this one\.$/);
    assert.doesNotMatch(TRADE_WORDS.pickCaption('13U AA', false, 0), /price|other practice|place/);
  });
  it('⚖ an offer ended by a change NEVER says the club changed it (club_changed also covers a coach’s own edit)', () => {
    const ended = TRADE_NOTICES.ended({ reason: 'club_changed', otherTeam: '11U AA', side: 'offered', lapsesAt: null });
    assert.equal(ended.body, 'One of the practices in it changed.');
    for (const s of [ended.title, ended.body, tradeRefusalWords('practice_changed'), tradeRefusalWords('not_as_sent'), SETTLED_WORDS.tradeEnded.club_changed]) {
      assert.doesNotMatch(s, /club changed/i, s);
    }
  });
  it('a weekly refusal names the team and the week, and what the coach can do', () => {
    assert.equal(tradeRefusalWords('busy', { team: '11U AA', day: '2027-01-31', offeringTeam: '13U AA', weekly: true }),
      '11U AA isn’t free on Sun, Jan 31. Decline it, or ask 13U AA for a trade without that week.');
  });
  it('⚖ /legal: no notice carries the offering coach’s note — none of the notice words takes one', () => {
    const src = readCode('lib/club-schedule-trade-words.ts');
    const notices = /export const TRADE_NOTICES = \{([\s\S]*?)\n\} as const;/.exec(src)?.[1] ?? '';
    assert.ok(notices, 'the notices are gone');
    assert.doesNotMatch(notices, /note/i);
    // The server sends the note to the asked team's practice only, read live from the offer.
    assert.match(readCode('lib/club-schedule-trade-coach.ts'), /note: mySide === 'asked' \? t\.note : null/);
  });
  it('the offered notice is Needs attention with facts; the push line names teams only', () => {
    const w = TRADE_NOTICES.offered({
      scheduleName: 'Winter dome', offeringTeam: '13U AA', askedTeam: '11U AA', cadence: 'weekly',
      give: { startsAt: at('2027-01-10', '09:00'), endsAt: at('2027-01-10', '10:00'), place: 'Field 2' },
      take: { startsAt: at('2027-01-16', '18:00'), endsAt: at('2027-01-16', '19:00'), place: 'Field 1' },
      giveDays: ['2027-01-10', '2027-01-17'], takeDays: ['2027-01-16', '2027-01-23'], offeredBy: 'Dana Reid', lapsesAt: at('2027-01-10', '09:00'),
    });
    assert.equal(w.title, '13U AA offers to trade practices');
    assert.equal(w.body, 'Winter dome: their Sundays at 9:00 a.m. for your Saturdays at 6:00 p.m.');
    assert.doesNotMatch(`${w.title} ${w.body}`, /Dana/);
    assert.deepEqual(w.facts?.rows.map(r => r.label), ['From', 'You give', 'You get', 'Practices', 'Answer by']);
  });
});

describe('a refusal carries who and when (4B /review lead: a weekly trade’s failing week is named)', () => {
  const slot = (id: string, day: string, teams: string[]): TradeSlot => {
    const startMs = Date.parse(at(day, '18:00')), endMs = Date.parse(at(day, '19:30'));
    return { id, startMs, endMs, venueId: 'v', facilityId: 'f', sectionMask: 0, teamIds: teams, pricedMinutes: 90, cents: 4500 };
  };
  const x = slot('x', '2027-05-11', ['A']), y = slot('y', '2027-05-18', ['B']);
  const practice = (s: TradeSlot, team: string): TradePractice => ({
    id: `ev-${s.id}`, teamId: team, programYearId: `season-${team}`, slotId: s.id, status: 'scheduled',
    startsAt: new Date(s.startMs).toISOString(), endsAt: new Date(s.endMs).toISOString(), venueId: 'v', facilityId: 'f',
  });
  const world = (busyB: boolean): TradeWorld => ({
    nowMs: Date.parse(at('2027-05-01', '09:00')), billed: true, slots: new Map([[x.id, x], [y.id, y]]),
    practices: [practice(x, 'A'), practice(y, 'B')], unsentSlotIds: new Set(), handBacks: [], openSlotIds: new Set(), openEventIds: new Set(),
    liveSeason: t => `season-${t}`, busy: t => (t === 'B' && busyB ? [{ id: 'game', startMs: x.startMs, endMs: x.endMs }] : []), keptOut: () => false,
  });
  it('the receiving team that is busy, at the time it would receive', () => {
    const w = world(true);
    assert.deepEqual(pairWhy(w, w.practices[0], w.practices[1]), { code: 'busy', teamId: 'B', atMs: x.startMs });
    assert.equal(pairRefusal(w, w.practices[0], w.practices[1]), 'busy');
  });
  it('none when it can trade', () => {
    const w = world(false);
    assert.equal(pairWhy(w, w.practices[0], w.practices[1]), null);
  });
  it('Ask 4 A: the club’s unsent change shows its door even when it took the team off the slot, or the slot off', () => {
    const w = world(false);
    const mine = w.practices[0];
    assert.equal(tradeDoor(w, mine), 'trade');
    const moved: TradeWorld = { ...w, slots: new Map([[x.id, { ...x, teamIds: ['C'] }], [y.id, y]]), unsentSlotIds: new Set([x.id]) };
    assert.equal(tradeDoor(moved, mine), 'changing');
    assert.equal(tradeDoor({ ...w, slots: new Map([[y.id, y]]), unsentSlotIds: new Set([x.id]) }, mine), 'changing');
    // A practice that differs from its slot with no club change waiting shows no door.
    assert.equal(tradeDoor({ ...moved, unsentSlotIds: new Set() }, mine), null);
  });
});

describe('who and where (read as source)', () => {
  const ROUTE = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts');
  it('the trade route: the live-season practice, the schedule permission and the club’s plan (T5)', () => {
    const resolve = functionBody(ROUTE, 'resolve');
    assert.match(resolve, /resolveClubPractice\(orgSlug, teamId, eventId\)/);
    assert.match(resolve, /gateTradeRoute\(r\)/);
    const gate = between(readCode('lib/club-practice-route.ts'), 'function gateTradeRoute', 'function resolveCoachClubTeam');
    assert.match(gate, /canManageSchedule\(r\.capabilities\)/);
    assert.match(gate, /clubSchedulerOn\(r\.ctx\.org\.planId\)/);
    for (const m of ['GET', 'POST', 'PATCH', 'DELETE']) assert.match(ROUTE, new RegExp(`export const ${m} = [\\s\\S]*?await resolve\\(orgSlug, teamId, eventId\\)`), m);
    // No year is read (the coach-history guard holds the rule; this keeps the route out of its list).
    assert.doesNotMatch(ROUTE, /searchParams\.get\('year'\)|programYearId/);
  });
  it('an answer names the offer the coach was looking at, and a coach is named to the other team by name only', () => {
    assert.match(ROUTE, /namedOffer\(r\.ctx\.org\.id, eventId, 'asked', body\.tradeId\)/);
    assert.match(ROUTE, /namedOffer\(r\.ctx\.org\.id, eventId, 'offered', body\.tradeId\)/);
    assert.match(functionBody(ROUTE, 'namedOffer'), /data\.trade_id === named/);
    assert.doesNotMatch(readCode('lib/club-schedule-trade-coach.ts'), /resolvePersonNamer/);
  });
  it('Ask 13 A: Hand back and Take it back refuse without the scheduler on the plan', () => {
    const hb = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/hand-back/route.ts');
    const tb = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/take-back/route.ts');
    assert.equal(hb.match(/if \(!clubSchedulerOn\(r\.ctx\.org\.planId\)\) return noScheduler\(\);/g)?.length, 2, 'hand back: GET and POST');
    assert.equal(tb.match(/if \(!clubSchedulerOn\(r\.ctx\.org\.planId\)\) return noScheduler\(\);/g)?.length, 2, 'take back: GET and POST');
  });
  it('a practice the team is OFFERING is left out of a hand-back and refused (4B’s owed item 3; /review R6, ruled 3A)', () => {
    const coach = readCode('lib/club-schedule-coach.ts');
    assert.match(functionBody(coach, 'practiceSeries'), /\.from\('club_schedule_trade_slots'\)[\s\S]*\.eq\('side', 'offered'\)\.eq\('is_open', true\)/);
    assert.match(functionBody(coach, 'practiceSeries'), /!tradedEvents\.has\(p\.id\)/);
    assert.match(functionBody(coach, 'handBack'), /found\.tradedEvents\.has\(p\.event\.id\)[\s\S]*'in_a_trade'/);
    assert.match(functionBody(readCode('lib/club-hand-back.ts'), 'askHandBack'), /found\.tradedEvents\.has\(p\.event\.id\)[\s\S]*'in_a_trade'/);
  });
  it('R6: the team asked keeps Hand back, and either way of handing it back ends the offer', () => {
    const door = between(readCode('components/coaches/ClubSlotParts.tsx'), 'function ClubTimeEnd', 'export function PassOnQuestion');
    assert.match(door, /open \? \(open\.side === 'offered'[\s\S]*?: !ask && canHandBack && handBackDoor\)/);
    assert.match(door, /const handBackDoor = <ClubDoor [^\n]*onClick=\{onHandBack\} \/>/);
    // A plain hand back changes the practice, which the sweep reads; a money ask leaves it standing, so the sweep reads
    // the waiting ask of the practice's own team.
    const hb = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/hand-back/route.ts');
    assert.match(hb, /await askHandBack\([\s\S]*?await sweepAndTell\(\{ orgId: r\.ctx\.org\.id \}\);\s*return NextResponse\.json\(asked\);/);
    const sql = readFileSync('supabase/migrations/574_a_coach_gives_a_practice_and_the_bill_follows.sql', 'utf8');
    assert.match(sql, /w\.slot_id = r\.slot_id and w\.waiting\s*join club_schedule_hand_backs h on h\.id = w\.hand_back_id and h\.team_id = r\.team_id\s*where r\.trade_id = v_t\.id\) then 'club_changed'/);
  });
});

describe('the sweep is not optional (4B’s owed items 1 and 2)', () => {
  const sweeps: [string, number][] = [
    ['app/api/admin/schedules/[scheduleId]/route.ts', 3],   // Save / regenerate / take-off (keepTime), a part's take-off, the hand edit
    ['app/api/admin/schedules/[scheduleId]/send/route.ts', 1], // Send the changes (and every send)
    ['app/api/admin/events/[eventId]/field-time/route.ts', 1], // a club event's hold
    ['app/api/admin/events/route.ts', 1],                   // an event made with field time
    ['app/api/admin/accounting/hand-backs/[id]/route.ts', 2], // a hand-back's answer, accept and decline
    ['app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/hand-back/route.ts', 2], // a coach's own hand back, and a money ask
    ['app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/take-back/route.ts', 1], // and taking it back
  ];
  for (const [file, n] of sweeps) {
    it(`${file} sweeps after its writes`, () => assert.equal(readCode(file).match(/await sweepAndTell\(/g)?.length, n));
  }
  it('every coach read of trades sweeps first: the schedule read and the pick list', () => {
    const lib = readCode('lib/club-schedule-trade-coach.ts');
    assert.match(functionBody(lib, 'coachTradeMarks'), /await Promise\.all\(toSweep\.map\(scheduleId => sweepOnce\(p\.swept, p\.orgId, scheduleId\)\)\);[\s\S]*readTradeWorld/);
    assert.match(functionBody(lib, 'coachPracticeOffers'), /sweepOnce\(p\.swept, p\.orgId, scheduleId\)[\s\S]*\.eq\('state', 'open'\)/);
    assert.match(functionBody(lib, 'sweepOnce'), /const sweep = sweepAndTell\(\{ orgId, scheduleId \}\);/);
    assert.match(functionBody(lib, 'tradePickList'), /await sweepAndTell\([\s\S]*tradeChoices\(/);
  });
  it('the sweep sends the "ended" notices and never throws', () => {
    const body = functionBody(readCode('lib/club-schedule-trade-coach.ts'), 'sweepAndTell');
    assert.match(body, /const ended = await sweepTrades\([\s\S]*await tellEnded\(ended\.map\(e => e\.tradeId\)\)/);
    assert.match(body, /catch \(e\)/);
  });
  it('the daily job sweeps one club per call, beside the hand-back sweep', () => {
    assert.match(functionBody(readCode('lib/club-schedule-trade-coach.ts'), 'sweepTradesDaily'), /for \(const orgId of orgIds\) \{\s*const r = await sweepAndTell\(\{ orgId \}\);/);
    const job = readCode('app/api/platform-admin/dues-reminders/route.ts');
    assert.ok(job.indexOf('sweepTradesDaily()') > job.indexOf('sweepHandBacks()'));
  });
});

describe('families (Ask 8 A) and the one bell (Session 4C’s decision)', () => {
  it('the accept tells each team’s families once, with the weekly words, and no bell for anyone the trade notice reached', () => {
    const body = functionBody(readCode('lib/club-schedule-trade-coach.ts'), 'tellAccepted');
    assert.match(body, /notifyFamiliesOfGameUpdate\(\{[\s\S]*untilWords: t\.cadence === 'weekly'[\s\S]*skipBellUserIds: reached\.get\(teamId\)/);
    const fam = readCode('lib/family-notify.ts');
    assert.match(fam, /!params\.skipBellUserIds\?\.includes\(id\)/);
    assert.match(fam, /, and every week after, until \$\{untilWords\}/);
  });
});

describe('the security page (the /legal wording, shipped with the pick list)', () => {
  it('says what a coach sees where the club turns trades on', () => {
    const coach = SECURITY_ROLES_ROWS.find(r => r[0] === 'Coach')![1];
    // Stage 5, Session 5D: the /legal wording with gives and uneven trades (a coach with money access sees their own bill).
    assert.equal(coach, "Their own team in the Coaches Portal. Where the club lets teams trade or give practices, the team, day, time and field of other teams' practices, and which teams are free to take one of theirs (and, for a coach who can change their team's money, what taking or giving one would change on their own bill), and nothing else club-wide");
  });
});

describe('the Stage 4 close’s /review fixes (Session 4E, owner 2026-11-29: "fix all five")', () => {
  const trade = readCode('lib/club-schedule-trade.ts');
  it('the accept reads every week for an ending before any week refuses', () => {
    const body = functionBody(trade, 'acceptTrade');
    assert.match(body, /if \(why && STEP_DECIDES\.has\(why\.code\)\) \{ toStep = true; break; \}\s*checked\.push\(\{ give, take, why \}\);/);
    // Stage 5 (Session 5B): the weeks the step is sent are read from `checked` after every refusal has had its turn.
    assert.match(body, /if \(!toStep\) for \(const \{ why \} of checked\) if \(why\) return/);
  });
  it('each team’s other commitments are read to the club day’s end, not to midnight UTC', () => {
    const body = functionBody(trade, 'readTradeWorld');
    assert.match(body, /const busyToIso = new Date\(Math\.max\(\.\.\.\[\.\.\.slots\.values\(\)\]\.map\(s => s\.endMs\), Date\.parse\(`\$\{loaded\.row\.ends_on\}T23:59:59Z`\)\) \+ 86_400_000\)/);
    assert.match(body, /\.lte\('starts_at', busyToIso\)/);
    assert.doesNotMatch(body, /\.lte\('starts_at', `\$\{loaded\.row\.ends_on\}T23:59:59Z`\)/);
  });
  it('an open offer past its first practice reads as lapsed in Needs attention before any sweep', () => {
    const na = readCode('lib/needs-attention.ts');
    assert.match(na, /if \(t\.state === 'open' && Date\.parse\(t\.lapses_at\) <= nowMs\) Object\.assign\(t, \{ state: 'ended', ended_reason: 'lapsed'/);
  });
  it('a refusal about a team’s own business leaves the route as one neutral code; its words come from the real one (/legal)', () => {
    const shared = readCode('lib/club-practice-route.ts');
    // Stage 5 (/review 2026-11-30): plus `cant_trade`, what `refusalForReader` makes of the other team's cap or season.
    assert.match(shared, /new Set\(\['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade', 'cant_trade'\]\)/);
    assert.match(shared, /error: tradeRefusalWords\(code, words\), code: TEAMS_OWN_BUSINESS\.has\(code\) \? 'cant_trade' : code/);
    for (const route of ['events/[eventId]/trade', 'events/[eventId]/give', 'practice-offers/[tradeId]']) {
      assert.match(readCode(`app/api/coaches/[orgSlug]/teams/[teamId]/${route}/route.ts`), /import \{[^}]*refuseTrade[^}]*\} from '@\/lib\/club-practice-route';/, route);
    }
  });
  it('the weekly preview gives a coach only their own team’s reasons (T4)', () => {
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/trade/route.ts'), /leftOut: leftOutForCoach\(preview\.leftOut, teamId\)/);
    assert.deepEqual(TRADE_WORDS.leftOutLines([{ day: '2027-02-13', reason: 'other_team' }]), ['Not Feb 13: the other team can’t trade that week.']);
  });
});
