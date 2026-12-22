import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { clubTimeAnswer, clubTimeForReply, nearestOwn, refusesSave, type ClubTime, type ClubTimeIds, type GivenSlot } from '../../lib/club-time.ts';
import {
  CLUB_TIME_WORDS, clashSaysIt, clubTimeDateMark, clubTimeLine, clubTimeRefusalWords, clubTimeSeriesLine,
} from '../../lib/club-time-words.ts';
import type { PermitTime, VenueFacilities } from '../../lib/permit-time.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

/**
 * WHOSE TIME IS IT — the one answer, case by case (Scheduling simplicity pass, Session A; the build prompt's "Unit, the
 * answer" and "Unit, the words" lists). Lakeshore-like fixture: Field 1 is the club's on Sundays 8:00 a.m.–2:00 p.m. from
 * Sep 1 to Nov 30, 2026, with Thanksgiving (Oct 11) off; Field 2 is never the club's. On Sunday Oct 4 the club gave 15U AAA
 * 9:30–11:00 and house league 12:00–2:00 p.m.
 */
const V = 'venue-lakeshore';
const F1 = 'field-1';
const F2 = 'field-2';
const facilities: VenueFacilities = new Map([[V, [F1, F2]]]);
const at = (day: string, hhmm: string) => Date.parse(zonedWallClockToUtc(day, hhmm)!);
const permit: PermitTime = {
  id: 'permit-sunday',
  startsOn: '2026-09-01',
  endsOn: '2026-11-30',
  blocks: [{ id: 'b1', venueId: V, facilityIds: [F1], weekdays: [7], startTime: '08:00', endTime: '14:00', fromDate: null, untilDate: null }],
  datesOff: [{ day: '2026-10-11', note: 'Thanksgiving' }],
};
const SUN = '2026-10-04';
const slot = (id: string, from: string, to: string, holder: Partial<GivenSlot>): GivenSlot => ({
  id, venueId: V, facilityId: F1, startMs: at(SUN, from), endMs: at(SUN, to),
  teamIds: [], houseLeague: false, seasonId: null, usedBySeasonId: null, ...holder,
});
const slots: GivenSlot[] = [
  slot('s-aaa', '09:30', '11:00', { teamIds: ['team-15aaa'] }),
  slot('s-hl', '12:00', '14:00', { houseLeague: true }),
];
const ask = (from: string, to: string, over: { day?: string; facilityId?: string | null; venueId?: string } = {}) => ({
  key: 'k', venueId: over.venueId ?? V, facilityId: over.facilityId === undefined ? F1 : over.facilityId,
  startMs: at(over.day ?? SUN, from), endMs: at(over.day ?? SUN, to),
});
const team = { kind: 'team' as const, teamId: 'team-15aaa' };
const other = { kind: 'team' as const, teamId: 'team-15aa' };
const league = { kind: 'league' as const, seasonId: 'season-2026' };
const answer = (a: ReturnType<typeof ask>, booker: Parameters<typeof clubTimeAnswer>[4] = team, s = slots) =>
  clubTimeAnswer(a, [permit], facilities, s, booker);

