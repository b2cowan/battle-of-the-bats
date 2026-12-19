/**
 * Scheduling simplicity pass, stage 5 = Session C: the club's own screens (owner rulings 2026-12-07 asks 9, 11 and 12; open
 * points P1–P6 ruled 2026-12-09 as recommended). Plan: docs/projects/archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md §5.
 *
 * Pins: the one word home; the calendar's per-booking date-off words (the day chip gone); one count for the Permits list
 * and the permit's window; the schedule's facts row, tiles and marks; Add permit's order, More and the unchanged body; house
 * league's time window; and each place a club with no permit no longer meets one.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readFileSync } from 'node:fs';
import { CLUB_SCREENS_WORDS as CSW } from '../../lib/club-own-screens-words.ts';
import { EMPTY_PERMIT_DRAFT, permitPayload, type PermitDraft } from '../../lib/permit-form.ts';
import { PERMIT_WORDS, takenFlag, takenHeading } from '../../lib/permit-words.ts';
import { LEAGUE_TIME_WORDS, rowWords } from '../../lib/league-time.ts';
import { timeAskDoor, timeAskHref, TIME_HANDOFF_WORDS } from '../../lib/league-time-handoff.ts';
import { STEP_COPY } from '../../lib/club-setup-words.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const VIEWS = 'components/admin/kit/club/ClubCalendarViews.tsx';
const SCHEDULE_PAGE = 'app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx';
const FAIR = 'components/admin/kit/club/schedules/FairShares.tsx';
const OVERVIEW = 'components/admin/kit/club/schedules/ScheduleOverview.tsx';
const PERMIT_WINDOWS = 'components/admin/kit/club/PermitWindows.tsx';
const NEW_SCHEDULE = 'components/admin/kit/club/schedules/NewScheduleWindow.tsx';
const LEAGUE_WINDOW = 'components/admin/kit/club/league/time/HouseLeagueTimeWindow.tsx';

describe('the one word home', () => {
  it('the calendar and the count say "on a date off"; nothing says "Outside the permit"', () => {
    assert.equal(CSW.calendar.onDateOff, 'On a date off');
    assert.equal(CSW.calendar.windowLine('2026-12-12', 'the club’s permit for Diamond B'), 'Dec 12 is a date off on the club’s permit for Diamond B.');
    assert.equal(CSW.dateOffCount.flag(1, 3), '1 date off, with 3 bookings on it');
    assert.equal(CSW.dateOffCount.heading(3, ['2026-12-12']), '3 bookings are on a date off: Dec 12.');
    assert.equal(CSW.dateOffCount.countLabel(1), '1 booking on a date off');
    assert.equal(CSW.dateOffCount.cardLabel, 'On a date off');
    assert.equal((PERMIT_WORDS as Record<string, unknown>).outside, undefined, 'the day chip’s word is gone');
    assert.equal((PERMIT_WORDS as Record<string, unknown>).outsideCountLabel, undefined);
    assert.doesNotMatch(read('lib/club-own-screens-words.ts').replace(/\/\*\*[\s\S]*?\*\/|\/\/.*$/gm, ''), /Outside the permit/);
  });
  it('the schedule’s marks, tiles and clash sentence', () => {
    assert.deepEqual([CSW.schedule.tiles.given, CSW.schedule.tiles.shortTeams, CSW.schedule.tiles.clashes, CSW.schedule.tiles.billed],
      ['Given', 'Teams short of time', 'Clashes', 'Billed to teams']);
    assert.equal(CSW.schedule.tiles.of(15, 15), '15 of 15');
    assert.equal(CSW.schedule.marks.setByHand, 'Set by hand');
    assert.equal(CSW.schedule.marks.dateOffSlots(1), 'Date off, with 1 slot of this schedule still on it');
    assert.equal(CSW.schedule.clashLine('Sun, Dec 13', 'Field 1', { ownerName: '15U AAA', kind: 'practice' }, '9:30–11:00 a.m.'),
      'Sun, Dec 13: Field 1 is booked by 15U AAA practice, 9:30–11:00 a.m.');
    assert.equal(CSW.schedule.clashLine('Sun, Dec 13', 'Field 1', { ownerName: '', kind: 'club_event' }, null), 'Sun, Dec 13: Field 1 is booked by a club event.');
    assert.equal(CSW.schedule.clashLine('Sun, Dec 13', 'Field 1', { ownerName: 'Spring Social', kind: 'club_event' }, '6:00–8:00 p.m.'),
      'Sun, Dec 13: Field 1 is booked by Spring Social (a club event), 6:00–8:00 p.m.');
  });
  it('no sentence in it carries a dotted join', () => {
    const words = [
      CSW.calendar.windowLine('2026-12-12', 'x'), CSW.dateOffCount.flag(2, 8), CSW.dateOffCount.heading(8, ['2026-12-05', '2026-12-12']),
      CSW.schedule.marks.dateOffSlots(3), CSW.addPermit.more, CSW.leagueTime.source(['A', 'B'], 'Jul 5 – Aug 29, 2027'),
      CSW.noPermit.setupAsk,
    ];
    for (const w of words) assert.doesNotMatch(w, / · /, w);
  });
});

describe('the club calendar (ask 9 = A): the words move onto each booking; the day chip goes', () => {
  const views = read(VIEWS);
  it('no day mark, no glyph, no "outside" words', () => {
    assert.doesNotMatch(views, /\bDayMark\b|\bOutsideGlyph\b|outsideWords/);
    assert.doesNotMatch(read('components/admin/kit/club/ClubCalendar.module.css'), /\.outsideMark|\.outsideGlyph|\.outsideLink/);
  });
  it('Week, the phone row and List each wear the booking’s own line; Month’s flag reads the same word', () => {
    assert.ok((views.match(/<DateOffMark b=\{b\} \/>/g) ?? []).length >= 3, 'the week card, the phone row and the list caption');
    assert.match(views, /function DateOffMark\(/);
    // One check for "on a date off": marked by the permit's read, and never a called-off booking.
    assert.match(views, /const onDateOff = \(marks: OutsideMarks \| null, b: CalendarBooking\) => !!marks\?\.keys\.has\(b\.key\) && !b\.state/);
    assert.strictEqual((views.match(/\bonDateOff\(/g) ?? []).length + (views.match(/useDateOff\(/g) ?? []).length >= 4, true);
    assert.match(views, /CSW\.calendar\.onDateOff/);
  });
  it('the booking’s window says which date and which permit, with a door to it', () => {
    assert.match(views, /permitDateOffLine\(b\.permit, b\.sport\)/);
    assert.match(views, /CSW\.calendar\.seePermit/);
  });
  it('the window is opened INSIDE the marks’ context (stage 5 close: it sat outside and never said the line)', () => {
    const page = read('app/[orgSlug]/admin/calendar/page.tsx');
    const open = page.indexOf('<BookingWindow');
    assert.ok(open > page.indexOf('<OutsideMarksContext.Provider'), 'after the provider opens');
    assert.ok(open < page.indexOf('</OutsideMarksContext.Provider>'), 'before the provider closes');
  });
});

describe('one count: the Permits list and the permit’s own window read the same function from today', () => {
  it('both are readDatesOffTaken with from: today', () => {
    const route = read('app/api/admin/org/permits/route.ts');
    const calls = route.match(/readDatesOffTaken\(orgId, \{ from: today, nowMs: Date\.now\(\)[^)]*\}\)/g) ?? [];
    assert.ok(calls.length >= 2, 'the list flag and the window’s notice');
    assert.equal(takenFlag(1, 3), CSW.dateOffCount.flag(1, 3));
    assert.equal(takenHeading(3, ['2026-12-12']), CSW.dateOffCount.heading(3, ['2026-12-12']));
  });
});

describe('the schedule page’s top (ask 12 = A, hub tab 6)', () => {
  const page = read(SCHEDULE_PAGE);
  it('the facts are labelled columns, never one dotted line', () => {
    assert.match(page, /<dl className=\{sch\.facts\} aria-label=\{F\.label\}>/);
    const block = page.slice(page.indexOf('const facts:'), page.indexOf('// ONE line under it for the added parts'));
    assert.match(block, /F\.place/);
    assert.match(block, /F\.days/);
    assert.match(block, /F\.dates/);
    assert.match(block, /F\.sent : F\.sentForReview/);
    assert.doesNotMatch(block, /' · '|" · "/);
    assert.doesNotMatch(page, /className=\{sch\.meta\}>\s*\{/, 'the old run-on top line is gone (the part line keeps its own)');
  });
  it('the Permit fact: none without a permit or for a non-Permits reader; "Permits" on several, each its own door', () => {
    assert.match(page, /\.\.\.\(v\.fromPermits\.length > 0 && permitsLink \? \[\{/);
    assert.match(page, /v\.fromPermits\.length === 1 \? F\.permit : F\.permits/);
    assert.match(page, /\{!isPhone && i > 0 && \(i === v\.fromPermits\.length - 1 \? ' and ' : ', '\)\}/, 'joined in words on a computer, a line each on a phone');
    assert.match(read('components/admin/kit/club/schedules/Schedules.module.css'), /\.facts\b/);
  });
  it('four tiles in order — Given, Teams short of time, Clashes, then Billed to teams or Open', () => {
    const fair = read(FAIR);
    const keys = [...fair.matchAll(/\{ (?:\.\.\.\(showBill \? \{ )?key: '(\w+)'/g)].map(m => m[1]);
    assert.deepEqual(keys.slice(0, 4), ['handed', 'short', 'clashes', 'bill']);
    assert.match(fair, /: \{ key: 'open', label: T\.open, value: String\(t\.open\) \}\), door: true \}/, 'Open for a reader without Money');
    assert.match(fair, /label: T\.given, value: T\.of\(t\.handedOut, Math\.max\(t\.givenOf \?\? t\.seats, t\.seats\)\)/, 'never "15 of 0"');
  });
  it('a slot locked or moved by hand wears ONE mark, said in the slot window too (P3)', () => {
    const ov = read(OVERVIEW);
    assert.match(ov, /slot\.locked \|\| slot\.movedByHand \? CSW\.schedule\.marks\.setByHand/);
    assert.doesNotMatch(ov, /' · '/, 'the row’s marks and who holds its time: no dotted join');
    assert.match(read('components/admin/kit/club/schedules/ScheduleWindows.tsx'), /\(slot\.locked \|\| slot\.movedByHand\) && <><dt>\{CSW\.schedule\.marks\.setByHand\}<\/dt>/);
  });
  it('the clash lines are the one clash sentence, the time through the clash words', () => {
    const fair = read(FAIR);
    assert.match(fair, /CSW\.schedule\.clashLine\(dayHead\(s\.day\), placeOf\(s\.venueId, s\.facilityId\), s\.heldBy!/);
    assert.match(fair, /clashTimeRange\(s\.heldBy!\.startMs, s\.heldBy!\.endMs\)/);
  });
  it('the tiles become rows on a phone', () => {
    assert.match(read(FAIR), /<JoinedBand[^>]*rowsOnPhone/);
    assert.match(read('components/admin/kit/club/schedules/Schedules.module.css'), /\.bandRows/);
  });
});

describe('Add permit (ask 12 = A): the order a person says it, the paperwork behind More, the same body', () => {
  const src = read(PERMIT_WINDOWS);
  const fields = src.slice(src.indexOf('function PermitFields('), src.indexOf('/** The record as the form holds it'));
  it('Name; the time; First day and Last day; the money; then More', () => {
    const at = (re: RegExp) => { const m = fields.match(re); assert.ok(m, String(re)); return m.index!; };
    const order = [
      at(/label="Name" required/),
      at(/\{AP\.startTime\}/),
      at(/\{AP\.endTime\}/),
      at(/\{AP\.firstDay\}/),
      at(/\{AP\.lastDay\}/),
      at(/<CoachFormDisclosure label=\{AP\.more\}/),
    ];
    assert.deepEqual([...order].sort((a, b) => a - b), order);
    const more = fields.slice(fields.indexOf('<CoachFormDisclosure'), fields.indexOf('</CoachFormDisclosure>'));
    assert.match(more, /\{issuerFields\}[\s\S]*\{!limitedToTeamGroups && forFields\}[\s\S]*\{document\}[\s\S]*draft\.notes/);
  });
  it('the facility word is the venue’s own (Fields, Diamonds, Rinks)', () => {
    assert.match(fields, /label=\{facWord\.plural\}/);
    assert.match(src, /facilityWordAt\(/);
  });
  it('an admin limited to team groups sees For and Team in the first view', () => {
    assert.match(fields, /label="Name" required[\s\S]{0,200}\{limitedToTeamGroups && forFields\}/);
  });
  it('editing opens with More already open when any of its fields is filled, and says how many when closed', () => {
    assert.match(fields, /defaultOpen=\{paperwork > 0\}/);
    assert.match(fields, /meta=\{paperwork > 0 \? AP\.moreFilled\(paperwork\) : undefined\}/);
    assert.match(fields, /const paperwork = \[draft\.issuerPayeeId \|\| draft\.issuerName\.trim\(\), draft\.reference\.trim\(\), !limitedToTeamGroups && draft\.heldFor !== 'club', hasDocument, draft\.notes\.trim\(\)\]/);
    assert.match(src, /hasDocument=\{!!view\.document\}/, 'the edit window');
    assert.match(src, /hasDocument=\{!!file\}/, 'Add permit');
  });
  it('the request body is the same, byte for byte, for the same inputs', () => {
    const VENUE = '11111111-1111-4111-8111-111111111111';
    const draft: PermitDraft = {
      ...EMPTY_PERMIT_DRAFT(), name: ' Fall diamonds ', startsOn: '2026-09-01', endsOn: '2026-10-31', issuerName: 'Town of Milton',
      reference: ' R-12 ', heldFor: 'club', cost: '1,200.50', notes: ' gate code 4411 ',
      blocks: [{ key: 'b1', id: null, venueId: VENUE, facilityIds: ['f1', 'f1', 'f2'], weekdays: [4, 2, 2], startTime: '18:00', endTime: '20:00' }],
      datesOff: [{ key: 'd1', day: '2026-10-12', note: ' Thanksgiving ' }, { key: 'd2', day: 'not a day', note: '' }],
    };
    assert.equal(JSON.stringify(permitPayload(draft)),
      '{"name":"Fall diamonds","issuerPayeeId":null,"issuerName":"Town of Milton","reference":"R-12","heldFor":"club",'
      + '"heldForTeamId":null,"startsOn":"2026-09-01","endsOn":"2026-10-31","cost":1200.5,"budgetLineId":null,"notes":"gate code 4411",'
      + '"blocks":[{"id":null,"venueId":"11111111-1111-4111-8111-111111111111","facilityIds":["f1","f2"],"weekdays":[2,4],'
      + '"startTime":"18:00","endTime":"20:00"}],"shares":[],"datesOff":[{"day":"2026-10-12","note":"Thanksgiving"}]}');
    assert.equal((src.match(/data: permitPayload\(draft\)/g) ?? []).length, 2, 'Add and Edit both send it unchanged');
  });
});

describe('house league’s time window (hub tab 6, ch1–ch2; P2)', () => {
  it('the source line, the week door for every reader, Use it for, Not used yet', () => {
    assert.equal(LEAGUE_TIME_WORDS.source(['Generate Walk Park'], 'Jul 5 – Aug 29, 2027'), 'From the club, at Generate Walk Park, Jul 5 – Aug 29, 2027.');
    assert.equal(LEAGUE_TIME_WORDS.notUsed, 'Not used yet');
    assert.equal(LEAGUE_TIME_WORDS.useItFor, 'Use it for');
    const win = read(LEAGUE_WINDOW);
    assert.match(win, /\{W\.source\(source\.venues, source\.dates\)\}/);
    assert.match(win, /\{W\.weekDoor\} ›/);
    assert.doesNotMatch(win, /W\.sourceLead|W\.sourceRest|W\.hoursLine|W\.giveItTo|W\.notGiven/);
  });
  it('a row reads as a sentence', () => {
    assert.equal(rowWords([{ weekday: 2, start: '18:00', end: '21:00', place: 'Diamond 1' }, { weekday: 2, start: '18:00', end: '21:00', place: 'Diamond 2' }]),
      'Tuesdays, 6:00–9:00 p.m., on Diamond 1 and Diamond 2');
  });
});

describe('a club with no permits (ask 11 = A)', () => {
  it('New schedule shows no Permits field when the club has none (and none is chosen)', () => {
    assert.match(read(NEW_SCHEDULE), /\{showPicker && \(permitOptions\.length > 0 \|\| draft\.permitIds\.length > 0\) && \(/);
  });
  it('the house league door goes to New schedule, House league ticked (P4)', () => {
    assert.deepEqual(timeAskDoor({ permitIds: [], schedules: 0 }), { kind: 'new', permitId: null });
    assert.equal(timeAskHref('/m/admin', timeAskDoor({ permitIds: [], schedules: 0 })), '/m/admin/schedules?new=1&league=1');
    assert.doesNotMatch(TIME_HANDOFF_WORDS.card.sub([{ name: 'Fall', askedAt: '2026-11-18T15:00:00Z' }], Date.parse('2026-11-20T12:00:00Z')), /permit/);
  });
  it('the setup step is a choice, and Permits keeps its menu row', () => {
    const step = JSON.stringify(STEP_COPY.permits);
    assert.match(step, /Hold a permit\?/);
    assert.match(step, /Add it, and the club’s time is tracked for you\./);
    // Club seats Stage 1: the row is Permits & venues, a place of Where & when; its count keeps its own words.
    assert.match(read('components/admin/kit/AdminKitRail.tsx'), /countLabel=\{place\.key === 'permits' \? CSW\.dateOffCount\.countLabel\(count\) :/);
  });
});

// /review 2026-12-09 — the three fixes it asked for.
describe('review fixes: only a Permits reader is sent the date-off marks; Open and the By-team footnote agree with Given', () => {
  it('the calendar route reads and sends the marks only to someone who can open Permits', () => {
    const route = read('app/api/admin/club-calendar/route.ts');
    assert.match(route, /const readsPermits = venueLibrary && canReadVenueLibrary\(member, ctx\.org\);/);
    assert.match(route, /readsPermits && window\.to >= today/, 'the dates-off read itself is skipped for anyone else');
    assert.doesNotMatch(route, /venueLibrary && window\.to >= today/);
  });
  it('Open counts the seats left after the slots given INSIDE the seats (a slot given on a held time is not a seat)', () => {
    const server = read('lib/club-schedule-server.ts');
    assert.match(server, /open: Math\.max\(0, seats - \(handedOut - givenHeld\)\)/);
    assert.match(read(SCHEDULE_PAGE), /handed out of \$\{v\.fairness\.totals\.givenOf \?\? v\.fairness\.totals\.seats\}/);
  });
  it('the Permits callout never sends a phone to a New schedule that is not there', () => {
    const page = read('app/[orgSlug]/admin/permits/page.tsx');
    assert.match(page, /isPhone \? NEW_SCHEDULE_ON_A_COMPUTER : <Link href=\{timeAskHref/);
  });
});

// The owner's four calls on the /review questions (2026-12-09, "yes to all four").
describe('review questions, answered yes: honest empty row, one count with "also on", the phone card, the Unlock hint', () => {
  it('an Overview row reads "Date off" only on one of the schedule’s own dates off (at that row’s park), else "Nothing on this date"', () => {
    const ov = read(OVERVIEW);
    assert.match(ov, /datesOff\.some\(o => o\.day === read\.day && dateOffCovers\(o, pattern\.place\.venueId\)\)/);
    assert.match(ov, /off \? CSW\.schedule\.marks\.dateOff : CSW\.schedule\.marks\.nothingOn/);
    assert.match(read(SCHEDULE_PAGE), /outsideDays=\{outsideDays\} datesOff=\{v\.time\.datesOff\}/);
    assert.equal(CSW.schedule.marks.nothingOn, 'Nothing on this date');
  });
  it('a booking two permits took is said on each permit’s row ("also on …") while the club counts it once', () => {
    assert.equal(CSW.dateOffCount.also(2, 3, ['Halton Hills spring 2027']), '2 of them are also on Halton Hills spring 2027.');
    assert.equal(CSW.dateOffCount.also(1, 3, ['A', 'B']), '1 of them is also on A and B.');
    assert.equal(CSW.dateOffCount.also(3, 3, ['A']), 'All of them are also on A.');
    assert.equal(CSW.dateOffCount.also(1, 1, ['A']), 'It is also on A.');
    const route = read('app/api/admin/org/permits/route.ts');
    assert.match(route, /for \(const \{ permitIds \} of takenOnce\(taken\)\.values\(\)\)/);
    assert.match(read('app/[orgSlug]/admin/permits/page.tsx'), /t\.also && <small>\{takenAlso\(t\.also\.bookings, t\.bookings, t\.also\.permits\)\}<\/small>/);
  });
  it('on a phone the house league ask card says New schedule opens on a computer and is no door', () => {
    const hub = read('components/admin/kit/club/ClubHubKit.tsx');
    assert.match(hub, /href: isPhone \? null : timeAskHref\(base, asks\.door\)/);
    assert.match(hub, /\$\{TIME_HANDOFF_WORDS\.card\.sub\(asks\.seasons\)\} \$\{NEW_SCHEDULE_ON_A_COMPUTER\}/);
  });
  it('the Set by hand hint says a regenerate keeps it only while the time still holds it', () => {
    assert.equal(CSW.schedule.marks.setByHandHint, 'A regenerate keeps it here while the time still holds it. Unlock it to let a regenerate move it.');
  });
});
