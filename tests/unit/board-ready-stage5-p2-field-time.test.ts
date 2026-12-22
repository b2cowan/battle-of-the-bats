/**
 * BOARD READY STAGE 5, PART 2, SESSION 2 — A CLUB EVENT'S FIELD TIME, CANCEL, AND THE CALENDAR'S FOURTH PROGRAM (plan
 * BOARD_READY_PLAN.md §5 Stage 5, "Part 2 Session 1 drawn", rulings 1–13 ruled A 2026-11-27; mig 562). Proved here:
 *   · the third holder: an event's holder id is never a team's; every edge House league is taken out at, the event is too;
 *   · F1 / F8: a schedule's save keeps an event's hold (the save never writes the event table; a remake re-sends the slot
 *     with its event, as it does a locked one) — the database floor is proved from the migration's source;
 *   · ruling 2: one row per field and time, a split field only whole, a held part says whose;
 *   · rulings 6 and 10: the field time is a booking (Booked on the permit, tagged Club events; the only way an event clashes);
 *   · ruling 7 and 11: the held time follows the event, and a cancel lets it go (the database's triggers);
 *   · the hold (Part 1 ruling 7) on every new door, and a Club staff event on no public read.
 */
import './_events-open-for-test.ts';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  HOUSE_LEAGUE, eventHolder, eventIdOf, eventOfHolders, holdersOf, isEventHolder, isProgramHolder, isTeamHolder, keptAsStored, storedHolders, teamsOnly,
} from '../../lib/club-schedule-holders.ts';
import { FIELD_TIME_WORDS as F, fieldRows, heldLines, type FieldSlot } from '../../lib/club-event-field-time.ts';
import type { StoredSlot } from '../../lib/club-schedule-server.ts';
import { clubEventBooking, findClubClashes } from '../../lib/venue-clash.ts';
import { clashOtherName } from '../../lib/venue-clash-words.ts';
import { PROGRAM_TAG, PROGRAM_WORD, filterOptions } from '../../lib/club-calendar-view.ts';
import { takenChip, takenCountWords } from '../../lib/permit-words.ts';
import { EVENTS_WORDS as W } from '../../lib/club-events-words.ts';
import { zonedWallClockToUtc } from '../../lib/timezone.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
const walk = (dir: string): string[] => readdirSync(dir).flatMap(n => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : [p.replace(/\\/g, '/')];
});
const MIG = read('supabase/migrations/562_a_club_event_holds_its_field_time.sql');

const EV = '11111111-1111-4111-8111-111111111111';
const at = (day: string, clock: string) => Date.parse(zonedWallClockToUtc(day, clock)!);
const slot = (over: Partial<FieldSlot>): FieldSlot => ({
  slotId: 's1', scheduleId: 'sch1', scheduleName: 'Spring 2027', day: '2027-04-24', facilityId: 'd2', facilityName: 'Diamond 2',
  sections: 1, mask: 0, startMs: at('2027-04-24', '10:00'), endMs: at('2027-04-24', '13:00'), holder: { kind: 'open' }, ...over,
});

