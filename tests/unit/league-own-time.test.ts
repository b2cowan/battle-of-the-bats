import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { cutSlots } from '../../lib/club-schedule-engine.ts';
import {
  OWN_TIME_WORDS as W, ownTimeComingOffLine, ownTimeCountLine, ownTimePracticesOff, readOwnTimeForm, type OwnTimePreview,
} from '../../lib/league-own-time.ts';

/**
 * Scheduling end to end Stage 6, step 4 (House league's own time). The pure parts: the form's reader, the count line the
 * drawing names (tab 1: "39 slots: 3 each Saturday, 13 Saturdays."), the question's words (tab 5), and the slots the one
 * cutter makes from the form's one row of hours (build prompt's units: 39 Saturdays' slots; 14 Tuesdays).
 */

const FIELD = 'f0000000-0000-4000-8000-0000000000f1';
const VENUE = 'a0000000-0000-4000-8000-0000000000a1';

/** The form's one row, cut the way the route cuts it (New schedule's cutter, no changeover, no dates off). */
function cut(weekday: number, startsOn: string, endsOn: string, start: string, end: string, minutes: number) {
  return cutSlots(
    { startsOn, endsOn, datesOff: [], blocks: [{ id: 'b', venueId: VENUE, permitId: null, facilityIds: [FIELD], weekdays: [weekday], startTime: start, endTime: end, fromDate: null, untilDate: null }] },
    { slotMinutes: minutes, changeoverMinutes: 0, prime: null, venueFacilities: new Map([[VENUE, [FIELD]]]) },
  );
}

/** The preview's count from a cut, as the server builds `byWeekday`. */
function countOf(slots: ReturnType<typeof cut>): Pick<OwnTimePreview, 'free' | 'byWeekday'> {
  const by = new Map<number, { days: Set<string>; slots: number }>();
  for (const s of slots) {
    const w = by.get(s.weekday) ?? by.set(s.weekday, { days: new Set(), slots: 0 }).get(s.weekday)!;
    w.days.add(s.day);
    w.slots += 1;
  }
  return { free: slots.length, byWeekday: [...by].map(([weekday, w]) => ({ weekday, days: w.days.size, slots: w.slots })) };
}

describe('the slot count (drawing tab 1)', () => {
  it('Saturdays Jun 5 to Aug 28, 9:00 a.m. to 12:00 p.m., 60 minutes = 39', () => {
    const slots = cut(6, '2027-06-05', '2027-08-28', '09:00', '12:00', 60);
    assert.equal(slots.length, 39);
    assert.equal(ownTimeCountLine(countOf(slots)), '39 slots: 3 each Saturday, 13 Saturdays.');
  });
  it('Tuesdays Jun 1 to Aug 31 = 14 days', () => {
    const slots = cut(2, '2027-06-01', '2027-08-31', '18:00', '19:00', 60);
    assert.equal(slots.length, 14);
    assert.equal(ownTimeCountLine(countOf(slots)), '14 slots: 1 each Tuesday, 14 Tuesdays.');
  });
  it('two weekdays read as days, never one weekday’s shape', () => {
    assert.equal(ownTimeCountLine({ free: 52, byWeekday: [{ weekday: 2, days: 13, slots: 26 }, { weekday: 4, days: 13, slots: 26 }] }), '52 slots over 26 days.');
  });
});

describe('the form, read', () => {
  const ok = { venueId: VENUE, facilityIds: [FIELD], weekdays: [6], startTime: '09:00', endTime: '12:00', slotMinutes: 60, startsOn: '2027-06-05', endsOn: '2027-08-28' };
  it('a whole form reads', () => assert.equal(readOwnTimeForm(ok).ok, true));
  it('each missing piece is said in words', () => {
    const said = (patch: object) => { const r = readOwnTimeForm({ ...ok, ...patch }); return r.ok ? null : r.error; };
    assert.equal(said({ venueId: 'nope' }), W.pickVenue);
    assert.equal(said({ weekdays: [] }), W.pickDays);
    assert.equal(said({ endTime: '09:00' }), W.pickHours);
    assert.equal(said({ slotMinutes: 10 }), W.pickSlot);
    assert.equal(said({ endsOn: '2027-06-01' }), W.lastBeforeFirst);
  });
});