describe('the answer', () => {
  it('no permit on the venue, or on that field, or that day: nothing to say', () => {
    assert.equal(answer(ask('10:00', '11:00', { venueId: 'school' })).kind, 'none');
    assert.equal(answer(ask('10:00', '11:00', { facilityId: F2 })).kind, 'none', 'Field 2 is never the club’s');
    assert.equal(answer(ask('10:00', '11:00', { day: '2026-12-06' })).kind, 'none', 'after the permit ended: not the club’s');
  });

  it('hours the club doesn’t hold say nothing (owner 2026-12-08)', () => {
    assert.equal(answer(ask('15:00', '16:30')).kind, 'none');
    assert.equal(answer(ask('10:00', '11:00', { day: '2026-10-06' })).kind, 'none', 'a Tuesday on a Sunday permit');
  });

  it('a date off is its own state, with its name', () => {
    const a = answer(ask('10:00', '11:00', { day: '2026-10-11' }));
    assert.deepEqual(a, { kind: 'date_off', day: '2026-10-11', note: 'Thanksgiving', permitId: 'permit-sunday' });
    assert.equal(answer(ask('15:00', '16:00', { day: '2026-10-11' })).kind, 'none', 'the club never had the afternoon');
  });

  it('inside the hours, given to this team: yours', () => {
    assert.deepEqual(answer(ask('09:30', '11:00')), { kind: 'yours', day: SUN, slotId: 's-aaa' });
  });

  it('inside the hours, not given to this team: not given, naming whom the club gave it to, offering the team’s own time', () => {
    const a = answer(ask('09:30', '11:00'), other) as Extract<ClubTimeIds, { kind: 'not_given' }>;
    assert.equal(a.kind, 'not_given');
    assert.deepEqual(a.givenTo, [{ kind: 'team', teamId: 'team-15aaa' }]);
    assert.deepEqual(a.own, [], 'the other team has none that day');
    const mine = answer(ask('08:00', '09:00')) as Extract<ClubTimeIds, { kind: 'not_given' }>;
    assert.deepEqual(mine.own, [{ startMs: at(SUN, '09:30'), endMs: at(SUN, '11:00') }], '15U AAA’s own time that day');
  });

  it('house league: its time is any division’s; a team never holds it', () => {
    assert.equal(answer(ask('12:30', '13:30'), league).kind, 'yours');
    assert.equal(answer(ask('09:30', '11:00'), league).kind, 'not_given');
    const a = answer(ask('12:30', '13:30'), team) as Extract<ClubTimeIds, { kind: 'not_given' }>;
    assert.deepEqual(a.givenTo, [{ kind: 'league' }]);
  });

  it('a season’s own time, or time another season divided, is not this season’s', () => {
    const own = [slot('s-own', '12:00', '14:00', { houseLeague: true, seasonId: 'season-other' })];
    assert.equal(answer(ask('12:30', '13:30'), league, own).kind, 'not_given');
    const used = [slot('s-used', '12:00', '14:00', { houseLeague: true, usedBySeasonId: 'season-other' })];
    assert.equal(answer(ask('12:30', '13:30'), league, used).kind, 'not_given');
  });

  it('only what the reader passes counts: a schedule in review never reaches the rule (the read asks for final)', () => {
    const server = readFileSync('lib/club-time-server.ts', 'utf8');
    assert.match(server, /\.eq\('club_schedules\.state', 'final'\)/);
    assert.match(server, /\.is\('removed_at', null\)/);
  });

  it('a booking partly inside the hours is the club’s time for its part inside', () => {
    assert.equal(answer(ask('13:30', '15:00'), league).kind, 'yours', 'house league holds 12:00–2:00 p.m.');
    assert.equal(answer(ask('13:30', '15:00'), team).kind, 'not_given');
  });

  it('no field picked: the venue is asked (any block, any of the booker’s slots there)', () => {
    assert.equal(answer(ask('09:30', '11:00', { facilityId: null })).kind, 'yours');
    assert.equal(answer(ask('15:00', '16:00', { facilityId: null })).kind, 'none');
  });

  it('a booker the club never gives time to (a tournament, a club event) reads only the dates off', () => {
    assert.equal(answer(ask('09:30', '11:00'), null).kind, 'none');
    assert.equal(answer(ask('15:00', '16:00'), null).kind, 'none');
    assert.equal(answer(ask('10:00', '11:00', { day: '2026-10-11' }), null).kind, 'date_off');
  });

  it('a weekly run is answered date by date', () => {
    const days = ['2026-10-04', '2026-10-11', '2026-10-18'];
    const kinds = days.map(d => answer(ask('09:30', '11:00', { day: d })).kind);
    assert.deepEqual(kinds, ['yours', 'date_off', 'not_given']);
  });

  it('the refusal offers the nearest of the team’s own stretches (A3)', () => {
    const own = [{ startMs: 100, endMs: 200 }, { startMs: 500, endMs: 600 }];
    assert.deepEqual(nearestOwn(own, 450), own[1]);
    assert.deepEqual(nearestOwn(own, 120), own[0]);
    assert.equal(nearestOwn([], 120), null);
  });
});