describe('the third holder (ruling 1): an event is never a team', () => {
  it('its holder id is prefixed, and every team edge leaves it out', () => {
    const h = eventHolder(EV);
    assert.equal(h, `event:${EV}`);
    assert.ok(isEventHolder(h) && !isProgramHolder(h) && !isTeamHolder(h));
    assert.equal(eventIdOf(h), EV);
    assert.deepEqual(teamsOnly(['t2', h, HOUSE_LEAGUE, 't1']), ['t2', 't1']);
    assert.equal(eventOfHolders(['t1']), null);
  });
  it('a read of a slot names its event; the stored shape carries it as its own field', () => {
    assert.deepEqual(holdersOf({ club_schedule_slot_teams: [], club_schedule_slot_programs: null, club_schedule_slot_events: { event_id: EV } }), [eventHolder(EV)]);
    assert.deepEqual(holdersOf({ club_schedule_slot_teams: [], club_schedule_slot_events: [{ event_id: EV }] }), [eventHolder(EV)]);
    assert.deepEqual(storedHolders([eventHolder(EV)]), { teamIds: [], program: null, eventId: EV });
    assert.deepEqual(storedHolders(['t1']), { teamIds: ['t1'], program: null, eventId: null });
  });
  it('every read of holders selects the event (a read that leaves it out reads the slot as open — F1)', () => {
    for (const f of ['lib/club-schedule-server.ts', 'lib/club-schedule-others-server.ts', 'lib/club-hand-back-reads.ts', 'lib/club-hand-back.ts']) {
      const c = code(f);
      const embeds = [...c.matchAll(/club_schedule_slot_programs ?\(/g)].length;
      const withEvent = [...c.matchAll(/club_schedule_slot_events ?\(|HOLDER_EMBEDS/g)].length;
      assert.ok(withEvent >= embeds, `${f}: ${embeds} program embeds, ${withEvent} with the event`);
    }
  });
});

describe('F1 / F8: a schedule save keeps an event\'s hold', () => {
  const stored = (over: Partial<StoredSlot>): StoredSlot => ({
    id: 'slot1', key: 'k1', venueId: 'v1', facilityId: 'd2', sectionMask: 0, blockId: null, permitId: null,
    startsAt: '2027-04-24T14:00:00.000Z', endsAt: '2027-04-24T17:00:00.000Z', teamIds: [], locked: false, movedByHand: false,
    handedBack: null, removed: false, ...over,
  });
  it('a remake keeps an event\'s slot as it keeps a locked one', () => {
    assert.ok(keptAsStored(stored({ teamIds: [eventHolder(EV)] })));
    assert.ok(!keptAsStored(stored({ teamIds: [eventHolder(EV)], removed: true })));
    assert.ok(!keptAsStored(stored({ teamIds: ['t1'] })));
  });
  it('the save re-sends a kept slot\'s STORED holders, whatever the draft says of it, and every remake keeps an event\'s slot', () => {
    const server = code('lib/club-schedule-server.ts');
    assert.match(server, /const held = storedHolders\(k && keptAsStored\(k\) \? k\.teamIds : \[\.\.\.\(assignments\.get\(s\.key\) \?\? \[\]\)\]\);/);
    assert.match(server, /const byHand = pinnedKeys\.has\(s\.key\) \|\| keptAsStored\(s\);/);
    assert.match(code('app/api/admin/schedules/[scheduleId]/route.ts'), /const kept = new Map\(loaded\.slots\.filter\(keptAsStored\)\.map\(s => \[s\.key, s\]\)\);/);
    // A kept event slot goes as no team and no program: the save never deletes the event's row.
    assert.deepEqual(storedHolders([eventHolder(EV)]).teamIds, []);
    assert.equal(storedHolders([eventHolder(EV)]).program, null);
  });
  it('the database: the save is NOT redefined (it never writes the event table); the floor keeps one kind of holder', () => {
    assert.doesNotMatch(MIG, /create or replace function public\.club_schedule_save\b/);
    assert.match(MIG, /create table if not exists public\.club_schedule_slot_events \(\n  slot_id    uuid primary key references public\.club_schedule_slots\(id\) on delete cascade,\n  event_id   uuid not null references public\.club_events\(id\) on delete cascade,/);
    // Each of the three checks refuses the other two.
    assert.match(MIG, /club_schedule_slot_events_check[\s\S]*?from club_schedule_slot_teams where slot_id = new\.slot_id\)\n     or exists \(select 1 from club_schedule_slot_programs where slot_id = new\.slot_id\)/);
    assert.match(MIG, /function public\.club_schedule_slot_programs_check\(\)[\s\S]*?or exists \(select 1 from club_schedule_slot_events where slot_id = new\.slot_id\)/);
    assert.match(MIG, /function public\.club_schedule_slot_teams_no_program\(\)[\s\S]*?or exists \(select 1 from club_schedule_slot_events where slot_id = new\.slot_id\)/);
    // The hand edit keeps an event it isn't told about (an older tab never drops a hold).
    assert.match(MIG, /v_ev := case when v_edit \? 'eventId' then nullif\(v_edit->>'eventId', ''\)::uuid else v_old_ev end;/);
    // A coach's take-back skips an event's slot instead of failing on the teams' check.
    assert.match(MIG, /or exists \(select 1 from club_schedule_slot_events se where se\.slot_id = v_slot\) then\n      continue;/);
  });
  it('the edit route lets an event hold a slot ALONE, only at its venue on its day, only for someone who opens Events', () => {
    const route = code('app/api/admin/schedules/[scheduleId]/route.ts');
    assert.match(route, /\(r\.events && ids\.length === 1 && isUuid\(eventIdOf\(ids\[0\] as string\) \?\? ''\)\)/, 'alone, a real event id, and only for someone who opens Events');
    // Whether it fits is the database's one rule, said in words by the floor.
    assert.match(code('lib/club-schedule-server.ts'), /event_fit\\b\|[^\n]*refusal\(409, 'event_not_here', R\.eventNotHere\)/);
    assert.match(route, /teamsOnly\(x\.teamIds \?\? \[\]\)\.some\(t => !own\.has\(t\) && !here\.has\(t\)\)/, 'a part\'s own-teams rule asks teams only');
  });
});

describe('ruling 7 and 11: the held time follows the event; a cancel lets it go', () => {
  it('a new day, a new venue or a cancel lets go of what no longer fits; a new time keeps it', () => {
    assert.match(MIG, /if new\.cancelled_at is not null and old\.cancelled_at is null then\n    delete from club_schedule_slot_events where event_id = new\.id;/);
    assert.match(MIG, /new\.starts_on is distinct from old\.starts_on or new\.ends_on is distinct from old\.ends_on\n        or new\.org_venue_id is distinct from old\.org_venue_id then/);
    assert.doesNotMatch(MIG, /start_time is distinct from/);
  });
  it('the slot says who let it go ("Open · was held by Opening day"), and forgets once it is held again', () => {
    assert.match(MIG, /add column if not exists let_go_by_event text/);
    assert.match(MIG, /before delete on public\.club_events/);
    for (const t of ['club_schedule_slot_teams', 'club_schedule_slot_programs', 'club_schedule_slot_events']) {
      assert.match(MIG, new RegExp(`after insert on public\\.${t}\\n  for each row execute function public\\.club_schedule_slot_held_again\\(\\);`));
    }
  });
  it('Cancel asks first, says nothing is emailed, and Put it back brings no field time back', () => {
    assert.equal(W.page.cancelAsk('Opening day'), 'Cancel “Opening day”?');
    assert.equal(W.page.cancelBody('Diamond 2'), 'It stays on your events list and calendar marked Cancelled, and its field time on Diamond 2 opens up. Nobody is emailed.');
    assert.equal(W.page.cancelBody(null), 'It stays on your events list and calendar marked Cancelled. Nobody is emailed.');
    assert.match(code('lib/club-events-server.ts'), /cancelled_at: cancelled \? new Date\(\)\.toISOString\(\) : null/);
    assert.doesNotMatch(code('app/api/admin/events/[eventId]/cancel/route.ts'), /setEventFieldTime|club_event_hold_set|sendEmail|resend/i);
  });
});

describe('ruling 2: one row per field and time; a split field only whole', () => {
  it('a field not split: each slot its own row, open or held, with the drawn hints', () => {
    const rows = fieldRows([
      slot({ slotId: 'a', facilityName: 'Diamond 1', startMs: at('2027-04-24', '09:00'), endMs: at('2027-04-24', '17:00'), holder: { kind: 'house_league' } }),
      slot({ slotId: 'b' }),
      slot({ slotId: 'c', facilityName: 'Diamond 3', endMs: at('2027-04-24', '12:00'), holder: { kind: 'teams', names: ['13U AAA'] } }),
    ], null);
    assert.deepEqual(rows.map(r => [r.label, r.state, r.hint]), [
      ['Diamond 1, 9:00 a.m.–5:00 p.m.', 'held', 'House league has this time on Spring 2027. Give it to the event there to use it.'],
      ['Diamond 2, 10:00 a.m.–1:00 p.m.', 'open', 'Open on Spring 2027'],
      ['Diamond 3, 10:00 a.m.–12:00 p.m.', 'held', '13U AAA has this time. Give it to the event on Spring 2027 to use it.'],
    ]);
  });
  it('a quartered field is offered whole when every quarter is there at that time, and a held quarter says whose', () => {
    const q = (id: string, mask: number, holder: FieldSlot['holder'] = { kind: 'open' }, start = '08:00', end = '10:00') =>
      slot({ slotId: id, facilityId: 'f1', facilityName: 'Field 1', sections: 4, mask, startMs: at('2027-04-24', start), endMs: at('2027-04-24', end), holder });
    const rows = fieldRows([
      q('a1', 1), q('a2', 2), q('a3', 4), q('a4', 8),
      q('b1', 1, { kind: 'open' }, '10:00', '12:00'), q('b2', 2, { kind: 'teams', names: ['11U AA'] }, '10:00', '12:00'),
      q('b3', 4, { kind: 'open' }, '10:00', '12:00'), q('b4', 8, { kind: 'open' }, '10:00', '12:00'),
      // Parts at different times: never offered.
      q('c1', 3, { kind: 'open' }, '13:00', '15:00'), q('c2', 12, { kind: 'open' }, '13:30', '15:30'),
    ], null);
    assert.deepEqual(rows.map(r => [r.label, r.state, r.hint, r.slotIds.length]), [
      ['Field 1 (whole), 8:00–10:00 a.m.', 'open', 'All 4 quarters open on Spring 2027', 4],
      ['Field 1 (whole), 10:00 a.m.–12:00 p.m.', 'held', 'Quarter B is 11U AA’s at this time. An event takes the whole field.', 4],
    ]);
  });
  it('the event\'s own slots read ticked, and its Field time lines say the whole field once', () => {
    const mine = { kind: 'event', eventId: EV, name: 'Opening day' } as const;
    const s = [slot({ slotId: 'a', holder: mine })];
    assert.equal(fieldRows(s, EV)[0].state, 'mine');
    assert.equal(fieldRows(s, null)[0].state, 'held', 'another event\'s slot is held');
    assert.deepEqual(heldLines(s, EV), [{ label: 'Diamond 2, 10:00 a.m.–1:00 p.m.', field: 'Diamond 2', schedule: 'Spring 2027', day: '2027-04-24' }]);
  });
  it('a part of a field the event holds alone (given from the schedule) is said as that part, never dropped', () => {
    const q = slot({ slotId: 'p', facilityId: 'f1', facilityName: 'Field 1', sections: 4, mask: 2, holder: { kind: 'event', eventId: EV, name: 'Opening day' } });
    assert.deepEqual(heldLines([q], EV).map(l => l.label), ['Field 1, quarter B, 10:00 a.m.–1:00 p.m.']);
  });
  it('the footer says what the event takes in one line (ruling 13\'s footer rule)', () => {
    assert.equal(F.takes([]), null);
    assert.equal(F.takes([{ label: 'Diamond 2, 10:00 a.m.–1:00 p.m.', field: 'Diamond 2' }]), 'Takes Diamond 2, 10:00 a.m.–1:00 p.m.');
    assert.equal(F.takes([{ label: 'x', field: 'Diamond 2' }, { label: 'y', field: 'Diamond 2' }]), 'Takes 2 slots on Diamond 2');
    assert.equal(F.noSchedule('Lions Park', 'Sat, Apr 24'), 'No schedule has Lions Park on Sat, Apr 24 yet. Once one does, give the event its time from that schedule’s “Give it to” list.');
    assert.equal(F.letGo([{ field: 'Diamond 2', day: 'Sat, Apr 24', from: '10:00 a.m.', to: '1:00 p.m.' }], 'day'),
      'Diamond 2 on Sat, Apr 24 is open again from 10:00 a.m. to 1:00 p.m. The event is on another day now.');
  });
});

describe('rulings 6 and 10: the field time is a booking, the only way an event clashes', () => {
  const ev = clubEventBooking({ slotId: 'sl', eventId: EV, startsAt: '2027-04-24T14:00:00Z', endsAt: '2027-04-24T17:00:00Z', venueId: 'v1', facilityId: 'd2' }, { event: 'Opening day' })!;
  it('it meets a booking on its diamond and part, and not one on another diamond', () => {
    const other = { ...ev, key: 'rep_event:x', program: 'rep' as const, owner: 'team:t1', ownerName: '13U AAA', kind: 'practice' as const, clubSlotOf: null };
    assert.equal(findClubClashes(other, [ev]).length, 1);
    assert.equal(findClubClashes({ ...other, facilityId: 'd3' }, [ev]).length, 0);
    assert.equal(clashOtherName(ev), 'Opening day (a club event)');
    // /legal 2026-11-28: the shared pool names no event; the calendar names it only to someone who opens Events.
    assert.equal(clashOtherName({ ...ev, ownerName: '' }), 'a club event');
    assert.match(code('lib/venue-clash-lookup.ts'), /clubEventBooking\(h, \{\s+event: '', \.\.\.words\(h\.venueId, h\.facilityId\),\s+\}\);/);
    assert.match(code('lib/club-calendar.ts'), /\{ event: programs\.includes\('event'\) \? ev\.name : '',/);
  });
  it('its own schedule never reads it as a booking on its own slot (clubSlotOf)', () => {
    assert.equal(ev.clubSlotOf, 'sl');
  });
  it('the permit counts it Booked, tagged "Club events"; the calendar says the program in words, with no colour', () => {
    assert.match(code('lib/permit-server.ts'), /ownerName: b\.program === 'event' \? PROGRAM_WORD\.event : b\.ownerName/);
    assert.equal(PROGRAM_WORD.event, 'Club events');
    assert.equal(PROGRAM_TAG.event, 'Club event');
    assert.equal(takenChip('club_event'), 'Club event');
    assert.equal(takenCountWords([{ program: 'event', kind: 'club_event' }]), '1 club event');
    assert.deepEqual(filterOptions([]).programs, []);
  });
  it('no team is billed or sent an event\'s time: the send and the bill read teams only', () => {
    for (const f of ['lib/club-schedule-send.ts', 'lib/club-schedule-bill.ts', 'lib/club-draft-bill-server.ts']) assert.match(code(f), /teamsOnly\(/, f);
  });
});

describe('the hold (Part 1 ruling 7) and the walls', () => {
  it('every Events route asks requireEvents, the new ones included', () => {
    const routes = walk('app/api/admin/events').filter(f => f.endsWith('route.ts'));
    for (const f of ['app/api/admin/events/field-time/route.ts', 'app/api/admin/events/[eventId]/field-time/route.ts', 'app/api/admin/events/[eventId]/cancel/route.ts']) {
      assert.ok(routes.includes(f), f);
      assert.match(code(f), /requireEvents\(req\)/, f);
    }
  });
  it('the calendar shows club events only to someone who opens Events; the schedule offers them likewise', () => {
    assert.match(code('lib/club-calendar.ts'), /if \(opensEvents\(member, org\)\) out\.push\('event'\);/);
    // Club seats 3A: a Fields and permits holder reads every program the plan carries (events too), with no door into one.
    assert.match(code('lib/club-calendar.ts'), /if \(own\.includes\('event'\) \|\| \(!isTournamentOnlyWorkspace\(org\) && hasModuleEntitlement\(org, 'module_events'\)\)\) out\.push\('event'\);/);
    assert.match(code('lib/club-calendar.ts'), /if \(programs\.includes\('event'\)\) \{/);
    assert.match(code('lib/club-schedule-server.ts'), /events: opensEvents\(ctx, ctx\.org\)/);
    assert.match(code('lib/club-schedule-server.ts'), /opts\.events \? readGivableEvents\(/);
  });
  it('no public page reads an event\'s field time (a Club staff event never leaves the admin and the club\'s own staff)', () => {
    const publicFiles = [...walk('app/[orgSlug]').filter(f => !/\/(admin|coaches)\//.test(f)), ...walk('app/api').filter(f => /\/api\/(public|site|league|tournaments)\//.test(f))]
      .filter(f => /\.(ts|tsx)$/.test(f));
    for (const f of publicFiles) {
      assert.doesNotMatch(read(f), /readEventFieldTime|readCalendarEvents|club_schedule_slot_events|club-event-field-time/, f);
    }
  });
  it('nothing here emails anyone (round 1 ask 9)', () => {
    for (const f of ['lib/club-event-field-time.ts', 'lib/club-event-field-time-server.ts', 'components/admin/kit/club/events/FieldTimeBlock.tsx',
      'app/api/admin/events/field-time/route.ts', 'app/api/admin/events/[eventId]/field-time/route.ts', 'app/api/admin/events/[eventId]/cancel/route.ts']) {
      assert.doesNotMatch(code(f), /sendEmail|sendMail|resend|@\/lib\/email/i, f);
    }
  });
});