describe('the question on a change or a removal (drawing tab 5, S6·3)', () => {
  it('games stay and leave the game time; practices still to come are removed', () => {
    const off = { slots: 12, games: [{ divisionName: 'U10', count: 3 }], practices: [{ divisionName: 'U8', count: 2 }] };
    assert.equal(ownTimeComingOffLine(off), 'U10 has 3 games on it. They stay where they are, but the time leaves U10’s game time. U8 has 2 practices still to come on it. They are removed with it.');
    assert.equal(ownTimeComingOffLine({ slots: 1, games: [{ divisionName: 'Atoms', count: 1 }], practices: [{ divisionName: 'U8', count: 1 }] }),
      'Atoms has 1 game on it. It stays where it is, but the time leaves Atoms’ game time. U8 has 1 practice still to come on it. It is removed with it.');
    assert.equal(W.askChangeBody(1, 'St. Anne'), '1 slot at St. Anne leaves house league’s time.');
    assert.equal(W.askRemoveEmpty(3), 'Nothing is on it yet. Its 3 slots leave house league’s time.');
    assert.equal(ownTimePracticesOff(off), 2);
    assert.equal(W.saveAndRemove(2), 'Save and remove 2 practices');
  });
  it('nothing on it is one line', () => {
    assert.equal(ownTimeComingOffLine({ slots: 39, games: [], practices: [] }), null);
    assert.equal(W.askRemoveEmpty(39), 'Nothing is on it yet. Its 39 slots leave house league’s time.');
  });
});