// ── The words ────────────────────────────────────────────────────────────────────────────────────

const named = (t: ClubTimeIds, placeName = 'Field 1', extra: Partial<{ refused: boolean; givenToNames: string[] }> = {}): ClubTime =>
  (t.kind === 'not_given'
    ? { ...t, placeName, onField: true, refused: extra.refused ?? false, givenToNames: extra.givenToNames ?? [] }
    : { ...t, placeName, onField: true }) as ClubTime;
const ctx = (booker = '15U AAA', noun = 'game') => ({ sport: 'soccer', booker, noun });

describe('the words', () => {
  it('a date off', () => {
    const line = clubTimeLine(named(answer(ask('10:00', '11:00', { day: '2026-10-11' }))), ctx());
    assert.equal(line?.text, 'The club doesn’t have Field 1 on Oct 11 (Thanksgiving). You can still add the game.');
  });

  it('told, for a team and for a division', () => {
    const t = named(answer(ask('09:30', '11:00'), other));
    assert.equal(clubTimeLine(t, ctx())?.text, 'The club hasn’t given 15U AAA Field 1 at this time. You can still add the game.');
    assert.equal(clubTimeLine(t, ctx())?.tone, 'warn');
    const d = named(answer(ask('09:30', '11:00'), league), 'Diamond A');
    assert.equal(clubTimeLine(d, { sport: 'softball', booker: 'U10', noun: 'game' })?.text,
      'The club hasn’t given U10 Diamond A at this time. You can still add the game.');
    assert.equal(clubTimeLine(t, { ...ctx('15U AAA', 'practice'), mode: 'save' })?.text.endsWith('You can still save the practice.'), true);
  });

  it('refused: the refusal, in red, and the team’s own time offered', () => {
    const t = named(answer(ask('08:00', '09:00')), 'Field 1', { refused: true });
    const line = clubTimeLine(t, ctx(), at(SUN, '08:00'));
    assert.equal(line?.tone, 'refuse');
    assert.equal(line?.text, '15U AAA can only use Field 1 at times the club has given it. This isn’t one of them.');
    assert.equal(line?.offer?.label, 'Use 9:30–11:00 a.m.');
    assert.equal(refusesSave(t), true);
    const alone = named(answer(ask('09:30', '11:00'), other), 'Field 1', { refused: true });
    assert.equal(clubTimeLine(alone, ctx('15U AA'), at(SUN, '09:30'))?.offer, null, 'no time of its own that day: the sentence alone');
  });

  it('the field in the sport’s word: Field, Diamond, Court', () => {
    const t = named(answer(ask('10:00', '11:00', { day: '2026-10-11' })), '2');
    assert.match(clubTimeLine(t, { sport: 'soccer', booker: '', noun: 'game' })!.text, /^The club doesn’t have Field 2 /);
    assert.match(clubTimeLine(t, { sport: 'softball', booker: '', noun: 'game' })!.text, /^The club doesn’t have Diamond 2 /);
    assert.match(clubTimeLine(t, { sport: 'basketball', booker: '', noun: 'game' })!.text, /^The club doesn’t have Court 2 /);
  });

  it('a weekly run names the dates that aren’t the team’s', () => {
    const days = ['2026-10-04', '2026-10-18', '2026-10-25'];
    const per = days.map(d => named(answer(ask('08:00', '09:00', { day: d })), 'Field 1', { refused: d !== '2026-10-04' }));
    const refused = clubTimeSeriesLine(per, days, { ...ctx('15U AAA', 'practice'), nounPlural: 'practices' });
    assert.equal(refused?.tone, 'refuse');
    assert.equal(refused?.text, '15U AAA can only use Field 1 at times the club has given it. 2 of the 3 dates aren’t: Oct 18 and Oct 25.');
    const told = clubTimeSeriesLine(days.map(d => named(answer(ask('08:00', '09:00', { day: d })))), days, { ...ctx('15U AAA', 'practice'), nounPlural: 'practices' });
    assert.equal(told?.text, 'The club hasn’t given 15U AAA Field 1 at this time on all 3 dates. You can still add the practices.');
    assert.equal(clubTimeRefusalWords(per.slice(1), 3, { ...ctx('15U AAA', 'practice'), nounPlural: 'practices' }),
      '15U AAA can only use Field 1 at times the club has given it. 2 of the 3 dates aren’t: Oct 18 and Oct 25.');
  });

  it('the clash line already says it: the told line is dropped, a refusal never is', () => {
    const t = named(answer(ask('09:30', '11:00'), other), 'Field 1', { givenToNames: ['15U AAA'] });
    assert.equal(clashSaysIt(t, ['15U AAA']), true);
    assert.equal(clashSaysIt(t, ['13U AA']), false);
    assert.equal(clashSaysIt({ ...t, refused: true } as ClubTime, ['15U AAA']), false);
  });

  it('a date’s mark in a weekly run’s list, and the calendar’s mark', () => {
    assert.equal(clubTimeDateMark(named(answer(ask('09:30', '11:00'), other)), '15U AA'), 'Not 15U AA’s time');
    assert.equal(clubTimeDateMark(named(answer(ask('10:00', '11:00', { day: '2026-10-11' }))), '15U AAA'), 'The club’s date off (Thanksgiving)');
    assert.equal(CLUB_TIME_WORDS.notTheirs('15U AAA'), 'Not 15U AAA’s time');
  });

  it('⚖ nobody but a Permits reader reads "permit": no sentence says it (ask 3)', () => {
    const states = [
      answer(ask('10:00', '11:00', { day: '2026-10-11' })), answer(ask('09:30', '11:00'), other),
    ];
    for (const s of states) {
      for (const refused of [false, true]) {
        const text = clubTimeLine(named(s, 'Field 1', { refused }), ctx(), at(SUN, '09:30'))?.text ?? '';
        assert.doesNotMatch(text, /permit/i, text);
      }
    }
    const src = readFileSync('lib/club-time-words.ts', 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    const said = [...src.matchAll(/[`'](?:[^`'\\]|\\.)*[`']/g)].map(m => m[0]).filter(s => /permit/i.test(s));
    // The one string that says it is the Permits reader's own door, and the setting's hint the owner and admins read.
    // (An import path is not a sentence.) Since Club seats Stage 2C the setting's own place names Permits & venues: its window's
    // eyebrow and the first permit's door, both read only by the owner and admins, inside Permits.
    assert.deepEqual(said.filter(s => !/^'\.\/|^'See the permit'$|^'On a field you hold a permit for|^'Permit added\.|^'On permitted time|^'Change this in Permits & venues › Setup ›'$|^'Permits & venues · Setup'$/.test(s)), []);
  });
});

/**
 * THE SWITCH, ON AND OFF (build prompt "Tests and checks": the save routes with the switch on and off; the owner never
 * refused; hours the club doesn’t hold say nothing). The answer is pure; the routes are pinned by their source, in order.
 */
const readCode = (f: string) => readFileSync(f, 'utf8');
const functionBody = (src: string, name: string) => {
  const start = src.search(new RegExp(`(?:function|const) ${name}\\b`));
  assert.ok(start >= 0, name);
  const next = src.slice(start + 1).search(/\n(?:export )?(?:async )?(?:function |const \w+ = )/);
  return next < 0 ? src.slice(start) : src.slice(start, start + 1 + next);
};

describe('the switch, on and off', () => {
  it('only time the club has, not given, and the switch off, refuses a save', () => {
    const notGiven = answer(ask('12:00', '13:00'));
    assert.equal(notGiven.kind, 'not_given');
    assert.equal(refusesSave(named(notGiven, 'Field 1', { refused: false })), false, 'switch on: told, saved');
    assert.equal(refusesSave(named(notGiven, 'Field 1', { refused: true })), true, 'switch off: refused');
    // Hours the club doesn't hold, a date off and the team's own time are never refused, whatever the switch says.
    for (const t of [answer(ask('15:00', '16:00')), answer(ask('10:00', '11:00', { day: '2026-10-11' })), answer(ask('09:30', '11:00'))]) {
      assert.notEqual(t.kind, 'not_given');
      assert.equal(refusesSave(named(t, 'Field 1')), false, t.kind);
    }
  });
  it('the refusal is the switch off AND a seat that is not exempt (the owner and admins never are refused)', () => {
    const server = readCode('lib/club-time-server.ts');
    assert.match(functionBody(server, 'readClubTime'), /refused: !open && !opts\.exempt,/);
    const coach = functionBody(server, 'coachClubTimeRefusal');
    // The switch is read first: switched on, nothing more is read and nothing is refused.
    // (A caller asking many times, the import, passes the switch and the seat it has already read.)
    const switchFirst = 'if (p.known?.open ?? await clubTimeOpen(p.org.id)) return null;';
    assert.ok(coach.indexOf(switchFirst) >= 0);
    assert.ok(coach.indexOf(switchFirst) < coach.indexOf('clubTimeSeat('));
    assert.ok(coach.indexOf('if (seat.exempt) return null;') < coach.indexOf('readClubTime('));
    assert.match(functionBody(server, 'clubTimeSeat'), /isScheduleBuilder\(/);
  });
  it('every coach save asks before it writes, and answers 409 club_time', () => {
    const writes: [string, string][] = [
      ['app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts', 'createRepTeamEvents('],
      ['app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts', 'createRepTeamEvent('],
      ['app/api/coaches/[orgSlug]/teams/[teamId]/tryout-sessions/route.ts', "code: 'club_time'"],
      ['app/api/coaches/[orgSlug]/teams/[teamId]/tryout-sessions/[sessionId]/route.ts', "code: 'club_time'"],
      ['app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts', "code: 'club_time'"],
    ];
    for (const [f, write] of writes) {
      const code = readCode(f);
      assert.ok(code.indexOf('coachClubTimeRefusal(') >= 0, f);
      assert.ok(code.indexOf('coachClubTimeRefusal(') < code.lastIndexOf(write), `${f}: asked before ${write}`);
      assert.match(code, /code: 'club_time'/, f);
    }
    // The import skips a refused row with the refusal as its reason, and asks the switch once.
    const imp = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/import/route.ts');
    assert.match(imp, /clubTimeOpen\(/);
    assert.match(imp, /refusedRow/);
  });
  it('house league: off the division’s time, its own words; on the club’s time not given, the club’s line', () => {
    const place = readCode('lib/league-game-place.ts');
    assert.match(place, /'club_time'/);
    assert.match(place, /outside_time/);
  });
  it('the setting: the owner and admins, a conditional write, one audit line per change', () => {
    const route = readCode('app/api/admin/org-settings/club-time/route.ts');
    // Club seats Stage 3, ruling 13: a CLUB SETTING, so the Fields and permits holder (a schedule builder) is not let in.
    assert.match(route, /if \(ctx\.role !== 'owner' && ctx\.role !== 'admin'\) return NextResponse\.json\(\{ error: 'Only the owner or an admin changes this\.' \}, \{ status: 403 \}\);/);
    assert.doesNotMatch(route, /isScheduleBuilder/);
    assert.match(route, /\.eq\('is_club_time_open', !on\)/);
    assert.match(route, /if \(written\?\.length\) await writeOrgAudit\(/);
    // Shown only once the club has a permit: Permits & venues › Setup (Club seats Stage 2C, ruling 9), owner and admins.
    assert.match(readCode('app/[orgSlug]/admin/permits/setup/page.tsx'), /permitsSetupMayShow\(\{ role: ctx\.role, planId: ctx\.org\.planId \}\)\s*&& await clubHoldsPermit\(ctx\.org\.id\)/);
    // ⚖ Never inside the brief (the measured gate, club-stage13c-b-guard): the provider's own read, only while in Permits & venues.
    const provider = readCode('components/admin/kit/club/ClubBriefProvider.tsx');
    assert.match(provider, /permitsSetupMayShow\(\{ role: userRole, planId: currentOrg\.planId \}\)/);
    assert.match(provider, /if \(!asksHeld \|\| !onPermits \|\| !orgSlug\) return;/);
    assert.match(provider, /\/api\/admin\/org-settings\/club-time\?orgSlug=/);
    assert.match(readCode('lib/admin-kit-nav.ts'), /permitsTabs\(base, \{ setup: permitsSetup \}\)/);
    assert.doesNotMatch(readCode('components/admin/kit/club/SettingsKit.tsx'), /ClubTime/);
    // The first permit's pointer goes to the switch's own place; no old address is kept.
    assert.match(readCode('components/admin/kit/club/PermitWindows.tsx'), /href=\{permitsSetupHref\(/);
    assert.doesNotMatch(readCode('components/admin/kit/club/PermitWindows.tsx'), /booking-on-club-time/);
  });
  it('the pointer: spent only on the owner or an admin, the switch on, said once per club ever', () => {
    const body = functionBody(readCode('lib/club-time-server.ts'), 'firstPermitPointer');
    // Owner 2026-12-07: someone who cannot change the switch never spends it (it waits for the next owner's or admin's add).
    assert.match(body, /if \(role !== 'owner' && role !== 'admin'\) return false;/);
    assert.match(body, /told\.data\?\.length/);
    assert.match(body, /if \(!\(await clubTimeOpen\(orgId\)\)\) return false;/);
    assert.match(body, /writeOrgAuditFirst\(orgId, userId, permitId, POINTER_ACTION, \{\}\)/);
    assert.match(readCode('app/api/admin/org/permits/route.ts'), /firstPermitPointer\(orgId, ctx\.user\.id, ctx\.role, id\)/);
  });
  it('the calendar’s mark: Permits readers only, never a club schedule’s own practice', () => {
    const cal = readCode('lib/club-calendar.ts');
    // Asked only by the Calendar page's own read (the Overview band and the date-off counts never show it).
    assert.match(cal, /const markAsks = opts\.marks && canReadVenueLibrary\(reader\.member, reader\.org\) \? pool\.flatMap/);
    assert.match(cal, /markAsks \? readClubTimeMarks\(orgId, markAsks\) : null/);
    assert.match(readCode('app/api/admin/club-calendar/route.ts'), /readClubCalendar\(reader, window\.from, window\.to, \{ marks: true \}\)/);
    assert.match(cal, /if \(p\.clubSlotOf \|\| p\.mirrorOf \|\| !p\.venueId\) return \[\];/);
    assert.equal(CLUB_TIME_WORDS.notTheirs('15U AAA'), 'Not 15U AAA’s time');
    assert.equal(CLUB_TIME_WORDS.notTheirs(CLUB_TIME_WORDS.houseLeague), 'Not house league’s time');
  });
  it('a club event asks who is on its venue’s fields, never against its own time', () => {
    const route = readCode('app/api/admin/events/whos-there/route.ts');
    assert.match(route, /const owner = `event:\$\{eventId \?\? 'new'\}`;/);
    assert.match(route, /requireEvents\(req\)/);
  });
});

describe('/review 2026-12-07', () => {
  it('a date off that took these hours is still said beside another running permit (owner 2026-12-08)', () => {
    const tuesdays: PermitTime = { ...permit, id: 'permit-tue', datesOff: [], blocks: [{ ...permit.blocks[0], id: 'b-tue', weekdays: [2] }] };
    const a = clubTimeAnswer(ask('09:30', '11:00', { day: '2026-10-11' }), [permit, tuesdays], facilities, slots, team);
    assert.deepEqual(a, { kind: 'date_off', day: '2026-10-11', note: 'Thanksgiving', permitId: 'permit-sunday' });
    assert.equal(clubTimeAnswer(ask('15:00', '16:00', { day: '2026-10-11' }), [permit, tuesdays], facilities, slots, team).kind, 'none');
  });

  it('a permit with the day off does not hide another permit that holds the field that day', () => {
    const second: PermitTime = { ...permit, id: 'permit-second', datesOff: [] };
    const a = clubTimeAnswer(ask('09:30', '11:00', { day: '2026-10-11' }), [permit, second], facilities, slots, team);
    assert.notEqual(a.kind, 'date_off', 'the second permit holds Field 1 on Thanksgiving');
    // Every running permit off: the day is off.
    assert.equal(clubTimeAnswer(ask('09:30', '11:00', { day: '2026-10-11' }), [permit], facilities, slots, team).kind, 'date_off');
  });

  it('back-to-back slots given to the team are one stretch it holds', () => {
    const split = [slot('s-a', '09:00', '10:00', { teamIds: ['team-15aaa'] }), slot('s-b', '10:00', '11:00', { teamIds: ['team-15aaa'] })];
    assert.equal(answer(ask('09:30', '10:30'), team, split).kind, 'yours');
    // …and the offer is the joined stretch, not one half of it.
    const refused = answer(ask('12:00', '13:00'), team, split) as Extract<ClubTimeIds, { kind: 'not_given' }>;
    assert.deepEqual(refused.own, [{ startMs: at(SUN, '09:00'), endMs: at(SUN, '11:00') }]);
  });

  it('an unreadable typed start offers nothing', () => {
    const t = named(answer(ask('12:00', '13:00')), 'Field 1', { refused: true });
    assert.equal(clubTimeLine(t, ctx(), Number.NaN)?.offer, null);
  });

  it('a reply carries no permit id to a seat that can’t open Permits, and no team the clash line doesn’t name', () => {
    const t = named(answer(ask('09:30', '11:00'), other), 'Field 1', { givenToNames: ['15U AAA', 'U12 House'] });
    const cut = clubTimeForReply(t, { readsPermits: false, clashOwnerNames: ['15U AAA'] }) as Extract<ClubTime, { kind: 'not_given' }>;
    assert.equal(cut.permitId, null);
    assert.deepEqual(cut.givenTo, []);
    assert.deepEqual(cut.givenToNames, ['15U AAA']);
    assert.equal((clubTimeForReply(t, { readsPermits: true, clashOwnerNames: [] }) as Extract<ClubTime, { kind: 'not_given' }>).permitId, 'permit-sunday');
    for (const f of ['app/api/coaches/[orgSlug]/teams/[teamId]/venue-clashes/route.ts', 'app/api/admin/house-league/seasons/[seasonId]/venue-check/route.ts',
      'app/api/admin/tournaments/[tournamentId]/club-clashes/route.ts']) {
      assert.match(readCode(f), /clubTimeForReply\(/, f);
    }
  });

  it('an edit that stands is never asked; one coming back from cancelled is', () => {
    assert.match(readCode('components/coaches/ScheduleEventForm.tsx'), /const timeResults = check && !stands \? keptOnly\(check\.clubTime\) : null;/);
    assert.match(readCode('components/rep-teams/TryoutDayCard.tsx'), /const time = stands \? null : check\?\.clubTime\[0\] \?\? null;/);
    assert.match(readCode('app/api/admin/house-league/seasons/[seasonId]/venue-check/route.ts'), /clubTime: askedStarts\.has\(slot\.startsAt\)/);
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts'), /\(movesWhen \|\| movesWhere \|\| revives\)/);
    assert.match(readCode('app/api/coaches/[orgSlug]/teams/[teamId]/tryout-sessions/[sessionId]/route.ts'), /\(moves \|\| revives\)/);
  });

  it('the switch is on the owner’s log; a house-league club_time refusal opens the open times', () => {
    assert.match(readCode('lib/member-audit.ts'), /\.\.\.CLUB_TIME_AUDIT_ACTIONS/);
    assert.match(readCode('components/admin/kit/club/league/schedule/GameWindow.tsx'), /PLACEMENT_REFUSALS: readonly string\[\] = \['outside_time', 'club_time'/);
  });
});