describe('the server keeps to the rulings (guard)', () => {
  const server = readFileSync('lib/league-own-time-server.ts', 'utf8');
  const route = readFileSync('app/api/admin/house-league/seasons/[seasonId]/time/own/route.ts', 'utf8');
  it('the route gates on `run` and the club’s scheduler, never resolveScheduler', () => {
    assert.match(route, /houseLeagueRefusal\(ctx, 'run', season\)/);
    assert.match(route, /clubSchedulerOn\(ctx\.org\.planId\)/);
    assert.doesNotMatch(route + server, /resolveScheduler\(/);
  });
  it('the permit answer reads with the read that throws (S6·1), never the quiet forms', () => {
    assert.match(server, /placeHeldByPermit\(orgId, form\.venueId, newDays\)/);
    assert.doesNotMatch(server, /checkClubPermitsQuietly|checkClubPermitsOrFlag/);
  });
  it('a league admin on a permitted place is refused; an owner or an admin gives the club’s time from it (S6·9)', () => {
    assert.match(server, /const gives: OwnTimePreview\['gives'\] = !held \? 'own' : a\.givesTime && !loaded \? 'club' : 'refused';/);
    assert.match(server, /\.\.\.\(p\.gives === 'own' \? \{ leagueSeasonId: a\.season\.id \} : \{\}\)/);
  });
  it('what comes off is given back BEFORE the club’s change path takes it off (S6·3)', () => {
    const save = server.slice(server.indexOf('async function saveAndSend'));
    assert.ok(save.indexOf('giveBack(') > 0 && save.indexOf('giveBack(') < save.indexOf('saveScheduleStep('), 'give back first');
    assert.ok(save.indexOf('saveScheduleStep(') < save.indexOf("sendSchedule(sctx, again, 'changes'"), 'then save, then send the changes');
  });
  it('a save that lost the season mark is never sent (mig 577 missing)', () => {
    assert.match(server, /const sent = loaded && markHeld\s*\?/);
    // A send that throws takes the draft away too (/review 2026-11-30).
    assert.match(server, /\.catch\(\(e: unknown\) => \{ console\.error\('\[league-own-time\] the send threw:', e\); return null; \}\)/);
  });
  it('a change or a removal re-reads the version just before the give-back, and every write carries one (/review 2026-11-30)', () => {
    assert.match(server, /const stale = await stillAt\(a, loaded\);\s*if \(stale\) return stale;\s*const back = await giveBack\(a, p\.comingOff/);
    assert.match(server, /const stale = await stillAt\(a, loaded\);\s*if \(stale\) return stale;\s*const back = await giveBack\(a, goes/);
    assert.match(server, /if \(version !== null && Number\(version\) !== loaded\.row\.version\)/);
    // An add never counts a slot that has already begun.
    assert.match(server, /if \(!loaded && x\.startMs <= nowMs\) continue;/);
  });
});

describe('whose time, both ways (step 2, S6·2; /dba Finding #62)', () => {
  // The season's side: the one definition of house league's time reads the club's time and THIS season's own, never
  // another season's.
  const leagueTime = readFileSync('lib/league-time-server.ts', 'utf8');
  it('the one definition filters by the season: the club’s time or this season’s own', () => {
    assert.match(leagueTime, /return `league_season_id\.is\.null,league_season_id\.eq\.\$\{seasonId\}`;/);
    const shared = leagueTime.slice(leagueTime.indexOf('function liveHouseLeagueSlots'), leagueTime.indexOf('export function seasonTimeFilter'));
    assert.match(shared, /\.or\(seasonTimeFilter\(seasonId\), \{ referencedTable: 'club_schedules' \}\)/);
  });

  // The other side: readers with NO season read every final schedule, a season's own time included — that is what holds a
  // school field against being booked twice. A season filter here would let the club book over a league's own field.
  const server = readFileSync('lib/club-schedule-server.ts', 'utf8');
  const noSeason: [string, string][] = [
    ['every schedule’s slots (the builder, Find the time, the permit’s Used line)', readFileSync('lib/club-schedule-others-server.ts', 'utf8')],
    ['the builder’s context', server.slice(server.indexOf('export async function engineContext'), server.indexOf('export function checkTime'))],
    ['Find the time', readFileSync('lib/permit-free-time-server.ts', 'utf8')],
    ['the permit’s Used line', readFileSync('lib/permit-server.ts', 'utf8')],
    ['the club calendar and its clash pool', readFileSync('lib/club-calendar.ts', 'utf8')],
  ];
  for (const [name, code] of noSeason) {
    it(`${name} never filters by season`, () => {
      assert.ok(code.length > 200, `${name}: the slice was found`);
      assert.doesNotMatch(code, /league_season_id|seasonTimeFilter|ownTimeSlotIds|liveHouseLeagueSlots/);
    });
  }
  it('the builder, Find the time and the Used line still read every schedule’s slots', () => {
    assert.match(noSeason[1][1], /readScheduleSlotsIn\(orgId, p\.fromMs, p\.toMs,/);
    assert.match(noSeason[2][1], /readScheduleSlotsIn\(orgId, fromMs, toMs\)/);
    assert.match(noSeason[3][1], /readScheduleSlotsIn\(orgId, fromMs, toMs, \{ finalOnly: true,/);
  });
});

describe('a season’s own time in the club’s Schedules is read there, changed in House league’s time (S6·10)', () => {
  const server = readFileSync('lib/club-schedule-server.ts', 'utf8');
  const one = readFileSync('app/api/admin/schedules/[scheduleId]/route.ts', 'utf8');
  const send = readFileSync('app/api/admin/schedules/[scheduleId]/send/route.ts', 'utf8');
  const gen = readFileSync('app/api/admin/schedules/generate/route.ts', 'utf8');
  const trades = readFileSync('app/api/admin/schedules/[scheduleId]/trades/route.ts', 'utf8');
  const create = readFileSync('app/api/admin/schedules/route.ts', 'utf8');
  const page = readFileSync('app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx', 'utf8');
  const list = readFileSync('app/[orgSlug]/admin/schedules/page.tsx', 'utf8');
  it('every club-side write refuses it in words: change, preview and send, regenerate, trades, a part on it', () => {
    assert.match(server, /return refusal\(409, 'season_own', OWN_TIME_WORDS\.schedulesReadOnly\(/);
    assert.equal(one.match(/await seasonOwnRefusal\(orgId, loaded\)/g)?.length, 1, 'the PATCH');
    assert.equal(send.match(/await seasonOwnRefusal\(r\.ctx\.org\.id, loaded\)/g)?.length, 2, 'the preview and the send');
    assert.match(gen, /loaded \? await seasonOwnRefusal\(orgId, loaded\) : null/);
    assert.match(trades, /const f = await familyOf\(r, scheduleId, true\);/);
    const part = server.slice(server.indexOf('export async function partParent'), server.indexOf('export const hasPartOf'));
    assert.match(part, /await seasonOwnRefusal\(orgId, parent\)/);
  });
  it('census: every club Schedules route that writes either refuses it or says why it never meets it (/simplify 2026-11-30)', () => {
    // A new write route under the club's Schedules fails here until it calls `seasonOwnRefusal` or joins this list with a reason —
    // so own time can never be written by the club's Send the changes, which postpones published games (S6·3).
    const NEVER_MEETS_IT: Record<string, string> = {
      'app/api/admin/schedules/route.ts': 'New schedule: makes a new schedule, and never copies own time (pinned below)',
      'app/api/admin/schedules/free-time/route.ts': 'Find the time: reads free time, writes nothing',
      'app/api/admin/schedules/time-asks/route.ts': 'Leave it: ends a team’s ask for field time, never a schedule (Club seats Stage 4)',
    };
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
      .flatMap(e => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name === 'route.ts' ? [`${dir}/${e.name}`] : []));
    const routes = walk('app/api/admin/schedules');
    assert.ok(routes.length >= 6, 'the census found the routes');
    for (const f of routes) {
      if (!/export const (POST|PATCH|PUT|DELETE)\b/.test(readFileSync(f, 'utf8'))) continue;
      const src = readFileSync(f, 'utf8');
      assert.ok(src.includes('seasonOwnRefusal') || src.includes('familyOf(') || f in NEVER_MEETS_IT, `${f} writes a club schedule: refuse a season’s own time, or say why it never meets one`);
    }
    for (const f of Object.keys(NEVER_MEETS_IT)) assert.ok(routes.includes(f), `${f} is still a route`);
  });
  it('never in the one send: House league’s time adds and changes own time through it', () => {
    assert.doesNotMatch(readFileSync('lib/club-schedule-send.ts', 'utf8'), /seasonOwnRefusal/);
  });
  it('never a copy to start from (the picker and the save)', () => {
    assert.match(create, /\.is\('part_of_schedule_id', null\)\.is\('league_season_id', null\)\.order\('starts_on'/);
    assert.match(create, /\.eq\('id', fromSchedule\)\.eq\('org_id', orgId\)\.is\('league_season_id', null\)\.maybeSingle\(\)/);
  });
  it('the screen renders no write door, says where to change it, and shows no changes band or bill', () => {
    assert.match(page, /const canChange = !isPhone && !ownSeason;/);
    assert.match(page, /\{ownCallout\}/);
    assert.match(page, /href=\{ownTimeHref\(slug, ownSeason\.id\)\}>\{OWN_TIME_WORDS\.schedulesDoor\}/);
    assert.match(page, /changed=\{final && s\.changedSinceSent && !ownSeason\}/);
    assert.match(page, /onBill=\{own\.canMoney && !ownSeason && /);
  });
  it('the list marks it and names the season, on a computer and a phone', () => {
    assert.equal(list.match(/OWN_TIME_WORDS\.schedulesMark\(r\.leagueSeason\.name\)/g)?.length, 2);
    assert.match(server, /leagueSeason: r\.league_season_id \? seasons\.get\(r\.league_season_id\) \?\? null : null,/);
    assert.equal(W.schedulesMark('Summer 2027'), 'House league’s own time for Summer 2027');
  });
});

describe('completing the season ends its own time, the way Remove does (S6·12)', () => {
  const route = readFileSync('app/api/admin/house-league/seasons/[seasonId]/route.ts', 'utf8');
  const server = readFileSync('lib/league-own-time-server.ts', 'utf8');
  const win = readFileSync('components/admin/kit/club/league/SeasonStatusWindow.tsx', 'utf8');
  const patch = route.slice(route.indexOf('export const PATCH'));
  const finish = server.slice(server.indexOf('export async function endOwnTimeForFinish'));

  it('the one finish (active → completed) ends it BEFORE the status moves: a finished season’s give-back is refused', () => {
    const end = patch.indexOf("season.status === 'active' && patch.status === 'completed'");
    assert.ok(end > 0, 'the end is asked only on Complete the season');
    assert.match(patch.slice(end, end + 200), /await endOwnTimeForFinish\(ctx!, season\)/);
    assert.ok(end < patch.indexOf('await updateLeagueSeason('), 'ended before the status moves');
    assert.match(patch, /ownTimeNotEnded\.length \? \{ \.\.\.updated, ownTimeNotEnded \} : updated/);
  });

  it('through Remove itself, never a second removal path; every failure is caught, logged and named, so it never blocks', () => {
    assert.match(finish, /await removeOwnTime\(a, s\.id, null, true\)/, 'nothing after today: nothing ended');
    assert.match(finish, /await removeOwnTime\(a, s\.id, s\.version\)/);
    assert.match(finish, /if \(await endedAlready\(a, s\.id\)\) continue;\s*console\.error\([^;]+\);\s*failed\.push\(s\.venueName\);/,
      'a time another request already ended is never said as not ended');
    assert.match(finish, /if \(r\.status === 404\) return true;\s*return r\.ok && !/);
    // The status write no longer fails silently (it used to answer "done" for a season that never moved).
    assert.match(readFileSync('lib/db.ts', 'utf8'), /\.eq\('id', seasonId\)\s*\.eq\('org_id', orgId\);\s*if \(error\) throw error;/);
    assert.match(finish, /catch \(e\) \{\s*console\.error\([^;]+\);\s*return \[''\];/, 'an unread list is named too');
    assert.doesNotMatch(finish, /sendSchedule|saveLeagueTime|\.delete\(\)/, 'Remove does the work');
    // Only this season's own time: the club's is untouched.
    assert.match(server, /\.eq\('league_season_id', seasonId\)\.eq\('state', 'final'\)/);
  });

  it('the Complete window says what ends, and what could not be ended', () => {
    assert.match(route, /wantsSchedules && season\.status === 'active' && !houseLeagueRefusal\(ctx, 'changeStatus'\)/);
    assert.match(win, /data\.ownTimeNotEnded\.length\) \{ setNotEnded\(OWN_TIME_WORDS\.finishNotEnded\(data\.ownTimeNotEnded\)\); return; \}/);
  });

  it('the words', async () => {
    const { moveWords } = await import('../../lib/house-league-status-words.ts');
    const base = { seasonName: 'Summer 2027', seasonStartDate: '2027-06-01', seasonEndDate: '2027-08-31', registrationCloseAt: null,
      autoApproveUnderCapacity: false, pendingReviewCount: 0, waitlistCount: 0, unpaidFeeCount: 0 };
    const changes = moveWords('complete', { ...base, ownTimeEnds: [{ venueName: 'Lakeview School', practices: 3 }] }, '2027-07-10').changes;
    assert.ok(changes.includes('Your own time at Lakeview School ends after today. 3 practices still to come are removed with it.'));
    assert.ok(!moveWords('complete', base, '2027-07-10').changes.some(c => c.includes('own time')), 'no own time, no line');
    assert.equal(W.finishEnds('Lakeview School', 0), 'Your own time at Lakeview School ends after today.');
    assert.equal(W.finishEnds('', 2), 'Your own time ends after today. 2 practices still to come are removed with it.', 'a place with no name');
    assert.equal(W.finishEnds('Lakeview School', 1), 'Your own time at Lakeview School ends after today. 1 practice still to come is removed with it.');
    assert.equal(W.finishNotEnded(['Lakeview School', 'Lakeview School']),
      'The season is complete, but your own time at Lakeview School couldn’t be ended. Reopen the season, choose Remove this time in House league’s time, then complete it again.');
    assert.match(W.finishNotEnded(['Lakeview School', 'Ridge Park']), /your own time at Lakeview School and Ridge Park couldn’t/);
    assert.match(W.finishNotEnded(['']), /^The season is complete, but your own time couldn’t be ended\./);
  });
});
